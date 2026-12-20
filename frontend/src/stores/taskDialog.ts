import { create } from 'zustand'
import type { TaskInput } from '@/api/tasks'

interface TaskDialogState {
  open: boolean
  /** Task da modificare; null per crearne uno nuovo. */
  taskId: number | null
  /** Valori iniziali di un nuovo task (da PR, issue o errore della CI). */
  prefill: Partial<TaskInput>
  /** Bozza dettata su Telegram da cui nasce il task: creato il task, la bozza viene chiusa. */
  draftId: string | null
  openTask: (taskId: number) => void
  openNew: (prefill?: Partial<TaskInput>, draftId?: string | null) => void
  close: () => void
}

/** Finestra Dettaglio/Nuovo task, apribile da ogni schermata. */
export const useTaskDialog = create<TaskDialogState>((set) => ({
  open: false,
  taskId: null,
  prefill: {},
  draftId: null,
  openTask: (taskId) => set({ open: true, taskId, prefill: {}, draftId: null }),
  openNew: (prefill = {}, draftId = null) => set({ open: true, taskId: null, prefill, draftId }),
  close: () => set({ open: false }),
}))
