import { useLayoutEffect, useRef, type HTMLAttributes, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Proprietà da spargere sulla maniglia di trascinamento di una riga (è un bottone). */
export type SortableHandleProps = Pick<HTMLAttributes<HTMLElement>, 'className'> & { 'data-handle': string; 'aria-roledescription': string }

interface DragState {
  idx: number
  y0: number
  y: number
  dy: number
  scale: number
  tops: number[]
  hs: number[]
  gap: number
  target: number
  rows: HTMLElement[]
  raf: number
}

interface SortableProps<T> {
  items: T[]
  keyOf: (item: T) => string | number
  /** Sposta l'elemento da `from` a `to`. */
  onMove: (from: number, to: number) => void
  render: (item: T, index: number, handle: SortableHandleProps) => ReactNode
  className?: string
}

const HANDLE: SortableHandleProps = { className: 'shandle', 'data-handle': '', 'aria-roledescription': 'maniglia di trascinamento' }

/**
 * Elenco riordinabile fluido: la riga presa segue il puntatore e le altre scivolano in tempo
 * reale. Lo spostamento avviene direttamente sugli elementi a ogni fotogramma; al rilascio si
 * salva l'ordine e la riga si posa nel nuovo posto senza scatti. Mouse e tocco dalla maniglia,
 * frecce su e giù da tastiera. Gli eventi si ascoltano sul contenitore (delega).
 */
export function Sortable<T>({ items, keyOf, onMove, render, className }: SortableProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const pending = useRef<{ key: string; at: number; off: number } | null>(null)

  // La riga si posa solo nel disegno con il nuovo ordine: quelli intermedi lasciano tutto com'è.
  useLayoutEffect(() => {
    const p = pending.current
    const root = rootRef.current
    if (!p || !root) return
    const rows = [...root.children] as HTMLElement[]
    if (rows[p.at]?.dataset.key !== p.key) return
    pending.current = null
    rows.forEach((el) => {
      el.classList.add('snoanim')
      el.style.translate = ''
      el.classList.remove('sdrag')
    })
    const el = rows.find((r) => r.dataset.key === p.key)
    if (el) {
      el.style.translate = `0 ${p.off}px`
      el.classList.add('ssettle')
    }
    void root.offsetHeight
    requestAnimationFrame(() => {
      rows.forEach((r) => {
        r.classList.remove('snoanim')
      })
      if (el) {
        el.style.translate = ''
        setTimeout(() => el.classList.remove('ssettle'), 280)
      }
    })
  })

  const place = (d: DragState) => {
    const shift = d.hs[d.idx] + d.gap
    d.rows.forEach((el, j) => {
      if (j === d.idx) return
      let tr = 0
      if (j > d.idx && j <= d.target) tr = -shift
      else if (j < d.idx && j >= d.target) tr = shift
      el.style.translate = tr ? `0 ${tr}px` : ''
    })
  }

  const step = (d: DragState) => {
    const last = d.tops.length - 1
    d.dy = Math.max(d.tops[0] - d.tops[d.idx] - 16, Math.min(d.tops[last] + d.hs[last] - d.tops[d.idx] - d.hs[d.idx] + 16, (d.y - d.y0) / d.scale))
    d.rows[d.idx].style.translate = `0 ${d.dy}px`
    const center = d.tops[d.idx] + d.dy + d.hs[d.idx] / 2
    let t = 0
    for (let j = 0; j < d.tops.length; j += 1) if (j !== d.idx && center > d.tops[j] + d.hs[j] / 2) t += 1
    if (t !== d.target) {
      d.target = t
      place(d)
    }
  }

  const finish = (d: DragState) => {
    step(d)
    rootRef.current?.classList.remove('sorting')
    const { idx, target, tops, hs, dy } = d
    const visual = tops[idx] + dy
    const newTop = target > idx ? tops[target] + hs[target] - hs[idx] : tops[target]
    if (target === idx) {
      const el = d.rows[idx]
      el.classList.remove('sdrag')
      el.classList.add('ssettle')
      el.style.translate = ''
      d.rows.forEach((r) => {
        r.style.translate = ''
      })
      setTimeout(() => el.classList.remove('ssettle'), 280)
      return
    }
    pending.current = { key: String(keyOf(items[idx])), at: target, off: visual - newTop }
    onMove(idx, target)
  }

  const begin = (e: ReactPointerEvent<HTMLElement>, i: number) => {
    const root = rootRef.current
    if (!root || e.button > 0 || drag.current) return
    e.preventDefault()
    const rows = [...root.children] as HTMLElement[]
    const box = root.getBoundingClientRect()
    const scale = box.height / (root.offsetHeight || 1) || 1
    const tops = rows.map((r) => (r.getBoundingClientRect().top - box.top) / scale)
    const hs = rows.map((r) => r.getBoundingClientRect().height / scale)
    const gap = rows.length > 1 ? Math.max(0, tops[1] - tops[0] - hs[0]) : 0
    const d: DragState = { idx: i, y0: e.clientY, y: e.clientY, dy: 0, scale, tops, hs, gap, target: i, rows, raf: 0 }
    drag.current = d
    rows[i].classList.add('sdrag')
    root.classList.add('sorting')
    const move = (ev: PointerEvent) => {
      ev.preventDefault()
      d.y = ev.clientY
      if (d.raf) return
      d.raf = requestAnimationFrame(() => {
        d.raf = 0
        step(d)
      })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      drag.current = null
      if (d.raf) {
        cancelAnimationFrame(d.raf)
        d.raf = 0
      }
      finish(d)
    }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const rowIndex = (target: EventTarget) => {
    const handle = (target as Element).closest('[data-handle]')
    const row = handle?.closest('.srow') as HTMLElement | null
    if (!handle || !row || row.parentElement !== rootRef.current) return -1
    return [...rootRef.current!.children].indexOf(row)
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const i = rowIndex(e.target)
    if (i >= 0) begin(e, i)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = rowIndex(e.target)
    if (i < 0) return
    if (e.key === 'ArrowUp' && i > 0) {
      e.preventDefault()
      onMove(i, i - 1)
    }
    if (e.key === 'ArrowDown' && i < items.length - 1) {
      e.preventDefault()
      onMove(i, i + 1)
    }
  }

  return (
    <div ref={rootRef} className={cn('sortable', className)} onPointerDown={onPointerDown} onKeyDown={onKeyDown}>
      {items.map((it, i) => {
        const k = String(keyOf(it))
        return (
          <div key={k} data-key={k} className="srow">
            {render(it, i, HANDLE)}
          </div>
        )
      })}
    </div>
  )
}
