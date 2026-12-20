import type { ReactNode } from 'react'
import { WActivity, WBoard, WCi, WGreeting, WHealth, WIssues, WMajor, WProjects, WQuick, WReady, WRuns, WSummary, WTasks, WTodo, WUptime, type WidgetProps } from './widgets'

/** Il corpo di ogni widget, per identificativo. */
export const BODY: Record<string, (p: WidgetProps) => ReactNode> = {
  summary: WSummary,
  greeting: WGreeting,
  ready: WReady,
  ci: WCi,
  major: WMajor,
  tasks: WTasks,
  health: WHealth,
  todo: WTodo,
  uptime: WUptime,
  projects: WProjects,
  activity: WActivity,
  quick: WQuick,
  board: WBoard,
  runs: WRuns,
  issues: WIssues,
}

/** Dove porta il bottone «Apri» nell'intestazione di ogni widget. */
export const LINK: Record<string, string | null> = {
  ready: '/dependabot',
  ci: '/actions',
  major: '/dependabot',
  tasks: '/board',
  todo: null,
  projects: '/impostazioni/progetti',
  activity: '/notifiche',
  board: '/board',
  runs: '/actions',
  issues: '/issue',
  health: '/actions',
  uptime: '/impostazioni/uptime',
}

