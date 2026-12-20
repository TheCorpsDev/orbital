import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon, type IconName } from './Icon'
import { cn } from '@/lib/utils'
import { CI_LOOK } from './bitsData'
import type { Outcome, ProjectCi, TaskPriority } from '@/types/api'

/** Pillola piccola: classe di tono (b-ok, b-fail, b-warn, b-info, b-major, b-acc) e icona opzionale. */
export function Badge({ tone = '', icon, children, style, className }: { tone?: string; icon?: IconName; children?: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <span className={cn('badge', tone, className)} style={style}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </span>
  )
}

/** Badge dello stato della CI, con o senza etichetta. */
export function CiBadge({ ci, short }: { ci: ProjectCi | Outcome; short?: boolean }) {
  const { t } = useTranslation()
  const look = CI_LOOK[ci] ?? CI_LOOK.none
  return (
    <Badge tone={look.tone} icon={look.icon} className={ci === 'run' ? 'ci-run' : undefined}>
      {short ? '' : t(`status.${ci}`)}
    </Badge>
  )
}

/** Barre dello storico delle ultime esecuzioni (dalla più vecchia). */
export function Bars({ history, large }: { history: Outcome[]; large?: boolean }) {
  const cls: Record<Outcome, string> = { ok: '', fail: 'f', run: 'r', skip: 'n' }
  return (
    <div className={cn('bars', large && 'l')}>
      {history.map((o, i) => (
        <i key={i} className={cls[o]} />
      ))}
    </div>
  )
}

/** Anello di avanzamento (0–100) con contenuto al centro. */
export function Ring({ p, color, size, children }: { p: number; color?: string; size?: number; children?: ReactNode }) {
  const style = {
    '--p': p,
    '--c': color ?? 'var(--ok)',
    ...(size ? { width: size, height: size, '--rt': `${Math.max(6, Math.round(size * 0.1))}px` } : {}),
  } as CSSProperties
  return (
    <div className="ring" style={style}>
      <span>{children}</span>
    </div>
  )
}

/** Casella di spunta del design (tonda o quadrata). */
export function Check({ on, onChange, label, round }: { on: boolean; onChange: (on: boolean) => void; label: string; round?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      className={cn('check', on && 'on', round && 'round')}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!on)
      }}
    >
      {on ? <Icon name="check" size="s" /> : null}
    </button>
  )
}

/** Priorità di un task: pillola colorata. */
export function PrioBadge({ p }: { p: TaskPriority }) {
  const { t } = useTranslation()
  const tone = { high: 'b-fail', medium: 'b-warn', low: 'b-ok' }[p]
  return <Badge tone={tone}>{t(`priorityLabel.${p}`)}</Badge>
}

/** Campo con etichetta, aiuto o errore. */
export function Field({ id, label, hint, error, children }: { id?: string; label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode }) {
  return (
    <div className="col" style={{ gap: 6 }}>
      <label className="label" htmlFor={id} style={{ margin: 0 }}>
        {label}
      </label>
      {children}
      {error ? <span className="c-fail sm">{error}</span> : hint ? <span className="muted sm">{hint}</span> : null}
    </div>
  )
}

/** Bottone tondo con sola icona: l'etichetta serve ai lettori di schermo e al suggerimento. */
export function IconButton({ icon, label, onClick, quiet = true, lg, className, children, disabled }: { icon: IconName; label: string; onClick?: () => void; quiet?: boolean; lg?: boolean; className?: string; children?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" className={cn('ibtn', quiet && 'q', lg && 'lg', className)} onClick={onClick} aria-label={label} title={label} disabled={disabled}>
      <Icon name={icon} />
      {children}
    </button>
  )
}
