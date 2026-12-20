import i18n from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { relativeTime } from './time'

/** Durata compatta: "38s", "2m 14s", "1h 05m". */
export function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—'
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m < 60) return `${m}m ${String(s).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

/** Orario secondo la preferenza: relativo ("12 min fa") o assoluto ("14:32", "3 nov 14:32"). */
export function when(iso: string | null | undefined): string {
  if (!iso) return '—'
  if (usePreferences.getState().timeFormat === 'relative') return relativeTime(iso)
  const date = new Date(iso)
  const today = new Date().toDateString() === date.toDateString()
  return new Intl.DateTimeFormat(i18n.language, today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
}

/** Dimensione file leggibile. */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toLocaleString(i18n.language, { maximumFractionDigits: 1 })} MB`
}

/** Data lunga per l'intestazione della Panoramica: "Martedì 3 novembre". */
export function longToday(): string {
  const text = new Intl.DateTimeFormat(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
  return text.charAt(0).toUpperCase() + text.slice(1)
}
