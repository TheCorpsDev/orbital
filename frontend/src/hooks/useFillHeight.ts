import { useEffect, useRef, useState } from 'react'

/**
 * Altezza che fa arrivare un elemento fino in fondo alla finestra (meno un margine),
 * ricalcolata quando cambia la finestra. Serve alla Kanban per avere colonne di
 * altezza fissa che scorrono al loro interno invece di allungare la pagina.
 */
export function useFillHeight<T extends HTMLElement>(bottomGap: number, min = 360) {
  const ref = useRef<T>(null)
  const [height, setHeight] = useState(min)

  useEffect(() => {
    const measure = () => {
      if (!ref.current) return
      const top = ref.current.getBoundingClientRect().top + window.scrollY
      setHeight(Math.max(min, Math.floor(window.innerHeight - top - bottomGap)))
    }
    const frame = requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
    }
  }, [bottomGap, min])

  return { ref, height }
}
