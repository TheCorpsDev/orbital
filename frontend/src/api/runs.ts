import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { RunDetail, StepLog, WorkflowHealth, WorkflowRun } from '@/types/api'

export interface RunFilters {
  repositoryId?: number
  projectId?: number
  groupId?: number
  outcome?: 'ok' | 'fail' | 'run'
  workflow?: string
  branch?: string
  event?: string
  /** Solo l'ultima esecuzione conclusa di ogni workflow sul branch principale (con outcome «fail»: i workflow ancora rotti). */
  latest?: boolean
  limit?: number
}

/** Opzioni della lista delle esecuzioni (le stesse servono per caricarle in anticipo). */
export function runsOptions(filters: RunFilters = {}) {
  return queryOptions({
    queryKey: ['runs', filters],
    queryFn: () =>
      unwrap<WorkflowRun[]>(
        api.get('/runs', {
          params: {
            repository_id: filters.repositoryId,
            project_id: filters.projectId,
            group_id: filters.groupId,
            outcome: filters.outcome,
            workflow: filters.workflow,
            branch: filters.branch,
            event: filters.event,
            latest: filters.latest ? 1 : undefined,
            limit: filters.limit ?? 100,
          },
        }),
      ),
    refetchInterval: 30_000,
  })
}

/** Esecuzioni recenti. */
export function useRuns(filters: RunFilters = {}) {
  return useQuery(runsOptions(filters))
}

/** Salute dei workflow. */
export function useWorkflowHealth(groupId?: number) {
  return useQuery({
    queryKey: ['runs', 'health', groupId],
    queryFn: () => unwrap<WorkflowHealth[]>(api.get('/runs/health', { params: { group_id: groupId } })),
  })
}

/** Dettaglio esecuzione. */
export function useRun(id: number) {
  return useQuery({
    queryKey: ['run', id],
    // 0 = nessuna esecuzione aperta: la barra strumenti lo passa in tutte le altre pagine.
    enabled: id !== 0,
    queryFn: () => unwrap<RunDetail>(api.get(`/runs/${id}`)),
    refetchInterval: (query) => (query.state.data && query.state.data.outcome === 'run' ? 10_000 : false),
  })
}

/** Log di un job diviso per step; mentre il job gira si ricarica, GitHub lo pubblica a job concluso. */
export function useJobLog(runId: number, jobId: number | null, running = false) {
  return useQuery({
    // Lo stato fa parte della chiave: a job concluso parte subito la richiesta del log definitivo.
    queryKey: ['run', runId, 'log', jobId, running],
    enabled: jobId !== null,
    queryFn: () => unwrap<StepLog[]>(api.get(`/runs/${runId}/jobs/${jobId}/log`)),
    staleTime: running ? 0 : 5 * 60_000,
    refetchInterval: running ? 10_000 : false,
  })
}

function useRefresh() {
  const qc = useQueryClient()
  return () => {
    for (const key of ['runs', 'run', 'overview', 'project']) void qc.invalidateQueries({ queryKey: [key] })
  }
}

export function useRerun() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (input: { ids: number[]; failed_only?: boolean }) => unwrap<{ count: number }>(api.post('/runs/rerun', input)),
    onSuccess: refresh,
  })
}

export function useCancelRun() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (id: number) => api.post(`/runs/${id}/cancel`), onSuccess: refresh })
}
