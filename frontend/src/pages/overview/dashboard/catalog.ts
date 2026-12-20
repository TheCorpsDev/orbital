import type { IconName } from '@/components/ui/Icon'
import type { LayoutItem } from '@/stores/dashboard'

/** Misura in quadretti: [larghezza, altezza]; 0 = nascosto di base. */
type Size = [number, number] | 0

export interface WidgetDef {
  id: string
  /** Chiavi i18n del titolo e della descrizione (dashboard.widgets.<id>.title / .desc). */
  icon: IconName
  min: [number, number]
  max: [number, number]
  /** false: senza intestazione né cornice di scheda (Riepilogo, Saluto). */
  chrome?: boolean
  /** Misura predefinita per 4, 6, 8 e 10 colonne. */
  def: Record<4 | 6 | 8 | 10, Size>
}

/** Catalogo dei widget della pagina principale (identico al prototipo). */
export const WIDGETS: WidgetDef[] = [
  { id: 'summary', icon: 'grid', min: [2, 1], max: [10, 4], chrome: false, def: { 4: [4, 2], 6: 0, 8: 0, 10: 0 } },
  { id: 'greeting', icon: 'sun', min: [1, 1], max: [10, 2], chrome: false, def: { 4: 0, 6: [6, 1], 8: [8, 1], 10: [10, 1] } },
  { id: 'ready', icon: 'merge', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'ci', icon: 'xc', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'major', icon: 'alert', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'tasks', icon: 'board', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [3, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'health', icon: 'play', min: [1, 1], max: [10, 4], def: { 4: 0, 6: [3, 2], 8: [3, 3], 10: [2, 2] } },
  { id: 'uptime', icon: 'globe', min: [1, 1], max: [10, 6], def: { 4: [4, 2], 6: [3, 2], 8: [3, 3], 10: [2, 3] } },
  { id: 'todo', icon: 'inbox', min: [1, 1], max: [10, 8], def: { 4: [4, 4], 6: [6, 3], 8: [3, 4], 10: [4, 4] } },
  { id: 'projects', icon: 'folder', min: [1, 1], max: [10, 8], def: { 4: [4, 3], 6: [6, 4], 8: [5, 4], 10: [6, 4] } },
  { id: 'activity', icon: 'bell', min: [1, 1], max: [10, 8], def: { 4: [4, 3], 6: [3, 3], 8: [3, 3], 10: [4, 3] } },
  { id: 'quick', icon: 'zap', min: [1, 1], max: [6, 4], def: { 4: [4, 1], 6: [3, 3], 8: [2, 3], 10: [2, 3] } },
  { id: 'board', icon: 'board', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: [4, 3] } },
  { id: 'runs', icon: 'play', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: 0 } },
  { id: 'issues', icon: 'issue', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: 0 } },
]

export const BY: Record<string, WidgetDef> = Object.fromEntries(WIDGETS.map((w) => [w.id, w]))

/** Misure proposte dal menu «Dimensione e posizione». */
export const PRESETS: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 2], [3, 2], [4, 2], [2, 3], [3, 3], [4, 3], [4, 4], [6, 2], [6, 3], [6, 4], [8, 4]]

/** Nome del dispositivo per ogni numero di colonne (chiavi i18n dashboard.device.*). */
export const COLS_LABEL: Record<number, string> = { 4: 'phone', 6: 'tablet', 8: 'desktop', 10: 'large' }

/** Colonne della griglia in base alla larghezza disponibile. */
export function colsFor(width: number): 4 | 6 | 8 | 10 {
  return width < 560 ? 4 : width < 900 ? 6 : width < 1500 ? 8 : 10
}

/** Disposizione di base per un numero di colonne. */
export function defaults(cols: number): LayoutItem[] {
  return WIDGETS.map((w) => {
    const d = w.def[cols as 4 | 6 | 8 | 10]
    return d ? { id: w.id, w: d[0], h: d[1], hidden: false } : { id: w.id, w: Math.min(4, cols), h: 3, hidden: true }
  })
}

/**
 * Disposizione comune a tutte le larghezze: ordine dei widget e visibilità scelte dall'utente.
 * `vis` contiene solo i widget mostrati o nascosti a mano: gli altri restano come nella misura di base,
 * così le differenze previste dal design (il Riepilogo al posto del Saluto sul telefono) non si perdono.
 */
export interface SharedLayout {
  order: string[]
  vis: Record<string, boolean>
}

/** Disposizione di una larghezza che segue quella comune: misure proprie, ordine e visibilità condivisi. */
export function linkedLayout(shared: SharedLayout, sizes: Record<string, [number, number]> | undefined, cols: number): LayoutItem[] {
  const items = defaults(cols).map((it) => {
    const s = sizes?.[it.id]
    const v = shared.vis[it.id]
    return { ...it, w: s ? s[0] : it.w, h: s ? s[1] : it.h, hidden: v === undefined ? it.hidden : !v }
  })
  const rank = (id: string) => {
    const i = shared.order.indexOf(id)
    return i < 0 ? Number.MAX_SAFE_INTEGER : i
  }
  // L'ordinamento è stabile: i widget mai ordinati a mano restano nell'ordine del catalogo, in fondo.
  return items.sort((a, b) => rank(a.id) - rank(b.id))
}

/**
 * Applica alla disposizione comune una modifica fatta a una larghezza: l'ordine diventa quello nuovo
 * e cambiano visibilità solo i widget mostrati o nascosti in questa modifica.
 */
export function mergeShared(shared: SharedLayout, prev: LayoutItem[], next: LayoutItem[]): SharedLayout {
  const vis = { ...shared.vis }
  next.forEach((it) => {
    const was = prev.find((x) => x.id === it.id)
    if (!was || was.hidden !== it.hidden) vis[it.id] = !it.hidden
  })
  return { order: next.map((x) => x.id), vis }
}

/** Ricava la disposizione comune da una disposizione completa, rispetto alla misura di base di quella larghezza. */
export function sharedFrom(items: LayoutItem[], cols: number): SharedLayout {
  return mergeShared({ order: [], vis: {} }, defaults(cols), items)
}

/** Misure di una disposizione, per identificativo. */
export function sizesOf(items: LayoutItem[]): Record<string, [number, number]> {
  return Object.fromEntries(items.map((x) => [x.id, [x.w, x.h] as [number, number]]))
}

/** Disposizione salvata (o di base), completata con i widget nuovi nascosti. */
export function resolveLayout(saved: LayoutItem[] | undefined, cols: number): LayoutItem[] {
  if (!saved) return defaults(cols)
  const known = saved.filter((x) => BY[x.id])
  WIDGETS.forEach((w) => {
    if (!known.some((x) => x.id === w.id)) known.push({ id: w.id, w: Math.min(4, cols), h: 3, hidden: true })
  })
  return known
}

/** Misura ammessa per un widget con quel numero di colonne. */
export function clampSize(it: { id: string; w: number; h: number }, cols: number): { w: number; h: number } {
  const d = BY[it.id]
  return {
    w: Math.max(Math.min(d.min[0], cols), Math.min(it.w, d.max[0], cols)),
    h: Math.max(d.min[1], Math.min(it.h, d.max[1])),
  }
}

export interface Placed {
  x: number
  y: number
  w: number
  h: number
}

/** Impacchettamento «primo posto libero» in ordine: compatto e prevedibile mentre si trascina. */
export function pack(items: LayoutItem[], cols: number): { pos: Record<string, Placed>; rows: number } {
  const rows: boolean[][] = []
  const free = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) if (rows[j]?.[i]) return false
    return true
  }
  const mark = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j += 1) {
      rows[j] = rows[j] ?? []
      for (let i = x; i < x + w; i += 1) rows[j][i] = true
    }
  }
  const pos: Record<string, Placed> = {}
  items.forEach((it) => {
    const { w, h } = clampSize(it, cols)
    for (let y = 0; ; y += 1) {
      let placed = false
      for (let x = 0; x <= cols - w; x += 1) {
        if (free(x, y, w, h)) {
          mark(x, y, w, h)
          pos[it.id] = { x, y, w, h }
          placed = true
          break
        }
      }
      if (placed) break
    }
  })
  return { pos, rows: rows.length }
}

/** Quanti elementi di altezza `row` stanno in `px` pixel. */
export const fits = (px: number, row: number): number => Math.max(0, Math.floor(px / row))
