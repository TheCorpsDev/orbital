import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/Bits'
import { Icon } from '@/components/ui/Icon'
import { useLayout } from '@/hooks/useLayout'
import { cn } from '@/lib/utils'
import type { UptimeMonitor, UptimeStatus } from '@/types/api'
import { CERT_WARN_DAYS, HEARTBEAT_CLASS, UPTIME_LOOK, UPTIME_WARN_BELOW, siteUrl, uptimePct, uptimeSince, uptimeTarget, type ProjectServices } from './uptimeUtils'

/** Barrette degli ultimi controlli, dal più vecchio. */
export function Heartbeats({ list }: { list: UptimeStatus[] }) {
  return (
    <div className="bars">
      {list.map((s, i) => (
        <i key={i} className={HEARTBEAT_CLASS[s]} />
      ))}
    </div>
  )
}

/** Chip di un servizio: pallino, nome e uptime; con l'indirizzo apre l'applicazione in una nuova scheda. */
export function ServiceChip({ m }: { m: UptimeMonitor }) {
  const { t } = useTranslation()
  const down = m.status === 'down'
  const site = siteUrl(m)
  const body = (
    <>
      <span className={cn('dot', UPTIME_LOOK[m.status].dot)} />
      <span className="b ellipsis">{m.name}</span>
      <span className={cn('mono', !down && 't2')}>
        {down ? t('uptime.downFor', { time: uptimeSince(m.status_changed_at) }) : m.status === 'maintenance' ? t('uptime.maintenanceShort') : uptimePct(m.uptime_30d)}
      </span>
      {site ? <Icon name="ext" size="s" /> : null}
    </>
  )
  return site ? (
    <a className={cn('svcchip', down && 'down')} href={site} target="_blank" rel="noreferrer" title={t('uptime.open', { target: uptimeTarget(m) })} onClick={(e) => e.stopPropagation()}>
      {body}
    </a>
  ) : (
    <span className={cn('svcchip', down && 'down')}>{body}</span>
  )
}

/**
 * Blocco «Servizi · Uptime Kuma» nella scheda completa di un progetto. Senza monitor mostra un segnaposto
 * della stessa altezza: così le schede affiancate restano allineate.
 */
export function ServicesStrip({ s, onLink }: { s: ProjectServices | null; onLink: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="row between pruns-h">
        <span className="muted xs">{t('uptime.stripTitle')}</span>
        {s ? <span className={cn('mono xs', s.down ? 'c-fail b' : 't2')}>{t('uptime.onlineOf', { online: s.online, total: s.monitors.length })}</span> : <span className="mono xs muted">—</span>}
      </div>
      <div className="svcwrap">
        {s ? (
          s.monitors.map((m) => <ServiceChip key={m.id} m={m} />)
        ) : (
          <button
            type="button"
            className="svcchip empty"
            onClick={(e) => {
              e.stopPropagation()
              onLink()
            }}
          >
            <Icon name="link" size="s" />
            {t('uptime.linkMonitor')}
          </button>
        )}
      </div>
    </div>
  )
}

/** Badge dello stato dei servizi (intestazione del progetto). */
export function ServicesBadge({ s }: { s: ProjectServices }) {
  const { t } = useTranslation()
  const status = s.worst === 'maintenance' ? 'up' : s.worst
  const label = s.down ? t('uptime.nDown', { count: s.down }) : s.worst === 'pending' ? t('uptime.pendingBadge') : t('uptime.allOnline')
  return (
    <Badge tone={UPTIME_LOOK[status].badge} icon="globe">
      {label}
    </Badge>
  )
}

/** Badge compatto «2/2» con il globo, colorato con lo stato peggiore (schede compatte). */
export function ServicesMiniBadge({ s }: { s: ProjectServices }) {
  const { t } = useTranslation()
  const status = s.worst === 'maintenance' ? 'up' : s.worst
  return (
    <span className={cn('badge', UPTIME_LOOK[status].badge)} title={t('uptime.onlineOf', { online: s.online, total: s.monitors.length })}>
      <Icon name="globe" />
      {s.online}/{s.monitors.length}
    </span>
  )
}

/** Riga completa di un monitor: stato, nome, indirizzo, ultimi controlli, uptime, risposta e certificato. */
export function ServiceRow({ m }: { m: UptimeMonitor }) {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const look = UPTIME_LOOK[m.status]
  const site = siteUrl(m)
  return (
    <div className="item svcrow" style={{ cursor: 'default' }}>
      <span className={cn('badge', look.badge)} style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', borderRadius: 10, flex: 'none' }}>
        <Icon name={look.icon} />
      </span>
      <div className="col grow" style={{ minWidth: 0, gap: 2 }}>
        <span className="row" style={{ gap: 8, minWidth: 0 }}>
          <span className="b ellipsis">{m.name}</span>
          {m.missing ? <Badge>{t('uptime.missing')}</Badge> : m.status !== 'up' ? <Badge tone={look.badge}>{m.status === 'down' ? t('uptime.downForCap', { time: uptimeSince(m.status_changed_at) }) : t(`uptime.status.${m.status}`)}</Badge> : null}
        </span>
        {site ? (
          <a className="muted sm mono ellipsis svclink" href={site} target="_blank" rel="noreferrer" title={t('uptime.checks', { url: uptimeTarget(m, true) })}>
            {uptimeTarget(m)}
            <Icon name="ext" size="s" />
          </a>
        ) : (
          <span className="muted sm mono ellipsis">{uptimeTarget(m)}</span>
        )}
      </div>
      {!phone && m.heartbeats.length ? (
        <div className="col" style={{ gap: 4, alignItems: 'flex-end' }}>
          <Heartbeats list={m.heartbeats} />
          <span className="muted xs">{t('uptime.lastChecks', { count: m.heartbeats.length })}</span>
        </div>
      ) : null}
      <div className="col svcnum">
        <span className={cn('mono b', m.uptime_30d !== null && m.uptime_30d < UPTIME_WARN_BELOW && 'c-warn')}>{uptimePct(m.uptime_30d)}</span>
        <span className="muted xs">{t('uptime.days30')}</span>
      </div>
      {!phone ? (
        <div className="col svcnum">
          <span className="mono b">{m.response_ms !== null ? `${m.response_ms} ms` : '—'}</span>
          <span className="muted xs">{t('uptime.response')}</span>
        </div>
      ) : null}
      {!phone ? (
        <div className="col svcnum">
          <span className={cn('mono b', m.cert_days !== null && m.cert_days <= CERT_WARN_DAYS && 'c-warn')}>{m.cert_days !== null ? t('uptime.daysShort', { count: m.cert_days }) : '—'}</span>
          <span className="muted xs">{t('uptime.certificate')}</span>
        </div>
      ) : null}
    </div>
  )
}
