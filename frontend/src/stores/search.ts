import { create } from 'zustand'

/** Apertura della ricerca ⌘K. */
export const useSearchDialog = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
