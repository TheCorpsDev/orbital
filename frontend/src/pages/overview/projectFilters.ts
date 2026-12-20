import type { ProjectSummary } from '@/types/api'
import { matchesGroups, type CiFilter, type ProjectSort } from '@/stores/filters'

/** Punteggio di urgenza: CI rotta, major, PR pronte, aggiornamenti. */
function urgency(p: ProjectSummary): number {
  return (p.ci === 'fail' ? 1000 : 0) + p.major_prs * 50 + p.ready_prs * 10 + p.dependabot_prs + (p.ci === 'run' ? 5 : 0)
}

/** Applica filtri e ordinamento della Panoramica. */
export function filterProjects(
  projects: ProjectSummary[],
  f: { groupIds: number[]; ci: CiFilter; withUpdates: boolean; sort: ProjectSort },
): ProjectSummary[] {
  const list = projects.filter(
    (p) =>
      matchesGroups(f.groupIds, p.groups) &&
      (f.ci === 'all' || p.ci === f.ci) &&
      (!f.withUpdates || p.dependabot_prs > 0),
  )
  const by: Record<ProjectSort, (a: ProjectSummary, b: ProjectSummary) => number> = {
    manual: (a, b) => a.position - b.position || a.name.localeCompare(b.name),
    urgent: (a, b) => urgency(b) - urgency(a) || a.name.localeCompare(b.name),
    name: (a, b) => a.name.localeCompare(b.name),
    activity: (a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''),
    prs: (a, b) => b.open_prs - a.open_prs,
  }
  return [...list].sort(by[f.sort])
}

/** Conteggi per le pillole degli insiemi. */
export function groupCounts(projects: ProjectSummary[]): Record<number | 'all', number> {
  const counts: Record<number | 'all', number> = { all: projects.length }
  for (const p of projects) for (const g of p.groups) counts[g.id] = (counts[g.id] ?? 0) + 1
  return counts
}
