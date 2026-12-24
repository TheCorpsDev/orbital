import { isWebUrl } from '@/lib/url'
import type { CSSProperties, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useReorderProjects, useSyncAll } from '@/api/projects'
import { useMergePullRequest } from '@/api/pullRequests'
import { useRerun } from '@/api/runs'
import { useSetTaskStatus } from '@/api/tasks'
import { Badge, Bars, CiBadge, Ring } from '@/components/ui/Bits'
import { CI_LOOK, PRIO_DOT } from '@/components/ui/bitsData'
import { DragGrid } from '@/components/ui/DragGrid'
import { moveId } from '@/lib/moveId'
import { Button } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { NOTIFICATION_KIND } from '@/components/notifications/notificationUtils'
import { Heartbeats, ServicesMiniBadge, ServicesStrip } from '@/components/uptime/Uptime'
import { UPTIME_LOOK, isOnline, servicesOf, siteUrl, uptimePct, uptimeSince, uptimeTarget, type ProjectServices } from '@/components/uptime/uptimeUtils'
import { useLayout } from '@/hooks/useLayout'
import { longToday, when } from '@/lib/format'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { useMergeDialog } from '@/stores/mergeDialog'
import { useSearchDialog } from '@/stores/search'
import { useTaskDialog } from '@/stores/taskDialog'
import { useUi } from '@/stores/ui'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { TASK_STATUSES } from '@/types/api'
import type { InboxNotification, Outcome, ProjectCi, ProjectSummary, Task, TaskStatus } from '@/types/api'
import { fits } from './catalog'
import type { DashboardData } from './useDashboardData'

/** Proprietà comuni: misura in quadretti e in pixel utili del corpo del widget. */
export interface WidgetProps {
  data: DashboardData
  w: number
  h: number
  wp: number
  hp: number
}

const plain: CSSProperties = { appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0 }
const countStyle = (n: number, size: number | string, extra?: CSSProperties) =>
  ({ fontSize: size, fontWeight: 780, letterSpacing: '-.03em', lineHeight: 1, '--n': n, ...extra }) as CSSProperties

/** Navigazioni e azioni comuni ai widget. */
function useActions() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const openMerge = useMergeDialog((s) => s.openMerge)
  const rerun = useRerun()
  const merge = useMergePullRequest()
  const sync = useSyncAll()
  const layout = useLayout()
  const setNotifOpen = useUi((s) => s.setNotifOpen)
  return {
    navigate,
    openMerge: () => openMerge(),
    rerunAll: (ids: number[]) => rerun.mutate({ ids }, { onSuccess: () => toast.success(t('dashboard.rerunStarted', { count: ids.length })) }),
    mergeOne: (id: number) => merge.mutate({ id }, { onSuccess: () => toast.success(t('dashboard.mergedOne')) }),
    sync: () => sync.mutate(undefined, { onSuccess: () => toast.success(t('nav.syncDone')) }),
    syncing: sync.isPending,
    notifications: () => (layout === 'phone' ? navigate('/notifiche') : setNotifOpen(true)),
  }
}

/** Numero grande con etichetta, cliccabile. */
function Big({ n, label, tone, onClick, size }: { n: number; label: string; tone?: string; onClick?: () => void; size?: string }) {
  return (
    <button type="button" className="col wbig" style={{ ...plain, gap: 2 }} onClick={onClick}>
      <span className={cn('count num', tone)} style={countStyle(n, size ?? 'clamp(28px,4.2cqi,44px)')} />
      <span className="t2 sm ellipsis">{label}</span>
    </button>
  )
}

const Row = ({ children, onClick, h = 40 }: { children: ReactNode; onClick?: () => void; h?: number }) => (
  <button type="button" className="row" style={{ ...plain, width: '100%', gap: 8, minHeight: h }} onClick={onClick}>
    {children}
  </button>
)

/** Testa con numero e azione, poi un elenco che riempie tutta l'altezza rimasta. */
function ListW({ head, action, rows, total = rows.length, rowH, hp, empty, more, headH: headHeight, caption }: { head: ReactNode; action?: ReactNode; rows: ReactNode[]; /** Quanti elementi ci sono in tutto, se `rows` è solo l'inizio dell'elenco. */ total?: number; rowH: number; hp: number; empty: string; more: () => void; headH?: [number, number]; caption?: ReactNode }) {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const headH = (headHeight ? headHeight[phone ? 0 : 1] : phone ? 52 : 64) + (caption && rows.length ? 22 : 0)
  const rh = phone ? Math.min(rowH, 36) : rowH
  const n = fits(hp - headH - (rows.length > fits(hp - headH, rh) ? 18 : 0), rh)
  return (
    <div className="col" style={{ height: '100%', gap: 6, minHeight: 0 }}>
      <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
        {head}
        {action}
      </div>
      {caption && rows.length ? caption : null}
      {rows.length ? (
        <div className="list grow wfill" style={{ overflow: 'hidden', minHeight: 0 }}>
          {rows.slice(0, n)}
        </div>
      ) : (
        <span className="muted sm">{empty}</span>
      )}
      {total > n && n > 0 ? (
        <button type="button" className="muted xs" style={plain} onClick={more}>
          {t('dashboard.andMore', { count: total - n })}
        </button>
      ) : null}
    </div>
  )
}

/** Nome del progetto di una PR o di un'esecuzione. */
const projectOf = (r?: { project?: { name: string } | null; name: string }) => r?.project?.name ?? r?.name ?? ''

// ---------- misure minime: riepilogo di ogni widget (1×1, 1×N, N×1) ----------
interface Summary {
  icon: IconName
  n: number | null
  label: string
  tone: string
  go: () => void
  act?: [string, () => void] | null
  pct?: boolean
}

function useSummary(id: string, data: DashboardData): Summary {
  const { t } = useTranslation()
  const a = useActions()
  const { ready, failed, majors, security, freeIssues, byStatus } = data
  const todo = data.downs.length + failed.length + security.length + majors.length + freeIssues.length
  const phone = useLayout() === 'phone'
  const online = data.monitors.filter(isOnline).length
  const map: Record<string, Summary> = {
    greeting: { icon: 'sun', n: data.downs.length + ready.length + failed.length + majors.length, label: t('dashboard.toFix'), tone: 'acc', go: a.notifications },
    ready: { icon: 'merge', n: ready.length, label: t('dashboard.prReady'), tone: 'c-ok', go: () => (ready.length ? a.openMerge() : a.navigate('/dependabot')), act: ready.length ? [t('dashboard.merge'), a.openMerge] : null },
    ci: { icon: 'xc', n: failed.length, label: t('dashboard.ciFailed'), tone: 'c-fail', go: () => a.navigate('/actions?esito=fail'), act: failed.length ? [t('dashboard.rerun'), () => a.rerunAll(failed.map((r) => r.id))] : null },
    major: { icon: 'alert', n: majors.length, label: t('dashboard.majorShort'), tone: 'c-warn', go: () => a.navigate('/dependabot?tipo=major') },
    tasks: { icon: 'board', n: byStatus.in_progress, label: t('dashboard.tasksInProgress'), tone: 'acc', go: () => a.navigate('/board') },
    health: { icon: 'play', n: data.healthRate, label: t('dashboard.ciSucceeded'), tone: 'c-ok', go: () => a.navigate('/actions'), pct: true },
    todo: { icon: 'inbox', n: todo, label: t('dashboard.toFix'), tone: todo ? 'c-fail' : 'c-ok', go: () => (phone ? a.navigate('/notifiche') : a.navigate('/actions?esito=fail')) },
    uptime: { icon: 'globe', n: data.downs.length || online, label: data.downs.length ? t('uptime.widgetDown', { count: data.downs.length }) : t('uptime.widgetOnlineShort'), tone: data.downs.length ? 'c-fail' : 'c-ok', go: () => a.navigate('/impostazioni/uptime') },
    projects: { icon: 'folder', n: data.projects.length, label: t('dashboard.projectsLabel'), tone: '', go: () => a.navigate(phone ? '/progetti' : '/impostazioni/progetti') },
    activity: { icon: 'bell', n: data.unread, label: t('dashboard.unread'), tone: data.unread ? 'acc' : '', go: a.notifications },
    quick: { icon: 'plus', n: null, label: t('nav.newTask'), tone: 'acc', go: () => useTaskDialog.getState().openNew() },
    board: { icon: 'board', n: data.taskTotal - data.closed, label: t('dashboard.tasksOpen'), tone: '', go: () => a.navigate('/board') },
    runs: { icon: 'play', n: data.runningCount, label: t('dashboard.inProgress'), tone: 'c-warn', go: () => a.navigate('/actions') },
    issues: { icon: 'issue', n: freeIssues.length, label: t('dashboard.issuesNoTask'), tone: 'c-ok', go: () => a.navigate('/issue') },
  }
  return map[id] ?? map.greeting
}

const badgeToneOf = (tone: string) => (tone === 'c-fail' ? 'b-fail' : tone === 'c-ok' ? 'b-ok' : tone === 'c-warn' ? 'b-warn' : 'b-acc')

/** Versione compatta di un widget per le misure 1×1, 1×N e N×1. */
export function Compact({ id, w, h, wp, hp, data, title }: WidgetProps & { id: string; title: string }) {
  const { t } = useTranslation()
  const s = useSummary(id, data)
  const tall = h >= 2 && w === 1
  if (h === 1 && w >= 2) {
    return (
      <button type="button" className="row wcompact" style={{ ...plain, height: '100%', width: '100%', gap: 12, padding: '0 14px' }} onClick={s.go}>
        <span className={cn('badge', badgeToneOf(s.tone))} style={{ width: 40, height: 40, padding: 0, justifyContent: 'center', borderRadius: 12, flex: 'none' }}>
          <Icon name={s.icon} />
        </span>
        {s.n !== null ? <span className={cn('count num', s.tone)} style={countStyle(s.n, 28)} /> : null}
        <div className="col grow" style={{ minWidth: 0 }}>
          <span className="b sm ellipsis">{s.pct ? t('dashboard.ciSucceededShort') : s.label}</span>
          {wp > 300 ? <span className="muted xs ellipsis">{title}</span> : null}
        </div>
        {s.act && wp > 260 ? (
          <span
            className="btn btn-sm"
            onClick={(e) => {
              e.stopPropagation()
              s.act?.[1]()
            }}
          >
            {s.act[0]}
          </span>
        ) : null}
      </button>
    )
  }
  return (
    <button type="button" className="col wcompact" style={{ ...plain, height: '100%', width: '100%', alignItems: 'center', justifyContent: 'center', gap: hp < 90 ? 2 : 6, textAlign: 'center', padding: 6 }} onClick={s.go} aria-label={title}>
      <Icon name={s.icon} size={hp < 90 ? 's' : undefined} className={s.tone || 'muted'} />
      {s.n !== null ? (
        <>
          <span className={cn('count num', s.tone)} style={countStyle(s.n, hp < 90 ? 22 : 32)} />
          {s.pct ? <span className="xs b">%</span> : null}
        </>
      ) : null}
      {hp >= 90 ? <span className="muted xs" style={{ lineHeight: 1.2 }}>{s.label}</span> : null}
      {tall && s.act ? (
        <span
          className="btn btn-sm"
          style={{ marginTop: 6 }}
          onClick={(e) => {
            e.stopPropagation()
            s.act?.[1]()
          }}
        >
          {s.act[0]}
        </span>
      ) : null}
    </button>
  )
}

// ---------- widget ----------
function syncedText(t: (k: string, o?: Record<string, unknown>) => string, last: string | null, syncing: boolean) {
  if (syncing) return t('dashboard.syncing')
  return last ? t('overview.synced', { when: when(last) }) : t('overview.neverSynced')
}

/** Saluto: data, sincronizzazione e cosa c'è da fare. */
export function WGreeting({ data, h, wp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const ready = data.ready.length
  const failed = data.failed.length
  const majors = data.majors.length
  const down = data.downs.length
  const todo = ready + failed + majors + down
  return (
    <div className="row" style={{ height: '100%', gap: 14, padding: '0 6px', flexWrap: h > 1 ? 'wrap' : 'nowrap', alignContent: 'center' }}>
      <div className="col grow" style={{ minWidth: 0, gap: 2 }}>
        <span className="muted sm ellipsis" style={{ fontWeight: 560 }}>
          {longToday()} · {syncedText(t, data.lastSyncedAt, a.syncing)}
        </span>
        <span className="ellipsis" style={{ fontSize: wp >= 600 ? 26 : 19, fontWeight: 720, letterSpacing: '-.02em' }}>
          {todo ? (wp >= 600 ? t('dashboard.greetingTodo', { count: todo }) : t('dashboard.todoShort', { count: todo })) : t('dashboard.allGood')}
        </span>
      </div>
      {wp >= 760 ? (
        <div className="row" style={{ gap: 6 }}>
          {down ? <span className="badge b-fail">{t('uptime.nDown', { count: down })}</span> : null}
          {ready ? <span className="badge b-ok">{t('dashboard.nReady', { count: ready })}</span> : null}
          {failed ? <span className="badge b-fail">{t('dashboard.nCi', { count: failed })}</span> : null}
          {majors ? <span className="badge b-major">{t('dashboard.nMajor', { count: majors })}</span> : null}
        </div>
      ) : null}
      {wp >= 400 ? (
        <button type="button" className={cn('ibtn', a.syncing && 'syncing')} aria-label={t('nav.sync')} onClick={a.sync}>
          <Icon name="sync" />
        </button>
      ) : null}
    </div>
  )
}

/** PR pronte al merge. */
export function WReady({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const list = data.ready
  const wide = wp > 320
  return (
    <ListW
      hp={hp}
      rowH={wide ? 46 : 40}
      empty={t('dashboard.nothingToMerge')}
      more={() => a.navigate('/dependabot')}
      head={<Big n={list.length} label={t('dashboard.readyGreen')} tone="c-ok" onClick={() => a.navigate('/dependabot')} />}
      action={
        list.length ? (
          wp < 230 ? (
            <button type="button" className="ibtn okic" aria-label={t('dashboard.mergeAll')} onClick={a.openMerge}>
              <Icon name="merge" />
            </button>
          ) : (
            <Button variant="ok" size="sm" onClick={a.openMerge}>
              <Icon name="merge" size="s" />
              {wide ? t('dashboard.mergeAll') : t('dashboard.merge')}
            </Button>
          )
        ) : null
      }
      rows={list.map((r) => (
        <div key={r.id} className="row" style={{ gap: 8, minHeight: wide ? 46 : 40 }}>
          <ProjectTile name={projectOf(r.repository?.project ? { project: r.repository.project, name: '' } : { name: r.repository?.name ?? '?' })} color={r.repository?.color ?? undefined} logo={r.repository?.logo_url} size={26} radius={8} />
          <button type="button" className="col grow" style={{ ...plain, minWidth: 0 }} onClick={() => a.navigate(`/pull-request/${r.id}`)}>
            <span className="mono sm b ellipsis">{r.dependency ?? r.title}</span>
            {wide ? <span className="muted xs ellipsis">{r.repository?.project?.name ?? r.repository?.name} · {r.from} → {r.to}</span> : null}
          </button>
          {wp > 420 && r.update_type ? <Badge tone={r.update_type === 'minor' ? 'b-info' : ''}>{r.update_type}</Badge> : null}
          {wide ? (
            <Button size="sm" variant="ghost" className="c-ok" onClick={() => a.mergeOne(r.id)}>{t('dashboard.merge')}</Button>
          ) : (
            <button type="button" className="ibtn q" style={{ width: 30, height: 30 }} aria-label={t('dashboard.mergeNamed', { name: r.dependency ?? r.title })} onClick={() => a.mergeOne(r.id)}>
              <Icon name="merge" size="s" className="c-ok" />
            </button>
          )}
        </div>
      ))}
    />
  )
}

/** Workflow falliti. */
export function WCi({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const list = data.failed
  const wide = wp > 320
  return (
    <ListW
      hp={hp}
      rowH={wide ? 46 : 40}
      empty={t('dashboard.allCiGreen')}
      more={() => a.navigate('/actions?esito=fail')}
      head={<Big n={list.length} label={t('dashboard.workflowsFailed')} tone="c-fail" onClick={() => a.navigate('/actions?esito=fail')} />}
      action={
        list.length ? (
          wp < 230 ? (
            <button type="button" className="ibtn" aria-label={t('dashboard.rerunAll')} onClick={() => a.rerunAll(list.map((r) => r.id))}>
              <Icon name="rerun" />
            </button>
          ) : (
            <Button size="sm" onClick={() => a.rerunAll(list.map((r) => r.id))}>
              <Icon name="rerun" size="s" />
              {wide ? t('dashboard.rerunAll') : t('dashboard.rerun')}
            </Button>
          )
        ) : null
      }
      rows={list.map((r) => (
        <div key={r.id} className="row" style={{ gap: 8, minHeight: wide ? 46 : 40 }}>
          <Icon name="xc" size="s" className="c-fail" />
          <button type="button" className="col grow" style={{ ...plain, minWidth: 0 }} onClick={() => a.navigate(`/actions/${r.id}`)}>
            <span className="sm b ellipsis">{r.repository?.project?.name ?? r.repository?.name} · {r.workflow}</span>
            {wide ? <span className="muted xs mono ellipsis">{r.branch} · {when(r.started_at)}</span> : null}
          </button>
          <button type="button" className="ibtn q" style={{ width: 30, height: 30 }} aria-label={t('dashboard.rerunNamed', { name: r.workflow })} onClick={() => a.rerunAll([r.id])}>
            <Icon name="rerun" size="s" />
          </button>
        </div>
      ))}
    />
  )
}

/** Aggiornamenti major da valutare. */
export function WMajor({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const list = data.majors
  const wide = wp > 320
  return (
    <ListW
      hp={hp}
      rowH={wide ? 46 : 40}
      empty={t('dashboard.noMajor')}
      more={() => a.navigate('/dependabot?tipo=major')}
      head={<Big n={list.length} label={t('dashboard.majorToEvaluate')} tone="c-warn" onClick={() => a.navigate('/dependabot?tipo=major')} />}
      rows={list.map((r) => (
        <Row key={r.id} h={wide ? 46 : 40} onClick={() => a.navigate(`/pull-request/${r.id}`)}>
          <ProjectTile name={r.repository?.project?.name ?? r.repository?.name ?? '?'} color={r.repository?.color ?? undefined} logo={r.repository?.logo_url} size={26} radius={8} />
          <div className="col grow" style={{ minWidth: 0 }}>
            <span className="mono sm b ellipsis">{r.dependency ?? r.title} {r.to}</span>
            {wide ? <span className="muted xs ellipsis">{r.repository?.project?.name ?? r.repository?.name} · {t('dashboard.from', { version: r.from })}</span> : null}
          </div>
          <CiBadge ci={r.ci_status === 'success' ? 'ok' : r.ci_status === 'failure' ? 'fail' : r.ci_status === 'pending' ? 'run' : 'none'} short />
        </Row>
      ))}
    />
  )
}

/** Badge della PR collegata a un task: colore della CI se aperta, come nella pagina della PR se mergiata o chiusa. */
function TaskPrBadge({ pr }: { pr: NonNullable<Task['pull_request']> }) {
  const ci: ProjectCi = pr.ci_status === 'success' ? 'ok' : pr.ci_status === 'failure' ? 'fail' : pr.ci_status === 'pending' ? 'run' : 'none'
  const tone = pr.state === 'merged' ? 'b-acc' : pr.state === 'closed' ? '' : CI_LOOK[ci].tone
  return (
    <Badge tone={tone} icon={pr.state === 'merged' ? 'merge' : 'pr'} className="mono" style={{ flex: 'none' }}>
      #{pr.number}
    </Badge>
  )
}

/** Barra divisa per stato, con i colori delle colonne della board. */
function StatusBar({ counts }: { counts: Record<TaskStatus, number> }) {
  const { t } = useTranslation()
  const parts = TASK_STATUSES.filter((status) => counts[status] > 0)
  const label = `${t('dashboard.tasksByStatus')}: ${parts.map((status) => `${t(`statusLabel.${status}`)} ${counts[status]}`).join(', ')}`
  return (
    <div className="prog" role="img" aria-label={label} style={{ display: 'flex', gap: 2, flex: 'none' }}>
      {parts.map((status) => (
        <i key={status} style={{ flex: counts[status], background: CAT_COLOR[status] }} />
      ))}
    </div>
  )
}

/** Progetto o area di un task, per il riquadro a sinistra della riga. */
function TaskTile({ task }: { task: Task }) {
  const owner = task.project ?? task.area
  return <ProjectTile name={owner?.name ?? '?'} color={owner?.color ?? undefined} logo={task.project?.logo_url} size={28} radius={8} />
}

/** Task in corso: quanti, come si dividono gli stati, e cosa iniziare quando non c'è niente in corso. */
export function WTasks({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const phone = useLayout() === 'phone'
  const openTask = useTaskDialog((s) => s.openTask)
  const setStatus = useSetTaskStatus()
  const { nextUp, byStatus } = data
  const doing = byStatus.in_progress
  const review = byStatus.review
  const wide = wp > 260
  const idle = doing === 0
  const owner = (task: Task) => task.project?.name ?? task.area?.name ?? ''
  const start = (task: Task) =>
    setStatus.mutate(
      { id: task.id, status: 'in_progress' },
      { onSuccess: () => toast.success(t('dashboard.taskStarted', { title: task.title })), onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) },
    )

  const head = (
    <div className="col" style={{ gap: 8, minWidth: 0, flex: 1 }}>
      <div className="row between" style={{ gap: 8 }}>
        <button
          type="button"
          className="row"
          style={{ ...plain, gap: 10, alignItems: 'baseline', minWidth: 0 }}
          aria-label={[`${doing} ${t('dashboard.inProgressTasks')}`, review ? t('dashboard.inReview', { count: review }) : ''].filter(Boolean).join(', ')}
          onClick={() => a.navigate('/board')}
        >
          <span className={cn('count num', idle ? 'muted' : 'acc')} style={countStyle(doing, 'clamp(28px,4.2cqi,44px)')} />
          <span className="sm ellipsis">
            {t('dashboard.inProgressTasks')}
            {review ? <span className="muted"> · {t('dashboard.inReview', { count: review })}</span> : null}
          </span>
        </button>
        {wide ? (
          <Button size="sm" onClick={() => useTaskDialog.getState().openNew()}>
            <Icon name="plus" size="s" />
            {t('dashboard.taskShort')}
          </Button>
        ) : null}
      </div>
      <StatusBar counts={byStatus} />
      <div className="row between muted xs mono" style={{ gap: 8 }}>
        <span className="ellipsis">{t('dashboard.boardDone', { done: data.closed, total: data.taskTotal })}</span>
        <span>{data.doneRate}%</span>
      </div>
    </div>
  )

  const doingRows = data.tasks.in_progress.map((task) => (
    <button key={task.id} type="button" className="row" style={{ ...plain, width: '100%', gap: 10, minHeight: phone ? 44 : 52 }} onClick={() => openTask(task.id)}>
      <TaskTile task={task} />
      <div className="col grow" style={{ minWidth: 0, gap: 4 }}>
        <span className="sm b ellipsis">{task.title}</span>
        <div className="row" style={{ gap: 7, minWidth: 0 }}>
          <span className={cn('dot', PRIO_DOT[task.priority])} aria-label={t(`priorityLabel.${task.priority}`)} />
          {task.checklist_total ? (
            <>
              <div className="prog" style={{ maxWidth: 90 }}>
                <i style={{ width: `${Math.round((task.checklist_done / task.checklist_total) * 100)}%` }} />
              </div>
              <span className="muted xs mono">{task.checklist_done}/{task.checklist_total}</span>
            </>
          ) : (
            <span className="muted xs ellipsis">{owner(task)}</span>
          )}
        </div>
      </div>
      {wide && task.pull_request ? <TaskPrBadge pr={task.pull_request} /> : null}
    </button>
  ))

  const nextRows = nextUp.map((task) => (
    <div key={task.id} className="row" style={{ width: '100%', gap: 10, minHeight: phone ? 44 : 52 }}>
      <button type="button" className="row grow" style={{ ...plain, gap: 10, minWidth: 0, alignSelf: 'stretch' }} onClick={() => openTask(task.id)}>
        <TaskTile task={task} />
        <div className="col grow" style={{ minWidth: 0, gap: 4 }}>
          <span className="sm b ellipsis">{task.title}</span>
          <div className="row" style={{ gap: 7, minWidth: 0 }}>
            <span className={cn('dot', PRIO_DOT[task.priority])} />
            <span className="muted xs ellipsis">
              {[owner(task), t(`priorityLabel.${task.priority}`)].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
      </button>
      {wp > 220 ? (
        <Button size="sm" disabled={setStatus.isPending} aria-label={`${t('dashboard.startTask')}: ${task.title}`} onClick={() => start(task)}>
          <Icon name="play" size="s" />
          {t('dashboard.startTask')}
        </Button>
      ) : null}
    </div>
  ))

  return (
    <ListW
      hp={hp}
      rowH={phone ? 44 : 52}
      headH={[66, 70]}
      empty={t('dashboard.noTaskInProgress')}
      more={() => a.navigate('/board')}
      head={head}
      caption={idle ? <span className="muted xs b" style={{ textTransform: 'uppercase', letterSpacing: '.06em', marginTop: 4 }}>{t('dashboard.nextUp')}</span> : undefined}
      rows={idle ? nextRows : doingRows}
      total={idle ? byStatus.todo : doing}
    />
  )
}

/** Salute della CI: anello, numeri, storico e workflow meno affidabili. */
export function WHealth({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const wide = wp >= 260
  const ring = Math.round(Math.max(64, Math.min(150, wide ? Math.min(hp * 0.5, wp * 0.38) : Math.min(hp * 0.42, wp * 0.7))))
  const stats: [string, string | number, string][] = [
    [t('dashboard.failedToday'), data.failedToday, 'c-fail'],
    [t('dashboard.running'), data.runningCount, 'c-warn'],
    [t('dashboard.workflows'), data.health.length, ''],
    [t('dashboard.runsShown'), data.recentRuns.length, ''],
  ]
  const statN = Math.max(2, Math.min(4, Math.floor((wide ? ring : 90) / 26)))
  const topH = wide ? ring : ring + statN * 24 + 10
  let left = hp - topH - 12
  const showBars = left >= 44
  if (showBars) left -= 50
  const wfN = fits(left - 26, 34)
  const history: Outcome[] = data.recentRuns.map((r) => r.outcome).reverse()
  return (
    <div className="col" style={{ height: '100%', gap: 12, minHeight: 0 }}>
      <div className={wide ? 'row' : 'col'} style={{ gap: wide ? 18 : 10, alignItems: 'center' }}>
        <Ring p={data.healthRate} size={ring}>
          <span style={{ fontSize: Math.round(ring / 4.6) }}>{data.healthRate}%</span>
        </Ring>
        <div className="col grow" style={{ gap: 6, minWidth: 0, width: '100%' }}>
          {stats.slice(0, statN).map(([l, v, c]) => (
            <div key={l} className="row between" style={{ gap: 8 }}>
              <span className="t2 sm ellipsis">{l}</span>
              <span className={cn('mono b', c)}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      {showBars && history.length ? (
        <div className="col" style={{ gap: 6 }}>
          <div className="row between">
            <span className="muted xs">{t('dashboard.lastRuns', { count: history.length })}</span>
            <span className="muted xs">{wide ? t('dashboard.legend') : ''}</span>
          </div>
          <Bars history={history} large />
        </div>
      ) : null}
      {wfN > 0 && data.health.length ? (
        <div className="col grow" style={{ gap: 0, minHeight: 0, overflow: 'hidden' }}>
          <span className="muted xs" style={{ paddingBottom: 4 }}>{t('dashboard.leastReliable')}</span>
          <div className="list">
            {data.health.slice(0, wfN).map((x) => {
              const rate = x.success_rate ?? 100
              return (
                <Row key={`${x.repository_id}|${x.workflow}`} h={34} onClick={() => a.navigate(`/actions/${x.latest_run_id}`)}>
                  <span className="sm grow ellipsis">{x.repository} · {x.workflow}</span>
                  <div className="prog" style={{ maxWidth: wide ? 80 : 40 }}>
                    <i style={{ width: `${rate}%`, background: rate >= 90 ? 'var(--ok)' : rate >= 70 ? 'var(--warn)' : 'var(--fail)' }} />
                  </div>
                  <span className="mono xs" style={{ width: 34, textAlign: 'right' }}>{x.success_rate !== null ? `${x.success_rate}%` : '—'}</span>
                </Row>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** Coda unica: CI rotte, sicurezza, major, issue. */
export function WTodo({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const phone = useLayout() === 'phone'
  const projectName = (id: number | null) => data.projects.find((p) => p.id === id)?.name ?? ''
  const items = [
    ...data.downs.map((m) => ({ k: 'b-fail', i: 'globe' as IconName, t: t('uptime.todoDown', { name: m.name }), s: `${projectName(m.project_id)} · ${t('uptime.downFor', { time: uptimeSince(m.status_changed_at) })}`, go: `/progetti/${m.project_id}` })),
    ...data.failed.map((r) => ({ k: 'b-fail', i: 'xc' as IconName, t: r.branch === 'main' ? t('dashboard.ciFailedMain') : t('dashboard.workflowFailed', { name: r.workflow }), s: `${r.repository?.project?.name ?? r.repository?.name} · ${r.workflow} #${r.run_number}`, go: `/actions/${r.id}` })),
    ...data.security.map((r) => ({ k: 'b-fail', i: 'shield' as IconName, t: t('dashboard.security', { name: r.dependency ?? r.title }), s: `${r.repository?.project?.name ?? r.repository?.name} · ${t('dashboard.readyVersion', { version: r.to })}`, go: `/pull-request/${r.id}` })),
    ...data.majors.map((r) => ({ k: 'b-major', i: 'alert' as IconName, t: `Major: ${r.dependency ?? r.title} ${r.to}`, s: r.repository?.project?.name ?? r.repository?.name ?? '', go: `/pull-request/${r.id}` })),
    ...data.freeIssues.map((i) => ({ k: 'b-info', i: 'issue' as IconName, t: `Issue #${i.number}`, s: `${i.repository?.project?.name ?? i.repository?.name} · ${i.title}`, go: '/issue' })),
  ]
  if (!items.length) {
    return (
      <div className="col" style={{ height: '100%', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center' }}>
        <Ring p={100} size={64}>
          <Icon name="check" />
        </Ring>
        <span className="b">{t('dashboard.allGood')}</span>
      </div>
    )
  }
  const wide = wp > 220
  const rh = phone ? (wide ? 44 : 38) : wide ? 50 : 42
  const n = fits(hp - 26, rh)
  return (
    <div className="col" style={{ height: '100%', gap: 4, minHeight: 0 }}>
      <div className="list grow wfill" style={{ overflow: 'hidden' }}>
        {items.slice(0, n).map((x, i) => (
          <Row key={i} h={rh} onClick={() => a.navigate(x.go)}>
            <span className={cn('badge', x.k)} style={{ width: 30, height: 30, padding: 0, justifyContent: 'center', borderRadius: 9, flex: 'none' }}>
              <Icon name={x.i} />
            </span>
            <div className="col grow" style={{ minWidth: 0 }}>
              <span className="sm b ellipsis">{x.t}</span>
              {wide ? <span className="muted xs ellipsis">{x.s}</span> : null}
            </div>
            {wp > 300 ? <Icon name="right" size="s" className="muted" /> : null}
          </Row>
        ))}
      </div>
      <span className="muted xs">{items.length > n ? t('dashboard.andOthers', { count: items.length - n }) : t('dashboard.inTotal', { count: items.length })}</span>
    </div>
  )
}

const RUN_CLASS: Record<Outcome, string> = { ok: '', fail: 'f', run: 'r', skip: 'n' }

/** Servizi online: monitor di Uptime Kuma collegati ai progetti, prima quelli giù. */
export function WUptime({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const wide = wp > 320
  if (!data.uptimeConfigured) {
    return (
      <div className="col" style={{ height: '100%', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center', padding: '0 8px' }}>
        <span className="badge" style={{ width: 44, height: 44, padding: 0, justifyContent: 'center', borderRadius: 14 }}>
          <Icon name="globe" size="l" />
        </span>
        <span className="b sm">{t('uptime.widgetSetup')}</span>
        {hp >= 150 ? <span className="muted xs" style={{ maxWidth: 260 }}>{t('uptime.widgetSetupHint')}</span> : null}
        <Button size="sm" onClick={() => a.navigate('/impostazioni/uptime')}>{t('uptime.connect')}</Button>
      </div>
    )
  }
  const list = data.monitors
  const down = data.downs.length
  const online = list.filter(isOnline).length
  const projectOf = (id: number | null) => data.projects.find((p) => p.id === id)
  return (
    <ListW
      hp={hp}
      rowH={wide ? 46 : 40}
      empty={t('uptime.widgetEmpty')}
      more={() => a.navigate('/impostazioni/uptime')}
      head={
        <Big
          n={down || online}
          label={down ? t('uptime.widgetDownLabel', { count: down, online }) : t('uptime.widgetOnlineLabel', { total: list.length })}
          tone={down ? 'c-fail' : 'c-ok'}
          onClick={() => a.navigate('/impostazioni/uptime')}
        />
      }
      action={
        data.uptimeUrl && wp > 200 ? (
          <a className="btn btn-sm" href={data.uptimeUrl} target="_blank" rel="noreferrer" aria-label={t('uptime.openKuma')}>
            <Icon name="ext" size="s" />
            {wide ? 'Uptime Kuma' : null}
          </a>
        ) : null
      }
      rows={list.map((m) => {
        const p = projectOf(m.project_id)
        return (
          <div key={m.id} className="row" style={{ gap: 8, minHeight: wide ? 46 : 40 }}>
            <span className={cn('dot', UPTIME_LOOK[m.status].dot)} />
            {p ? <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={26} radius={8} /> : null}
            <button type="button" className="col grow" style={{ ...plain, minWidth: 0 }} onClick={() => a.navigate(`/progetti/${m.project_id}`)}>
              <span className="sm b ellipsis">{m.name}</span>
              {wide ? (
                <span className={cn('xs ellipsis', m.status === 'down' ? 'c-fail' : 'muted')}>
                  {m.status === 'down'
                    ? t('uptime.downFor', { time: uptimeSince(m.status_changed_at) })
                    : m.status === 'up'
                      ? [m.response_ms !== null ? `${m.response_ms} ms` : null, uptimeTarget(m)].filter(Boolean).join(' · ')
                      : t(`uptime.status.${m.status}`)}
                </span>
              ) : null}
            </button>
            {wp > 440 && m.heartbeats.length ? <Heartbeats list={m.heartbeats.slice(-14)} /> : null}
            <span className={cn('mono xs b', m.status === 'down' ? 'c-fail' : 't2')} style={{ minWidth: 46, textAlign: 'right' }}>
              {m.status === 'down' ? t('uptime.downShort') : uptimePct(m.uptime_30d)}
            </span>
            {siteUrl(m) && wp > 260 ? (
              <a className="ibtn q" style={{ width: 30, height: 30 }} href={siteUrl(m) ?? undefined} target="_blank" rel="noreferrer" aria-label={t('uptime.open', { target: m.name })}>
                <Icon name="ext" size="s" />
              </a>
            ) : null}
          </div>
        )
      })}
    />
  )
}

/** Pillola del tag di un progetto nel colore scelto. */
function TagPill({ name, color }: { name: string; color: string }) {
  const c = `var(--g-${color})`
  return (
    <span className="tagpill" style={{ color: c, background: `color-mix(in srgb,${c} 14%,transparent)`, borderColor: `color-mix(in srgb,${c} 45%,transparent)` }}>
      {name}
    </span>
  )
}

/** Scheda completa di un progetto: CI, tag, repository, contatori e ultime 12 esecuzioni. */
export function ProjectCardFull({ p, services }: { p: ProjectSummary; services?: ProjectServices | null }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const runs = p.history.slice(-12)
  return (
    <div className="pfull solid" onClick={() => navigate(`/progetti/${p.id}`)}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={48} radius={14} />
        <div className="col grow" style={{ minWidth: 0, gap: 2 }}>
          <button
            type="button"
            className="pname md ellipsis"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/progetti/${p.id}`)
            }}
          >
            {p.name}
          </button>
          <span className="muted sm">{t('overview.updated', { when: when(p.updated_at) })}</span>
        </div>
        <span className="cipill" style={{ background: `var(--${p.ci === 'none' ? 'soft' : `${p.ci}-bg`})`, color: `var(--${p.ci === 'none' ? 'muted' : `${p.ci}-fg`})` }}>
          <span className="dot" style={{ background: p.ci === 'none' ? 'var(--muted)' : `var(--${p.ci === 'run' ? 'warn' : p.ci})` }} />
          {t(`status.${p.ci}`)}
        </span>
      </div>
      {p.groups.length ? (
        <div className="row wrap ptags" style={{ gap: 6 }}>
          {p.groups.map((g) => (
            <TagPill key={g.id} name={g.name} color={g.color} />
          ))}
        </div>
      ) : null}
      <div className="row wrap prepos" style={{ gap: 6 }}>
        {p.repositories.map((r) => (
          <span key={r.id} className="repochip">
            <b>{r.name}</b>
            {r.role ?? '—'}
          </span>
        ))}
      </div>
      <div className="pstats">
        <button type="button" className="pstat" onClick={(e) => { e.stopPropagation(); navigate(`/progetti/${p.id}?tab=pr`) }}>
          <span className="lg num">{p.open_prs}</span>
          <span className="muted xs">{t('overview.openPrs')}</span>
        </button>
        <button type="button" className={cn('pstat', p.dependabot_prs && 'warn')} onClick={(e) => { e.stopPropagation(); navigate(`/dependabot?progetto=${p.id}`) }}>
          <span className="lg num">{p.dependabot_prs}</span>
          <span className="xs">{t('overview.dependabot')}</span>
        </button>
        <button type="button" className="pstat" onClick={(e) => { e.stopPropagation(); navigate(`/issue?progetto=${p.id}`) }}>
          <span className="lg num">{p.open_issues}</span>
          <span className="muted xs">{t('overview.issues')}</span>
        </button>
      </div>
      {services !== undefined ? <ServicesStrip s={services} onLink={() => navigate(`/progetti/${p.id}?tab=impostazioni`)} /> : null}
      <div className="col pruns" style={{ gap: 6 }}>
        <div className="row between pruns-h">
          <span className="muted xs">{t('dashboard.last12')}</span>
          <span className="mono xs t2">{p.workflow ?? '—'}</span>
        </div>
        <div className="runsq">
          {runs.map((o, i) => (
            <i key={i} className={RUN_CLASS[o]} />
          ))}
        </div>
      </div>
    </div>
  )
}

/** Progetti: schede complete, schede compatte o righe, secondo lo spazio (sul telefono sempre la lista). */
export function WProjects({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const layout = useLayout()
  const list = data.projects
  const reorder = useReorderProjects()
  // Trascinando una scheda cambia l'ordine unico dei progetti (anche barra laterale e Impostazioni).
  const move = (shown: ProjectSummary[], from: number, to: number) => {
    const ids = moveId(list.map((p) => p.id), shown[from].id, shown[to].id)
    reorder.mutate(ids, { onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })
  }
  const fullH = 300
  const perFull = Math.max(1, Math.floor((wp + 12) / 342))
  if (hp >= fullH && layout !== 'phone') {
    return (
      <DragGrid
        className="wscroll noscroll"
        style={{ display: 'grid', gridTemplateColumns: `repeat(${perFull},minmax(0,1fr))`, gap: 12, height: '100%', overflow: 'hidden', alignContent: 'start', padding: '6px 4px 8px', margin: '-6px -4px 0' }}
        items={list}
        keyOf={(p) => p.id}
        onMove={(from, to) => move(list, from, to)}
        render={(p) => <ProjectCardFull p={p} services={data.uptimeConfigured ? servicesOf(data.monitors, p.id) : undefined} />}
      />
    )
  }
  const per = Math.max(1, Math.floor(wp / 280))
  const svc = (id: number) => servicesOf(data.monitors, id)
  const cardH = layout === 'phone' ? 150 : 158
  if (layout !== 'phone' && ((hp >= cardH && per >= 2) || hp >= cardH * 2)) {
    const shown = list.slice(0, per * Math.max(1, Math.floor((hp + 10) / (cardH + 10))))
    return (
      <DragGrid
        style={{ display: 'grid', gridTemplateColumns: `repeat(${per},minmax(0,1fr))`, gridAutoRows: cardH, gap: 10, height: 'calc(100% + 6px)', overflow: 'hidden', alignContent: 'start', padding: '6px 4px 0', margin: '-6px -4px 0' }}
        items={shown}
        keyOf={(p) => p.id}
        onMove={(from, to) => move(shown, from, to)}
        render={(p) => (
          <button type="button" className="pcard solid wpc" style={{ padding: 12, gap: 10, borderRadius: 16 }} onClick={() => navigate(`/progetti/${p.id}`)}>
            <div className="row" style={{ gap: 10 }}>
              <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={36} radius={11} />
              <div className="col grow" style={{ minWidth: 0 }}>
                <span className="b ellipsis">{p.name}</span>
                <span className="muted xs ellipsis">{p.groups.map((g) => g.name).join(' · ') || t('dashboard.noTags')}</span>
              </div>
              <CiBadge ci={p.ci} short />
              {svc(p.id) ? <ServicesMiniBadge s={svc(p.id)!} /> : null}
            </div>
            <div className="row" style={{ gap: 6 }}>
              <div className="stat" style={{ padding: '5px 8px' }}><span className="b num sm">{p.open_prs}</span><span className="muted xs">{t('overview.openPrs')}</span></div>
              <div className={cn('stat', p.dependabot_prs && 'warnstat')} style={{ padding: '5px 8px' }}><span className="b num sm">{p.dependabot_prs}</span><span className="xs">{t('overview.dependabot')}</span></div>
              <div className="stat" style={{ padding: '5px 8px' }}><span className="b num sm">{p.open_issues}</span><span className="muted xs">{t('overview.issues')}</span></div>
            </div>
            <Bars history={p.history} />
          </button>
        )}
      />
    )
  }
  const wide = wp > 260
  if (layout === 'phone') {
    const narrow = wp < 250
    return (
      <div className="list wfill" style={{ height: '100%', overflow: 'hidden' }}>
        {list.slice(0, Math.max(1, fits(hp, 46))).map((p) => (
          <button key={p.id} type="button" className="prow" onClick={() => navigate(`/progetti/${p.id}`)}>
            <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={26} radius={8} />
            <span className="b ellipsis grow" style={{ minWidth: 0 }}>{p.name}</span>
            <span className={cn('dot', CI_LOOK[p.ci].dot)} title={t(`status.${p.ci}`)} />
            {data.downs.some((m) => m.project_id === p.id) ? <Icon name="globe" size="s" className="c-fail" /> : null}
            {narrow ? null : (
              <>
                <span className="mchip"><Icon name="pr" size="s" />{p.open_prs}</span>
                <span className={cn('mchip', p.dependabot_prs && 'warn')}><Icon name="bot" size="s" />{p.dependabot_prs}</span>
                <span className="mchip"><Icon name="issue" size="s" />{p.open_issues}</span>
              </>
            )}
            <div className="runmini">
              {p.history.slice(-6).map((o, i) => (
                <i key={i} className={RUN_CLASS[o]} />
              ))}
            </div>
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="list wfill" style={{ height: '100%', overflow: 'hidden' }}>
      {list.slice(0, fits(hp, 44)).map((p) => (
        <Row key={p.id} h={44} onClick={() => navigate(`/progetti/${p.id}`)}>
          <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={26} radius={8} />
          <span className="b sm grow ellipsis">{p.name}</span>
          {wide ? (
            <>
              <span className="muted xs">{t('dashboard.rowStats', { pr: p.open_prs, dep: p.dependabot_prs, iss: p.open_issues })}</span>
              <Bars history={p.history.slice(-6)} />
            </>
          ) : null}
          <span className={cn('dot', CI_LOOK[p.ci].dot)} />
        </Row>
      ))}
    </div>
  )
}

/** Riga di una notifica nei widget. */
function ActivityRow({ n, onOpen }: { n: InboxNotification; onOpen: () => void }) {
  const k = NOTIFICATION_KIND[n.type]
  return (
    <button type="button" className="item" onClick={onOpen}>
      <span className={cn('badge', k.badge)} style={{ width: 32, height: 32, padding: 0, justifyContent: 'center', borderRadius: 10, flex: 'none' }}>
        <Icon name={k.icon} />
      </span>
      <div className="col grow" style={{ gap: 2, minWidth: 0 }}>
        <span className={cn('ellipsis', !n.read && 'b')}>{n.title}</span>
        <span className="muted sm ellipsis">{n.repository ?? ''}</span>
      </div>
      <span className="muted xs none">{when(n.created_at)}</span>
      {!n.read ? <span className="dot d-acc" /> : null}
    </button>
  )
}

/** Ultime notifiche. */
export function WActivity({ data, wp, hp }: WidgetProps) {
  const a = useActions()
  const phone = useLayout() === 'phone'
  const n = fits(hp - 4, phone ? (wp > 260 ? 50 : 40) : wp > 260 ? 56 : 46)
  const dotOf = (x: InboxNotification) => (x.type === 'ci' ? 'd-fail' : x.type === 'major' || x.type === 'dep' ? 'd-warn' : x.type === 'merge' ? 'd-ok' : 'd-info')
  if (wp <= 260) {
    return (
      <div className="list wfill" style={{ height: '100%', overflow: 'hidden' }}>
        {data.notifications.slice(0, n).map((x) => (
          <Row key={x.id} h={46} onClick={a.notifications}>
            <span className={cn('dot', dotOf(x))} />
            <span className={cn('sm ellipsis grow', !x.read && 'b')}>{x.title}</span>
            <span className="muted xs">{when(x.created_at)}</span>
          </Row>
        ))}
      </div>
    )
  }
  return (
    <div className="list wfill" style={{ height: '100%', overflow: 'hidden', margin: '0 -16px' }}>
      {data.notifications.slice(0, n).map((x) => (
        <ActivityRow key={x.id} n={x} onOpen={() => (x.url ? (isWebUrl(x.url) ? window.open(x.url, '_blank', 'noreferrer') : a.navigate(x.url)) : undefined)} />
      ))}
    </div>
  )
}

/** Azioni rapide: nuovo task, dettatura, merge, sincronizza, ricerca… */
export function WQuick({ wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const setSearch = useSearchDialog((s) => s.setOpen)
  const acts: [IconName, string, () => void][] = [
    ['plus', t('nav.newTask'), () => useTaskDialog.getState().openNew()],
    ['mic', t('dashboard.dictate'), () => useVoiceDialog.getState().openVoice()],
    ['merge', t('dashboard.mergeReady'), a.openMerge],
    ['sync', t('dashboard.syncShort'), a.sync],
    ['search', t('nav.searchShort'), () => setSearch(true)],
    ['bell', t('nav.notifications'), a.notifications],
    ['board', t('nav.board'), () => a.navigate('/board')],
    ['play', t('nav.actions'), () => a.navigate('/actions')],
    ['settings', t('nav.settings'), () => a.navigate('/impostazioni')],
  ]
  const cols = Math.max(2, Math.min(4, Math.floor(wp / 92)))
  const rows = Math.max(1, Math.floor((hp + 8) / 68))
  const n = Math.min(acts.length, cols * rows)
  const labels = hp / rows >= 60
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gridAutoRows: 'minmax(0,1fr)', gap: 8, height: '100%' }}>
      {acts.slice(0, n).map(([i, l, f]) => (
        <button key={l} type="button" className="btn" style={{ height: 'auto', minHeight: 44, flexDirection: 'column', gap: 4, borderRadius: 14, padding: 6, whiteSpace: 'normal', fontSize: 12, lineHeight: 1.15 }} onClick={f} aria-label={l}>
          <Icon name={i} />
          {labels ? l : null}
        </button>
      ))}
    </div>
  )
}

const CAT_COLOR: Record<TaskStatus, string> = { todo: 'var(--info)', in_progress: 'var(--warn)', review: 'var(--accent)', done: 'var(--ok)', released: '#8B5CF6' }
const CAT_DOT: Record<TaskStatus, string> = { todo: 'd-info', in_progress: 'd-warn', review: 'd-acc', done: 'd-ok', released: 'd-violet' }

/** Board: quanti task in ogni colonna, o le colonne con i primi task. */
export function WBoard({ data, wp, hp }: WidgetProps) {
  const a = useActions()
  const openTask = useTaskDialog((s) => s.openTask)
  const cols = data.boardColumns.map((c) => ({ c, ts: data.tasks[c.category], count: data.byStatus[c.category] }))
  const max = Math.max(1, ...cols.map((x) => x.count))
  if (wp >= 420 && hp >= 230) {
    const nc = Math.min(cols.length, Math.max(2, Math.floor(wp / 150)))
    const per = fits(hp - 44, 40)
    return (
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${nc},minmax(0,1fr))`, gap: 8, height: '100%', overflow: 'hidden' }}>
        {cols.slice(0, nc).map(({ c, ts, count }) => (
          <div key={c.id} className="kcol" style={{ padding: 8, gap: 6, borderRadius: 14, overflow: 'hidden' }}>
            <div className="row" style={{ gap: 6 }}>
              <span className={cn('dot', c.color ? `d-${c.color}` : CAT_DOT[c.category])} />
              <span className="b sm ellipsis grow">{c.name}</span>
              <span className="muted xs mono">{count}</span>
            </div>
            {ts.slice(0, per).map((tk) => (
              <button key={tk.id} type="button" className="kcard" style={{ padding: '7px 9px', borderRadius: 10, fontSize: 12, gap: 2 }} onClick={() => openTask(tk.id)}>
                <span className="b ellipsis" style={{ display: 'block' }}>{tk.title}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    )
  }
  const rh = Math.max(28, Math.min(44, Math.floor(hp / Math.max(1, cols.length))))
  return (
    <div className="col" style={{ height: '100%', justifyContent: 'space-around' }}>
      {cols.map(({ c, count }) => (
        <Row key={c.id} h={rh} onClick={() => a.navigate('/board')}>
          <span className="sm ellipsis" style={{ width: wp > 240 ? 100 : 70 }}>{c.name}</span>
          <div className="prog" style={{ flex: 2 }}>
            <i style={{ width: `${Math.round((count / max) * 100)}%`, background: CAT_COLOR[c.category] }} />
          </div>
          <span className="mono sm" style={{ width: 20, textAlign: 'right' }}>{count}</span>
        </Row>
      ))}
    </div>
  )
}

/** Esecuzioni recenti di tutti i progetti. */
export function WRuns({ data, wp, hp }: WidgetProps) {
  const a = useActions()
  const wide = wp > 300
  return (
    <div className="list wfill" style={{ height: '100%', overflow: 'hidden' }}>
      {data.recentRuns.slice(0, fits(hp, wide ? 46 : 40)).map((r) => (
        <Row key={r.id} h={wide ? 46 : 40} onClick={() => a.navigate(`/actions/${r.id}`)}>
          <CiBadge ci={r.outcome} short />
          <div className="col grow" style={{ minWidth: 0 }}>
            <span className="sm b ellipsis">{r.repository?.project?.name ?? r.repository?.name} · {r.workflow}</span>
            {wide ? <span className="muted xs mono ellipsis">{r.branch}</span> : null}
          </div>
          {wp > 380 && r.duration_seconds !== null ? <span className="muted xs mono">{Math.floor(r.duration_seconds / 60)}m {String(r.duration_seconds % 60).padStart(2, '0')}s</span> : null}
          <span className="muted xs">{when(r.started_at)}</span>
        </Row>
      ))}
    </div>
  )
}

/** Issue aperte senza task, da convertire. */
export function WIssues({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const list = data.freeIssues
  const wide = wp > 300
  return (
    <ListW
      hp={hp}
      rowH={wide ? 48 : 42}
      empty={t('dashboard.allIssuesHaveTask')}
      more={() => a.navigate('/issue')}
      head={<Big n={list.length} label={t('dashboard.noTask')} tone="c-ok" onClick={() => a.navigate('/issue')} />}
      rows={list.map((i) => (
        <div key={i.id} className="row" style={{ gap: 8, minHeight: wide ? 48 : 42 }}>
          <Icon name="issue" size="s" className="c-ok" />
          <div className="col grow" style={{ minWidth: 0 }}>
            <span className="sm b ellipsis">{i.title}</span>
            {wide ? <span className="muted xs">{i.repository?.project?.name ?? i.repository?.name} · #{i.number}</span> : null}
          </div>
          {wide ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => useTaskDialog.getState().openNew({ project_id: i.repository?.project_id ?? i.repository?.project?.id ?? null, title: i.title, issue_id: i.id })}
            >
              {t('dashboard.taskShort')}
            </Button>
          ) : null}
        </div>
      ))}
    />
  )
}

/** Prossima cosa da sistemare al posto dei bottoni, o un messaggio se è tutto a posto. */
function SummaryNext({ data }: { data: DashboardData }) {
  const { t } = useTranslation()
  const a = useActions()
  const m = data.majors[0]
  const tk = data.tasks.in_progress[0]
  const openTask = useTaskDialog((s) => s.openTask)
  const [icon, tone, text, go]: [IconName, string, ReactNode, (() => void) | null] = m
    ? ['alert', 'c-warn', <><b>Major:</b> <span className="mono">{m.dependency ?? m.title} {m.to}</span> · {m.repository?.project?.name ?? m.repository?.name}</>, () => a.navigate(`/pull-request/${m.id}`)]
    : tk
      ? ['board', 'acc', <><b>{t('dashboard.inProgressLabel')}</b> {tk.title}</>, () => openTask(tk.id)]
      : ['check', 'c-ok', t('dashboard.nothingToMergeCiGreen'), null]
  return (
    <button type="button" className="sumnext" disabled={!go} onClick={go ?? undefined}>
      <Icon name={icon} size="s" className={tone} />
      <span className="grow ellipsis">{text}</span>
      {go ? <Icon name="right" size="s" className="muted" /> : null}
    </button>
  )
}

/** Riepilogo: quattro riquadri, intestazione e azioni rapide. */
export function WSummary({ data, wp, hp }: WidgetProps) {
  const { t } = useTranslation()
  const a = useActions()
  const { ready, failed, majors } = data
  const todo = data.downs.length + ready.length + failed.length + majors.length
  const tiles: [number, string, string, () => void][] = [
    [ready.length, t('dashboard.tileReady'), 'c-ok', () => (ready.length ? a.openMerge() : a.navigate('/dependabot'))],
    [failed.length, t('dashboard.tileCi'), 'c-fail', () => a.navigate('/actions?esito=fail')],
    [majors.length, t('dashboard.tileMajor'), 'c-warn', () => a.navigate('/dependabot?tipo=major')],
    [data.byStatus.in_progress, t('dashboard.tileTask'), 'acc', () => a.navigate('/board')],
  ]
  const showHead = hp >= 120
  const showActs = hp >= 170
  const per = wp >= 300 ? 4 : 2
  return (
    <div className="col" style={{ height: '100%', gap: 10, padding: '12px 2px 10px', minHeight: 0, justifyContent: 'center' }}>
      {showHead ? (
        <div className="row" style={{ gap: 10, padding: '0 4px' }}>
          <div className="col grow" style={{ minWidth: 0 }}>
            <span className="b ellipsis" style={{ fontSize: 17, letterSpacing: '-.01em' }}>{todo ? t('dashboard.thingsToFix', { count: todo }) : t('dashboard.allGood')}</span>
            <span className="muted xs ellipsis">{longToday()} · {syncedText(t, data.lastSyncedAt, a.syncing)}</span>
          </div>
          <button type="button" className={cn('ibtn', a.syncing && 'syncing')} aria-label={t('nav.sync')} onClick={a.sync}>
            <Icon name="sync" />
          </button>
        </div>
      ) : null}
      <div className="sumtiles" style={{ gridTemplateColumns: `repeat(${per},minmax(0,1fr))` }}>
        {tiles.map(([n, l, tone, f]) => (
          <button key={l} type="button" className="sumtile" aria-label={`${n} ${l}`} onClick={f}>
            <span className={cn('count num', tone)} style={countStyle(n, 24)} />
            <span className="sumlbl">{l}</span>
          </button>
        ))}
      </div>
      {showActs ? (
        <div className="row" style={{ gap: 8 }}>
          {ready.length ? (
            <Button variant="ok" size="sm" className="grow" onClick={a.openMerge}>
              <Icon name="merge" size="s" />
              {t('dashboard.mergeN', { count: ready.length })}
            </Button>
          ) : null}
          {failed.length ? (
            <Button size="sm" className="grow" onClick={() => a.rerunAll(failed.map((r) => r.id))}>
              <Icon name="rerun" size="s" />
              {t('dashboard.rerunN', { count: failed.length })}
            </Button>
          ) : null}
          {!ready.length && !failed.length ? <SummaryNext data={data} /> : null}
        </div>
      ) : null}
    </div>
  )
}
