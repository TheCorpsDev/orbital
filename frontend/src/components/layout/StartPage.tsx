import { useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { usePreferences } from '@/stores/preferences'

/**
 * Applica la "Pagina iniziale" di Impostazioni › Aspetto alla prima apertura dell'app;
 * i ritorni successivi alla Home mostrano la Panoramica.
 */
export function StartPage({ children }: { children: ReactNode }) {
  const startPage = usePreferences((s) => s.startPage)
  const [redirect] = useState(() => {
    if (sessionStorage.getItem('orbital-started')) return null
    sessionStorage.setItem('orbital-started', '1')
    return startPage === 'dependabot' ? '/dependabot' : startPage === 'board' ? '/board' : null
  })

  return redirect ? <Navigate to={redirect} replace /> : <>{children}</>
}
