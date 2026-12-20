/** Nuovo ordine di tutti gli id spostando `movedId` al posto di `targetId` (prima o dopo, secondo la direzione). */
export function moveId(ids: number[], movedId: number, targetId: number): number[] {
  const from = ids.indexOf(movedId)
  const to = ids.indexOf(targetId)
  if (from < 0 || to < 0 || from === to) return ids
  const next = ids.filter((id) => id !== movedId)
  next.splice(next.indexOf(targetId) + (from < to ? 1 : 0), 0, movedId)
  return next
}
