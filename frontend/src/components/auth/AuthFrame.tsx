import { AppRoot } from '@/components/layout/AppRoot'
import { PageOutlet } from '@/components/layout/PageOutlet'

/** Cornice delle schermate prima dell'accesso (accesso, ritorno da GitHub, primo avvio): sfondo di vetro e scorrimento. */
export function AuthFrame() {
  return (
    <AppRoot>
      <div className="layer authscroll">
        <PageOutlet />
      </div>
    </AppRoot>
  )
}
