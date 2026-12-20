import { Fragment } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useOverview, useSyncAll } from '@/api/projects'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useLayout } from '@/hooks/useLayout'
import { useTaskDialog } from '@/stores/taskDialog'
import { useSearchDialog } from '@/stores/search'
import { useTheme } from '@/stores/theme'
import { SIDEBAR_NEXT, useUi, type SidebarMode } from '@/stores/ui'
import { searchShortcut, cn } from '@/lib/utils'
import { useCrumbs } from './useCrumbs'

const MODE_KEY: Record<SidebarMode, string> = { full: 'nav.sidebarFull', rail: 'nav.sidebarRail', hidden: 'nav.sidebarHidden' }
const NEXT_KEY: Record<SidebarMode, string> = { full: 'nav.sidebarToRail', rail: 'nav.sidebarToHidden', hidden: 'nav.sidebarToFull' }

/** Barra strumenti di vetro in alto: barra laterale, indietro, percorso, ricerca, sincronizza, tema, notifiche, nuovo task. */
export function Toolbar({ sidebar }: { sidebar: SidebarMode }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const layout = useLayout()
  const { crumbs, canBack, backTo } = useCrumbs()
  const setSidebar = useUi((s) => s.setSidebar)
  const notifOpen = useUi((s) => s.notifOpen)
  const setNotifOpen = useUi((s) => s.setNotifOpen)
  const setSearch = useSearchDialog((s) => s.setOpen)
  const openNew = useTaskDialog((s) => s.openNew)
  const theme = useTheme()
  const overview = useOverview()
  const sync = useSyncAll()
  const unread = overview.data?.counters.unread_notifications ?? 0
  const dark = document.documentElement.classList.contains('dark')
  const action = t(NEXT_KEY[sidebar])
  const mode = t(MODE_KEY[sidebar])

  const goBack = () => {
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
    else navigate(backTo)
  }

  return (
    <header className="toolbar glass">
      <button
        type="button"
        className="ibtn q"
        aria-label={t('nav.sidebarLabel', { mode, action })}
        title={t('nav.sidebarHint', { action, key: searchShortcut.startsWith('⌘') ? '⌘\\' : 'Ctrl \\' })}
        onClick={() => setSidebar(SIDEBAR_NEXT[sidebar])}
      >
        <Icon name="sidebar" />
      </button>
      {canBack ? (
        <button type="button" className="ibtn" aria-label={t('nav.back')} title={t('nav.back')} onClick={goBack}>
          <Icon name="left" />
        </button>
      ) : null}
      <nav className="crumb grow" aria-label={t('nav.path')} key={location.pathname}>
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i ? <Icon name="right" size="s" /> : null}
            {c.to ? (
              <button type="button" onClick={() => navigate(c.to!)}>
                {c.label}
              </button>
            ) : (
              <span className="cur">{c.label}</span>
            )}
          </Fragment>
        ))}
      </nav>
      {layout === 'desktop' ? (
        <button type="button" className="searchbox" style={{ width: 280 }} onClick={() => setSearch(true)}>
          <Icon name="search" size="s" />
          <span className="grow">{t('nav.searchPlaceholder')}</span>
          <span className="kbd">{searchShortcut}</span>
        </button>
      ) : (
        <button type="button" className="ibtn" aria-label={t('nav.searchShort')} title={t('nav.searchShort')} onClick={() => setSearch(true)}>
          <Icon name="search" />
        </button>
      )}
      <button
        type="button"
        className={cn('ibtn', sync.isPending && 'syncing')}
        aria-label={t('nav.sync')}
        title={t('nav.sync')}
        onClick={() => sync.mutate(undefined, { onSuccess: () => toast.success(t('nav.syncDone')) })}
      >
        <Icon name="sync" />
      </button>
      <button
        type="button"
        className="ibtn"
        aria-label={dark ? t('nav.toLight') : t('nav.toDark')}
        title={dark ? t('nav.toLight') : t('nav.toDark')}
        onClick={() => theme.setPreference(dark ? 'light' : 'dark')}
      >
        <Icon name={dark ? 'sun' : 'moon'} />
      </button>
      <button
        type="button"
        className={cn('ibtn q notifbell', notifOpen && 'on')}
        aria-haspopup="dialog"
        aria-expanded={notifOpen}
        aria-label={unread ? t('nav.notificationsUnread', { count: unread }) : t('nav.notifications')}
        title={t('nav.notifications')}
        onClick={() => setNotifOpen(!notifOpen)}
      >
        <Icon name="bell" />
        {unread ? <span className="pip">{unread}</span> : null}
      </button>
      <Button variant="primary" onClick={() => openNew()}>
        <Icon name="plus" size="s" />
        {layout === 'desktop' ? t('nav.newTask') : null}
      </Button>
    </header>
  )
}
