import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useLayout } from '@/hooks/useLayout'
import { SIDEBAR_NEXT, useUi, type SidebarMode } from '@/stores/ui'
import { Banners } from './Banners'
import { NotificationsPopover } from './NotificationsPopover'
import { PageOutlet } from './PageOutlet'
import { Sidebar } from './Sidebar'
import { Toolbar } from './Toolbar'
import { cn } from '@/lib/utils'

/** Modo effettivo della barra: sul tablet «completa» diventa «solo icone». */
function useSidebarMode(): SidebarMode {
  const layout = useLayout()
  const mode = useUi((s) => s.sidebar)
  return layout === 'tablet' && mode === 'full' ? 'rail' : mode
}

/** Guscio di desktop e tablet: barra laterale di vetro, barra strumenti e contenuto che scorre. */
export function DesktopShell() {
  const { pathname } = useLocation()
  const sidebar = useSidebarMode()
  const setSidebar = useUi((s) => s.setSidebar)
  const notifOpen = useUi((s) => s.notifOpen)
  const content = useRef<HTMLElement>(null)

  useEffect(() => {
    content.current?.scrollTo({ top: 0 })
  }, [pathname])

  // ⌘\ / Ctrl+\ fa girare la barra laterale.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        setSidebar(SIDEBAR_NEXT[sidebar])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebar, setSidebar])

  return (
    <div className={cn('layer shell', `side-${sidebar}`)}>
      <Sidebar />
      <div className="main">
        <Toolbar sidebar={sidebar} />
        <main className="content" ref={content} id="content">
          <Banners />
          <PageOutlet />
        </main>
      </div>
      {notifOpen ? <NotificationsPopover /> : null}
    </div>
  )
}
