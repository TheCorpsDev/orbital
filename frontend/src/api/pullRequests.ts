import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { MergeMethod, PullRequest, PullRequestDetail } from '@/types/api'

export interface PullRequestFilters {
  repositoryId?: number
  projectId?: number
  groupId?: number
  dependabot?: boolean
  updateType?: string
  ciStatus?: string
  ecosystem?: string
  search?: string
}

/** Elenco delle PR aperte. */
export function usePullRequests(filters: PullRequestFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ['pull-requests', filters],
    enabled,
    queryFn: () =>
      unwrap<PullRequest[]>(
        api.get('/pull-requests', {
          params: {
            repository_id: filters.repositoryId,
            project_id: filters.projectId,
            group_id: filters.groupId,
            dependabot: filters.dependabot === undefined ? undefined : Number(filters.dependabot),
            update_type: filters.updateType,
            ci_status: filters.ciStatus,
            ecosystem: filters.ecosystem,
            search: filters.search || undefined,
            limit: 200,
          },
        }),
      ),
  })
}

/** Dettaglio PR. */
export function usePullRequest(id: number) {
  // 0 = nessuna PR aperta: la barra strumenti lo passa in tutte le altre pagine.
  return useQuery({ queryKey: ['pull-request', id], enabled: id !== 0, queryFn: () => unwrap<PullRequestDetail>(api.get(`/pull-requests/${id}`)) })
}

/** Invalida tutto ciò che dipende dalle PR. */
function useRefresh() {
  const qc = useQueryClient()
  return () => {
    for (const key of ['pull-requests', 'pull-request', 'overview', 'project', 'notifications']) {
      void qc.invalidateQueries({ queryKey: [key] })
    }
  }
}

export interface BulkResult {
  results: { id: number; merged: boolean; message: string | null }[]
  merged: number
  failed: number
}

export function useMergePullRequest() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; method?: MergeMethod; delete_branch?: boolean }) =>
      unwrap<PullRequest>(api.post(`/pull-requests/${id}/merge`, body)),
    onSuccess: refresh,
  })
}

export function useBulkMerge() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (input: { ids: number[]; delete_branch?: boolean }) => unwrap<BulkResult>(api.post('/pull-requests/merge', input)),
    onSuccess: refresh,
  })
}

export function useRebase() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (ids: number[]) => api.post('/pull-requests/rebase', { ids }), onSuccess: refresh })
}

export function useIgnoreVersion() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (ids: number[]) => api.post('/pull-requests/ignore', { ids }), onSuccess: refresh })
}

export function useAutoMerge() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) => api.post(`/pull-requests/${id}/auto-merge`, { enabled }),
    onSuccess: refresh,
  })
}

export function useClosePullRequest() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (id: number) => api.post(`/pull-requests/${id}/close`), onSuccess: refresh })
}

export function useCommentPullRequest(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => api.post(`/pull-requests/${id}/comments`, { body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pull-request', id] }),
  })
}
