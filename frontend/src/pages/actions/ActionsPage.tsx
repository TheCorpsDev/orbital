import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useOverview } from '@/api/projects'
import { useCancelRun, useRerun, useRuns, useWorkflowHealth } from '@/api/runs'
import { Screen, Section } from '@/components/layout/Screen'
import { RunRows } from '@/components/runs/RunRows'
import { Bars, CiBadge, Ring } from '@/components/ui/Bits'
import { CI_LOOK } from '@/components/ui/bitsData'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { DropdownButton } from '@/components/ui/Menu'
import { Pagination } from '@/components/ui/Pagination'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { Icon } from '@/components/ui/Icon'
import { EmptyState, RowsSkeleton } from '@/components/ui/States'
import { useEventLabel } from '@/lib/events'
import { useLayout } from '@/hooks/useLayout'
import { duration, when } from '@/lib/format'
import { LIST_PAGE_SIZE as PAGE_SIZE } from '@/lib/pagination'
import { projectColor } from '@/lib/projectColor'
import { useFilters } from '@/stores/filters'
import type { WorkflowRun } from '@/types/api'

type OutcomeFilter = 'all' | 'fail' | 'run' | 'ok'

/** GitHub Actions: esecuzioni di tutti i progetti, con salute dei workflow, filtri e tabella. */
export function ActionsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const [params] = useSearchParams()
  const groupIds = useFilters((s) => s.groupIds)
  const groupId = groupIds.length === 1 ? groupIds[0] : undefined
  const projectParam = params.get('progetto') ? Number(params.get('progetto')) : undefined
  const [outcome, setOutcome] = useState<OutcomeFilter>((params.get('esito') as OutcomeFilter) || 'all')
  const [workflow, setWorkflow] = useState('')
  const [event, setEvent] = useState('')
  const [branch, setBranch] = useState('')
  const [projectId, setProjectId] = useState<number | undefined>(projectParam)
  const [showHealth, setShowHealth] = useState(!phone)
  const [page, setPage] = useState(1)
  // Cambiando un filtro si riparte dalla prima pagina.
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setPage(1)
  }
  const base = useRuns({ projectId, groupId, limit: 200 })
  const overview = useOverview()
  const health = useWorkflowHealth(groupId)
  const rerun = useRerun()
  const cancel = useCancelRun()
  const eventLabel = useEventLabel()

  const all = base.data ?? []
  const runs = all.filter(
    (r) =>
      (outcome === 'all' || r.outcome === outcome) &&
      (!workflow || r.workflow === workflow) &&
      (!event || r.event === event) &&
      (!branch || (branch === 'dependabot/*' ? (r.branch ?? '').startsWith('dependabot/') : r.branch === branch)),
  )
  const pageCount = Math.max(1, Math.ceil(runs.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visibleRuns = runs.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const latestFailed = (health.data ?? []).filter((h) => h.outcome === 'fail')
  const failed = all.filter((r) => r.outcome === 'fail')
  const count = (o: OutcomeFilter) => all.filter((r) => o === 'all' || r.outcome === o).length
  const rated = (health.data ?? []).filter((h) => h.success_rate !== null)
  const rate = rated.length ? Math.round(rated.reduce((s, h) => s + (h.success_rate ?? 0), 0) / rated.length) : 100
  const durations = all.map((r) => r.duration_seconds).filter((d): d is number => d !== null)
  const avg = durations.length ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length) : null
  const runningCount = count('run')
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const workflows = [...new Set(all.map((r) => r.workflow))].sort()
  const events = [...new Set(all.map((r) => r.event))]
  const branches = [...new Set(all.map((r) => r.branch ?? '').filter((b) => b && !b.startsWith('dependabot/')))].concat(['dependabot/*'])
  const projects = overview.data?.projects ?? []
  const filtered = outcome !== 'all' || workflow || event || branch || projectId

  const action = (run: WorkflowRun) =>
    run.outcome === 'run' ? (
      <Button size="sm" onClick={(e) => { e.stopPropagation(); cancel.mutate(run.id, { onSuccess: () => toast.success(t('actions.cancelDone')), onError }) }}>
        {t('actions.cancel')}
      </Button>
    ) : (
      <Button size="sm" onClick={(e) => { e.stopPropagation(); rerun.mutate({ ids: [run.id], failed_only: run.outcome === 'fail' }, { onSuccess: () => toast.success(t('actions.rerunDone')), onError }) }}>
        {t('actions.rerun')}
      </Button>
    )

  return (
    <Screen
      title={t('actions.title')}
      sub={t('actions.subtitle')}
      backTo="/"
      backLabel={t('nav.today')}
      actions={
        latestFailed.length ? (
          <Button variant="primary" disabled={rerun.isPending} onClick={() => rerun.mutate({ ids: latestFailed.map((h) => h.latest_run_id), failed_only: true }, { onSuccess: () => toast.success(t('actions.rerunDone')), onError })}>
            <Icon name="rerun" size="s" />
            {t('actions.rerunFailed', { count: latestFailed.length })}
          </Button>
        ) : null
      }
    >
      <div className="kpis">
        <div className="card pad row" style={{ gap: 14 }}>
          <Ring p={rate}>{rate}%</Ring>
          <div className="col">
            <span className="md">{t('actions.successLabel')}</span>
            <span className="muted sm">{t('actions.last30')}</span>
          </div>
        </div>
        <button type="button" className="kpi card row" style={{ gap: 14, flexDirection: 'row', alignItems: 'center' }} onClick={() => reset(setOutcome)('fail')}>
          <Ring p={failed.length ? 100 : 0} color="var(--fail)">
            <span className="c-fail">{failed.length}</span>
          </Ring>
          <div className="col">
            <span className="md">{t('actions.failedLabel')}</span>
            <span className="muted sm">{t('actions.onMain', { count: failed.filter((r) => r.branch === 'main').length })}</span>
          </div>
        </button>
        <button type="button" className="kpi card row" style={{ gap: 14, flexDirection: 'row', alignItems: 'center' }} onClick={() => reset(setOutcome)('run')}>
          <Ring p={runningCount ? 40 : 0} color="var(--warn)">{runningCount}</Ring>
          <div className="col">
            <span className="md">{t('actions.runningLabel')}</span>
            <span className="muted sm">{t('actions.now')}</span>
          </div>
        </button>
        <div className="card pad col" style={{ gap: 4 }}>
          <span className="muted sm">{t('actions.avgDuration')}</span>
          <span className="mono" style={{ fontSize: 24, fontWeight: 700 }}>{duration(avg)}</span>
        </div>
      </div>

      <Section
        title={t('actions.healthTitle')}
        action={
          <Button size="sm" variant="ghost" onClick={() => setShowHealth(!showHealth)}>
            {showHealth ? t('actions.hide') : t('actions.show')}
          </Button>
        }
      >
        {showHealth ? (
          <div className="g-auto" style={{ '--min': '220px', '--gap': '12px' } as React.CSSProperties}>
            {(health.data ?? []).slice(0, 8).map((h) => {
              const runsOf = all.filter((r) => r.repository?.id === h.repository_id && r.workflow === h.workflow)
              const last = runsOf[0]
              return (
                <button
                  key={`${h.repository_id}-${h.workflow}`}
                  type="button"
                  className="card col"
                  style={{ padding: 14, gap: 10, font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => navigate(`/actions/${h.latest_run_id}`)}
                >
                  <div className="row">
                    {last?.repository ? <ProjectTile name={last.repository.project?.name ?? last.repository.name} color={projectColor(last.repository)} logo={last.repository.logo_url} size={26} radius={8} /> : null}
                    <span className="b grow ellipsis">{h.repository} · {h.workflow}</span>
                    <span className={`dot ${CI_LOOK[h.outcome].dot}`} />
                  </div>
                  <Bars history={runsOf.slice(0, 12).map((r) => r.outcome).reverse()} large />
                  <div className="row between">
                    <span className="muted sm">{t('actions.successRate', { rate: h.success_rate ?? '—' })}</span>
                    <span className="mono sm">{last ? duration(last.duration_seconds) : '—'}</span>
                  </div>
                </button>
              )
            })}
          </div>
        ) : null}
      </Section>

      <div className={phone ? 'col' : 'row wrap'} style={{ gap: 10 }}>
        <div className={phone ? 'hscroll' : undefined}>
          <Segmented<OutcomeFilter>
            full={false}
            value={outcome}
            onChange={reset(setOutcome)}
            options={[
              { value: 'all', label: t('actions.all'), count: count('all') },
              { value: 'fail', label: t('actions.failed'), count: count('fail') },
              { value: 'run', label: t('actions.running'), count: count('run') },
              { value: 'ok', label: t('actions.success'), count: count('ok') },
            ]}
          />
        </div>
        {phone ? null : <span className="grow" />}
        <div className={phone ? 'hscroll' : 'row wrap'} style={{ gap: 6 }}>
          <DropdownButton
            label={projectId ? (projects.find((p) => p.id === projectId)?.name ?? t('actions.projectAll')) : t('actions.projectAll')}
            items={[{ label: t('actions.allF'), on: !projectId, onSelect: () => reset(setProjectId)(undefined) }, ...projects.map((p) => ({ label: p.name, on: projectId === p.id, onSelect: () => reset(setProjectId)(p.id) }))]}
          />
          <DropdownButton
            label={workflow ? t('actions.workflowLabel', { name: workflow }) : t('actions.workflowAll')}
            items={[{ label: t('actions.allF'), on: !workflow, onSelect: () => reset(setWorkflow)('') }, ...workflows.map((w) => ({ label: w, on: workflow === w, onSelect: () => reset(setWorkflow)(w) }))]}
          />
          <DropdownButton
            label={event ? t('actions.eventLabel', { name: eventLabel(event) }) : t('actions.eventAll')}
            items={[{ label: t('actions.allF'), on: !event, onSelect: () => reset(setEvent)('') }, ...events.map((e) => ({ label: eventLabel(e), on: event === e, onSelect: () => reset(setEvent)(e) }))]}
          />
          <DropdownButton
            label={branch ? (branch === 'dependabot/*' ? t('actions.otherBranches') : `${t('actions.branch')}: ${branch}`) : t('actions.branchAll')}
            items={[{ label: t('actions.allF'), on: !branch, onSelect: () => reset(setBranch)('') }, ...branches.map((b) => ({ label: b === 'dependabot/*' ? t('actions.otherBranches') : b, on: branch === b, onSelect: () => reset(setBranch)(b) }))]}
          />
        </div>
      </div>

      {base.isPending ? (
        <div className="card gi"><RowsSkeleton rows={8} /></div>
      ) : runs.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="play"
            title={t('actions.empty')}
            action={filtered ? <Button onClick={() => { setOutcome('all'); setWorkflow(''); setEvent(''); setBranch(''); setProjectId(undefined); setPage(1) }}>{t('actions.resetFilters')}</Button> : undefined}
          />
        </div>
      ) : phone ? (
        <RunRows runs={visibleRuns} />
      ) : (
        <div className="card tbox">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('actions.colRun')}</th>
                <th>{t('actions.colProject')}</th>
                <th>{t('actions.branch')}</th>
                <th>{t('actions.colEvent')}</th>
                <th>{t('actions.colDuration')}</th>
                <th>{t('actions.colWhen')}</th>
                <th style={{ textAlign: 'right' }}>{t('actions.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleRuns.map((r) => (
                <tr key={r.id} className="click" onClick={() => navigate(`/actions/${r.id}`)}>
                  <td>
                    <div className="row">
                      <CiBadge ci={r.outcome} />
                      <span className="b">{r.workflow}</span>
                      <span className="muted mono">#{r.run_number}</span>
                    </div>
                    <div className="muted sm ellipsis" style={{ maxWidth: 340, marginTop: 2 }}>{r.title}</div>
                  </td>
                  <td>
                    <div className="row">
                      {r.repository ? <ProjectTile name={r.repository.name} color={projectColor(r.repository)} logo={r.repository.logo_url} size={26} radius={8} /> : null}
                      {r.repository?.project?.name ?? r.repository?.name}
                    </div>
                  </td>
                  <td className="mono sm">{r.branch}</td>
                  <td className="muted">{eventLabel(r.event)}</td>
                  <td className="mono">{duration(r.duration_seconds)}</td>
                  <td className="muted">{when(r.started_at)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <Button size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/actions/${r.id}`) }}>{t('actions.log')}</Button>
                      {action(r)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination total={runs.length} page={current} pageSize={PAGE_SIZE} onPage={setPage} />
    </Screen>
  )
}
