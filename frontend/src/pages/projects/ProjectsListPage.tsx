import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useOverview } from '@/api/projects'
import { useTasks } from '@/api/tasks'
import { Bars, IconButton } from '@/components/ui/Bits'
import { CI_LOOK } from '@/components/ui/bitsData'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { GroupFilterBar } from '@/components/filters/GroupFilterBar'
import { FiltersSheet } from '@/components/filters/FiltersSheet'
import { Screen } from '@/components/layout/Screen'
import { useLayout } from '@/hooks/useLayout'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { useFilters } from '@/stores/filters'
import { filterProjects } from '@/pages/overview/projectFilters'

/** «Progetti» sul telefono: ricerca, tag e l'elenco dei progetti con CI e contatori. */
export function ProjectsListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const overview = useOverview()
  const tasks = useTasks({})
  const layout = useLayout()
  const filters = useFilters()
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState(false)
  const all = overview.data?.projects ?? []
  const list = filterProjects(all, filters).filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
  const openTasks = (id: number) => (tasks.data ?? []).filter((x) => x.project?.id === id && x.status !== 'done' && x.status !== 'released').length
  const sortLabel = t(`filters.sort${filters.sort.charAt(0).toUpperCase()}${filters.sort.slice(1)}`)

  // Sul desktop i progetti stanno nella Panoramica.
  if (layout !== 'phone') return <Navigate to="/" replace />

  return (
    <Screen
      tabRoot
      title={t('nav.projects')}
      right={
        <>
          <IconButton icon="filter" label={t('filters.title')} lg quiet={false} onClick={() => setSheet(true)} />
          <IconButton icon="plus" label={t('nav.projectsNew')} lg quiet={false} onClick={() => navigate('/impostazioni/progetti')} />
        </>
      }
    >
      <label className="searchbox" style={{ height: 42, borderRadius: 12, cursor: 'text' }}>
        <Icon name="search" size="s" />
        <input
          className="grow"
          style={{ border: 0, background: 'transparent', font: 'inherit', color: 'var(--text)', outline: 'none', minWidth: 0 }}
          placeholder={t('nav.projectSearch')}
          aria-label={t('nav.projectSearch')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <div className="hscroll" style={{ gap: 6 }}>
        <GroupFilterBar multi showNew={false} />
      </div>
      {all.length === 0 && !overview.isPending ? (
        <div className="card">
          <EmptyState
            icon="folder"
            title={t('overview.emptyTitle')}
            action={
              <Button variant="primary" onClick={() => navigate('/impostazioni/repository')}>
                {t('overview.addRepo')}
              </Button>
            }
          />
        </div>
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState icon="filter" title={t('filters.noMatch')} action={<Button onClick={() => { filters.reset(); setQ('') }}>{t('filters.resetFilters')}</Button>} />
        </div>
      ) : (
        <>
          <span className="sh">{t('nav.projectsCount', { count: list.length, sort: sortLabel })}</span>
          <div className="card inset list">
            {list.map((p) => (
              <button key={p.id} type="button" className="item" style={{ padding: '12px 14px' }} onClick={() => navigate(`/progetti/${p.id}`)}>
                <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} />
                <div className="col grow" style={{ gap: 3, minWidth: 0 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="b ellipsis">{p.name}</span>
                    <span className={cn('dot', CI_LOOK[p.ci].dot)} />
                  </div>
                  <span className="muted sm">{t('nav.projectStats', { dep: p.dependabot_prs, iss: p.open_issues, tasks: openTasks(p.id) })}</span>
                </div>
                <Bars history={p.history.slice(-6)} />
                <Icon name="right" size="s" className="muted" />
              </button>
            ))}
          </div>
        </>
      )}
      <FiltersSheet open={sheet} onOpenChange={setSheet} count={list.length} />
    </Screen>
  )
}
