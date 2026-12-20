import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TaskPriority, TaskStatus, TaskType } from '@/types/api'

/** Valori dei filtri della Board: ogni elenco vuoto significa «tutti». */
export interface BoardFilterValues {
  /** Testo cercato nei titoli. */
  q: string
  projects: number[]
  areas: number[]
  tags: number[]
  priorities: TaskPriority[]
  types: TaskType[]
  statuses: TaskStatus[]
}

interface BoardFiltersState extends BoardFilterValues {
  /** Vista «Per progetto» (corsie) invece di una sola board. */
  lanes: boolean
  set: (patch: Partial<BoardFilterValues & { lanes: boolean }>) => void
  /** Toglie tutti i filtri (la vista a corsie resta). */
  reset: () => void
}

export const EMPTY_BOARD_FILTERS: BoardFilterValues = { q: '', projects: [], areas: [], tags: [], priorities: [], types: [], statuses: [] }

/** Quanti filtri sono attivi (la ricerca conta come uno). */
export function countBoardFilters(f: BoardFilterValues): number {
  return f.projects.length + f.areas.length + f.tags.length + f.priorities.length + f.types.length + f.statuses.length + (f.q.trim() ? 1 : 0)
}

/**
 * Filtri della Board, salvati su questo dispositivo: restano cambiando schermata e ricaricando la pagina,
 * finché non li togli a mano.
 */
export const useBoardFilters = create<BoardFiltersState>()(
  persist(
    (set) => ({
      ...EMPTY_BOARD_FILTERS,
      lanes: false,
      set: (patch) => set(patch),
      reset: () => set(EMPTY_BOARD_FILTERS),
    }),
    {
      name: 'orbital-board-filters',
      version: 2,
      // La versione 1 aveva un solo progetto e una sola priorità: si riparte da zero.
      migrate: () => ({ ...EMPTY_BOARD_FILTERS, lanes: false }) as never,
    },
  ),
)
