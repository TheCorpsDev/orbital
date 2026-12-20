import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { GroupColor, ManagedProject, Overview, ProjectDetail, ProjectSettings, ProjectInfo } from '@/types/api'

export const overviewKey = ['overview'] as const

/** Dati della Panoramica (anche contatori della navigazione). */
export function useOverview() {
  return useQuery({ queryKey: overviewKey, queryFn: () => unwrap<Overview>(api.get('/overview')), refetchInterval: 60_000 })
}

/** Accoda la sincronizzazione di tutti i progetti; i dati si aggiornano a breve. */
export function useSyncAll() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap<{ queued: number }>(api.post('/sync')),
    onSuccess: () => {
      // La sincronizzazione gira in coda: ricarica dopo qualche secondo.
      setTimeout(() => void qc.invalidateQueries(), 8_000)
    },
  })
}

export const projectKey = (id: number) => ['project', id] as const

/** Dettaglio progetto. */
export function useProject(id: number) {
  return useQuery({ queryKey: projectKey(id), queryFn: () => unwrap<ProjectDetail>(api.get(`/projects/${id}`)) })
}

/** Opzioni della scheda Info (le stesse servono per caricarla in anticipo). */
export function projectInfoOptions(id: number, repositoryId: number | null) {
  return queryOptions({
    queryKey: ['project-info', id, repositoryId],
    queryFn: () => unwrap<ProjectInfo>(api.get(`/projects/${id}/info`, { params: { repository: repositoryId ?? undefined } })),
    staleTime: 5 * 60_000,
  })
}

/** Scheda Info: dati GitHub di un repository del progetto (predefinito quello di codice). */
export function useProjectInfo(id: number, repositoryId: number | null, enabled: boolean) {
  return useQuery({ ...projectInfoOptions(id, repositoryId), enabled })
}

/** Rilegge subito i dati da GitHub, saltando la cache del server. */
export function useRefreshProjectInfo(id: number, repositoryId: number | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap<ProjectInfo>(api.get(`/projects/${id}/info`, { params: { aggiorna: 1, repository: repositoryId ?? undefined } })),
    onSuccess: (info) => qc.setQueryData(['project-info', id, repositoryId], info),
  })
}

/** Sincronizza subito tutti i repository di un progetto. */
export function useSyncProject(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap<ProjectDetail>(api.post(`/projects/${id}/sync`)),
    onSuccess: (data) => {
      qc.setQueryData(projectKey(id), data)
      void qc.invalidateQueries({ queryKey: overviewKey })
      void qc.invalidateQueries({ queryKey: ['pull-requests'] })
      void qc.invalidateQueries({ queryKey: ['runs'] })
      void qc.invalidateQueries({ queryKey: ['issues'] })
    },
  })
}

/** Salva le impostazioni di un repository del progetto. */
export function useUpdateRepositorySettings(projectId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ repositoryId, changes }: { repositoryId: number; changes: Partial<ProjectSettings> }) =>
      unwrap<ProjectDetail>(api.patch(`/repositories/${repositoryId}/settings`, changes)),
    onSuccess: (data) => {
      qc.setQueryData(projectKey(projectId), data)
      void qc.invalidateQueries({ queryKey: overviewKey })
    },
  })
}

export const managedProjectsKey = ['managed-projects'] as const

/**
 * Salva l'ordine dei progetti, unico per widget, barra laterale, Impostazioni e Panoramica.
 * Il nuovo ordine compare subito ovunque; se il salvataggio fallisce si torna a quello di prima.
 */
export function useReorderProjects() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => unwrap<unknown>(api.put('/projects/order', { project_ids: ids })),
    onMutate: (ids: number[]) => {
      // Nessuna attesa prima di aggiornare i dati: la scheda rilasciata deve trovare subito il nuovo ordine.
      // revert: false, altrimenti la lettura annullata riporterebbe i dati a prima del nuovo ordine.
      void qc.cancelQueries({ queryKey: overviewKey }, { revert: false })
      void qc.cancelQueries({ queryKey: managedProjectsKey }, { revert: false })
      const prevOverview = qc.getQueryData<Overview>(overviewKey)
      const prevManaged = qc.getQueryData<ManagedProject[]>(managedProjectsKey)
      const rank = new Map(ids.map((id, i) => [id, i]))
      const at = (id: number) => rank.get(id) ?? ids.length
      if (prevOverview) {
        qc.setQueryData<Overview>(overviewKey, {
          ...prevOverview,
          projects: prevOverview.projects.map((p) => ({ ...p, position: at(p.id) })).sort((a, b) => a.position - b.position),
        })
      }
      if (prevManaged) qc.setQueryData<ManagedProject[]>(managedProjectsKey, [...prevManaged].sort((a, b) => at(a.id) - at(b.id)))
      return { prevOverview, prevManaged }
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.prevOverview) qc.setQueryData(overviewKey, ctx.prevOverview)
      if (ctx?.prevManaged) qc.setQueryData(managedProjectsKey, ctx.prevManaged)
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: overviewKey })
      void qc.invalidateQueries({ queryKey: managedProjectsKey })
    },
  })
}

/** Progetti con repository e ruoli (Impostazioni › Progetti). */
export function useManagedProjects() {
  return useQuery({ queryKey: managedProjectsKey, queryFn: () => unwrap<ManagedProject[]>(api.get('/projects')) })
}

export interface ProjectInput {
  name?: string
  description?: string | null
  color?: GroupColor | null
  group_ids?: number[]
  repository_ids?: number[]
}

/** Dopo ogni modifica ai progetti si rileggono tutti i dati: nome, colore e logo compaiono ovunque. */
function useRefreshAll() {
  const qc = useQueryClient()
  return () => void qc.invalidateQueries()
}

export function useCreateProject() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (input: ProjectInput) => unwrap<ManagedProject>(api.post('/projects', input)), onSuccess: refresh })
}

export function useUpdateProject() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, ...input }: ProjectInput & { id: number }) => unwrap<ManagedProject>(api.patch(`/projects/${id}`, input)),
    onSuccess: refresh,
  })
}

export function useDeleteProject() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (id: number) => unwrap<unknown>(api.delete(`/projects/${id}`)), onSuccess: refresh })
}

/** Logo del progetto: caricamento e rimozione. */
export function useProjectLogo() {
  const refresh = useRefreshAll()
  return {
    upload: useMutation({
      mutationFn: ({ id, file }: { id: number; file: File }) => {
        const body = new FormData()
        body.append('logo', file)
        return unwrap<ManagedProject>(api.post(`/projects/${id}/logo`, body))
      },
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: number) => unwrap<ManagedProject>(api.delete(`/projects/${id}/logo`)), onSuccess: refresh }),
  }
}

/** Impostazioni globali (intervallo di sincronizzazione). */
export function useAppSettings() {
  return useQuery({ queryKey: ['app-settings'], queryFn: () => unwrap<{ sync_interval_minutes: number }>(api.get('/settings')) })
}

export function useUpdateAppSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (changes: { sync_interval_minutes?: number }) =>
      unwrap<{ sync_interval_minutes: number }>(api.patch('/settings', changes)),
    onSuccess: (data) => qc.setQueryData(['app-settings'], data),
  })
}
