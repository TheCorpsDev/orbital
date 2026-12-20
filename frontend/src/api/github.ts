import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import { meKey } from './auth'
import type { GitHubAppStatus, Installation } from '@/types/api'

export const githubAppKey = ['github-app'] as const

/** Stato della GitHub App: configurazione, link di installazione e installazioni. */
export function useGitHubApp() {
  return useQuery({
    queryKey: githubAppKey,
    queryFn: () => unwrap<GitHubAppStatus>(api.get('/github/app')),
  })
}

/** Collega l'installazione appena fatta su GitHub (Setup URL → ?installation_id=…). */
export function useConnectInstallation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (installationId: number) =>
      unwrap<Installation>(api.post('/github/installations', { installation_id: installationId })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: githubAppKey })
      void qc.invalidateQueries({ queryKey: ['repositories'] })
      void qc.invalidateQueries({ queryKey: ['managed-projects'] })
      void qc.invalidateQueries({ queryKey: meKey })
    },
  })
}

/** Risincronizza i repository di tutte le installazioni. */
export function useSyncInstallations() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: number[]) => {
      for (const id of ids) await api.post(`/github/installations/${id}/sync`)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: githubAppKey })
      void qc.invalidateQueries({ queryKey: ['repositories'] })
      void qc.invalidateQueries({ queryKey: ['managed-projects'] })
    },
  })
}
