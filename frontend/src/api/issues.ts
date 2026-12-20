import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { Issue } from '@/types/api'

export interface IssueFilters {
  repositoryId?: number
  projectId?: number
  groupId?: number
  label?: string
  linked?: boolean
  search?: string
}

/** Issue aperte. */
export function useIssues(filters: IssueFilters = {}) {
  return useQuery({
    queryKey: ['issues', filters],
    queryFn: () =>
      unwrap<Issue[]>(
        api.get('/issues', {
          params: {
            repository_id: filters.repositoryId,
            project_id: filters.projectId,
            group_id: filters.groupId,
            label: filters.label,
            linked: filters.linked === undefined ? undefined : Number(filters.linked),
            search: filters.search || undefined,
            limit: 200,
          },
        }),
      ),
  })
}
