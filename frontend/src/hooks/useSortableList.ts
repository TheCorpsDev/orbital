import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'

/** Durata delle animazioni di spostamento (ms). */
const SHIFT_MS = 200
const DROP_MS = 180
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

interface Measure {
  top: number
  height: number
}

interface DragState {
  id: number
  from: number
  to: number
  dy: number
  dropping: boolean
}

/**
 * Riordino verticale con animazioni fluide: la riga afferrata segue il puntatore,
 * le altre scorrono per farle posto in tempo reale, al rilascio si posa nella
 * posizione finale. Le posizioni sono calcolate una volta all'inizio (nessun
 * reflow durante il movimento) e gli spostamenti usano solo transform.
 */
export function useSortableList<T extends { id: number }>(items: T[], onReorder: (ids: number[]) => void, disabled = false) {
  const rows = useRef(new Map<number, HTMLElement>())
  const measures = useRef<Measure[]>([])
  const [drag, setDrag] = useState<DragState | null>(null)
  /** Ordine appena scelto e ordine del server da cui è partito. */
  const [override, setOverride] = useState<{ ids: number[]; base: string } | null>(null)
  const [settled, setSettled] = useState(false)
  const frame = useRef(0)

  // Ordine mostrato: quello appena scelto finché i dati del server non lo confermano.
  // Vale finché il server restituisce ancora l'ordine di partenza.
  const base = items.map((i) => i.id).join()
  const pending = override !== null && override.base === base
  const ordered = pending ? override.ids.map((id) => items.find((i) => i.id === id)!).filter(Boolean) : items

  // Dopo il rilascio le righe tornano senza transizione, per non animare il cambio di ordine nel DOM.
  useEffect(() => {
    if (!settled) return
    const id = requestAnimationFrame(() => setSettled(false))
    return () => cancelAnimationFrame(id)
  }, [settled])

  const register = useCallback(
    (id: number) => (el: HTMLElement | null) => {
      if (el) rows.current.set(id, el)
      else rows.current.delete(id)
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

  /** Da collegare all'onPointerDown della maniglia. */
  const handleDown = (id: number) => (e: ReactPointerEvent<HTMLElement>) => {
    if (disabled || e.button !== 0) return
    e.preventDefault()
    const from = ordered.findIndex((i) => i.id === id)
    measures.current = ordered.map((i) => {
      const rect = rows.current.get(i.id)?.getBoundingClientRect()
      return { top: rect?.top ?? 0, height: rect?.height ?? 0 }
    })
    const m = measures.current
    const startY = e.clientY
    const minDy = m[0].top - m[from].top
    const maxDy = m[m.length - 1].top + m[m.length - 1].height - (m[from].top + m[from].height)
    let state: DragState = { id, from, to: from, dy: 0, dropping: false }
    setDrag(state)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'grabbing'

    const move = (ev: PointerEvent) => {
      const dy = Math.max(minDy, Math.min(maxDy, ev.clientY - startY))
      const center = m[from].top + m[from].height / 2 + dy
      let to = 0
      // Righe che restano sopra: quelle sopra superate oltre il centro, quelle sotto anche solo raggiunto.
      // Così ai due estremi (centro esattamente su quello della prima o dell'ultima) la posizione è giusta.
      m.forEach((r, i) => {
        const mid = r.top + r.height / 2
        if ((i < from && center > mid) || (i > from && center >= mid)) to++
      })
      state = { ...state, dy, to }
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setDrag(state))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      cancelAnimationFrame(frame.current)
      const { to } = state
      // Distanza esatta tra la posizione iniziale e quella finale della riga.
      const finalDy = to > from ? m[to].top + m[to].height - (m[from].top + m[from].height) : m[to].top - m[from].top
      setDrag({ ...state, dy: finalDy, dropping: true })
      window.setTimeout(() => {
        setSettled(true)
        setDrag(null)
        if (to !== from) commit(from, to)
      }, DROP_MS)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /** Frecce su e giù sulla maniglia per riordinare da tastiera. */
  const handleKey = (index: number) => (e: KeyboardEvent<HTMLElement>) => {
    const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!dir || disabled) return
    e.preventDefault()
    const to = index + dir
    if (to < 0 || to >= ordered.length) return
    commit(index, to)
  }

  /** Stile della riga in posizione `index`. */
  const styleFor = (index: number): CSSProperties => {
    if (!drag) return settled ? { transition: 'none' } : {}
    const m = measures.current
    if (index === drag.from) {
      return {
        transform: `translate3d(0, ${drag.dy}px, 0)`,
        transition: drag.dropping ? `transform ${DROP_MS}ms ${EASE}, box-shadow ${DROP_MS}ms ${EASE}` : 'none',
        position: 'relative',
        zIndex: 20,
        willChange: 'transform',
      }
    }
    // Spazio liberato dalla riga trascinata (altezza + distanza dalla riga successiva).
    const gap = m.length > 1 ? Math.max(0, m[1].top - (m[0].top + m[0].height)) : 0
    const size = m[drag.from].height + gap
    let shift = 0
    if (drag.from < drag.to && index > drag.from && index <= drag.to) shift = -size
    if (drag.to < drag.from && index >= drag.to && index < drag.from) shift = size
    return { transform: `translate3d(0, ${shift}px, 0)`, transition: `transform ${SHIFT_MS}ms ${EASE}`, willChange: 'transform' }
  }

  return {
    ordered,
    register,
    handleDown,
    handleKey,
    styleFor,
    /** Id della riga sollevata (per ombra e sfondo). */
    liftedId: drag && !drag.dropping ? drag.id : null,
    dragging: drag !== null,
  }
}
