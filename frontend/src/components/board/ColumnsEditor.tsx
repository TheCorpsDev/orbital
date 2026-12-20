import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBoardActions } from '@/api/boards'
import { ColumnBadge } from '@/components/tasks/ColumnDot'
import { pillStyle, STATUS_COLOR } from '@/components/tasks/taskStyles'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SelectMenu } from '@/components/ui/SelectMenu'
import { useSortableGrid } from '@/hooks/useSortableGrid'
import { cn } from '@/lib/utils'
import { GROUP_COLORS, TASK_STATUSES, type BoardColumn, type TaskStatus } from '@/types/api'

interface Scope {
  projectId: number | null
  areaId: number | null
}

/** Ispettore della colonna scelta: nome, significato, colore, posizione ed eliminazione. */
function Inspector({ column, index, columns, locked, scope }: { column: BoardColumn; index: number; columns: BoardColumn[]; locked: boolean; scope: Scope }) {
  const { t } = useTranslation()
  const actions = useBoardActions()
  const [name, setName] = useState(column.name)
  const [confirming, setConfirming] = useState(false)
  const others = columns.filter((c) => c.id !== column.id)
  const [moveTo, setMoveTo] = useState<number | null>(others.find((c) => c.category === column.category)?.id ?? others[0]?.id ?? null)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const canDelete = !locked && columns.length > 1

  const saveName = () => {
    const next = name.trim()
    if (!next) return setName(column.name)
    if (next !== column.name) actions.updateColumn.mutate({ id: column.id, name: next }, { onError })
  }
  const move = (delta: number) => {
    const ids = columns.map((c) => c.id)
    const [id] = ids.splice(index, 1)
    ids.splice(index + delta, 0, id)
    actions.reorder.mutate({ project_id: scope.projectId, area_id: scope.areaId, column_ids: ids }, { onError })
  }
  const arrow = 'flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-line bg-transparent text-text2 disabled:cursor-default disabled:opacity-40'

  return (
    <div className="flex flex-col gap-4 border-t border-line bg-inset px-5 py-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[15px]"><ColumnBadge name={column.name} color={column.color} category={column.category} className="px-3.5 py-1 text-[15px]" /></span>
        <span className="text-[13px] text-muted">{t('boardSettings.inspect', { tasks: t('boardSettings.tasks', { count: column.tasks_count }), pos: index + 1, total: columns.length })}</span>
        <span className="flex-1" />
        <button type="button" className={arrow} disabled={locked || index === 0} aria-label={t('boardSettings.moveLeft')} onClick={() => move(-1)}>
          <Icon name="indietro" size={14} />
        </button>
        <button type="button" className={arrow} disabled={locked || index === columns.length - 1} aria-label={t('boardSettings.moveRight')} onClick={() => move(1)}>
          <Icon name="avanti" size={14} />
        </button>
      </div>

      <label className="flex max-w-[420px] flex-col gap-1.5 text-[13px] font-bold text-text2">
        {t('boardSettings.colName')}
        <input
          value={name}
          readOnly={locked}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="h-[42px] rounded-[10px] border border-strong bg-surface px-3.5 text-sm font-bold text-text"
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-text2">
          {t('boardSettings.colCategory')} <span className="font-medium text-muted">· {t('boardSettings.categoryShort')}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {TASK_STATUSES.map((s: TaskStatus) => (
            <button
              key={s}
              type="button"
              disabled={locked}
              aria-pressed={column.category === s}
              onClick={() => actions.updateColumn.mutate({ id: column.id, category: s }, { onError })}
              className={cn(
                'h-8 cursor-pointer rounded-full border px-3.5 text-[13px] font-bold disabled:cursor-default',
                column.category === s ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-transparent text-text2',
              )}
            >
              {t(`statusLabel.${s}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-bold text-text2">{t('boardSettings.color')}</span>
        <div className="flex flex-wrap items-center gap-2">
          {GROUP_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={locked}
              aria-label={t('colors.label', { name: t(`colors.${c}`) })}
              aria-pressed={column.color === c}
              onClick={() => actions.updateColumn.mutate({ id: column.id, color: c }, { onError })}
              className="size-[26px] cursor-pointer rounded-full border-0 p-0 disabled:cursor-default"
              style={{ background: `var(--g-${c})`, boxShadow: column.color === c ? '0 0 0 2px var(--inset), 0 0 0 4px var(--text)' : 'none' }}
            />
          ))}
          <button
            type="button"
            disabled={locked}
            aria-pressed={column.color === null}
            onClick={() => actions.updateColumn.mutate({ id: column.id, color: null }, { onError })}
            className={cn('ml-2 h-8 cursor-pointer rounded-full border px-3 text-[13px] font-bold disabled:cursor-default', column.color === null ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-transparent text-text2')}
          >
            {t('boardSettings.colorAutoShort')}
          </button>
        </div>
      </div>

      {!locked && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3.5">
          {confirming ? (
            <>
              <span className="min-w-[220px] flex-1 text-[13px] text-fail-fg">
                {column.tasks_count > 0 ? t('boardSettings.deleteWithTasks', { name: column.name, count: column.tasks_count }) : t('boardSettings.deleteEmpty', { name: column.name })}
              </span>
              {column.tasks_count > 0 && (
                <SelectMenu<number>
                  value={moveTo}
                  label={t('boardSettings.moveTo')}
                  onChange={setMoveTo}
                  className="h-9 w-48 rounded-[10px] border-line font-semibold"
                  options={others.map((c) => ({ value: c.id, label: c.name }))}
                />
              )}
              <Button size="sm" onClick={() => setConfirming(false)}>{t('common.cancel')}</Button>
              <Button
                size="sm"
                variant="danger"
                disabled={actions.deleteColumn.isPending || (column.tasks_count > 0 && moveTo === null)}
                onClick={() => actions.deleteColumn.mutate({ id: column.id, moveTo: moveTo ?? others[0]?.id ?? 0 }, { onError })}
              >
                {column.tasks_count > 0 ? t('boardSettings.deleteAndMove') : t('boardSettings.deleteConfirm')}
              </Button>
            </>
          ) : (
            <>
              <span className="min-w-[220px] flex-1 text-[13px] text-muted">{canDelete ? t('boardSettings.deleteNote') : t('boardSettings.lastColumn')}</span>
              <Button size="sm" variant="dangerSoft" disabled={!canDelete} onClick={() => setConfirming(true)}>
                {t('boardSettings.deleteColumn')}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Form di una nuova colonna, al posto dell'ispettore. */
function NewColumn({ scope, onDone }: { scope: Scope; onDone: () => void }) {
  const { t } = useTranslation()
  const actions = useBoardActions()
  const [name, setName] = useState('')
  const [category, setCategory] = useState<TaskStatus>('review')
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const add = () => {
    if (!name.trim()) return
    actions.createColumn.mutate({ project_id: scope.projectId, area_id: scope.areaId, name: name.trim(), category }, { onSuccess: onDone, onError })
  }

  return (
    <div className="flex flex-col gap-4 border-t border-line bg-inset px-5 py-[18px]">
      <span className="text-[15px] font-extrabold">{t('boardSettings.newColumn')}</span>
      <label className="flex max-w-[420px] flex-col gap-1.5 text-[13px] font-bold text-text2">
        {t('boardSettings.colName')}
        <input
          autoFocus
          value={name}
          maxLength={60}
          placeholder={t('boardSettings.newPlaceholder')}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          className="h-[42px] rounded-[10px] border-2 border-accent bg-surface px-3.5 text-sm font-bold text-text"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {TASK_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={category === s}
            onClick={() => setCategory(s)}
            className={cn('h-8 cursor-pointer rounded-full border px-3.5 text-[13px] font-bold', category === s ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-transparent text-text2')}
          >
            {t(`statusLabel.${s}`)}
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onDone}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={add} disabled={!name.trim() || actions.createColumn.isPending}>{t('boardSettings.add')}</Button>
      </div>
    </div>
  )
}

/**
 * Editor delle colonne di una board: in alto la board in miniatura (le colonne si trascinano per riordinarle),
 * sotto l'ispettore della colonna scelta. Con `locked` (colonne ereditate) tutto è in sola lettura.
 */
export function ColumnsEditor({ columns, locked, scope, onReset }: { columns: BoardColumn[]; locked: boolean; scope: Scope; onReset?: () => void }) {
  const { t } = useTranslation()
  const actions = useBoardActions()
  const [selected, setSelected] = useState<number | null>(columns[0]?.id ?? null)
  const [adding, setAdding] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const grid = useSortableGrid(columns, (ids) => actions.reorder.mutate({ project_id: scope.projectId, area_id: scope.areaId, column_ids: ids }, { onError }), !locked)
  const index = Math.max(0, grid.ordered.findIndex((c) => c.id === selected))
  const current = grid.ordered[index]

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-4 pb-1.5">
        <h2 className="m-0 flex-1 text-base font-extrabold">{t('boardSettings.columns')}</h2>
        {locked && <span className="text-[13px] text-muted">{t('boardSettings.lockedHint')}</span>}
        {onReset && !locked && <Button size="sm" onClick={onReset}>{t('boardSettings.reset')}</Button>}
      </div>
      <p className="m-0 px-5 pb-3.5 text-[13px] text-muted">{locked ? t('boardSettings.stripHintLocked') : t('boardSettings.stripHint')}</p>

      <div className="scroll-subtle scroll-chain flex gap-2.5 overflow-x-auto px-5 pb-[18px]">
        {grid.ordered.map((c, i) => (
          <button
            key={c.id}
            type="button"
            {...grid.itemProps(c.id, i, false)}
            aria-pressed={!adding && c.id === current?.id}
            onClick={() => { setSelected(c.id); setAdding(false) }}
            className={cn(
              'flex min-w-[130px] flex-1 flex-col items-start gap-2 rounded-[14px] bg-column p-2.5 text-text',
              !locked && 'cursor-grab touch-none active:cursor-grabbing',
              !adding && c.id === current?.id ? 'border-[1.5px] border-accent' : 'border border-line',
              grid.liftedId === c.id && 'shadow-modal',
            )}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="min-w-0 text-[13px] font-extrabold">
                <span className="inline-flex max-w-full items-center rounded-full px-2.5 py-0.5" style={pillStyle(c.color ?? STATUS_COLOR[c.category])}>
                  <span className="truncate">{c.name}</span>
                </span>
              </span>
              <span className="text-xs font-extrabold text-muted">{c.tasks_count}</span>
            </span>
            <span className="block h-[26px] w-full rounded-lg bg-inset" />
            <span className={cn('block h-[26px] w-[70%] rounded-lg bg-inset', c.tasks_count === 0 && 'opacity-0')} />
          </button>
        ))}
        {!locked && (
          <button
            type="button"
            aria-label={t('boardSettings.add')}
            onClick={() => setAdding(true)}
            className={cn('flex w-14 shrink-0 cursor-pointer items-center justify-center rounded-[14px] border-[1.5px] border-dashed bg-transparent text-accent-text', adding ? 'border-accent' : 'border-strong')}
          >
            <Icon name="aggiungi" size={22} />
          </button>
        )}
      </div>

      {adding && !locked ? (
        <NewColumn scope={scope} onDone={() => setAdding(false)} />
      ) : current ? (
        <Inspector key={current.id} column={current} index={index} columns={grid.ordered} locked={locked} scope={scope} />
      ) : null}
      <p className="m-0 border-t border-line px-5 py-3.5 text-xs leading-normal text-muted">{t('boardSettings.categoryNote')}</p>
    </section>
  )
}
