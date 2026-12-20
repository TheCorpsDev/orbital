import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaults, linkedLayout, mergeShared, resolveLayout, sharedFrom, sizesOf, type SharedLayout } from '@/pages/overview/dashboard/catalog'

/** Un widget nella disposizione: identificativo, misura in quadretti, nascosto o no. */
export interface LayoutItem {
  id: string
  w: number
  h: number
  hidden: boolean
}

/** Colonne del telefono: la sua disposizione è sempre separata da quella di tablet e desktop. */
export const PHONE_COLS = 4

interface DashboardState {
  /** Ordine e visibilità comuni a tablet e desktop, per le larghezze senza una disposizione propria. */
  shared: SharedLayout
  /** Misure dei widget per numero di colonne (4 telefono, 6 tablet, 8 desktop, 10 schermo grande). */
  sizes: Record<number, Record<string, [number, number]>>
  /** Larghezze con una disposizione tutta propria, che non segue quella comune (sempre il telefono). */
  custom: Record<number, LayoutItem[]>
  save: (cols: number, items: LayoutItem[]) => void
  reset: (cols: number) => void
  /** true: questa larghezza ha una disposizione propria (parte da quella attuale); false: torna a seguire quella comune. */
  setCustom: (cols: number, on: boolean) => void
}

const EMPTY: SharedLayout = { order: [], vis: {} }

/** true se la larghezza ha una disposizione propria: il telefono sempre, tablet e desktop quando lo si sceglie. */
export function isOwn(s: Pick<DashboardState, 'custom'>, cols: number): boolean {
  return cols === PHONE_COLS || Boolean(s.custom[cols])
}

/** Disposizione in uso per un numero di colonne: quella propria se c'è, altrimenti quella comune. */
export function layoutOf(s: Pick<DashboardState, 'shared' | 'sizes' | 'custom'>, cols: number): LayoutItem[] {
  return isOwn(s, cols) ? resolveLayout(s.custom[cols], cols) : linkedLayout(s.shared, s.sizes[cols], cols)
}

/** Disposizione dei widget della pagina principale, salvata su questo dispositivo. */
export const useDashboard = create<DashboardState>()(
  persist(
    (set) => ({
      shared: EMPTY,
      sizes: {},
      custom: {},
      save: (cols, items) =>
        set((s) => {
          const copy = items.map((x) => ({ ...x }))
          if (isOwn(s, cols)) return { custom: { ...s.custom, [cols]: copy } }
          return { shared: mergeShared(s.shared, layoutOf(s, cols), copy), sizes: { ...s.sizes, [cols]: sizesOf(copy) } }
        }),
      reset: (cols) =>
        set((s) => {
          if (cols === PHONE_COLS) {
            const custom = { ...s.custom }
            delete custom[cols]
            return { custom }
          }
          if (s.custom[cols]) return { custom: { ...s.custom, [cols]: defaults(cols) } }
          // Le larghezze che seguono la disposizione comune tornano tutte alla misura di base.
          const sizes = Object.fromEntries(Object.entries(s.sizes).filter(([c]) => isOwn(s, Number(c))))
          return { shared: EMPTY, sizes }
        }),
      setCustom: (cols, on) =>
        set((s) => {
          if (cols === PHONE_COLS) return {}
          const custom = { ...s.custom }
          if (on) custom[cols] = layoutOf(s, cols)
          else delete custom[cols]
          return { custom }
        }),
    }),
    {
      name: 'orbital-dashboard',
      version: 2,
      // Versione 0: una disposizione separata per ogni larghezza. Tablet e desktop diventano comuni: ordine e
      // visibilità vengono dalla più ampia personalizzata, le misure restano quelle di ciascuna; il telefono
      // tiene la sua. Versione 1: il telefono seguiva la disposizione comune; riparte da quella di base.
      migrate: (persisted, version) => {
        if (version >= 1) return persisted as DashboardState
        const old = (persisted ?? {}) as { layouts?: Record<number, LayoutItem[]> }
        const layouts = old.layouts ?? {}
        const widths = Object.keys(layouts).map(Number).filter((c) => c !== PHONE_COLS).sort((a, b) => b - a)
        const shared = widths.length ? sharedFrom(resolveLayout(layouts[widths[0]], widths[0]), widths[0]) : EMPTY
        const sizes = Object.fromEntries(widths.map((c) => [c, sizesOf(layouts[c])]))
        const custom = layouts[PHONE_COLS] ? { [PHONE_COLS]: layouts[PHONE_COLS] } : {}
        return { shared, sizes, custom } as unknown as DashboardState
      },
    },
  ),
)
