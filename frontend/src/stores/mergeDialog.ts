import { create } from 'zustand'

interface MergeDialogState {
  open: boolean
  /** Solo le PR pronte di un progetto. */
  projectId?: number
  /** PR già scelte (selezione del centro Dependabot). */
  ids?: number[]
  openMerge: (opts?: { projectId?: number; ids?: number[] }) => void
  close: () => void
}

/** Finestra «Mergia le pronte», apribile da ogni schermata (widget, riepilogo, Dependabot). */
export const useMergeDialog = create<MergeDialogState>((set) => ({
  open: false,
  openMerge: (opts = {}) => set({ open: true, projectId: opts.projectId, ids: opts.ids }),
  close: () => set({ open: false }),
}))
