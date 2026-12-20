import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import type { Task } from '@/types/api'

/** Pixel di movimento oltre i quali un clic diventa trascinamento (mouse). */
const DRAG_THRESHOLD = 5
/** Pressione prolungata per iniziare a trascinare col dito, senza bloccare lo scorrimento. */
const TOUCH_HOLD_MS = 220
/** Distanza dal bordo che fa partire lo scorrimento automatico, e velocità massima (px per frame). */
const EDGE = 64
const MAX_SPEED = 18

export interface DragState {
  task: Task
  /** Posizione del puntatore. */
  x: number
  y: number
  /** Punto della scheda afferrato, per non farla "saltare" sotto il puntatore. */
  offsetX: number
  offsetY: number
  width: number
  height: number
}

export interface DropTarget {
  columnId: number
  index: number
}

/**
 * Trascinamento delle schede della Kanban gestito con i pointer event: la scheda vera
 * segue il puntatore (opaca), nella colonna di arrivo si apre lo spazio dove cadrà.
 * Funziona con mouse e touch, a differenza del drag-and-drop HTML5.
 */
export function useBoardDrag(onDrop: (task: Task, target: DropTarget) => void, container?: RefObject<HTMLElement | null>) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const pending = useRef<{ task: Task; startX: number; startY: number; rect: DOMRect; touch: boolean; timer: number | null; armed: boolean } | null>(null)
  /** Evita che il rilascio dopo un trascinamento apra il dettaglio del task. */
  const justDragged = useRef(false)
  const dragRef = useRef<DragState | null>(null)
  const targetRef = useRef<DropTarget | null>(null)
  const dropRef = useRef(onDrop)
  const pointer = useRef({ x: 0, y: 0 })
  // Contenitore letto da un ref: i gestori registrati una sola volta vedono sempre quello attuale.
  const containerRef = useRef(container)
  useEffect(() => {
    containerRef.current = container
  }, [container])
  const scrollFrame = useRef(0)

  useEffect(() => {
    dropRef.current = onDrop
  }, [onDrop])

  /** Colonna e posizione sotto il puntatore, in base al centro delle schede. */
  const hitTest = (x: number, y: number): DropTarget | null => {
    const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column]')
    // Solo le colonne di questa board (con più board per progetto ognuna ha il suo trascinamento).
    if (!column || (containerRef.current?.current && !containerRef.current.current.contains(column))) return null
    const cards = [...column.querySelectorAll<HTMLElement>('[data-card]')]
    let index = cards.length
    for (let i = 0; i < cards.length; i++) {
      const rect = cards[i].getBoundingClientRect()
      if (y < rect.top + rect.height / 2) {
        index = i
        break
      }
    }
    return { columnId: Number(column.dataset.column), index }
  }

  const start = (x: number, y: number) => {
    const p = pending.current
    if (!p) return
    const state: DragState = { task: p.task, x, y, offsetX: p.startX - p.rect.left, offsetY: p.startY - p.rect.top, width: p.rect.width, height: p.rect.height }
    dragRef.current = state
    setDrag(state)
    const hit = hitTest(x, y)
    targetRef.current = hit
    setTarget(hit)
    justDragged.current = true
    pointer.current = { x, y }
    autoScroll()
  }

  /**
   * Vicino ai bordi della colonna (sopra/sotto) o della board (sinistra/destra) scorre
   * da solo, più veloce quanto più si è vicini al bordo; poi ricalcola la destinazione.
   */
  const autoScroll = () => {
    cancelAnimationFrame(scrollFrame.current)
    const step = () => {
      if (!dragRef.current) return
      const { x, y } = pointer.current
      const speed = (distance: number) => Math.ceil(((EDGE - distance) / EDGE) * MAX_SPEED)
      let moved = false

      const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column]')?.querySelector<HTMLElement>('[data-column-scroll]')
      if (column) {
        const r = column.getBoundingClientRect()
        if (y < r.top + EDGE && column.scrollTop > 0) {
          column.scrollTop -= speed(Math.max(0, y - r.top))
          moved = true
        } else if (y > r.bottom - EDGE && column.scrollTop + column.clientHeight < column.scrollHeight) {
          column.scrollTop += speed(Math.max(0, r.bottom - y))
          moved = true
        }
      }

      const board = containerRef.current?.current?.querySelector<HTMLElement>('[data-board-scroll]')
      if (board) {
        const r = board.getBoundingClientRect()
        if (x < r.left + EDGE && board.scrollLeft > 0) {
          board.scrollLeft -= speed(Math.max(0, x - r.left))
          moved = true
        } else if (x > r.right - EDGE && board.scrollLeft + board.clientWidth < board.scrollWidth) {
          board.scrollLeft += speed(Math.max(0, r.right - x))
          moved = true
        }
      }

      if (moved) {
        const hit = hitTest(x, y)
        if (hit && (hit.columnId !== targetRef.current?.columnId || hit.index !== targetRef.current?.index)) {
          targetRef.current = hit
          setTarget(hit)
        }
      }
      scrollFrame.current = requestAnimationFrame(step)
    }
    scrollFrame.current = requestAnimationFrame(step)
  }

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const p = pending.current
      pointer.current = { x: e.clientX, y: e.clientY }
      if (dragRef.current) {
        const next = { ...dragRef.current, x: e.clientX, y: e.clientY }
        dragRef.current = next
        setDrag(next)
        const hit = hitTest(e.clientX, e.clientY)
        if (hit && (hit.columnId !== targetRef.current?.columnId || hit.index !== targetRef.current?.index)) {
          targetRef.current = hit
          setTarget(hit)
        }
        return
      }
      if (!p) return
      const moved = Math.hypot(e.clientX - p.startX, e.clientY - p.startY)
      if (p.touch) {
        // Col dito: se si muove prima della pressione prolungata è uno scorrimento.
        if (!p.armed && moved > DRAG_THRESHOLD * 2) cancel()
        else if (p.armed && moved > 2) start(e.clientX, e.clientY)
      } else if (moved > DRAG_THRESHOLD) {
        start(e.clientX, e.clientY)
      }
    }
    const up = () => {
      const state = dragRef.current
      const hit = targetRef.current
      cancel()
      if (state && hit) dropRef.current(state.task, hit)
    }
    const preventScroll = (e: TouchEvent) => {
      if (dragRef.current || pending.current?.armed) e.preventDefault()
    }
    const cancel = () => {
      cancelAnimationFrame(scrollFrame.current)
      if (pending.current?.timer) window.clearTimeout(pending.current.timer)
      pending.current = null
      dragRef.current = null
      targetRef.current = null
      setDrag(null)
      setTarget(null)
      document.body.style.userSelect = ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('touchmove', preventScroll, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('touchmove', preventScroll)
    }
  }, [])

  /** Da collegare all'onPointerDown della scheda. */
  const onPointerDown = (task: Task) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    justDragged.current = false
    const touch = e.pointerType === 'touch'
    const rect = e.currentTarget.getBoundingClientRect()
    pending.current = { task, startX: e.clientX, startY: e.clientY, rect, touch, timer: null, armed: !touch }
    document.body.style.userSelect = 'none'
    if (touch) {
      pending.current.timer = window.setTimeout(() => {
        if (pending.current) {
          pending.current.armed = true
          navigator.vibrate?.(10)
          start(pending.current.startX, pending.current.startY)
        }
      }, TOUCH_HOLD_MS)
    }
  }

  /** True se l'ultimo gesto è stato un trascinamento (il clic va ignorato). */
  const consumeClick = () => {
    const dragged = justDragged.current
    justDragged.current = false
    return dragged
  }

  return { drag, target, onPointerDown, consumeClick }
}
