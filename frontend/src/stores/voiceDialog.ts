import { create } from 'zustand'

interface VoiceDialogState {
  open: boolean
  /** Progetto di partenza (dalla board di un progetto). */
  projectId: number | null
  openVoice: (projectId?: number | null) => void
  close: () => void
}

/** Finestra "Nuovo task a voce", apribile da Nuovo task, dalla board e dalla ricerca. */
export const useVoiceDialog = create<VoiceDialogState>((set) => ({
  open: false,
  projectId: null,
  openVoice: (projectId = null) => set({ open: true, projectId }),
  close: () => set({ open: false }),
}))
