import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import { meKey } from './auth'
import type { Repository } from '@/types/api'

export interface RepositoryFilters {
  search?: string
  followed?: boolean
  groupId?: number
}

/** Repository accessibili alla GitHub App. */
export function useRepositories(filters: RepositoryFilters = {}) {
  return useQuery({
    queryKey: ['repositories', filters],
    queryFn: () =>
      unwrap<Repository[]>(
        api.get('/repositories', {
          params: {
            search: filters.search || undefined,
            followed: filters.followed === undefined ? undefined : Number(filters.followed),
            group_id: filters.groupId,
          },
        }),
      ),
  })
}

/** Segui/non seguire un repository, cambiarne gli insiemi (del suo progetto) o spostarlo in un altro progetto con un ruolo. */
export function useUpdateRepository() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; is_followed?: boolean; group_ids?: number[]; project_id?: number; own_project?: boolean; role_id?: number }) =>
      unwrap<Repository>(api.patch(`/repositories/${id}`, body)),
    onSuccess: (_data, body) => {
      void qc.invalidateQueries({ queryKey: ['repositories'] })
      void qc.invalidateQueries({ queryKey: ['groups'] })
      void qc.invalidateQueries({ queryKey: meKey })
      // Ruolo, insiemi e "segui" cambiano i progetti: elenco in Impostazioni, Panoramica e dettaglio.
      void qc.invalidateQueries({ queryKey: ['managed-projects'] })
      void qc.invalidateQueries({ queryKey: ['overview'] })
      void qc.invalidateQueries({ queryKey: ['project'] })
      // Spostare un repository cambia progetti, board e Panoramica.
      if (body.project_id !== undefined || body.own_project !== undefined) void qc.invalidateQueries()
    },
  })
}

/** Salva in blocco le scelte del primo avvio. */
export function useSaveSelection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (items: { id: number; is_followed: boolean; group_ids: number[] }[]) =>
      unwrap<{ followed_repositories_count: number }>(api.put('/repositories/selection', { items })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['repositories'] })
      void qc.invalidateQueries({ queryKey: ['groups'] })
      void qc.invalidateQueries({ queryKey: ['managed-projects'] })
      void qc.invalidateQueries({ queryKey: meKey })
    },
  })
}
