import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import type { Group, GroupSummary } from '@/types/api'

/**
 * Tag di un progetto: pillole colorate con la X per toglierle e il bottone «Aggiungi tag»
 * che apre l'elenco dei tag ancora disponibili.
 */
export function TagPicker({
  selected,
  all,
  onChange,
  disabled,
}: {
  selected: GroupSummary[]
  all: Group[]
  /** Nuovo elenco di identificativi dei tag. */
  onChange: (ids: number[]) => void
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const container = useOverlayContainer()
  const ids = selected.map((g) => g.id)
  const available = all.filter((g) => !ids.includes(g.id))

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.map((tag) => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-bold"
          style={{ background: `var(--g-${tag.color}-bg)`, color: `var(--g-${tag.color}-fg)`, border: `1.5px solid var(--g-${tag.color})` }}
        >
          {tag.name}
          <button
            type="button"
            disabled={disabled}
            aria-label={t('tags.remove', { name: tag.name })}
            onClick={() => onChange(ids.filter((id) => id !== tag.id))}
            className="flex size-5 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-inherit opacity-70 hover:opacity-100"
          >
            <Icon name="chiudi" size={11} weight={2.6} />
          </button>
        </span>
      ))}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          disabled={disabled}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-strong bg-transparent px-3 text-xs font-bold text-text2 hover:bg-inset"
        >
          <Icon name="aggiungi" size={12} weight={2.4} />
          {t('tags.add')}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal container={container}>
          <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={{ minWidth: 200 }}>
            {available.length === 0 ? (
              <div className="muted sm" style={{ padding: '8px 12px' }}>{all.length === 0 ? t('projects.noGroups') : t('tags.none')}</div>
            ) : (
              available.map((tag) => (
                <DropdownMenu.Item
                  key={tag.id}
                  onSelect={() => onChange([...ids, tag.id])}
                  className="mi"
                >
                  <span className="dot" style={{ background: `var(--g-${tag.color})` }} />
                  {tag.name}
                </DropdownMenu.Item>
              ))
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
