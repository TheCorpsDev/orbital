import i18n from '@/i18n'
import type { IconName } from '@/components/ui/Icon'
import type { UptimeMonitor, UptimeStatus } from '@/types/api'

/** Aspetto di ogni stato: badge, pallino, colore del testo e icona. */
export const UPTIME_LOOK: Record<UptimeStatus, { badge: string; dot: string; text: string; icon: IconName }> = {
  up: { badge: 'b-ok', dot: 'd-ok', text: 'c-ok', icon: 'checkc' },
  down: { badge: 'b-fail', dot: 'd-fail', text: 'c-fail', icon: 'xc' },
  pending: { badge: 'b-warn', dot: 'd-warn', text: 'c-warn', icon: 'clock' },
  maintenance: { badge: 'b-info', dot: 'd-info', text: 'c-info', icon: 'pause' },
}

/** Classe delle barrette degli ultimi controlli (come lo storico delle Actions). */
export const HEARTBEAT_CLASS: Record<UptimeStatus, string> = { up: '', down: 'f', pending: 'r', maintenance: 'n' }

/** Uptime sotto cui il numero si colora di giallo. */
export const UPTIME_WARN_BELOW = 99.5

/** Giorni alla scadenza del certificato sotto cui il numero si colora di giallo. */
export const CERT_WARN_DAYS = 14

/** Uptime leggibile: 100%, 99,98% (due decimali sopra il 99,9) oppure 97,2%. */
export function uptimePct(value: number | null): string {
  if (value === null) return '—'
  const digits = value === 100 ? 0 : value >= 99.9 ? 2 : 1
  return `${value.toLocaleString(i18n.language, { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`
}

/**
 * Indirizzo del sito da aprire: solo schema e dominio. I monitor HTTP di solito controllano un percorso
 * tecnico (es. /api/health) che serve a Uptime Kuma, non a chi vuole andare sul sito.
 */
export function siteUrl(m: UptimeMonitor): string | null {
  if (!m.url) return null
  try {
    return new URL(m.url).origin
  } catch {
    return null
  }
}

/**
 * Cosa controlla il monitor, senza schema: il dominio del sito oppure, con `full`, l'indirizzo completo
 * controllato (nelle impostazioni, per riconoscere il monitor); per ping e porte host e porta, altrimenti il tipo.
 */
export function uptimeTarget(m: UptimeMonitor, full = false): string {
  const site = siteUrl(m)
  if (m.url && (full || !site)) return m.url.replace(/^https?:\/\//, '').replace(/\/$/, '')
  if (site) return site.replace(/^https?:\/\//, '')
  if (m.hostname) return m.port ? `${m.hostname}:${m.port}` : m.hostname
  return m.type
}

/** Da quanto il monitor è nello stato attuale: «6 min», «2 h», «3 g». */
export function uptimeSince(iso: string | null): string {
  if (!iso) return '—'
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return i18n.t('uptime.sinceMinutes', { count: minutes })
  const hours = Math.round(minutes / 60)
  return hours < 48 ? i18n.t('uptime.sinceHours', { count: hours }) : i18n.t('uptime.sinceDays', { count: Math.round(hours / 24) })
}

/** Riassunto dei servizi di un progetto: monitor dal più grave, quanti online e stato peggiore. */
export interface ProjectServices {
  monitors: UptimeMonitor[]
  online: number
  down: number
  worst: UptimeStatus
}

/** Online o in manutenzione: il servizio non è un problema. */
export const isOnline = (m: UptimeMonitor) => m.status === 'up' || m.status === 'maintenance'

/** Servizi di un progetto (i monitor arrivano già ordinati dal più grave); null se non ne ha. */
export function servicesOf(monitors: UptimeMonitor[], projectId: number): ProjectServices | null {
  const list = monitors.filter((m) => m.project_id === projectId && !m.missing)
  if (!list.length) return null
  return { monitors: list, online: list.filter(isOnline).length, down: list.filter((m) => m.status === 'down').length, worst: list[0].status }
}
