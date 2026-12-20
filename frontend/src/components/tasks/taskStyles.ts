import type { CSSProperties } from 'react'
import type { GroupColor, TaskPriority, TaskStatus, TaskType } from '@/types/api'

/** Colori delle priorità a semaforo: bassa verde, media ambra, alta rossa. */
export const PRIORITY_STYLE: Record<TaskPriority, string> = {
  high: 'bg-fail-bg text-fail-fg',
  medium: 'bg-warn-bg text-warn-fg',
  low: 'bg-ok-bg text-ok-fg',
}

/** Colori del tipo: fix verde acqua, feature viola (fuori dal semaforo delle priorità). */
export const TYPE_STYLE: Record<TaskType, string> = {
  fix: 'bg-[var(--g-teal-bg)] text-[var(--g-teal-fg)]',
  feature: 'bg-[var(--g-violet-bg)] text-[var(--g-violet-fg)]',
}

/** Pallino colorato delle colonne. */
export const STATUS_DOT: Record<TaskStatus, string> = {
  todo: 'bg-muted',
  in_progress: 'bg-warn',
  review: 'bg-info-fg',
  done: 'bg-ok',
  released: 'bg-[var(--g-teal)]',
}

/** Colore di una colonna senza colore scelto: quello del suo significato. */
export const STATUS_COLOR: Record<TaskStatus, GroupColor> = {
  todo: 'gray',
  in_progress: 'orange',
  review: 'blue',
  done: 'green',
  released: 'teal',
}

/** Stile di un'etichetta colorata (sfondo, testo e bordo del colore), come i tag. */
export function pillStyle(color: GroupColor): CSSProperties {
  return { background: `var(--g-${color}-bg)`, color: `var(--g-${color}-fg)`, border: `1.5px solid var(--g-${color})` }
}

/** Stile di un tag usato come filtro: spento con lo sfondo chiaro del colore, scelto pieno nel colore. */
export function tagChipStyle(color: GroupColor, pressed: boolean): CSSProperties {
  return pressed ? { background: `var(--g-${color})`, color: '#fff', borderColor: `var(--g-${color})`, borderWidth: '1.5px' } : pillStyle(color)
}
