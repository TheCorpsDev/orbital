import { Outlet } from 'react-router-dom'
import { AppRoot } from '@/components/layout/AppRoot'

/** Cornice delle schermate prima dell'accesso (accesso, ritorno da GitHub, primo avvio): sfondo di vetro e scorrimento. */
export function AuthFrame() {
  return (
    <AppRoot>
      <div className="layer authscroll">
        <Outlet />
      </div>
    </AppRoot>
  )
}
