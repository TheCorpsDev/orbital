import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { cn } from '@/lib/utils'

/** Riga di avviso (offline, errore di sincronizzazione, nuova versione). */
export function Banner({
  tone,
  children,
  action,
}: {
  tone: 'warn' | 'fail' | 'info'
  children: ReactNode
  action?: ReactNode
}) {
  const styles = {
    warn: { background: 'var(--warn-bg)', color: 'var(--warn-fg)' },
    fail: { background: 'var(--fail-bg)', color: 'var(--fail-fg)' },
    info: { background: 'var(--accent-soft)', color: 'var(--accent-text)' },
  }[tone]
  const icon: IconName = tone === 'info' ? 'sync' : tone === 'warn' ? 'alert' : 'alert'

  return (
    <div role={tone === 'fail' ? 'alert' : 'status'} className="banner pop" style={styles}>
      <Icon name={icon} size="s" />
      <span className="grow">{children}</span>
      {action}
    </div>
  )
}

/** Stato vuoto: icona in un riquadro tondeggiante, titolo, descrizione e azione opzionale. */
export function EmptyState({
  tone = 'accent',
  icon,
  title,
  body,
  action,
  className,
}: {
  tone?: 'ok' | 'accent'
  icon: IconName
  title: string
  body?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('col pop', className)} style={{ alignItems: 'center', textAlign: 'center', padding: '48px 20px', gap: 10 }}>
      <span
        className={cn('badge', tone === 'ok' ? 'b-ok' : 'b-acc')}
        style={{ width: 56, height: 56, padding: 0, justifyContent: 'center', borderRadius: 18 }}
      >
        <Icon name={icon} size="l" />
      </span>
      <span className="md">{title}</span>
      {body && <span className="muted" style={{ maxWidth: 420, lineHeight: 1.5 }}>{body}</span>}
      {action}
    </div>
  )
}

/** Blocco grigio animato usato negli scheletri di caricamento. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('shimmer block', className)} />
}

/** Scheletro di una lista di righe. */
export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="row" style={{ padding: '14px 16px', borderBottom: '1px solid var(--line)' }}>
          <span className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-2.5 w-3/5" />
          </span>
          <Skeleton className="h-7 w-12 rounded-full" />
        </div>
      ))}
    </div>
  )
}
