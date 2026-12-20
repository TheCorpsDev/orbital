import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { BoardColumn, Boards, GroupColor, Task, TaskStatus } from '@/types/api'

export const boardsKey = ['boards'] as const

/** Board generale e dei progetti. */
export function useBoards() {
  return useQuery({ queryKey: boardsKey, queryFn: () => unwrap<Boards>(api.get('/boards')) })
}

/** Colonne di una board: del progetto o dell'area se personalizzata, altrimenti generali. */
export function columnsFor(boards: Boards | undefined, projectId: number | null | undefined, areaId?: number | null): BoardColumn[] {
  if (!boards) return []
  if (areaId) return boards.areas.find((a) => a.area_id === areaId)?.columns ?? boards.general.columns
  const project = projectId ? boards.projects.find((p) => p.project_id === projectId) : undefined
  return project?.columns ?? boards.general.columns
}

/** Nome della board: dell'area, del progetto se impostato, altrimenti quello generale. */
export function boardName(boards: Boards | undefined, projectId: number | null | undefined, areaId?: number | null): string {
  if (areaId) return boards?.areas.find((a) => a.area_id === areaId)?.name ?? ''
  const project = projectId ? boards?.projects.find((p) => p.project_id === projectId) : undefined
  return project?.name || boards?.general.name || ''
}

/** Colonna con lo stesso significato (o la prima). */
export function columnByCategory(columns: BoardColumn[], category: TaskStatus): BoardColumn | undefined {
  return columns.find((c) => c.category === category) ?? columns[0]
}

/**
 * Un task può stare nella colonna scelta? Sì se è della sua board o se la sua board ha una colonna con lo
 * stesso significato (come sul server). Senza le board caricate decide il server.
 */
export function acceptsColumn(boards: Boards | undefined, task: Pick<Task, 'project' | 'area_id'>, target: Pick<BoardColumn, 'id' | 'category'>): boolean {
  if (!boards) return true
  const columns = columnsFor(boards, task.project?.id, task.area_id)
  return columns.some((c) => c.id === target.id || c.category === target.category)
}

/** Mutazione che restituisce tutte le board aggiornate e ricarica i task. */
function useBoardMutation<T>(fn: (input: T) => Promise<Boards>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      qc.setQueryData(boardsKey, data)
      void qc.invalidateQueries({ queryKey: ['tasks'] })
      void qc.invalidateQueries({ queryKey: ['task'] })
    },
  })
}

export function useBoardActions() {
  return {
    rename: useBoardMutation((input: { project_id: number | null; area_id?: number | null; name: string }) => unwrap<Boards>(api.patch('/boards/name', input))),
    createColumn: useBoardMutation((input: { project_id: number | null; area_id?: number | null; name: string; category: TaskStatus; color?: GroupColor | null }) =>
      unwrap<Boards>(api.post('/boards/columns', input)),
    ),
    updateColumn: useBoardMutation(({ id, ...body }: { id: number; name?: string; category?: TaskStatus; color?: GroupColor | null }) =>
      unwrap<Boards>(api.patch(`/boards/columns/${id}`, body)),
    ),
    deleteColumn: useBoardMutation(({ id, moveTo }: { id: number; moveTo: number }) =>
      unwrap<Boards>(api.delete(`/boards/columns/${id}`, { data: { move_to: moveTo } })),
    ),
    reorder: useBoardMutation((input: { project_id: number | null; area_id?: number | null; column_ids: number[] }) =>
      unwrap<Boards>(api.put('/boards/columns/order', input)),
    ),
    customize: useBoardMutation((projectId: number) => unwrap<Boards>(api.post(`/boards/projects/${projectId}/customize`))),
    reset: useBoardMutation((projectId: number) => unwrap<Boards>(api.delete(`/boards/projects/${projectId}/customize`))),
    createArea: useBoardMutation((input: { name: string; color?: GroupColor | null }) => unwrap<Boards>(api.post('/boards/areas', input))),
    updateArea: useBoardMutation(({ id, ...body }: { id: number; name?: string; color?: GroupColor | null }) => unwrap<Boards>(api.patch(`/boards/areas/${id}`, body))),
    deleteArea: useBoardMutation((id: number) => unwrap<Boards>(api.delete(`/boards/areas/${id}`))),
    customizeArea: useBoardMutation((id: number) => unwrap<Boards>(api.post(`/boards/areas/${id}/customize`))),
    resetArea: useBoardMutation((id: number) => unwrap<Boards>(api.delete(`/boards/areas/${id}/customize`))),
  }
}
