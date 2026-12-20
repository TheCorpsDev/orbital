import { useMemo } from 'react'
import { useBoards } from '@/api/boards'
import { useIssues } from '@/api/issues'
import { useNotifications } from '@/api/notifications'
import { useOverview } from '@/api/projects'
import { usePullRequests } from '@/api/pullRequests'
import { useRuns, useWorkflowHealth } from '@/api/runs'
import { useTasks } from '@/api/tasks'
import { useUptimeKuma, useUptimeMonitors } from '@/api/uptime'
import { useToday } from '@/hooks/useToday'
import { TASK_STATUSES } from '@/types/api'
import type { BoardColumn, InboxNotification, Issue, ProjectSummary, PullRequest, Task, TaskPriority, TaskStatus, UptimeMonitor, WorkflowHealth, WorkflowRun } from '@/types/api'

/** Dati aggregati che alimentano i widget della pagina principale. */
export interface DashboardData {
  loading: boolean
  lastSyncedAt: string | null
  projects: ProjectSummary[]
  /** PR di Dependabot aperte. */
  openPrs: PullRequest[]
  /** Pronte al merge: CI verde, patch o minor. */
  ready: PullRequest[]
  majors: PullRequest[]
  security: PullRequest[]
  /** Ultima esecuzione fallita di ogni workflow. */
  failed: WorkflowRun[]
  /** Esecuzioni fallite iniziate oggi (giorno locale), per «Fallite oggi» del widget Salute CI. */
  failedToday: number
  recentRuns: WorkflowRun[]
  runningCount: number
  tasks: Task[]
  doing: Task[]
  /** Task in revisione. */
  review: Task[]
  /** Quanti task in ogni stato, per la barra divisa del widget Task in corso. */
  byStatus: Record<TaskStatus, number>
  /** Task chiusi: fatti o rilasciati. */
  closed: number
  /** Percentuale di task chiusi sul totale. */
  doneRate: number
  /** Task da fare, dal più urgente: proposti quando non c'è niente in corso. */
  nextUp: Task[]
  /** Issue aperte senza task collegato. */
  freeIssues: Issue[]
  allIssues: Issue[]
  notifications: InboxNotification[]
  unread: number
  /** Salute dei workflow, dal meno affidabile. */
  health: WorkflowHealth[]
  /** Percentuale di esecuzioni riuscite su tutti i workflow. */
  healthRate: number
  boardColumns: BoardColumn[]
  /** Uptime Kuma è collegato? */
  uptimeConfigured: boolean
  /** Indirizzo di Uptime Kuma, per aprirlo dal widget. */
  uptimeUrl: string | null
  /** Monitor collegati ai progetti seguiti e ancora presenti in Uptime Kuma, dal più grave. */
  monitors: UptimeMonitor[]
  /** Servizi giù. */
  downs: UptimeMonitor[]
}

/** Ordine di urgenza delle priorità, per i task da proporre. */
const URGENCY: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }

/** Raccoglie in un posto solo i dati della panoramica, così ogni widget resta una funzione dei dati. */
export function useDashboardData(): DashboardData {
  const overview = useOverview()
  const prs = usePullRequests({ dependabot: true })
  // Workflow ancora rotti: l'ultima esecuzione conclusa sul branch principale è fallita (come nelle schede dei progetti).
  const brokenRuns = useRuns({ outcome: 'fail', latest: true, limit: 100 })
  // Tutte le esecuzioni fallite recenti, per «Fallite oggi».
  const failedRuns = useRuns({ outcome: 'fail', limit: 100 })
  const recent = useRuns({ limit: 12 })
  const running = useRuns({ outcome: 'run', limit: 50 })
  const tasks = useTasks({})
  const issues = useIssues({})
  const notifications = useNotifications('all')
  const health = useWorkflowHealth()
  const boards = useBoards()
  const today = useToday()
  const uptime = useUptimeKuma()
  const monitors = useUptimeMonitors()

  return useMemo(() => {
    const openPrs = prs.data ?? []
    const failedAll = failedRuns.data ?? []
    const failed = brokenRuns.data ?? []
    // «Fallite oggi» conta ogni esecuzione fallita iniziata oggi, anche se poi il workflow è tornato verde.
    const failedToday = failedAll.filter((r) => r.started_at !== null && new Date(r.started_at).toDateString() === today).length
    const taskList = tasks.data ?? []
    const closed = taskList.filter((t) => t.status === 'done' || t.status === 'released').length
    const byStatus = Object.fromEntries(TASK_STATUSES.map((s) => [s, taskList.filter((t) => t.status === s).length])) as Record<TaskStatus, number>
    const healthList = [...(health.data ?? [])].sort((a, b) => (a.success_rate ?? 100) - (b.success_rate ?? 100))
    const rated = healthList.filter((h) => h.success_rate !== null)
    const projectIds = new Set((overview.data?.projects ?? []).map((p) => p.id))
    const linked = (monitors.data ?? []).filter((m) => m.project_id !== null && projectIds.has(m.project_id) && !m.missing)
    return {
      loading: overview.isPending,
      lastSyncedAt: overview.data?.last_synced_at ?? null,
      projects: overview.data?.projects ?? [],
      openPrs,
      ready: openPrs.filter((p) => p.ready_to_merge && p.update_type !== 'major'),
      majors: openPrs.filter((p) => p.update_type === 'major'),
      security: openPrs.filter((p) => p.labels.includes('security')),
      failed,
      failedToday,
      recentRuns: recent.data ?? [],
      runningCount: (running.data ?? []).length,
      tasks: taskList,
      doing: taskList.filter((t) => t.status === 'in_progress'),
      review: taskList.filter((t) => t.status === 'review'),
      byStatus,
      closed,
      doneRate: taskList.length ? Math.round((closed / taskList.length) * 100) : 0,
      nextUp: taskList
        .filter((t) => t.status === 'todo')
        .sort((a, b) => URGENCY[a.priority] - URGENCY[b.priority] || a.position - b.position || a.id - b.id),
      freeIssues: (issues.data ?? []).filter((i) => !i.task),
      allIssues: issues.data ?? [],
      notifications: notifications.data?.items ?? [],
      unread: notifications.data?.unread ?? 0,
      health: healthList,
      healthRate: rated.length ? Math.round(rated.reduce((s, h) => s + (h.success_rate ?? 0), 0) / rated.length) : 100,
      boardColumns: boards.data?.general.columns ?? [],
      uptimeConfigured: uptime.data?.configured ?? false,
      uptimeUrl: uptime.data?.url ?? null,
      monitors: linked,
      downs: linked.filter((m) => m.status === 'down'),
    }
  }, [overview.data, overview.isPending, prs.data, brokenRuns.data, failedRuns.data, recent.data, running.data, tasks.data, issues.data, notifications.data, health.data, boards.data, today, uptime.data, monitors.data])
}
