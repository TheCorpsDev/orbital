import type { IconName } from '@/components/ui/Icon'

/** Schede in basso del telefono, nell'ordine dello scorrimento laterale. */
export const PHONE_TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'nav.today', icon: 'inbox' },
  { to: '/progetti', label: 'nav.projectsTab', icon: 'folder' },
  { to: '/board', label: 'nav.board', icon: 'board' },
  { to: '/cerca', label: 'nav.searchShort', icon: 'search' },
]
