import i18n from '@/i18n'

/** Tempo relativo nello stile del design: "12 min fa", "2 h fa", "ieri", "1 anno fa". */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const t = i18n.t.bind(i18n)
  const diff = Math.max(0, Date.now() - new Date(iso).getTime())
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('time.now')
  if (minutes < 60) return t('time.minutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('time.hours', { count: hours })
  const days = Math.floor(hours / 24)
  if (days === 1) return t('time.yesterday')
  if (days < 30) return t('time.days', { count: days })
  const months = Math.floor(days / 30)
  if (months < 12) return t('time.months', { count: months })
  return t('time.years', { count: Math.floor(days / 365) })
}
