import { useTranslation } from 'react-i18next'
import type { Outcome, ProjectCi, UpdateType } from '@/types/api'
import { cn } from '@/lib/utils'

const OUTCOME_STYLE: Record<Outcome | 'none' | 'open', string> = {
  ok: 'bg-ok-bg text-ok-fg',
  fail: 'bg-fail-bg text-fail-fg',
  run: 'bg-warn-bg text-warn-fg',
  skip: 'bg-inset text-muted',
  none: 'bg-inset text-muted',
  open: 'bg-info-bg text-info-fg',
}

const SYMBOL: Record<Outcome | 'open', string> = { ok: '✓', fail: '✕', run: '…', skip: '–', open: '!' }

/** Pillola di stato della CI del progetto ("● Riuscita"). */
export function CiPill({ ci, className }: { ci: ProjectCi; className?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap',
        OUTCOME_STYLE[ci],
        className,
      )}
    >
      <span className="size-[7px] rounded-full bg-current" />
      {t(`status.${ci}`)}
    </span>
  )
}

/** Quadratino con simbolo dell'esito (elenchi di esecuzioni, controlli, job). */
export function OutcomeBadge({ outcome, size = 28, className }: { outcome: Outcome | 'open'; size?: number; className?: string }) {
  const { t } = useTranslation()
  return (
    <span
      role="img"
      aria-label={t(`status.${outcome === 'open' ? 'open' : outcome}`)}
      className={cn('flex shrink-0 items-center justify-center rounded-lg font-extrabold', OUTCOME_STYLE[outcome], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
    >
      {SYMBOL[outcome]}
    </span>
  )
}

const HISTORY_COLOR: Record<Outcome, string> = { ok: 'bg-ok', fail: 'bg-fail', run: 'bg-warn', skip: 'bg-hist0' }

/** Barre delle ultime esecuzioni (dalla più vecchia). */
export function RunHistory({ history, height = 22, gap = 3, radius = 4 }: { history: Outcome[]; height?: number; gap?: number; radius?: number }) {
  return (
    <span className="flex w-full" style={{ gap }}>
      {history.map((outcome, i) => (
        <span key={i} className={cn('flex-1', HISTORY_COLOR[outcome])} style={{ height, borderRadius: radius }} />
      ))}
    </span>
  )
}

/** Badge del tipo di aggiornamento (patch, minor, major, feature). */
export function KindBadge({ kind, className }: { kind: UpdateType | 'feature' | null; className?: string }) {
  if (!kind) return null
  const style = {
    patch: 'bg-inset text-text2',
    minor: 'bg-info-bg text-info-fg',
    major: 'bg-major-bg text-major-fg',
    feature: 'bg-accent-soft text-accent-text',
  }[kind]
  return <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap', style, className)}>{kind}</span>
}
