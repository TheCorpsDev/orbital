import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Unisce classi condizionali risolvendo i conflitti di Tailwind. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Iniziale maiuscola per l'avatar (es. "thecorps" → "T"). */
export function initialOf(name: string | null | undefined): string {
  return (name ?? '?').trim().charAt(0).toUpperCase() || '?'
}

/** Vero sui dispositivi Apple (macOS, iPadOS, iOS), dove le scorciatoie usano ⌘ invece di Ctrl. */
export const isApple: boolean =
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad|ipod/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? navigator.userAgent)

/** Etichetta della scorciatoia della ricerca per il sistema in uso. */
export const searchShortcut = isApple ? '⌘K' : 'Ctrl K'
