import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Spostamento del mouse oltre il quale il clic diventa trascinamento. */
const MOUSE_THRESHOLD = 6
/** Pressione prolungata che avvia il trascinamento al tocco (prima lo scorrimento della pagina resta libero). */
const LONG_PRESS_MS = 320
/** Movimento del dito che annulla la pressione prolungata: è uno scorrimento. */
const TOUCH_SLOP = 8
/** Durata dell'assestamento della scheda al rilascio. */
const SETTLE_MS = 280

interface Slot {
  x: number
  y: number
  w: number
  h: number
}

interface DragState {
  idx: number
  x0: number
  y0: number
  dx: number
  dy: number
  scale: number
  slots: Slot[]
  els: HTMLElement[]
  target: number
  raf: number
}

interface DragGridProps<T> {
  items: T[]
  keyOf: (item: T) => string | number
  /** Sposta l'elemento da `from` a `to`. */
  onMove: (from: number, to: number) => void
  render: (item: T, index: number) => ReactNode
  className?: string
  style?: CSSProperties
  /** Senza trascinamento (es. dashboard in modifica): gli elementi restano solo cliccabili. */
  disabled?: boolean
}

/**
 * Griglia o lista riordinabile prendendo direttamente l'elemento: la scheda si alza e segue il puntatore,
 * le altre scivolano in tempo reale nei posti liberi. Col mouse il trascinamento parte dopo pochi pixel
 * (il clic semplice resta un clic); al tocco dopo una pressione prolungata. Funziona in due dimensioni:
 * il posto di arrivo è quello il cui centro è più vicino al centro della scheda presa.
 */
export function DragGrid<T>({ items, keyOf, onMove, render, className, style, disabled = false }: DragGridProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const pending = useRef<{ key: string; at: number; ox: number; oy: number } | null>(null)

  // Dopo il salvataggio la scheda parte da dove è stata lasciata e si posa nel nuovo posto. Si aspetta il
  // disegno con il nuovo ordine: quelli intermedi (es. lo stato del salvataggio) lasciano tutto com'è.
  useLayoutEffect(() => {
    const p = pending.current
    const root = rootRef.current
    if (!p || !root) return
    const els = [...root.children] as HTMLElement[]
    if (els[p.at]?.dataset.key !== p.key) return
    pending.current = null
    els.forEach((el) => {
      el.classList.add('gnoanim')
      el.style.translate = ''
      el.classList.remove('gdrag')
    })
    const el = els.find((r) => r.dataset.key === p.key)
    if (el) {
      el.style.translate = `${p.ox}px ${p.oy}px`
      el.classList.add('gsettle')
    }
    void root.offsetHeight
    requestAnimationFrame(() => {
      els.forEach((r) => {
        r.classList.remove('gnoanim')
      })
      if (el) {
        el.style.translate = ''
        setTimeout(() => el.classList.remove('gsettle'), SETTLE_MS)
      }
    })
  })

  /** Ordine risultante spostando `idx` in `target`: per ogni posizione, l'indice originale dell'elemento. */
  const orderFor = (n: number, idx: number, target: number) => {
    const order = [...Array(n).keys()]
    order.splice(idx, 1)
    order.splice(target, 0, idx)
    return order
  }

  const place = (d: DragState) => {
    const order = orderFor(d.els.length, d.idx, d.target)
    order.forEach((orig, slot) => {
      if (orig === d.idx) return
      const from = d.slots[orig]
      const to = d.slots[slot]
      const tx = to.x - from.x
      const ty = to.y - from.y
      d.els[orig].style.translate = tx || ty ? `${tx}px ${ty}px` : ''
    })
  }

  const step = (d: DragState) => {
    d.els[d.idx].style.translate = `${d.dx}px ${d.dy}px`
    const me = d.slots[d.idx]
    const cx = me.x + d.dx + me.w / 2
    const cy = me.y + d.dy + me.h / 2
    let best = d.target
    let bestDist = Infinity
    d.slots.forEach((s, i) => {
      const dist = (s.x + s.w / 2 - cx) ** 2 + (s.y + s.h / 2 - cy) ** 2
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    if (best !== d.target) {
      d.target = best
      place(d)
    }
  }

  const finish = (d: DragState) => {
    step(d)
    rootRef.current?.classList.remove('gsorting')
    const { idx, target, slots, dx, dy } = d
    const el = d.els[idx]
    if (target === idx) {
      el.classList.remove('gdrag')
      el.classList.add('gsettle')
      d.els.forEach((r) => {
        r.style.translate = ''
      })
      setTimeout(() => el.classList.remove('gsettle'), SETTLE_MS)
      return
    }
    pending.current = { key: el.dataset.key ?? '', at: target, ox: slots[idx].x + dx - slots[target].x, oy: slots[idx].y + dy - slots[target].y }
    onMove(idx, target)
  }

  /** Il trascinamento è partito: misura i posti, alza la scheda e segue il puntatore fino al rilascio. */
  const start = (i: number, x0: number, y0: number, x: number, y: number) => {
    const root = rootRef.current
    if (!root) return null
    const els = [...root.children] as HTMLElement[]
    const box = root.getBoundingClientRect()
    const scale = box.width / (root.offsetWidth || 1) || 1
    const slots = els.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: (r.left - box.left) / scale, y: (r.top - box.top) / scale, w: r.width / scale, h: r.height / scale }
    })
    const d: DragState = { idx: i, x0, y0, dx: (x - x0) / scale, dy: (y - y0) / scale, scale, slots, els, target: i, raf: 0 }
    drag.current = d
    els[i].classList.add('gdrag')
    root.classList.add('gsorting')
    step(d)
    return d
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    if (disabled || !root || e.button > 0 || drag.current) return
    const item = (e.target as Element).closest('.gitem')
    if (!item || item.parentElement !== root) return
    const i = [...root.children].indexOf(item)
    const touch = e.pointerType !== 'mouse'
    const x0 = e.clientX
    const y0 = e.clientY
    let d: DragState | null = null
    let timer = 0

    // Durante il trascinamento al tocco la pagina non deve scorrere.
    const blockScroll = (ev: TouchEvent) => {
      if (d) ev.preventDefault()
    }
    const blockClick = (ev: Event) => {
      ev.stopPropagation()
      ev.preventDefault()
    }
    const move = (ev: PointerEvent) => {
      if (!d) {
        const far = Math.hypot(ev.clientX - x0, ev.clientY - y0)
        if (touch) {
          if (far > TOUCH_SLOP) cleanup()
          return
        }
        if (far < MOUSE_THRESHOLD) return
        d = start(i, x0, y0, ev.clientX, ev.clientY)
        return
      }
      ev.preventDefault()
      d.dx = (ev.clientX - d.x0) / d.scale
      d.dy = (ev.clientY - d.y0) / d.scale
      if (d.raf) return
      const cur = d
      cur.raf = requestAnimationFrame(() => {
        cur.raf = 0
        step(cur)
      })
    }
    const up = () => {
      const was = d
      cleanup()
      if (!was) return
      if (was.raf) cancelAnimationFrame(was.raf)
      // il clic che segue il rilascio non deve aprire il progetto
      window.addEventListener('click', blockClick, true)
      setTimeout(() => window.removeEventListener('click', blockClick, true), 0)
      finish(was)
    }
    const cleanup = () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('touchmove', blockScroll)
      drag.current = null
    }
    if (touch) {
      timer = window.setTimeout(() => {
        d = start(i, x0, y0, x0, y0)
        navigator.vibrate?.(10)
      }, LONG_PRESS_MS)
    }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('touchmove', blockScroll, { passive: false })
  }

  return (
    <div ref={rootRef} className={cn('dgrid', !disabled && 'dgrid-on', className)} style={style} onPointerDown={onPointerDown}>
      {items.map((it, i) => {
        const k = String(keyOf(it))
        return (
          <div key={k} data-key={k} className="gitem">
            {render(it, i)}
          </div>
        )
      })}
    </div>
  )
}
