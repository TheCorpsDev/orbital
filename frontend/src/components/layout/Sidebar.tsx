import { useEffect } from 'react'
import { NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { UserAvatar } from '@/components/ui/UserAvatar'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useMe, useLogout } from '@/api/auth'
import { errorMessage } from '@/api/client'
import { useIssues } from '@/api/issues'
import { useOverview, useReorderProjects } from '@/api/projects'
import { OrbitalTile } from '@/components/brand/OrbitalMark'
import { DragGrid } from '@/components/ui/DragGrid'
import { moveId } from '@/lib/moveId'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { useOverlayContainer } from './overlayContext'
import { searchShortcut } from '@/lib/utils'
import { useScrollEdges } from '@/hooks/useScrollEdges'
import { useSearchDialog } from '@/stores/search'
import { cn } from '@/lib/utils'
import type { ProjectCi } from '@/types/api'

interface NavEntry {
  label: string
  to: string
  icon: IconName
  /** Pagine che tengono acceso questa voce (oltre a quella esatta). */
  also?: string[]
  badge?: 'updates' | 'failed' | 'issues'
  tone?: 'w' | 'f'
}

const NAV: NavEntry[] = [
  { label: 'nav.overview', to: '/', icon: 'grid', also: ['/panoramica'] },
  { label: 'nav.dependabot', to: '/dependabot', icon: 'bot', also: ['/pull-request/:id'], badge: 'updates', tone: 'w' },
  { label: 'nav.actions', to: '/actions', icon: 'play', also: ['/actions/:id'], badge: 'failed', tone: 'f' },
  { label: 'nav.issues', to: '/issue', icon: 'issue', badge: 'issues' },
  { label: 'nav.board', to: '/board', icon: 'board', also: ['/board/impostazioni'] },
]

/** Altezza della dissolvenza ai bordi dell'elenco progetti quando scorre (uguale a `--side-fade` in orbital.css). */
const LIST_FADE = 24

const CI_DOT: Record<ProjectCi, string> = { ok: 'd-ok', fail: 'd-fail', run: 'd-warn', none: '' }

/**
 * Barra laterale di vetro (desktop e tablet): marchio, ricerca, navigazione, progetti seguiti,
 * impostazioni e account. La modalità (completa, solo icone, nascosta) la decide la shell.
 */
export function Sidebar() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const overview = useOverview()
  const issues = useIssues()
  const me = useMe()
  const setSearch = useSearchDialog((s) => s.setOpen)
  const logout = useLogout()
  const container = useOverlayContainer()
  const user = me.data?.user
  const login = user?.login ?? user?.name ?? ''

  const counts = {
    updates: overview.data?.counters.updates ?? 0,
    failed: overview.data?.counters.failed_runs ?? 0,
    issues: issues.data?.length ?? 0,
  }
  const projects = overview.data?.projects ?? []
  const reorder = useReorderProjects()
  // Trascinando un progetto cambia l'ordine unico (anche widget Progetti e Impostazioni).
  const move = (from: number, to: number) => {
    const ids = moveId(projects.map((p) => p.id), projects[from].id, projects[to].id)
    reorder.mutate(ids, { onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })
  }
  // Solo l'elenco dei progetti scorre: sopra e sotto la barra resta ferma. Il progetto aperto resta in vista.
  // Presi uno per uno: tenuti in un oggetto insieme al ref, il linter di React li tratta tutti come ref.
  const { ref: listRef, edges, onScroll } = useScrollEdges<HTMLDivElement>()
  useEffect(() => {
    const box = listRef.current
    const on = box?.querySelector<HTMLElement>('.nav.on')
    if (!box || !on) return
    // Fuori dalla dissolvenza dei bordi, così il progetto aperto non resta sfumato.
    const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - LIST_FADE
    const bottom = top + on.offsetHeight + LIST_FADE * 2
    if (top < box.scrollTop) box.scrollTop = top
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
  }, [pathname, projects.length, listRef])
  const isOn = (e: NavEntry) =>
    pathname === e.to || (e.to === '/' && pathname === '/panoramica') || (e.also ?? []).some((p) => matchPath({ path: p }, pathname))

  return (
    <nav className="side glass" aria-label={t('nav.main')}>
      <div className="row logo-row" style={{ padding: '2px 4px 14px 8px', gap: 10 }}>
        <OrbitalTile size={32} radius={9} />
        <span className="lbl md" style={{ fontSize: 17, letterSpacing: '-.02em' }}>{t('app.name')}</span>
      </div>
      <button type="button" className="nav" onClick={() => setSearch(true)} aria-label={t('nav.searchShort')} title={t('nav.searchShort')}>
        <Icon name="search" />
        <span className="lbl">{t('nav.searchShort')}</span>
        <span className="cnt kbd">{searchShortcut}</span>
      </button>
      <div style={{ height: 8 }} />
      {NAV.map((e) => {
        const on = isOn(e)
        const n = e.badge ? counts[e.badge] : 0
        return (
          <NavLink
            key={e.to}
            to={e.to}
            end
            className={cn('nav', on && 'on')}
            aria-current={on ? 'page' : undefined}
            aria-label={t(e.label)}
            title={t(e.label)}
          >
            <Icon name={e.icon} />
            <span className="lbl">{t(e.label)}</span>
            {n ? <span className={cn('cnt', e.tone)}>{n}</span> : null}
          </NavLink>
        )
      })}
      <div className="sect">
        <span className="eyebrow">{t('nav.projects')}</span>
        <button type="button" className="ibtn q" style={{ width: 26, height: 26 }} aria-label={t('nav.projectsManage')} title={t('nav.projectsManage')} onClick={() => navigate('/impostazioni/progetti')}>
          <Icon name="plus" size="s" />
        </button>
      </div>
      <div
        ref={listRef}
        onScroll={onScroll}
        className={cn('side-projects', edges.up && 'more-up', edges.down && 'more-down')}
      >
        {projects.length === 0 ? (
          <span className="muted sm lbl" style={{ padding: '0 10px' }}>{t('nav.noProjects')}</span>
        ) : (
          <DragGrid
            className="col"
            style={{ gap: 2 }}
            items={projects}
            keyOf={(p) => p.id}
            onMove={move}
            render={(p) => (
            <NavLink to={`/progetti/${p.id}`} className={({ isActive }) => cn('nav', isActive && 'on')} aria-label={p.name} title={p.name}>
              <ProjectTile name={p.name} color={p.color ?? undefined} logo={p.logo_url} size={26} radius={8} />
              <span className="lbl ellipsis">{p.name}</span>
              <span className="cnt"><span className={cn('dot', CI_DOT[p.ci])} style={{ display: 'inline-block' }} /></span>
            </NavLink>
            )}
          />
        )}
      </div>
      <span className="grow" />
      <NavLink to="/impostazioni" className={({ isActive }) => cn('nav', isActive && 'on')} aria-label={t('nav.settings')} title={t('nav.settings')}>
        <Icon name="settings" />
        <span className="lbl">{t('nav.settings')}</span>
      </NavLink>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="nav" aria-label={t('nav.account')} title={login}>
          <span className="av" style={{ width: 24, height: 24, fontSize: 10 }}><UserAvatar user={user} /></span>
          <span className="lbl ellipsis">{login}</span>
          <Icon name="more" size="s" className="cnt" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal container={container}>
          <DropdownMenu.Content side="top" align="start" sideOffset={8} collisionPadding={8} className="menu rx glass-x pop" style={{ width: 240 }}>
            <div className="mh">{login} · GitHub</div>
            <DropdownMenu.Item className="mi" onSelect={() => navigate('/impostazioni/account')}>
              <Icon name="shield" size="s" className="muted" />
              <span className="grow">{t('nav.accountMenuSecurity')}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="mi" onSelect={() => navigate('/impostazioni/aspetto')}>
              <Icon name="sun" size="s" className="muted" />
              <span className="grow">{t('nav.accountMenuAppearance')}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="mi" onSelect={() => navigate('/installa')}>
              <Icon name="download" size="s" className="muted" />
              <span className="grow">{t('nav.accountMenuInstall')}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="sep" />
            <DropdownMenu.Item className="mi c-fail" onSelect={() => logout.mutate()}>
              <Icon name="logout" size="s" />
              <span className="grow">{t('nav.logout')}</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </nav>
  )
}
