import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBoards, columnsFor } from '@/api/boards'
import { useGroups } from '@/api/groups'
import { useIssues } from '@/api/issues'
import { projectInfoOptions, useProject, useProjectLogo, useSyncProject, useUpdateProject, useUpdateRepositorySettings } from '@/api/projects'
import { useMergePullRequest, useRebase } from '@/api/pullRequests'
import { useUpdateRepository } from '@/api/repositories'
import { useRoles } from '@/api/roles'
import { runsOptions, useRuns } from '@/api/runs'
import { useUptimeMonitors } from '@/api/uptime'
import { IssueRows } from '@/components/issues/IssueRows'
import { Screen, Section } from '@/components/layout/Screen'
import { MergeReadyDialog } from '@/components/merge/MergeReadyDialog'
import { RunRows } from '@/components/runs/RunRows'
import { Badge, CiBadge, PrioBadge, Ring } from '@/components/ui/Bits'
import { CI_LOOK } from '@/components/ui/bitsData'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton } from '@/components/ui/Menu'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { Segmented } from '@/components/ui/Chip'
import { EmptyState, Skeleton } from '@/components/ui/States'
import { Pagination } from '@/components/ui/Pagination'
import { Switch } from '@/components/ui/Switch'
import { TagPicker } from '@/components/ui/TagPicker'
import { ColorPicker } from '@/components/ui/ColorPicker'
import { useLayout } from '@/hooks/useLayout'
import { duration, when } from '@/lib/format'
import { LIST_PAGE_SIZE as PAGE_SIZE } from '@/lib/pagination'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { PROJECTS_HOME } from '@/components/layout/useCrumbs'
import { useTaskDialog } from '@/stores/taskDialog'
import { isCompleted, type MergeMethod, type ProjectDetail, type PullRequest } from '@/types/api'
import { ProjectInfoTab } from './ProjectInfoTab'
import { ServicesCard, ServicesSettings } from './ProjectServices'
import { ServicesBadge } from '@/components/uptime/Uptime'
import { servicesOf } from '@/components/uptime/uptimeUtils'

type Tab = 'panoramica' | 'info' | 'pr' | 'actions' | 'issue' | 'task' | 'impostazioni'

const plain: CSSProperties = { appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0 }

/** Riquadro con titolo, voce «tutte» e un elenco di righe. */
/** Esecuzioni caricate nella scheda Actions del progetto (come la pagina Actions): poi si sfogliano a pagine. */
const RUNS_TAB_LIMIT = 200

/** Attesa dopo l'apertura del progetto prima di caricare in anticipo le schede (prima si disegna la pagina). */
const PREFETCH_DELAY_MS = 250

/** Esito della CI di una PR nel formato dei badge. */
const ciOutcome = (pr: PullRequest) => (pr.ci_status === 'success' ? 'ok' : pr.ci_status === 'failure' ? 'fail' : 'run')

function ListCard({ title, cta, onCta, children, empty }: { title: string; cta?: string; onCta?: () => void; children: ReactNode[]; empty: string }) {
  return (
    <div className="card col gi">
      <div className="row between" style={{ padding: '14px 16px 8px' }}>
        <h3 className="md">{title}</h3>
        {cta ? <Button size="sm" variant="ghost" className="acc" onClick={onCta}>{cta}</Button> : null}
      </div>
      <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
        {children.length ? children : <div className="item muted">{empty}</div>}
      </div>
    </div>
  )
}

/** Scheda Panoramica: numeri della CI e i quattro elenchi (PR, Actions, task, issue). */
function OverviewTab({ project, setTab }: { project: ProjectDetail; setTab: (t: Tab) => void }) {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const navigate = useNavigate()
  const openTask = useTaskDialog((s) => s.openTask)
  const issues = useIssues({ projectId: project.id })
  const prs = [...project.buckets.others, ...project.buckets.ready, ...project.buckets.major, ...project.buckets.pending, ...project.buckets.failing]
  const rate = project.stats.success_rate
  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="kpis">
        <div className="card pad row" style={{ gap: 14 }}>
          <Ring p={rate ?? 0} color={(rate ?? 0) >= 90 ? 'var(--ok)' : (rate ?? 0) >= 80 ? 'var(--warn)' : 'var(--fail)'}>{rate ?? '—'}{rate !== null ? '%' : ''}</Ring>
          <div className="col">
            <span className="md">{t('project.ciSuccess')}</span>
            <span className="muted sm">{t('project.last30')}</span>
          </div>
        </div>
        <div className="card pad col" style={{ gap: 4 }}>
          <span className="muted sm">{t('project.avgDuration')}</span>
          <span className="mono" style={{ fontSize: 24, fontWeight: 700 }}>{duration(project.stats.avg_duration_seconds)}</span>
        </div>
        <div className="card pad col" style={{ gap: 4 }}>
          <span className="muted sm">{t('project.alerts')}</span>
          <span className={cn('num', (project.stats.security_alerts ?? 0) > 0 && 'c-fail')} style={{ fontSize: 24, fontWeight: 700 }}>{project.stats.security_alerts ?? '—'}</span>
        </div>
        <div className="card pad col" style={{ gap: 4 }}>
          <span className="muted sm">{t('project.language')}</span>
          <span className="lg">{project.stats.language ?? '—'}</span>
        </div>
      </div>
      <ServicesCard project={project} onManage={() => setTab('impostazioni')} />
      <div className="g-auto" style={{ '--min': phone ? '260px' : '400px', '--gap': '18px' } as CSSProperties}>
        <ListCard title={t('project.openPrsTitle')} cta={t('project.allPrs')} onCta={() => setTab('pr')} empty={t('project.noPrs')}>
          {prs.slice(0, 4).map((r) => (
            <button key={r.id} type="button" className="item" onClick={() => navigate(`/pull-request/${r.id}`)}>
              <Icon name="pr" className="muted" />
              <div className="col grow" style={{ minWidth: 0 }}>
                <span className={cn('b ellipsis', r.is_dependabot && 'mono')}>{r.dependency ?? r.title}</span>
                <span className="muted sm">{r.is_dependabot ? `${r.from} → ${r.to}` : `#${r.number} · ${r.head_ref}`}</span>
              </div>
              {r.update_type ? <Badge tone={r.update_type === 'major' ? 'b-major' : r.update_type === 'minor' ? 'b-info' : ''}>{r.update_type}</Badge> : null}
              <CiBadge ci={ciOutcome(r)} short={phone} />
            </button>
          ))}
        </ListCard>
        <ListCard title={t('project.lastActions')} cta={t('project.all')} onCta={() => setTab('actions')} empty={t('project.noRuns')}>
          {project.recent_runs.slice(0, 4).map((r) => (
            <button key={r.id} type="button" className="item" onClick={() => navigate(`/actions/${r.id}`)}>
              <CiBadge ci={r.outcome} short />
              <div className="col grow" style={{ minWidth: 0 }}>
                <span className="b">{r.workflow} <span className="muted mono">#{r.run_number}</span></span>
                <span className="muted sm mono ellipsis">{r.branch}</span>
              </div>
              <span className="muted sm">{when(r.started_at)}</span>
            </button>
          ))}
        </ListCard>
        <ListCard title={t('project.listTasks')} cta={t('project.openBoardBtn')} onCta={() => navigate(`/board?progetto=${project.id}`)} empty={t('project.noOpenTasks')}>
          {project.tasks.filter((x) => !isCompleted(x.status)).slice(0, 4).map((task) => (
            <button key={task.id} type="button" className="item" onClick={() => openTask(task.id)}>
              <span className="dot d-acc" />
              <span className="grow ellipsis b">{task.title}</span>
              <PrioBadge p={task.priority} />
            </button>
          ))}
        </ListCard>
        <ListCard title={t('project.listIssues')} cta={t('project.all')} onCta={() => setTab('issue')} empty={t('project.noOpenIssues')}>
          {(issues.data ?? []).slice(0, 4).map((i) => (
            <button key={i.id} type="button" className="item" onClick={() => setTab('issue')}>
              <Icon name="issue" className="c-ok" />
              <div className="col grow" style={{ minWidth: 0 }}>
                <span className="b ellipsis">{i.title}</span>
                <span className="muted sm">#{i.number} · {when(i.opened_at)}</span>
              </div>
            </button>
          ))}
        </ListCard>
      </div>
    </div>
  )
}

/** Scheda Pull request: raggruppate per stato (pronte, major, in attesa, fallite). */
function PrsTab({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const merge = useMergePullRequest()
  const rebase = useRebase()
  const openNew = useTaskDialog((s) => s.openNew)
  const [mergeAll, setMergeAll] = useState(false)
  const [major, setMajor] = useState<PullRequest | null>(null)
  const { others, ready, major: majors, pending, failing } = project.buckets
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const doMerge = (pr: PullRequest) => merge.mutate({ id: pr.id, delete_branch: true }, { onSuccess: () => toast.success(t('pr.mergeDone')), onError })
  const doRebase = (pr: PullRequest) => rebase.mutate([pr.id], { onSuccess: () => toast.success(t('dependabot.rebaseDone')), onError })
  const task = (pr: PullRequest) => openNew({ project_id: project.id, pull_request_id: pr.id, title: pr.title, priority: 'medium' })
  if (!others.length && !ready.length && !majors.length && !pending.length && !failing.length) {
    return (
      <div className="card">
        <EmptyState icon="merge" title={t('project.noPrs')} body={t('project.noPrsBody')} />
      </div>
    )
  }
  const bucket = (title: string, hint: string, list: PullRequest[], tone: string, act: (r: PullRequest) => ReactNode, head?: ReactNode) =>
    list.length ? (
      <div className="card gi">
        <div className="row wrap" style={{ padding: '14px 16px', gap: 10 }}>
          <span className={cn('dot', tone)} />
          <div className="col grow">
            <span className="md">{title} · {list.length}</span>
            <span className="muted sm">{hint}</span>
          </div>
          {head}
        </div>
        <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
          {list.map((r) => (
            <div key={r.id} className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
              <Icon name="pr" className="muted" />
              <button type="button" className="col grow" style={{ ...plain, minWidth: 160 }} onClick={() => navigate(`/pull-request/${r.id}`)}>
                <span className={cn('b ellipsis', r.is_dependabot && 'mono')}>{r.dependency ?? r.title}</span>
                <span className="muted sm">#{r.number} · {r.is_dependabot ? `${r.from} → ${r.to}` : r.head_ref} · {when(r.opened_at)}</span>
              </button>
              {r.update_type ? <Badge tone={r.update_type === 'major' ? 'b-major' : r.update_type === 'minor' ? 'b-info' : ''}>{r.update_type}</Badge> : null}
              <div className="row" style={{ gap: 6 }}>{act(r)}</div>
            </div>
          ))}
        </div>
      </div>
    ) : null
  return (
    <div className="col" style={{ gap: 16 }}>
      {bucket(t('project.bucketOthers'), t('project.bucketOthersHint'), others, 'd-acc', (r) => <CiBadge ci={ciOutcome(r)} short />)}
      {bucket(t('project.bucketReady'), t('project.bucketReadyHint'), ready, 'd-ok', (r) => (
        <>
          <Button size="sm" onClick={() => navigate(`/pull-request/${r.id}`)}>{t('project.changelog')}</Button>
          <Button size="sm" variant="ok" onClick={() => doMerge(r)}>{t('project.merge')}</Button>
        </>
      ), <Button size="sm" variant="primary" onClick={() => setMergeAll(true)}><Icon name="merge" size="s" />{t('project.mergeAllN', { count: ready.length })}</Button>)}
      {bucket(t('project.bucketMajor'), t('project.bucketMajorHint'), majors, 'd-warn', (r) => (
        <>
          <Button size="sm" onClick={() => navigate(`/pull-request/${r.id}`)}>{t('project.changelog')}</Button>
          <Button size="sm" onClick={() => task(r)}>{t('project.createTask')}</Button>
          <Button size="sm" variant="ok" onClick={() => setMajor(r)}>{t('project.merge')}</Button>
        </>
      ))}
      {bucket(t('project.bucketPending'), t('project.bucketPendingHint'), pending, 'd-warn', () => (
        <>
          <span className="badge b-warn"><Icon name="loader" className="spin" />{t('project.running')}</span>
          <Button size="sm" onClick={() => toast(t('project.waitCiToast'))}>{t('project.waitCi')}</Button>
        </>
      ))}
      {bucket(t('project.bucketFailing'), t('project.bucketFailingHint'), failing, 'd-fail', (r) => (
        <>
          <Button size="sm" onClick={() => navigate(`/pull-request/${r.id}`)}>{t('project.log')}</Button>
          <Button size="sm" onClick={() => doRebase(r)}>{t('project.rebase')}</Button>
          <Button size="sm" onClick={() => task(r)}>{t('project.createTask')}</Button>
        </>
      ))}
      <MergeReadyDialog open={mergeAll} onOpenChange={setMergeAll} projectId={project.id} />
      <ConfirmDialog
        open={major !== null}
        onOpenChange={(o) => !o && setMajor(null)}
        title={t('project.majorTitle')}
        body={t('project.majorBody', { name: `${major?.dependency ?? major?.title ?? ''} ${major?.to ?? ''}`.trim() })}
        confirmLabel={t('project.mergeAnyway')}
        confirmVariant="danger"
        onConfirm={() => {
          if (major) doMerge(major)
          setMajor(null)
        }}
      />
    </div>
  )
}

/** Scheda Actions: filtro per esito e righe delle esecuzioni. */
function RunsTab({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation()
  const runs = useRuns({ projectId: project.id, limit: RUNS_TAB_LIMIT })
  const [f, setF] = useState<'all' | 'fail' | 'run' | 'ok'>('all')
  const [page, setPage] = useState(1)
  const all = runs.data ?? []
  const list = all.filter((r) => f === 'all' || r.outcome === f)
  const n = (o: string) => all.filter((r) => r.outcome === o).length
  const current = Math.min(page, Math.max(1, Math.ceil(list.length / PAGE_SIZE)))
  const shown = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  // Cambiando filtro si riparte dalla prima pagina.
  const pick = (next: typeof f) => {
    setF(next)
    setPage(1)
  }
  return (
    <div className="col" style={{ gap: 12 }}>
      <Segmented
        full={false}
        value={f}
        onChange={pick}
        options={[
          { value: 'all', label: t('project.allF'), count: all.length },
          { value: 'fail', label: t('project.failedF'), count: n('fail') },
          { value: 'run', label: t('project.runningF'), count: n('run') },
          { value: 'ok', label: t('project.okF'), count: n('ok') },
        ]}
      />
      {runs.isPending ? <Skeleton className="h-40 rounded-2xl" /> : <RunRows runs={shown} compact />}
      <Pagination total={list.length} page={current} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}

/** Scheda Task: i task del progetto divisi per colonna della sua board. */
function TasksTab({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const boards = useBoards()
  const openNew = useTaskDialog((s) => s.openNew)
  const openTask = useTaskDialog((s) => s.openTask)
  const cols = columnsFor(boards.data, project.id)
  const own = boards.data?.projects.find((p) => p.project_id === project.id)?.own_columns
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row wrap" style={{ gap: 8 }}>
        <Button variant="primary" onClick={() => openNew({ project_id: project.id })}>
          <Icon name="plus" size="s" />
          {t('project.newTask')}
        </Button>
        <Button onClick={() => navigate(`/board?progetto=${project.id}`)}>
          <Icon name="board" size="s" />
          {t('project.openBoardBtn')}
        </Button>
        <Badge tone={own ? 'b-acc' : ''}>{own ? t('project.ownColumns') : t('project.baseColumns')}</Badge>
      </div>
      {cols.map((c) => {
        const ts = project.tasks.filter((x) => (x.board_column_id ?? cols.find((k) => k.category === x.status)?.id) === c.id)
        return (
          <div key={c.id} className="card gi">
            <div className="row" style={{ padding: '12px 16px' }}>
              <span className={cn('dot', c.color ? `d-${c.color}` : '')} style={c.color ? undefined : { background: `var(--${c.category === 'done' ? 'ok' : c.category === 'in_progress' ? 'warn' : 'info'})` }} />
              <span className="b grow">{c.name}</span>
              <span className="muted mono sm">{ts.length}</span>
            </div>
            <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
              {ts.length ? (
                ts.map((x) => (
                  <button key={x.id} type="button" className="item" onClick={() => openTask(x.id)}>
                    <span className="grow b ellipsis">{x.title}</span>
                    {x.checklist_total ? <span className="muted sm mono">{x.checklist_done}/{x.checklist_total}</span> : null}
                    <PrioBadge p={x.priority} />
                  </button>
                ))
              ) : (
                <div className="item muted sm" style={{ minHeight: 40 }}>{t('project.noTask')}</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Lunghezza massima del nome, come sul server. */
const PROJECT_NAME_MAX = 100

/** Scheda Impostazioni: automazioni, nome, tag, colore, logo, metodo di merge, repository e zona pericolosa. */
function SettingsTab({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const update = useUpdateRepositorySettings(project.id)
  const updateRepo = useUpdateRepository()
  const updateProject = useUpdateProject()
  const logo = useProjectLogo()
  const groups = useGroups()
  const roles = useRoles()
  const fileRef = useRef<HTMLInputElement>(null)
  const [repoId, setRepoId] = useState(project.repositories[0]?.id ?? 0)
  const [confirm, setConfirm] = useState<'archive' | 'unfollow' | null>(null)
  const repo = project.repositories.find((r) => r.id === repoId) ?? project.repositories[0]
  // Progetto rimasto senza repository (per esempio eliminato da GitHub): si dice come ricollegarne uno.
  if (!repo) return <EmptyState icon="folder" title={t('projects.noRepos')} action={<Button onClick={() => navigate('/impostazioni/progetti')}>{t('project.manageProjects')}</Button>} />
  const s = repo.settings
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const save = (changes: Parameters<typeof update.mutate>[0]['changes'], message = t('project.saved')) =>
    update.mutate({ repositoryId: repo.id, changes }, { onSuccess: () => toast.success(message), onError })
  const switches: [keyof typeof s, string, string][] = [
    ['auto_merge', t('project.autoMerge'), t('project.autoMergeHint')],
    ['telegram_alerts', t('project.telegram'), t('project.telegramHint')],
    ['group_dependabot', t('project.groupDependabot'), t('project.groupDependabotHint')],
    ['follow_deploy', t('project.followDeploy'), t('project.followDeployHint')],
  ]
  const archive = () => save({ archived: !s.archived }, s.archived ? t('project.saved') : t('project.archived'))
  const unfollow = () =>
    updateRepo.mutate(
      { id: repo.id, is_followed: false },
      {
        onSuccess: () => {
          toast.success(t('project.unfollowed'))
          if (project.repositories.length < 2) navigate('/')
        },
        onError,
      },
    )
  // Si salva uscendo dal campo (o con Invio); vuoto o invariato torna il nome di prima.
  const rename = (input: HTMLInputElement) => {
    const name = input.value.trim()
    if (!name || name === project.name) return void (input.value = project.name)
    updateProject.mutate(
      { id: project.id, name },
      {
        onSuccess: () => toast.success(t('project.saved')),
        onError: (e) => {
          input.value = project.name
          onError(e)
        },
      },
    )
  }
  const methods: [MergeMethod, string][] = [['squash', t('project.squash')], ['merge', t('project.mergeCommit')], ['rebase', t('project.rebaseMethod')]]

  return (
    <div className="col" style={{ gap: 18 }}>
      {project.repositories.length > 1 ? (
        <Segmented
          full={false}
          value={String(repo.id)}
          onChange={(v) => setRepoId(Number(v))}
          options={project.repositories.map((r) => ({ value: String(r.id), label: `${r.name} · ${r.role ?? '—'}` }))}
        />
      ) : null}
      <div className="two">
        <div className="col" style={{ gap: 18 }}>
          <Section title={t('project.automations')}>
            <div className="card list gi">
              {switches.map(([k, l, h]) => (
                <div key={k} className="item" style={{ cursor: 'default' }}>
                  <div className="col grow">
                    <span className="b">{l}</span>
                    <span className="muted sm">{h}</span>
                  </div>
                  <Switch checked={Boolean(s[k])} label={l} onCheckedChange={(v) => save({ [k]: v })} />
                </div>
              ))}
            </div>
          </Section>
          <Section title={t('project.general')}>
            <div className="card list gi">
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <label htmlFor="project-name" className="b grow">{t('project.nameLabel')}</label>
                <input
                  key={project.name}
                  id="project-name"
                  className="field"
                  style={{ flex: '1 1 220px' }}
                  maxLength={PROJECT_NAME_MAX}
                  defaultValue={project.name}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  onBlur={(e) => rename(e.currentTarget)}
                />
              </div>
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <span className="b grow">{t('settings.groups')}</span>
                <TagPicker
                  selected={project.groups}
                  all={groups.data ?? []}
                  disabled={updateProject.isPending}
                  onChange={(ids) => updateProject.mutate({ id: project.id, group_ids: ids }, { onSuccess: () => toast.success(t('project.saved')), onError })}
                />
              </div>
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap', gap: 12 }}>
                <span className="b grow">{t('project.colorLabel')}</span>
                <ColorPicker
                  color={project.color}
                  label={t('colors.label', { name: project.name })}
                  title={t('project.colorLabel')}
                  auto={{ label: t('settings.projectColorAuto'), preview: <span className="dot" style={{ background: 'conic-gradient(#3B82F6,#8B5CF6,#16A34A,#EA580C,#3B82F6)' }} /> }}
                  trigger={<ProjectTile name={project.name} color={projectColor(project)} logo={project.logo_url} size={34} radius={11} />}
                  onChange={(c) => updateProject.mutate({ id: project.id, color: c }, { onSuccess: () => toast.success(t('project.saved')), onError })}
                />
              </div>
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <ProjectTile name={project.name} color={projectColor(project)} logo={project.logo_url} size={48} radius={14} />
                <div className="col grow">
                  <span className="b">{t('project.logo')}</span>
                  <span className="muted sm">{t('project.logoHint')}</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileRef}
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    if (f.size > 2 * 1024 * 1024) return void toast.error(t('project.logoTooBig'))
                    logo.upload.mutate({ id: project.id, file: f }, { onSuccess: () => toast.success(t('project.logoSaved')), onError })
                  }}
                />
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  <Icon name="upload" size="s" />
                  {project.logo_url ? t('project.logoReplace') : t('project.logoUpload')}
                </Button>
                {project.logo_url ? (
                  <Button size="sm" variant="ghost" onClick={() => logo.remove.mutate(project.id, { onSuccess: () => toast.success(t('project.logoRemoved')), onError })}>
                    {t('project.logoRemove')}
                  </Button>
                ) : null}
              </div>
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <span className="b grow">{t('project.mergeMethod')}</span>
                <Segmented full={false} value={s.merge_method} onChange={(v) => save({ merge_method: v })} options={methods.map(([value, label]) => ({ value, label }))} />
              </div>
              <div className="item" style={{ cursor: 'default' }}>
                <span className="b grow">{t('project.deployWorkflow')}</span>
                <DropdownButton
                  label={s.deploy_workflow || t('project.none')}
                  items={[{ label: t('project.none'), on: !s.deploy_workflow, onSelect: () => save({ deploy_workflow: '' }) }, ...project.workflows.map((w) => ({ label: w, on: s.deploy_workflow === w, onSelect: () => save({ deploy_workflow: w }) }))]}
                />
              </div>
            </div>
          </Section>
        </div>
        <div className="col" style={{ gap: 18 }}>
          <ServicesSettings project={project} />
          <Section title={t('project.repositories')} action={<Button size="sm" variant="ghost" className="acc" onClick={() => navigate('/impostazioni/progetti')}>{t('project.manageProjects')}</Button>}>
            <div className="card list gi">
              {project.repositories.map((r) => (
                <div key={r.id} className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                  <Icon name={r.is_private ? 'lock' : 'globe'} size="s" className="muted" />
                  <span className="mono sm grow ellipsis">{r.full_name ?? r.name}</span>
                  <DropdownButton
                    label={r.role ?? '—'}
                    items={(roles.data ?? []).map((x) => ({ label: x.name, on: r.role_id === x.id, onSelect: () => updateRepo.mutate({ id: r.id, role_id: x.id }, { onSuccess: () => toast.success(t('project.saved')), onError }) }))}
                  />
                </div>
              ))}
            </div>
          </Section>
          <Section title={t('project.dangerZone')}>
            <div className="card list gi">
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <div className="col grow">
                  <span className="b">{t('project.archive')}</span>
                  <span className="muted sm">{t('project.archiveHint')}</span>
                </div>
                <Button size="sm" onClick={() => (s.archived ? archive() : setConfirm('archive'))}>
                  <Icon name="archive" size="s" />
                  {s.archived ? t('project.unarchive') : t('project.archiveBtn')}
                </Button>
              </div>
              <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <div className="col grow">
                  <span className="b c-fail">{t('project.unfollow')}</span>
                  <span className="muted sm">{t('project.unfollowHint')}</span>
                </div>
                <Button size="sm" variant="dangerSoft" onClick={() => setConfirm('unfollow')}>{t('project.unfollow')}</Button>
              </div>
            </div>
          </Section>
        </div>
      </div>
      <ConfirmDialog
        open={confirm === 'archive'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t('project.archiveTitle', { name: project.name })}
        body={t('project.archiveBody')}
        confirmLabel={t('project.archiveBtn')}
        onConfirm={() => {
          setConfirm(null)
          archive()
          navigate('/')
        }}
      />
      <ConfirmDialog
        open={confirm === 'unfollow'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t('project.unfollowTitle', { name: project.name })}
        body={t('project.unfollowBody')}
        confirmLabel={t('project.unfollow')}
        confirmVariant="danger"
        onConfirm={() => {
          setConfirm(null)
          unfollow()
        }}
      />
    </div>
  )
}

/** Dettaglio progetto: intestazione con CI e azioni, schede e contenuto. */
export function ProjectPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const { id } = useParams()
  const projectId = Number(id)
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'panoramica'
  const project = useProject(projectId)
  const monitors = useUptimeMonitors(projectId)
  const sync = useSyncProject(projectId)
  const openNew = useTaskDialog((s) => s.openNew)
  const qc = useQueryClient()
  const loaded = project.data !== undefined
  // Info (letta da GitHub) e Actions si caricano a pagina ferma: aprire la scheda è poi istantaneo.
  useEffect(() => {
    if (!loaded) return
    const id = window.setTimeout(() => {
      void qc.prefetchQuery(projectInfoOptions(projectId, null))
      void qc.prefetchQuery(runsOptions({ projectId, limit: RUNS_TAB_LIMIT }))
    }, PREFETCH_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [loaded, projectId, qc])

  const setTab = (next: Tab) => setParams(next === 'panoramica' ? {} : { tab: next }, { replace: true })

  if (project.isPending) {
    return (
      <Screen title="" backTo={phone ? '/progetti' : PROJECTS_HOME} backLabel={t('nav.projects')}>
        <Skeleton className="h-[120px] rounded-2xl" />
        <Skeleton className="h-[320px] rounded-2xl" />
      </Screen>
    )
  }
  if (project.isError || !project.data) {
    return (
      <Screen title={t('project.notFound')} backTo={phone ? '/progetti' : PROJECTS_HOME} backLabel={t('nav.projects')}>
        <EmptyState icon="folder" title={t('project.notFound')} action={<Button onClick={() => navigate('/')}>{t('project.allProjectsBtn')}</Button>} />
      </Screen>
    )
  }

  const p = project.data
  const look = CI_LOOK[p.ci]
  const services = servicesOf(monitors.data ?? [], p.id)
  const tabs: [Tab, string, number | null][] = [
    ['panoramica', t('project.tabOverview'), null],
    ['info', t('project.tabInfo'), null],
    ['pr', t('project.tabPrs'), p.counts.pull_requests],
    ['actions', t('project.tabActions'), p.counts.runs],
    ['issue', t('project.tabIssues'), p.counts.issues],
    ['task', t('project.tabTasks'), p.counts.tasks],
    ['impostazioni', t('project.tabSettings'), null],
  ]
  const doSync = () => sync.mutate(undefined, { onSuccess: () => toast.success(t('project.synced')), onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })

  const head = (
    <div className="row wrap" style={{ gap: 16 }}>
      <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={phone ? 48 : 64} radius={phone ? 14 : 18} />
      <div className="col grow" style={{ gap: 6, minWidth: 0 }}>
        <div className="row wrap" style={{ gap: 8 }}>
          <h1 className="xl">{p.name}</h1>
          <Badge tone={look.tone} icon={look.icon}>{t('project.ciLabel', { status: t(`status.${p.ci}`).toLowerCase() }).replace('● ', '')}</Badge>
          {services ? <ServicesBadge s={services} /> : null}
          <Badge icon={p.is_private ? 'lock' : 'globe'}>{p.is_private ? t('project.private') : t('project.public')}</Badge>
        </div>
        <span className="muted">
          <span className="mono">{p.default_branch}</span>
          {p.repositories.some((r) => r.settings.follow_deploy) && p.last_deploy_at ? ` · ${t('project.lastDeploy', { when: when(p.last_deploy_at) })}` : ''}
          {p.latest_release ? <> · {t('project.release', { tag: '' })}<span className="mono">{p.latest_release}</span></> : null}
          {p.groups.length ? ` · ${p.groups.map((g) => g.name).join(', ')}` : ''}
        </span>
      </div>
      <div className="row wrap">
        <Button className={cn(sync.isPending && 'syncing')} onClick={doSync} disabled={sync.isPending} aria-label={t('project.sync')}>
          <Icon name="sync" size="s" />
          {phone ? '' : t('project.sync')}
        </Button>
        {p.html_url ? (
          <a className="btn" href={p.html_url} target="_blank" rel="noreferrer">
            <Icon name="github" size="s" />
            {phone ? '' : t('project.github')}
          </a>
        ) : null}
        <Button variant="primary" onClick={() => openNew({ project_id: p.id })}>
          <Icon name="plus" size="s" />
          {t('project.newTask')}
        </Button>
      </div>
    </div>
  )

  const tabsEl = phone ? (
    <div className="hscroll">
      <div className="seg">
        {tabs.map(([v, l, n]) => (
          <button key={v} type="button" className={cn(tab === v && 'on')} onClick={() => setTab(v)}>
            {l}
            {n ? <span className="mono muted"> {n}</span> : null}
          </button>
        ))}
      </div>
    </div>
  ) : (
    <div className="tabs" role="tablist" aria-label={t('project.sections')}>
      {tabs.map(([v, l, n]) => (
        <button key={v} type="button" role="tab" aria-selected={tab === v} className={cn(tab === v && 'on')} onClick={() => setTab(v)}>
          {l}
          {n ? <span className="mono muted sm"> {n}</span> : null}
        </button>
      ))}
    </div>
  )

  return (
    <Screen title="" backTo={phone ? '/progetti' : PROJECTS_HOME} backLabel={t('nav.projects')} titleEl={phone ? <div style={{ paddingTop: 4 }}>{head}</div> : head}>
      {tabsEl}
      <div className="secin" key={tab}>
        {tab === 'panoramica' && <OverviewTab project={p} setTab={setTab} />}
        {tab === 'info' && <ProjectInfoTab project={p} />}
        {tab === 'pr' && <PrsTab project={p} />}
        {tab === 'actions' && <RunsTab project={p} />}
        {tab === 'issue' && <IssuesTabBody project={p} />}
        {tab === 'task' && <TasksTab project={p} />}
        {tab === 'impostazioni' && <SettingsTab project={p} />}
      </div>
    </Screen>
  )
}

/** Scheda Issue: le issue aperte del progetto. */
function IssuesTabBody({ project }: { project: ProjectDetail }) {
  const issues = useIssues({ projectId: project.id })
  return issues.isPending ? <Skeleton className="h-40 rounded-2xl" /> : <IssueRows issues={issues.data ?? []} />
}

