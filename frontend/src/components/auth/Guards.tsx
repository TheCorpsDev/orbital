import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useMe } from '@/api/auth'
import { useAuth } from '@/stores/auth'
import { SplashScreen } from './SplashScreen'

/**
 * Protegge le schermate autenticate: senza token porta all'accesso, finché il primo
 * avvio non è chiuso porta a /primo-avvio.
 */
export function RequireAuth({ allowOnboarding = false }: { allowOnboarding?: boolean }) {
  const token = useAuth((s) => s.token)
  const location = useLocation()
  const me = useMe()

  if (!token) return <Navigate to="/accesso" replace state={{ from: location.pathname }} />
  if (me.isPending) return <SplashScreen />
  if (me.isError) return <Navigate to="/accesso" replace />

  const onboarded = me.data.user.onboarded
  if (!onboarded && !allowOnboarding) return <Navigate to="/primo-avvio" replace />
  if (onboarded && allowOnboarding) return <Navigate to="/" replace />

  return <Outlet />
}

/** Le schermate di accesso non hanno senso da autenticati. */
export function GuestOnly() {
  const token = useAuth((s) => s.token)
  return token ? <Navigate to="/" replace /> : <Outlet />
}
