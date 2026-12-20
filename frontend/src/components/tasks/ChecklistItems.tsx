import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useChecklist } from '@/api/tasks'
import { Icon } from '@/components/ui/Icon'
import { useSortableList } from '@/hooks/useSortableList'
import { cn } from '@/lib/utils'
import type { Task } from '@/types/api'

interface Item {
  id: number
  text: string
  done: boolean
}

/**
 * Voci della checklist: spunta, testo modificabile (clic sul testo), riordino con il trascinamento dalla maniglia
 * (o con le frecce su e giù) ed eliminazione. Funziona sia su un task esistente sia su uno ancora da creare.
 */
export function ChecklistItems({
  task,
  items,
  onChangeNew,
  onError,
}: {
  /** Task esistente; assente quando si sta creando. */
  task: Task | undefined
  items: Item[]
  /** Nuovo elenco di testi, solo per un task ancora da creare. */
  onChangeNew: (texts: string[]) => void
  onError: (error: unknown) => void
}) {
  const { t } = useTranslation()
  const checklist = useChecklist(task?.id ?? 0)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState('')

  const texts = (list: Item[]) => list.map((i) => i.text)
  const sortable = useSortableList(items, (ids) => {
    if (task) checklist.reorder.mutate(ids, { onError })
    else onChangeNew(ids.map((id) => items.find((i) => i.id === id)!.text))
  })

  const startEdit = (item: Item) => {
    setEditing(item.id)
    setDraft(item.text)
  }
  const commit = (item: Item) => {
    const text = draft.trim()
    setEditing(null)
    if (!text || text === item.text) return
    if (task) checklist.update.mutate({ id: item.id, text }, { onError })
    else onChangeNew(texts(items).map((x, i) => (-i - 1 === item.id ? text : x)))
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>, item: Item) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commit(item)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setEditing(null)
    }
  }

  return (
    <>
      {sortable.ordered.map((c, index) => (
        <div
          key={c.id}
          ref={sortable.register(c.id)}
          style={sortable.styleFor(index)}
          className={cn('group flex items-center gap-1.5 rounded-lg bg-surface', sortable.liftedId === c.id && 'shadow-modal')}
        >
          <button
            type="button"
            aria-label={t('task.dragItem', { text: c.text })}
            onPointerDown={sortable.handleDown(c.id)}
            onKeyDown={sortable.handleKey(index)}
            className="flex size-7 shrink-0 cursor-grab touch-none items-center justify-center border-0 bg-transparent p-0 text-muted opacity-50 group-hover:opacity-100 active:cursor-grabbing"
          >
            <Icon name="trascina" size={14} weight={3} />
          </button>
          <input
            type="checkbox"
            checked={c.done}
            disabled={!task}
            aria-label={c.text}
            onChange={() => checklist.update.mutate({ id: c.id, done: !c.done }, { onError })}
            className="size-[18px] shrink-0 accent-accent"
          />
          {editing === c.id ? (
            <input
              autoFocus
              value={draft}
              maxLength={255}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => commit(c)}
              onKeyDown={(e) => onKey(e, c)}
              aria-label={t('task.editItem')}
              className="h-9 min-w-0 flex-1 rounded-lg border border-strong bg-surface px-2 text-sm text-text"
            />
          ) : (
            <button
              type="button"
              onClick={() => startEdit(c)}
              title={t('task.editItem')}
              className={cn('min-h-9 min-w-0 flex-1 cursor-text border-0 bg-transparent px-2 text-left text-sm text-text', c.done && 'text-muted line-through')}
            >
              {c.text}
            </button>
          )}
          <button
            type="button"
            aria-label={t('task.removeItem', { text: c.text })}
            onClick={() => (task ? checklist.remove.mutate(c.id, { onError }) : onChangeNew(texts(items).filter((_, i) => -i - 1 !== c.id)))}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted opacity-60 hover:opacity-100"
          >
            <Icon name="chiudi" size={14} />
          </button>
        </div>
      ))}
    </>
  )
}
