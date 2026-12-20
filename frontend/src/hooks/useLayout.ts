import { useSyncExternalStore } from 'react'

/** Layout dell'app: telefono (< 640 px), tablet (640–1023 px), desktop (≥ 1024 px). */
export type Layout = 'phone' | 'tablet' | 'desktop'

const PHONE = '(max-width: 639px)'
const TABLET = '(max-width: 1023px)'
const NARROW = '(max-width: 1279px)'

function subscribe(callback: () => void) {
  const queries = [PHONE, TABLET, NARROW].map((q) => window.matchMedia(q))
  queries.forEach((q) => q.addEventListener('change', callback))
  return () => queries.forEach((q) => q.removeEventListener('change', callback))
}

function snapshot(): Layout {
  if (window.matchMedia(PHONE).matches) return 'phone'
  if (window.matchMedia(TABLET).matches) return 'tablet'
  return 'desktop'
}

/** Layout corrente in base alla larghezza della finestra, aggiornato al ridimensionamento. */
export function useLayout(): Layout {
  return useSyncExternalStore(subscribe, snapshot, () => 'desktop')
}

/** Vero sotto i 1280 px: le colonne doppie delle pagine passano a colonna singola. */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  )
}

/** Vero sul telefono. */
export function useIsPhone(): boolean {
  return useLayout() === 'phone'
}
