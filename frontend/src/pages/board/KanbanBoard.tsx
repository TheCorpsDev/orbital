import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { acceptsColumn, useBoards } from '@/api/boards'
import { errorMessage } from '@/api/client'
import { BOARD_PAGE, useBoardTasks, useMoveTask, type BoardQuery } from '@/api/tasks'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { Icon } from '@/components/ui/Icon'
import { Skeleton } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import { useTaskDialog } from '@/stores/taskDialog'
import type { Task } from '@/types/api'
import { TaskCard } from './TaskCard'
import { useBoardDrag, type DropTarget } from './useBoardDrag'

interface KanbanBoardProps {
  /** Board di un progetto; assente per quella generale. */
  projectId?: number
  /** Board di un'area. */
  areaId?: number
  /** Filtri a scelta multipla (tag, priorità, tipo, stato, ricerca…). */
  filters?: Omit<BoardQuery, 'projectId' | 'areaId'>
  /** Altezza fissa delle colonne: non si allungano, scorrono al loro interno. */
  height: number
}

/** Colore del pallino di una colonna: quello scelto o quello del suo significato. */
const CAT_DOT = { todo: 'd-info', in_progress: 'd-warn', review: 'd-acc', done: 'd-ok', released: 'd-violet' } as const

/**
 * Kanban con colonne ad altezza fissa che si dividono la larghezza: le schede tengono la loro forma
 * e, se sono troppe, scorre solo la colonna. Il server manda 20 task per colonna con il totale;
 * «Mostra altri» ne carica altri 20. Le schede si trascinano tra le colonne; vicino ai bordi la
 * colonna e la board scorrono da sole.
 */
export function KanbanBoard({ projectId, areaId, filters, height }: KanbanBoardProps) {
  const { t } = useTranslation()
  const [limits, setLimits] = useState<Record<number, number>>({})
  const board = useBoardTasks({ ...filters, projectId, areaId }, limits)
  const move = useMoveTask()
  const boards = useBoards()
  const openTask = useTaskDialog((s) => s.openTask)
  const openNew = useTaskDialog((s) => s.openNew)
  const container = useRef<HTMLDivElement>(null)
  const columns = board.data

  const onDrop = useCallback(
    (task: Task, to: DropTarget) => {
      const target = columns?.find((c) => c.id === to.columnId)
      if (!target) return
      // L'indice è calcolato senza la scheda trascinata: se coincide con la sua posizione non cambia nulla.
      const from = target.tasks.findIndex((x) => x.id === task.id)
      if (from === to.index) return
      // La board del task non ha quella colonna (es. un'area senza «In corso»): il server lo rifiuterebbe.
      if (!acceptsColumn(boards.data, task, target)) {
        toast.error(t('board.noMatchingColumn', { column: target.name }))
        return
      }
      // Il server riceve i vicini, non solo l'indice: la colonna mostrata può essere filtrata, a pagine o
      // unire più board. In «Da fare» contano solo i vicini della stessa priorità, che ordina prima.
      const others = target.tasks.filter((x) => x.id !== task.id)
      const peer = (x: Task) => target.category !== 'todo' || x.priority === task.priority
      move.mutate(
        {
          id: task.id,
          columnId: to.columnId,
          status: target.category,
          position: to.index,
          beforeId: others.slice(to.index).find(peer)?.id,
          afterId: others.slice(0, to.index).reverse().find(peer)?.id,
        },
        {
          onSuccess: () => toast.success(t('board.moved')),
          // La scheda torna al suo posto: senza un messaggio sembrerebbe uno spostamento ignorato.
          onError: (e) => toast.error(errorMessage(e, t('board.moveFailed'))),
        },
      )
    },
    [boards.data, columns, move, t],
  )
  const { drag, target, onPointerDown, consumeClick } = useBoardDrag(onDrop, container)
  const overlay = useOverlayContainer()

  if (!columns) {
    return (
      <div className="kanban">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} style={{ height }}>
            <Skeleton className="h-full rounded-2xl" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div ref={container} className="boardroot">
      <div data-board-scroll className="kanban kfit" style={{ height }}>
        {columns.map((col) => {
          // La scheda trascinata esce dalla colonna: al suo posto c'è lo spazio di arrivo.
          const cards = col.tasks.filter((x) => x.id !== drag?.task.id)
          const draggingHere = drag !== null && columns.some((c) => c.tasks.some((x) => x.id === drag.task.id))
          const gapAt = draggingHere && target?.columnId === col.id ? target.index : -1
          const gap = <div key="gap" aria-hidden="true" className="kgap" style={{ height: drag?.height }} />
          const remaining = col.total - col.tasks.length

          return (
            <div key={col.id} data-column={col.id} className={cn('kcol', gapAt >= 0 && 'kdrop')} style={{ height }}>
              <div className="row" style={{ padding: '4px 6px 2px' }}>
                <span className={cn('dot', col.color ? `d-${col.color}` : CAT_DOT[col.category])} />
                <span className="b ellipsis">{col.name}</span>
                <span className="muted mono sm">{col.total}</span>
                <span className="grow" />
                <button
                  type="button"
                  className="ibtn q"
                  style={{ width: 30, height: 30 }}
                  aria-label={t('board.addIn', { column: col.name })}
                  onClick={() => openNew({ status: col.category, board_column_id: col.id, project_id: projectId, area_id: areaId })}
                >
                  <Icon name="plus" size="s" />
                </button>
              </div>
              <div data-column-scroll className="kbody">
                {cards.flatMap((task, index) => [
                  ...(index === gapAt ? [gap] : []),
                  <div key={task.id} data-card className="shrink-0">
                    <TaskCard
                      task={task}
                      onPointerDown={onPointerDown(task)}
                      onOpen={() => {
                        if (!consumeClick()) openTask(task.id)
                      }}
                    />
                  </div>,
                ])}
                {gapAt >= cards.length && gap}
                {remaining > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-q btn-w"
                    onClick={() => setLimits((l) => ({ ...l, [col.id]: (l[col.id] ?? BOARD_PAGE) + BOARD_PAGE }))}
                    disabled={board.isFetching}
                  >
                    {t('board.showMore', { count: Math.min(remaining, BOARD_PAGE), total: remaining })}
                  </button>
                )}
                {col.total === 0 && !drag ? (
                  <div className="muted sm kempty" style={{ textAlign: 'center', padding: '18px 0' }}>{t('board.emptyColumn')}</div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      {drag &&
        createPortal(
          // Fuori dalla board, dentro .app: un antenato con transform o filtro sposterebbe il "fixed".
          // Senza transizioni: la regola globale di .app le applica a ogni transform e la scheda resterebbe indietro.
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              zIndex: 90,
              pointerEvents: 'none',
              width: drag.width,
              transition: 'none',
              willChange: 'transform',
              transform: `translate(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px) rotate(2deg)`,
            }}
          >
            <TaskCard task={drag.task} floating />
          </div>,
          overlay ?? document.body,
        )}
    </div>
  )
}
