import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Density = 'comfortable' | 'compact'
export type StartPage = 'overview' | 'dependabot' | 'board'
export type ProjectView = 'grid' | 'list'
export type TimeFormat = 'relative' | 'absolute'

interface PreferencesState {
  density: Density
  startPage: StartPage
  projectView: ProjectView
  timeFormat: TimeFormat
  /** Meno trasparenze: superfici piene al posto del vetro. */
  reduceGlass: boolean
  set: (patch: Partial<Omit<PreferencesState, 'set'>>) => void
}

/** Preferenze di Impostazioni › Aspetto, salvate su questo dispositivo. */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      density: 'comfortable',
      startPage: 'overview',
      projectView: 'grid',
      timeFormat: 'relative',
      reduceGlass: false,
      set: (patch) => set(patch),
    }),
    { name: 'orbital-preferences' },
  ),
)
