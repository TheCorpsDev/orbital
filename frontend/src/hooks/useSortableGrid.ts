import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'

/** Durata delle animazioni (ms). */
const SHIFT_MS = 220
const DROP_MS = 200
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
/** Fascia ai bordi dello schermo in cui la pagina scorre da sola e velocità massima (px per frame). */
const EDGE = 90
const SCROLL_MAX = 18

interface Slot {
  left: number
  top: number
  width: number
  height: number
}

interface DragState {
  id: number
  from: number
  to: number
  dx: number
  dy: number
  dropping: boolean
}

/**
 * Riordino per trascinamento di elementi in una griglia o in un elenco, come le storie: l'elemento afferrato segue il
 * puntatore, gli altri scorrono in tempo reale verso le posizioni libere e al rilascio si posa nello spazio scelto.
 * Le posizioni sono misurate una volta all'inizio (coordinate di pagina, così lo scorrimento non le sposta) e gli
 * spostamenti usano solo transform. Vicino ai bordi dello schermo la pagina scorre da sola.
 */
export function useSortableGrid<T extends { id: number }>(items: T[], onReorder: (ids: number[]) => void, enabled: boolean) {
  const nodes = useRef(new Map<number, HTMLElement>())
  const slots = useRef<Slot[]>([])
  const [drag, setDrag] = useState<DragState | null>(null)
  const [override, setOverride] = useState<{ ids: number[]; base: string } | null>(null)
  const [settled, setSettled] = useState(false)

  // Ordine mostrato: quello appena scelto finché i dati del server non lo confermano.
  const base = items.map((i) => i.id).join()
  const pending = override !== null && override.base === base
  const ordered = pending ? override.ids.map((id) => items.find((i) => i.id === id)!).filter(Boolean) : items

  // Dopo il rilascio gli elementi tornano senza transizione, per non animare il cambio d'ordine nel DOM.
  useEffect(() => {
    if (!settled) return
    const id = requestAnimationFrame(() => setSettled(false))
    return () => cancelAnimationFrame(id)
  }, [settled])

  const register = useCallback(
    (id: number) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(id, el)
      else nodes.current.delete(id)
    },
    [],
  )

  const commit = useCallback(
    (from: number, to: number) => {
      const next = ordered.map((i) => i.id)
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      setOverride({ ids: next, base })
      onReorder(next)
    },
    [ordered, onReorder, base],
  )

  const onPointerDown = (id: number) => (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    const from = ordered.findIndex((i) => i.id === id)
    slots.current = ordered.map((i) => {
      const rect = nodes.current.get(i.id)?.getBoundingClientRect()
      return { left: (rect?.left ?? 0) + window.scrollX, top: (rect?.top ?? 0) + window.scrollY, width: rect?.width ?? 0, height: rect?.height ?? 0 }
    })
    const s = slots.current
    const startX = e.clientX + window.scrollX
    const startY = e.clientY + window.scrollY
    let client = { x: e.clientX, y: e.clientY }
    let state: DragState = { id, from, to: from, dx: 0, dy: 0, dropping: false }
    let frame = 0
    let active = true
    setDrag(state)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'grabbing'

    /** Ricalcola posizione e destinazione dal puntatore (anche dopo uno scorrimento). */
    const update = () => {
      const px = client.x + window.scrollX
      const py = client.y + window.scrollY
      const dx = px - startX
      const dy = py - startY
      const cx = s[from].left + s[from].width / 2 + dx
      const cy = s[from].top + s[from].height / 2 + dy
      let to = from
      let best = Infinity
      s.forEach((slot, i) => {
        const d = (slot.left + slot.width / 2 - cx) ** 2 + (slot.top + slot.height / 2 - cy) ** 2
        if (d < best) {
          best = d
          to = i
        }
      })
      if (dx !== state.dx || dy !== state.dy || to !== state.to) {
        state = { ...state, dx, dy, to }
        setDrag(state)
      }
    }

    const tick = () => {
      if (!active) return
      const h = window.innerHeight
      const speed = client.y < EDGE ? -((EDGE - client.y) / EDGE) : client.y > h - EDGE ? (client.y - (h - EDGE)) / EDGE : 0
      if (speed !== 0) {
        window.scrollBy(0, Math.round(Math.max(-1, Math.min(1, speed)) * SCROLL_MAX))
        update()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const move = (ev: PointerEvent) => {
      client = { x: ev.clientX, y: ev.clientY }
      update()
    }
    const up = () => {
      active = false
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      const { to } = state
      setDrag({ ...state, dx: s[to].left - s[from].left, dy: s[to].top - s[from].top, dropping: true })
      window.setTimeout(() => {
        setSettled(true)
        setDrag(null)
        if (to !== from) commit(from, to)
      }, DROP_MS)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  /** Stile dell'elemento in posizione `index`. */
  const styleFor = (index: number): CSSProperties => {
    if (!drag) return settled ? { transition: 'none' } : {}
    const s = slots.current
    if (index === drag.from) {
      return {
        transform: `translate3d(${drag.dx}px, ${drag.dy}px, 0)`,
        transition: drag.dropping ? `transform ${DROP_MS}ms ${EASE}` : 'none',
        position: 'relative',
        zIndex: 30,
        willChange: 'transform',
      }
    }
    let target = index
    if (drag.from < drag.to && index > drag.from && index <= drag.to) target = index - 1
    if (drag.to < drag.from && index >= drag.to && index < drag.from) target = index + 1
    return {
      transform: `translate3d(${s[target].left - s[index].left}px, ${s[target].top - s[index].top}px, 0)`,
      transition: `transform ${SHIFT_MS}ms ${EASE}`,
      willChange: 'transform',
    }
  }

  /** Proprietà da applicare all'elemento trascinabile in posizione `index`. */
  const itemProps = (id: number, index: number, blockClicks = true) => ({
    ref: register(id),
    style: styleFor(index),
    onPointerDown: onPointerDown(id),
    // Mentre si riordina, link e bottoni dentro all'elemento non devono scattare (blockClicks = false: l'elemento resta cliccabile).
    onClickCapture: enabled && blockClicks
      ? (e: ReactMouseEvent) => {
          e.preventDefault()
          e.stopPropagation()
        }
      : undefined,
  })

  return {
    ordered,
    itemProps,
    /** Id dell'elemento sollevato (per ombra e rilievo). */
    liftedId: drag && !drag.dropping ? drag.id : null,
    dragging: drag !== null,
  }
}
