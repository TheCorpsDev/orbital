import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBoardTasks, useMoveTask, type BoardQuery } from '@/api/tasks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { EmptyState, Skeleton } from '@/components/ui/States'
import { useBoardFilters } from '@/stores/boardFilters'
import { useTaskDialog } from '@/stores/taskDialog'
import type { Task, TaskStatus } from '@/types/api'
import { Menu } from '@/components/ui/Menu'
import { cn } from '@/lib/utils'
import { BoardFilterBar } from '@/components/board/BoardFilterBar'
import { TaskCard } from './TaskCard'

const CATS: TaskStatus[] = ['todo', 'in_progress', 'review', 'done', 'released']

/**
 * Board sul telefono: filtri a una riga, schede per categoria (Da fare, In corso, In revisione,
 * Fatto, Rilasciato) e l'elenco dei task di quella categoria; il menu «⋯» sposta un task in un'altra colonna.
 */
export function PhoneBoard({ filters, projectId, areaId, ownerPrefill }: { filters: Omit<BoardQuery, 'projectId' | 'areaId'>; projectId?: number; areaId?: number; ownerPrefill: { project_id?: number; area_id?: number } }) {
  const { t } = useTranslation()
  const [cat, setCat] = useState<TaskStatus>('todo')
  const board = useBoardTasks({ ...filters, projectId, areaId }, {})
  const move = useMoveTask()
  const openTask = useTaskDialog((s) => s.openTask)
  const openNew = useTaskDialog((s) => s.openNew)
  const stored = useBoardFilters()
  const columns = board.data ?? []
  const byCat = (c: TaskStatus) => columns.filter((col) => col.category === c).flatMap((col) => col.tasks.map((task) => ({ task, col })))
  const list = byCat(cat)

  const moveTo = (task: Task, columnId: number, status: TaskStatus, name: string) =>
    move.mutate(
      { id: task.id, columnId, status, position: 0 },
      {
        onSuccess: () => toast.success(t('board.movedTo', { column: name })),
        // Il server può rifiutare (es. la board del task non ha quella colonna): senza messaggio sembrerebbe ignorato.
        onError: (e) => toast.error(errorMessage(e, t('board.moveFailed'))),
      },
    )

  return (
    <>
      <div className="hscroll">
        <div className="seg">
          {CATS.map((c) => (
            <button key={c} type="button" className={cn(cat === c && 'on')} onClick={() => { setCat(c); stored.set({ statuses: [] }) }}>
              {t(`statusLabel.${c}`)} <span className="mono muted">{byCat(c).length}</span>
            </button>
          ))}
        </div>
      </div>
      <BoardFilterBar phone />
      {board.isPending ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="board"
            title={t('board.phoneEmpty', { cat: t(`statusLabel.${cat}`) })}
            action={
              <Button variant="primary" onClick={() => openNew({ ...ownerPrefill, status: cat })}>
                <Icon name="plus" size="s" />
                {t('board.newTask')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {(stored.lanes ? [...new Set(list.map(({ task }) => task.project?.name ?? task.area?.name ?? ''))] : [null]).map((lane) => (
            <div key={lane ?? 'all'} className="col" style={{ gap: 10 }}>
              {lane !== null ? (
                <div className="row" style={{ padding: '4px 4px 0' }}>
                  <span className="b grow">{lane}</span>
                  <span className="muted sm">{list.filter(({ task }) => (task.project?.name ?? task.area?.name ?? '') === lane).length}</span>
                </div>
              ) : null}
              <div className="col stagger" style={{ gap: 10 }}>
                {list
                  .filter(({ task }) => lane === null || (task.project?.name ?? task.area?.name ?? '') === lane)
                  .map(({ task }) => (
                    <div key={task.id} className="row" style={{ alignItems: 'stretch', gap: 6 }}>
                      <div className="grow" style={{ minWidth: 0 }}>
                        <TaskCard task={task} onOpen={() => openTask(task.id)} />
                      </div>
                      <Menu
                        align="end"
                        width={220}
                        items={[
                          { header: t('board.moveTo') },
                          ...columns.map((col) => ({ label: col.name, dot: col.color ? `d-${col.color}` : undefined, on: col.tasks.some((x) => x.id === task.id), onSelect: () => moveTo(task, col.id, col.category, col.name) })),
                        ]}
                      >
                        <button type="button" className="ibtn q" aria-label={t('board.moveTo')}>
                          <Icon name="more" size="s" />
                        </button>
                      </Menu>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </>
      )}
    </>
  )
}
