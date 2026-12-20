import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { columnsFor, useBoards } from '@/api/boards'
import { useGroups } from '@/api/groups'
import { useOverview } from '@/api/projects'
import { AreaTile } from '@/components/tasks/AreaTile'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { cn } from '@/lib/utils'
import { projectColor } from '@/lib/projectColor'
import { countBoardFilters, useBoardFilters } from '@/stores/boardFilters'
import { ignoreReleaseSelect } from '@/lib/menuPointer'
import { pillStyle, PRIORITY_STYLE, STATUS_COLOR, TYPE_STYLE } from '@/components/tasks/taskStyles'
import { TASK_PRIORITIES, TASK_TYPES, type GroupColor, type TaskStatus } from '@/types/api'

interface Option {
  value: string
  label: string
  /** Colore del pallino (valore CSS), se non c'è né un'icona né un'etichetta colorata. */
  dot?: string
  /** Etichetta con lo sfondo del suo colore (come nei task e nei progetti), al posto del pallino. */
  badge?: { className?: string; style?: CSSProperties }
  /** Segno al posto del pallino (logo del progetto o icona dell'area), disegnato della misura richiesta. */
  icon?: (size: number) => ReactNode
  /** Titolo della sezione a cui appartiene (menu con più elenchi). */
  section?: string
}

/** Quanti valori scelti si leggono sul pulsante; gli altri sono un «+N». */
const MAX_SHOWN = 2

/** Etichetta colorata di un valore. */
function Badge({ option, className }: { option: Option; className?: string }) {
  return (
    <span className={cn('truncate rounded-full px-2.5 py-0.5 text-xs font-bold', option.badge?.className, className)} style={option.badge?.style}>
      {option.label}
    </span>
  )
}

const tagBadge = (color: GroupColor) => ({ style: pillStyle(color) })

/** Pulsante della barra con il suo menu a scelta multipla: caselle, pallino colorato e «Azzera». */
function FilterMenu({
  icon,
  label,
  options,
  selected,
  onChange,
}: {
  icon: IconName
  label: string
  options: Option[]
  selected: string[]
  onChange: (values: string[]) => void
}) {
  const { t } = useTranslation()
  const container = useOverlayContainer()
  const count = selected.length
  // Valori scelti, nell'ordine in cui compaiono nel menu: i primi si leggono direttamente sul pulsante.
  const chosen = options.filter((o) => selected.includes(o.value))
  const sections = [...new Set(options.map((o) => o.section ?? ''))]

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger aria-label={label} className={cn('fbtn', count > 0 && 'on')}>
        <Icon name={icon} size="s" />
        {count > 0 ? `${label}:` : label}
        {chosen.slice(0, MAX_SHOWN).map((o) =>
          o.badge ? (
            <span key={o.value} style={{ display: 'flex', maxWidth: 140 }}>
              <Badge option={o} />
            </span>
          ) : (
            <span key={o.value} className="fchip">
              {o.icon ? o.icon(15) : <span className="dot" style={{ background: o.dot }} />}
              <span className="ellipsis">{o.label}</span>
            </span>
          ),
        )}
        {count > MAX_SHOWN && <span className="fmore">+{count - MAX_SHOWN}</span>}
        <Icon name="down" size="s" className="muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={{ minWidth: 230, maxHeight: 'min(420px,70vh)' }}>
          {sections.map((section) => (
            <DropdownMenu.Group key={section}>
              {section && <DropdownMenu.Label className="mh">{section}</DropdownMenu.Label>}
              {options
                .filter((o) => (o.section ?? '') === section)
                .map((o) => {
                  const on = selected.includes(o.value)
                  return (
                    <DropdownMenu.CheckboxItem
                      key={o.value}
                      checked={on}
                      onCheckedChange={(v) => onChange(v ? [...selected, o.value] : selected.filter((x) => x !== o.value))}
                      onSelect={(e) => e.preventDefault()}
                      onPointerUp={ignoreReleaseSelect}
                      className="mi"
                    >
                      <span aria-hidden="true" className={cn('check', on && 'on')} style={{ width: 18, height: 18 }}>
                        {on ? <Icon name="check" size="s" /> : null}
                      </span>
                      {o.badge ? (
                        <Badge option={o} />
                      ) : (
                        <>
                          {o.icon ? o.icon(20) : <span className="dot" style={{ background: o.dot }} />}
                          <span className="grow ellipsis">{o.label}</span>
                        </>
                      )}
                    </DropdownMenu.CheckboxItem>
                  )
                })}
            </DropdownMenu.Group>
          ))}
          <DropdownMenu.Separator className="sep" />
          <div className="row between" style={{ padding: '6px 10px 4px' }}>
            <span className="muted xs">{t('boardFilters.selected', { count })}</span>
            <DropdownMenu.Item
              onSelect={(e) => {
                e.preventDefault()
                onChange([])
              }}
              onPointerUp={ignoreReleaseSelect}
              className="btn btn-sm btn-q acc"
              style={{ height: 26 }}
            >
              {t('boardFilters.clear')}
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

/**
 * Barra dei filtri della Board, su una riga: ricerca, poi Tag, Progetto o area, Priorità, Tipo e Stato a scelta
 * multipla. I valori sono salvati su questo dispositivo; la X toglie tutti i filtri.
 */
export function BoardFilterBar({ phone = false }: { phone?: boolean }) {
  const { t } = useTranslation()
  const [searching, setSearching] = useState(false)
  const f = useBoardFilters()
  const groups = useGroups()
  const overview = useOverview()
  const boards = useBoards()
  const active = countBoardFilters(f)

  // Stato: le colonne della board che stai guardando, con il loro nome e colore (una per significato).
  const single = {
    projectId: f.areas.length === 0 && f.projects.length === 1 ? f.projects[0] : null,
    areaId: f.projects.length === 0 && f.areas.length === 1 ? f.areas[0] : null,
  }
  const seen = new Set<TaskStatus>()
  const statusOptions: Option[] = columnsFor(boards.data, single.projectId, single.areaId)
    .filter((c) => !seen.has(c.category) && !!seen.add(c.category))
    .map((c) => ({ value: c.category, label: c.name, badge: { style: pillStyle(c.color ?? STATUS_COLOR[c.category]) } }))
  // Un significato già scelto ma assente da questa board resta visibile e removibile.
  f.statuses
    .filter((st) => !seen.has(st))
    .forEach((st) => statusOptions.push({ value: st, label: t(`statusLabel.${st}`), badge: { style: pillStyle(STATUS_COLOR[st]) } }))

  const owners: Option[] = [
    ...(overview.data?.projects ?? []).map((p) => ({ value: `p:${p.id}`, label: p.name, icon: (size: number) => <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={size} radius={Math.round(size / 3.3)} />, section: t('boardFilters.projects') })),
    ...(boards.data?.areas ?? []).map((a) => ({ value: `a:${a.area_id}`, label: a.name, icon: (size: number) => <AreaTile color={a.color} size={size} radius={Math.round(size / 3.3)} />, section: t('boardFilters.areas') })),
  ]
  const ownerSelected = [...f.projects.map((id) => `p:${id}`), ...f.areas.map((id) => `a:${id}`)]
  const setOwners = (values: string[]) =>
    f.set({
      projects: values.filter((v) => v.startsWith('p:')).map((v) => Number(v.slice(2))),
      areas: values.filter((v) => v.startsWith('a:')).map((v) => Number(v.slice(2))),
    })

  if (phone) {
    return (
      <div className="col" style={{ gap: 8 }} role="search" aria-label={t('overview.filtersLabel')}>
        {searching || f.q ? (
          <div className="row" style={{ gap: 8 }}>
            <label className="searchbox grow" style={{ cursor: 'text', height: 40, borderRadius: 12 }}>
              <Icon name="search" size="s" />
              <input
                autoFocus
                className="grow"
                style={{ border: 0, background: 'transparent', font: 'inherit', color: 'var(--text)', outline: 'none', minWidth: 0 }}
                value={f.q}
                onChange={(e) => f.set({ q: e.target.value })}
                placeholder={t('board.searchPlaceholder')}
                aria-label={t('board.search')}
              />
            </label>
            <button type="button" className="ibtn q" aria-label={t('common.close')} onClick={() => { f.set({ q: '' }); setSearching(false) }}>
              <Icon name="x" size="s" />
            </button>
          </div>
        ) : (
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="ibtn" aria-label={t('board.searchOpen')} title={t('board.searchOpen')} onClick={() => setSearching(true)}>
              <Icon name="search" />
            </button>
            <div className="hscroll grow pfilters" style={{ gap: 6, margin: 0, padding: '0 18px 0 0' }}>
              <FilterMenu
                icon="tag"
                label={t('boardFilters.tag')}
                options={(groups.data ?? []).map((g) => ({ value: String(g.id), label: g.name, badge: tagBadge(g.color) }))}
                selected={f.tags.map(String)}
                onChange={(v) => f.set({ tags: v.map(Number) })}
              />
              <FilterMenu icon="folder" label={t('boardFilters.project')} options={owners} selected={ownerSelected} onChange={setOwners} />
              {active > 0 && (
                <button type="button" className="btn btn-sm btn-q" style={{ flex: 'none' }} onClick={() => f.reset()}>
                  <Icon name="x" size="s" />
                  {t('board.clearFilters')}
                </button>
              )}
              <button type="button" className={cn('chip', f.lanes && 'on')} style={{ flex: 'none' }} aria-pressed={f.lanes} onClick={() => f.set({ lanes: !f.lanes })}>
                <Icon name="layers" size="s" />
                {t('board.perProject')}
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div role="search" aria-label={t('overview.filtersLabel')} className="fbar glass">
      <label className="fsearch">
        <Icon name="filter" size="s" />
        <span className="sr-only">{t('board.search')}</span>
        <input value={f.q} onChange={(e) => f.set({ q: e.target.value })} placeholder={t('board.searchPlaceholder')} aria-label={t('board.search')} />
      </label>
      <span aria-hidden="true" className="fdiv" />
      <div className="fscroll">
        <FilterMenu
          icon="tag"
          label={t('boardFilters.tag')}
          options={(groups.data ?? []).map((g) => ({ value: String(g.id), label: g.name, badge: tagBadge(g.color) }))}
          selected={f.tags.map(String)}
          onChange={(v) => f.set({ tags: v.map(Number) })}
        />
        <FilterMenu icon="folder" label={t('boardFilters.project')} options={owners} selected={ownerSelected} onChange={setOwners} />
        <FilterMenu
          icon="flag"
          label={t('board.priority')}
          options={TASK_PRIORITIES.slice().reverse().map((p) => ({ value: p, label: t(`priorityLabel.${p}`), badge: { className: PRIORITY_STYLE[p] } }))}
          selected={f.priorities}
          onChange={(v) => f.set({ priorities: v as typeof f.priorities })}
        />
        <FilterMenu
          icon="spark"
          label={t('task.type')}
          options={TASK_TYPES.map((k) => ({ value: k, label: t(`typeLabel.${k}`), badge: { className: TYPE_STYLE[k] } }))}
          selected={f.types}
          onChange={(v) => f.set({ types: v as typeof f.types })}
        />
        <FilterMenu icon="board" label={t('boardFilters.status')} options={statusOptions} selected={f.statuses} onChange={(v) => f.set({ statuses: v as typeof f.statuses })} />
        <span className="grow" />
        {active > 0 && (
          <button type="button" className="fbtn" aria-label={t('board.clearFilters')} title={t('board.clearFilters')} onClick={() => f.reset()}>
            <Icon name="x" size="s" />
            {t('board.clearFilters')}
          </button>
        )}
      </div>
    </div>
  )
}
