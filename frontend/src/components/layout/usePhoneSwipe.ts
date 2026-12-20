import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PHONE_TABS } from './navigation'
import { markSwipeNavigation } from './swipeState'

/** Elementi che gestiscono già il gesto orizzontale da soli: lì lo scorrimento tra le schede non parte. */
const SKIP = '.dgrid-on,.hscroll,.kanban,.seg,.pfilters,.fscroll,input,textarea,select,.sortable,.dash.edit,.bsheet,.scrim,.menu,.modal,.colstrip,.log,.code,.wresize,.wgrip,.shandle,.switch'

/**
 * Gesti orizzontali sul telefono, come nel mockup: scorrere a destra e a sinistra porta alla scheda vicina
 * (Oggi, Progetti, Board, Cerca); dal bordo sinistro, in una pagina aperta da una scheda, si torna indietro.
 * La pagina segue il dito e quella vicina scorre insieme (visibile ai lati, più lenta all'indietro);
 * rilasciando oltre un terzo della larghezza, o con un gesto veloce, la pagina esce e cambia.
 * Gli aggiornamenti passano da un solo fotogramma per volta, per restare fluidi.
 */
export function usePhoneSwipe(setPeek: (on: boolean) => void) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const busy = useRef(false)
  // Rimette in posizione la pagina uscita solo quando quella nuova è già disegnata: nessun lampo in mezzo.
  const settle = useRef<(() => void) | null>(null)
  useLayoutEffect(() => {
    const run = settle.current
    settle.current = null
    run?.()
  }, [pathname])
  const here = PHONE_TABS.findIndex((t) => (t.to === '/' ? pathname === '/' || pathname === '/panoramica' : t.to === pathname))

  return (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy.current || e.button > 0 || (e.target as Element).closest(SKIP)) return
    const wrap = e.currentTarget
    const w = wrap.offsetWidth || 390
    const box = wrap.getBoundingClientRect()
    const scale = box.width / w || 1
    const isTab = here >= 0
    const startX = (e.clientX - box.left) / scale
    if (!isTab && startX > 40) return
    busy.current = true
    const g = { x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, mode: null as null | 'h' | 'v', raf: 0 }
    const peeks = () => [...(wrap.parentElement?.querySelectorAll<HTMLElement>(':scope > .ppeek') ?? [])]

    const apply = () => {
      g.raf = 0
      let dx = g.dx
      if (isTab) {
        const edge = (here === 0 && dx > 0) || (here === PHONE_TABS.length - 1 && dx < 0)
        dx = edge ? dx * 0.28 : Math.max(-w, Math.min(w, dx))
      } else dx = Math.max(0, Math.min(w, dx))
      wrap.style.transform = `translate3d(${dx}px,0,0)`
      peeks().forEach((el) => {
        const left = el.dataset.side === 'left'
        el.classList.add('swiping')
        // la pagina "indietro" scorre più lenta, come su iOS
        const x = isTab ? (left ? dx - w : dx + w) : (dx - w) * 0.3
        el.style.transform = `translate3d(${x}px,0,0)`
      })
    }

    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - g.x0) / scale
      const dy = (ev.clientY - g.y0) / scale
      if (!g.mode) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        g.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v'
        if (g.mode === 'h') {
          wrap.classList.add('swiping')
          document.body.classList.add('kdragging')
          setPeek(true)
        }
      }
      if (g.mode !== 'h') return
      ev.preventDefault()
      g.dx = dx
      if (!g.raf) g.raf = requestAnimationFrame(apply)
    }

    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      busy.current = false
      if (g.mode !== 'h') return
      if (g.raf) cancelAnimationFrame(g.raf)
      document.body.classList.remove('kdragging')
      const v = g.dx / Math.max(1, performance.now() - g.t0)
      const far = Math.abs(g.dx) > w * 0.33 || Math.abs(v) > 0.55
      let target: string | -1 | null = null
      let dir = 0
      if (isTab && far) {
        if (g.dx < 0 && here < PHONE_TABS.length - 1) {
          target = PHONE_TABS[here + 1].to
          dir = -1
        }
        if (g.dx > 0 && here > 0) {
          target = PHONE_TABS[here - 1].to
          dir = 1
        }
      } else if (!isTab && far && g.dx > 0) {
        dir = 1
        target = -1
      }
      // un clic subito dopo il gesto non deve attivare niente
      const block = (ev: Event) => {
        ev.stopPropagation()
        ev.preventDefault()
      }
      window.addEventListener('click', block, true)
      setTimeout(() => window.removeEventListener('click', block, true), 0)
      wrap.classList.remove('swiping')

      if (target === null) {
        wrap.classList.add('swipe-back')
        wrap.style.transform = ''
        peeks().forEach((el) => {
          el.classList.remove('swiping')
          el.classList.add('swipe-back')
          const left = el.dataset.side === 'left'
          el.style.transform = `translate3d(${isTab ? (left ? -w : w) : -w * 0.3}px,0,0)`
        })
        setTimeout(() => {
          wrap.classList.remove('swipe-back')
          setPeek(false)
        }, 270)
        return
      }

      busy.current = true
      wrap.classList.add('swipe-out')
      wrap.style.transform = `translate3d(${dir * w}px,0,0)`
      const side = dir > 0 ? 'left' : 'right'
      peeks().forEach((el) => {
        el.classList.remove('swiping')
        el.classList.add('swipe-out')
        if (el.dataset.side === side) el.style.transform = 'translate3d(0,0,0)'
      })
      setTimeout(() => {
        const reset = () => {
          wrap.style.transition = 'none'
          wrap.classList.remove('swipe-out')
          wrap.style.transform = ''
          void wrap.offsetHeight
          requestAnimationFrame(() => requestAnimationFrame(() => (wrap.style.transition = '')))
          setPeek(false)
          busy.current = false
        }
        // La pagina uscita resta fuori schermo finché la nuova non è sul posto (quella vicina la sostituisce senza scatti).
        settle.current = reset
        markSwipeNavigation()
        if (target === -1) navigate(-1)
        else navigate(target as string)
        // Rete di sicurezza: se l'indirizzo non cambia, si rimette tutto a posto comunque.
        setTimeout(() => {
          if (settle.current === reset) {
            settle.current = null
            reset()
          }
        }, 500)
      }, 230)
    }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
}
