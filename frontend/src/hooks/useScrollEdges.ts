import { useCallback, useEffect, useRef, useState } from 'react'

/** Margine sotto il quale un bordo conta come raggiunto (arrotondamenti dei pixel frazionari). */
const EDGE_TOLERANCE = 2

/** Dice se un contenitore scorrevole ha altro contenuto sopra e/o sotto la parte visibile. */
export interface ScrollEdges {
  up: boolean
  down: boolean
}

/**
 * Segue un contenitore a scorrimento verticale e indica se ci sono elementi nascosti sopra o sotto,
 * per mostrare la dissolvenza solo dal lato dove la lista continua. Si aggiorna allo scorrimento,
 * quando cambia la misura del contenitore e quando cambiano i figli.
 */
export function useScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [edges, setEdges] = useState<ScrollEdges>({ up: false, down: false })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const up = el.scrollTop > EDGE_TOLERANCE
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - EDGE_TOLERANCE
    setEdges((prev) => (prev.up === up && prev.down === down ? prev : { up, down }))
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    const children = new MutationObserver(() => {
      measure()
      ;[...el.children].forEach((c) => resize.observe(c))
    })
    children.observe(el, { childList: true, subtree: true })
    ;[...el.children].forEach((c) => resize.observe(c))
    return () => {
      resize.disconnect()
      children.disconnect()
    }
  }, [measure])

  return { ref, edges, onScroll: measure }
}
