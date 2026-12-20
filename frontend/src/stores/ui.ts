import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Barra laterale: completa, solo icone (rail) o nascosta. */
export type SidebarMode = 'full' | 'rail' | 'hidden'

/** Giro del bottone della barra: completa → solo icone → nascosta → completa. */
export const SIDEBAR_NEXT: Record<SidebarMode, SidebarMode> = { full: 'rail', rail: 'hidden', hidden: 'full' }

interface UiState {
  sidebar: SidebarMode
  setSidebar: (mode: SidebarMode) => void
  /** Popover delle notifiche sotto la campanella (desktop e tablet). */
  notifOpen: boolean
  setNotifOpen: (open: boolean) => void
}

/** Stato dell'interfaccia: la barra laterale si ricorda su questo dispositivo, il popover no. */
export const useUi = create<UiState>()(
  persist(
    (set) => ({
      sidebar: 'full',
      setSidebar: (sidebar) => set({ sidebar }),
      notifOpen: false,
      setNotifOpen: (notifOpen) => set({ notifOpen }),
    }),
    { name: 'orbital-ui', partialize: (s) => ({ sidebar: s.sidebar }) },
  ),
)
