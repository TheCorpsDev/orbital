import type { Task } from '@/types/api'

/** Collegamento breve mostrato sulla scheda. */
export function linkLabel(task: Task): string | null {
  if (task.pull_request) return `PR #${task.pull_request.number}`
  if (task.issue) return `Issue #${task.issue.number}`
  return null
}
