/** Progetto o area scelti in un menu: "r:12" per un progetto, "a:3" per un'area, "" per nessuno. */
export type OwnerKey = '' | `r:${number}` | `a:${number}`

/** Chiave da progetto o area. */
export function ownerKey(projectId?: number | null, areaId?: number | null): OwnerKey {
  if (projectId) return `r:${projectId}`
  if (areaId) return `a:${areaId}`
  return ''
}

/** Progetto e area da una chiave. */
export function parseOwner(key: OwnerKey): { projectId: number | null; areaId: number | null } {
  const [kind, id] = key.split(':')
  return { projectId: kind === 'r' ? Number(id) : null, areaId: kind === 'a' ? Number(id) : null }
}
