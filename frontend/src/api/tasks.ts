import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import { keepPreviousData } from '@tanstack/react-query'
import { TASK_PRIORITIES, type BoardColumnTasks, type ProjectDetail, type Task, type TaskPriority, type TaskStatus, type TaskType } from '@/types/api'

export interface TaskFilters {
  projectId?: number
  areaId?: number
  groupId?: number
  priority?: TaskPriority
  search?: string
  /** Quanti task al massimo (una pagina). */
  limit?: number
}

/** Task della board. */
export function useTasks(filters: TaskFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ['tasks', filters],
    enabled,
    queryFn: () =>
      unwrap<Task[]>(
        api.get('/tasks', {
          params: {
            project_id: filters.projectId,
            area_id: filters.areaId,
            group_id: filters.groupId,
            priority: filters.priority,
            search: filters.search || undefined,
            limit: filters.limit,
          },
        }),
      ),
  })
}

/** Task per colonna caricati ogni volta (prima pagina e "Mostra altri"). */
export const BOARD_PAGE = 20

/** Filtri della Kanban: gli elenchi vuoti non filtrano. */
export interface BoardQuery {
  /** Board di un solo progetto o di una sola area (corsie). */
  projectId?: number
  areaId?: number
  projectIds?: number[]
  areaIds?: number[]
  tagIds?: number[]
  priorities?: TaskPriority[]
  types?: TaskType[]
  statuses?: TaskStatus[]
  search?: string
}

/** Un elenco come parametro di richiesta: assente se vuoto. */
const list = <T,>(values: T[] | undefined) => (values && values.length ? values : undefined)

/** Kanban: colonne con totale e pagina di task; `limits` allunga singole colonne. */
export function useBoardTasks(filters: BoardQuery, limits: Record<number, number>) {
  return useQuery({
    queryKey: ['tasks', 'board', filters, limits],
    placeholderData: keepPreviousData,
    queryFn: () =>
      unwrap<BoardColumnTasks[]>(
        api.get('/tasks/board', {
          params: {
            project_id: filters.projectId,
            area_id: filters.areaId,
            project_ids: list(filters.projectIds),
            area_ids: list(filters.areaIds),
            group_ids: list(filters.tagIds),
            priorities: list(filters.priorities),
            types: list(filters.types),
            statuses: list(filters.statuses),
            search: filters.search || undefined,
            per_column: BOARD_PAGE,
            limits,
          },
        }),
      ),
  })
}

/** Il task com'è già nelle liste in cache (board, elenchi, progetto), dalla più recente. */
function cachedTask(qc: QueryClient, id: number): Task | undefined {
  const lists = ['tasks', 'project']
    .flatMap((key) => qc.getQueryCache().findAll({ queryKey: [key] }))
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
  for (const query of lists) {
    const data = query.state.data as Task[] | BoardColumnTasks[] | ProjectDetail | undefined
    const rows = Array.isArray(data) ? data.flatMap((row) => ('tasks' in row ? row.tasks : [row])) : (data?.tasks ?? [])
    // Senza PR e issue non va bene: salvando il modulo il collegamento andrebbe perso.
    const task = rows.find((row) => row.id === id && row.pull_request !== undefined && row.issue !== undefined)
    if (task) return task
  }
}

/**
 * Dettaglio task. Mentre arriva dal server restituisce quello delle liste (`isPlaceholderData`), senza
 * checklist, allegati, attività e copie del gruppo: la finestra si apre subito.
 */
export function useTask(id: number | null) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: ['task', id],
    enabled: id !== null,
    queryFn: () => unwrap<Task>(api.get(`/tasks/${id}`)),
    placeholderData: () => (id === null ? undefined : cachedTask(qc, id)),
  })
}

export interface TaskInput {
  /** Progetto; assente per un task di un'area o per più progetti. */
  project_id?: number | null
  area_id?: number | null
  /** Più progetti: una copia per progetto, unite in un gruppo. */
  project_ids?: number[]
  /** Modifica: applica titolo, descrizione e priorità anche alle altre copie del gruppo. */
  apply_to_group?: boolean
  title: string
  description?: string | null
  status?: TaskStatus
  board_column_id?: number | null
  priority?: TaskPriority
  type?: TaskType
  pull_request_id?: number | null
  issue_id?: number | null
  checklist?: string[]
}

function useRefresh() {
  const qc = useQueryClient()
  return () => {
    for (const key of ['tasks', 'task', 'overview', 'project', 'issues', 'pull-requests']) void qc.invalidateQueries({ queryKey: [key] })
  }
}

export function useCreateTask() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (input: TaskInput) => unwrap<Task>(api.post('/tasks', input)), onSuccess: refresh })
}

export function useUpdateTask(id: number) {
  const qc = useQueryClient()
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (changes: Partial<TaskInput>) => unwrap<Task>(api.patch(`/tasks/${id}`, changes)),
    onSuccess: (task) => {
      qc.setQueryData(['task', id], task)
      refresh()
    },
  })
}

/** Cambia lo stato di un task qualsiasi: il backend lo sposta nella colonna giusta della sua board. */
export function useSetTaskStatus() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) => unwrap<Task>(api.patch(`/tasks/${id}`, { status })),
    onSuccess: refresh,
  })
}

export function useDeleteTask() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (id: number) => api.delete(`/tasks/${id}`), onSuccess: refresh })
}

/** Spostamento Kanban con aggiornamento immediato della cache. */
export function useMoveTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columnId, position, beforeId, afterId }: { id: number; columnId: number; status: TaskStatus; position: number; beforeId?: number; afterId?: number }) =>
      api.post(`/tasks/${id}/move`, { board_column_id: columnId, position, before_id: beforeId, after_id: afterId }),
    onMutate: async ({ id, columnId, status, position }) => {
      // Un ricaricamento già partito arriverebbe dopo e rimetterebbe la scheda nella colonna di prima.
      await qc.cancelQueries({ queryKey: ['tasks'] })
      const snapshots = qc.getQueriesData<Task[] | BoardColumnTasks[]>({ queryKey: ['tasks'] })
      for (const [key, data] of snapshots) {
        if (!data) continue
        if (key[1] === 'board') {
          const columns = data as BoardColumnTasks[]
          const moving = columns.flatMap((c) => c.tasks).find((t) => t.id === id)
          if (!moving || !columns.some((c) => c.id === columnId)) continue
          qc.setQueryData(
            key,
            columns.map((c) => {
              const had = c.tasks.some((t) => t.id === id)
              const tasks = c.tasks.filter((t) => t.id !== id)
              if (c.id === columnId) tasks.splice(position, 0, { ...moving, status, board_column_id: columnId })
              // Come sul server: Da fare resta ordinata per priorità, dalla più alta (ordinamento stabile).
              if (c.id === columnId && c.category === 'todo') {
                tasks.sort((a, b) => TASK_PRIORITIES.indexOf(b.priority) - TASK_PRIORITIES.indexOf(a.priority))
              }
              return { ...c, tasks, total: c.total - (had ? 1 : 0) + (c.id === columnId ? 1 : 0) }
            }),
          )
          continue
        }
        const tasks = data as Task[]
        const moving = tasks.find((t) => t.id === id)
        if (!moving) continue
        const others = tasks.filter((t) => t.id !== id)
        const placed = { ...moving, status, board_column_id: columnId }
        const column = others.filter((t) => t.board_column_id === columnId).sort((a, b) => a.position - b.position)
        column.splice(position, 0, placed)
        const order = new Map(column.map((t, i) => [t.id, i]))
        const updated = [...others, placed].map((t) =>
          order.has(t.id) ? { ...t, position: order.get(t.id)! } : t,
        )
        qc.setQueryData(key, updated)
      }
      return { snapshots }
    },
    onError: (_e, _v, ctx) => ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

/** Checklist: aggiunta, spunta/rinomina, eliminazione. */
/** Allegati di un task: caricamento (multipart) ed eliminazione. */
export function useAttachments() {
  const qc = useQueryClient()
  const set = (task: Task) => {
    qc.setQueryData(['task', task.id], task)
    void qc.invalidateQueries({ queryKey: ['tasks'] })
  }
  return {
    upload: useMutation({
      mutationFn: ({ taskId, file }: { taskId: number; file: File }) => {
        const body = new FormData()
        body.append('file', file)
        return unwrap<Task>(api.post(`/tasks/${taskId}/attachments`, body))
      },
      onSuccess: set,
    }),
    remove: useMutation({
      mutationFn: ({ taskId, id }: { taskId: number; id: number }) => unwrap<Task>(api.delete(`/tasks/${taskId}/attachments/${id}`)),
      onSuccess: set,
    }),
  }
}

export function useChecklist(taskId: number) {
  const qc = useQueryClient()
  const set = (task: Task) => {
    qc.setQueryData(['task', taskId], task)
    void qc.invalidateQueries({ queryKey: ['tasks'] })
  }
  return {
    add: useMutation({ mutationFn: (text: string) => unwrap<Task>(api.post(`/tasks/${taskId}/checklist`, { text })), onSuccess: set }),
    update: useMutation({
      mutationFn: ({ id, ...body }: { id: number; done?: boolean; text?: string }) =>
        unwrap<Task>(api.patch(`/tasks/${taskId}/checklist/${id}`, body)),
      onSuccess: set,
    }),
    remove: useMutation({ mutationFn: (id: number) => unwrap<Task>(api.delete(`/tasks/${taskId}/checklist/${id}`)), onSuccess: set }),
    reorder: useMutation({ mutationFn: (ids: number[]) => unwrap<Task>(api.put(`/tasks/${taskId}/checklist/order`, { item_ids: ids })), onSuccess: set }),
  }
}
