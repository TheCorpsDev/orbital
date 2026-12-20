import type { GroupColor, GroupSummary } from '@/types/api'

/** Colore di un progetto: quello scelto in Impostazioni o, in mancanza, quello del primo insieme. */
export function projectColor(project: { color?: GroupColor | null; groups?: GroupSummary[] } | null | undefined): GroupColor | undefined {
  return project?.color ?? project?.groups?.[0]?.color ?? undefined
}
