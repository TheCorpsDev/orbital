import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigationType } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useOverview } from '@/api/projects'
import { Icon } from '@/components/ui/Icon'
import { PHONE_TABS } from './navigation'
import { cn } from '@/lib/utils'
import { Banners } from './Banners'
import { PageOutlet } from './PageOutlet'
import { PeekPage } from './PeekPage'
import { usePhoneSwipe } from './usePhoneSwipe'

/** Attesa dopo un cambio pagina prima di preparare le pagine vicine (la nuova pagina si disegna prima). */
const WARM_DELAY_MS = 700

/** Pagine che mostrano la barra a capsula in basso. */
const WITH_TABS = ['/', '/panoramica', '/progetti', '/board', '/cerca', '/altro', '/notifiche']

/** Guscio del telefono: pagina a tutto schermo e barra a capsula di vetro con quattro schede. */
export function PhoneShell() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const overview = useOverview()
  const n = (overview.data?.counters.unread_notifications ?? 0) + (overview.data?.counters.failed_runs ?? 0)
  const [peek, setPeek] = useState(false)
  const swipe = usePhoneSwipe(setPeek)
  // Le pagine vicine si preparano a pagina ferma, così all'inizio del gesto c'è solo da spostarle.
  const [warmFor, setWarmFor] = useState<string | null>(null)
  useEffect(() => {
    const id = window.setTimeout(() => setWarmFor(pathname), WARM_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [pathname])
  const side = peek || warmFor === pathname
  // Pagine visitate, per mostrare ai lati «quella di prima» mentre si trascina dal bordo.
  const navType = useNavigationType()
  const [visited, setVisited] = useState<string[]>([])
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current === pathname) return
    const from = last.current
    last.current = pathname
    if (navType === 'PUSH') setVisited((v) => [...v, from])
    else if (navType === 'POP') setVisited((v) => v.slice(0, -1))
  }, [pathname, navType])
  const here = PHONE_TABS.findIndex((tab) => (tab.to === '/' ? pathname === '/' || pathname === '/panoramica' : tab.to === pathname))
  const prevRoute = visited[visited.length - 1] ?? '/'
  const peekLeft = side ? (here > 0 ? PHONE_TABS[here - 1].to : here < 0 ? prevRoute : null) : null
  const peekRight = side && here >= 0 && here < PHONE_TABS.length - 1 ? PHONE_TABS[here + 1].to : null
  const showTabs = WITH_TABS.includes(pathname) || pathname === '/impostazioni'

  return (
    <div className="layer" style={{ position: 'relative' }}>
      {peekLeft ? (
        <div className="ppeek" data-side="left" aria-hidden="true" inert key="peek-left">
          <PeekPage to={peekLeft} />
        </div>
      ) : null}
      {peekRight ? (
        <div className="ppeek" data-side="right" aria-hidden="true" inert key="peek-right">
          <PeekPage to={peekRight} />
        </div>
      ) : null}
      <div className="pswipe" onPointerDown={swipe}>
        <PageOutlet />
      </div>
      {/* Avvisi (offline, nuova versione) in basso, sopra la barra: in cima finirebbero sotto la status bar, fuori portata */}
      <div className={cn('pbanners', !showTabs && 'notabs')}>
        <Banners floating />
      </div>
      {showTabs ? (
        <nav className="tabbar glass-x" aria-label={t('nav.main')}>
          {PHONE_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end
              className={({ isActive }) => cn('tab', (isActive || (tab.to === '/' && pathname === '/panoramica')) && 'on')}
            >
              <span className="tico">
                <Icon name={tab.icon} />
                {tab.to === '/' && n ? <span className="pip">{n}</span> : null}
              </span>
              <span className="tlbl">{t(tab.label)}</span>
            </NavLink>
          ))}
        </nav>
      ) : null}
    </div>
  )
}
