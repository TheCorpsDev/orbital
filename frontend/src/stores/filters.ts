import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type CiFilter = 'all' | 'fail' | 'run' | 'ok'
export type ProjectSort = 'manual' | 'urgent' | 'activity' | 'name' | 'prs'

interface FiltersState {
  /** Insiemi selezionati: vuoto = tutti. Su desktop uno solo, su mobile anche più di uno. */
  groupIds: number[]
  ci: CiFilter
  withUpdates: boolean
  sort: ProjectSort
  setGroup: (id: number | null) => void
  toggleGroup: (id: number) => void
  set: (patch: Partial<Pick<FiltersState, 'ci' | 'withUpdates' | 'sort' | 'groupIds'>>) => void
  reset: () => void
}

/** Filtri trasversali per insieme (Panoramica, Board, Dependabot, Actions, Issue). */
export const useFilters = create<FiltersState>()(
  persist(
    (set) => ({
      groupIds: [],
      ci: 'all',
      withUpdates: false,
      sort: 'manual',
      setGroup: (id) => set({ groupIds: id === null ? [] : [id] }),
      toggleGroup: (id) =>
        set((s) => ({ groupIds: s.groupIds.includes(id) ? s.groupIds.filter((g) => g !== id) : [...s.groupIds, id] })),
      set: (patch) => set(patch),
      reset: () => set({ groupIds: [], ci: 'all', withUpdates: false, sort: 'manual' }),
    }),
    { name: 'orbital-filters' },
  ),
)

/** Il repository appartiene agli insiemi selezionati? */
export function matchesGroups(groupIds: number[], repoGroups: { id: number }[] | undefined): boolean {
  return groupIds.length === 0 || (repoGroups ?? []).some((g) => groupIds.includes(g.id))
}
