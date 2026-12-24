import { useEffect } from 'react'
import { preloadPages } from '@/pages/lazyPages'
import { MergeDialogHost } from '@/components/merge/MergeReadyDialog'
import { VoiceTaskDialog } from '@/components/tasks/VoiceTaskDialog'
import { SearchDialog } from '@/components/search/SearchDialog'
import { TaskDialog } from '@/components/tasks/TaskDialog'
import { useLayout } from '@/hooks/useLayout'
import { useRealtime } from '@/hooks/useRealtime'
import { AppRoot } from './AppRoot'
import { DesktopShell } from './DesktopShell'
import { PhoneShell } from './PhoneShell'

/**
 * Struttura comune delle schermate autenticate: sul telefono (< 640 px) pagina a tutto schermo
 * con barra a capsula; da 640 px barra laterale di vetro e barra strumenti. Qui si apre anche
 * il collegamento in tempo reale, attivo finché si resta nelle schermate autenticate.
 */
export function AppShell() {
  const layout = useLayout()
  useRealtime()
  useEffect(preloadPages, [])
  return (
    <AppRoot>
      {layout === 'phone' ? <PhoneShell /> : <DesktopShell />}
      <TaskDialog />
      <SearchDialog />
      <VoiceTaskDialog />
      <MergeDialogHost />
    </AppRoot>
  )
}
