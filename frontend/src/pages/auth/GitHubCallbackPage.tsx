import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useExchangeCode } from '@/api/auth'
import { SplashScreen } from '@/components/auth/SplashScreen'
import { OrbitalTile } from '@/components/brand/OrbitalMark'
import { Icon } from '@/components/ui/Icon'
import { buttonVariants } from '@/components/ui/buttonVariants'
import { TwoFactorStep } from './LoginPage'

const ERRORS: Record<string, string> = {
  annullato: 'callback.cancelled',
  non_autorizzato: 'callback.notAllowed',
  fallito: 'callback.failed',
}

/**
 * Ritorno dal login GitHub: scambia il codice monouso con il token oppure spiega l'errore.
 */
export function GitHubCallbackPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const exchange = useExchangeCode()
  const started = useRef(false)
  const [challenge, setChallenge] = useState<string | null>(null)
  const code = params.get('codice')
  const errorKey = params.get('errore')

  useEffect(() => {
    if (!code || started.current) return
    started.current = true
    // Il codice monouso non deve restare nella cronologia del browser.
    window.history.replaceState(null, '', window.location.pathname)
    exchange.mutate(code, {
      onSuccess: (data) => (data.two_factor_challenge ? setChallenge(data.two_factor_challenge) : navigate('/', { replace: true })),
    })
  }, [code, exchange, navigate])

  const failed = errorKey ? (ERRORS[errorKey] ?? 'callback.failed') : exchange.isError ? 'callback.failed' : null

  if (challenge) {
    return (
      <div className="flex min-h-full items-center justify-center px-6 text-text">
        <div className="flex w-full max-w-[400px] flex-col gap-6">
          <OrbitalTile size={56} radius={16} />
          <TwoFactorStep challenge={challenge} remember onRestart={() => navigate('/accesso', { replace: true })} />
        </div>
      </div>
    )
  }

  if (!failed) return <SplashScreen label={t('callback.working')} />

  return (
    <div className="flex min-h-full items-center justify-center px-6 text-text">
      <div className="flex w-full max-w-[400px] flex-col items-center gap-5 text-center">
        <OrbitalTile size={56} radius={16} />
        <div role="alert" className="flex w-full items-center gap-3 rounded-xl bg-fail-bg px-4 py-3 text-left text-fail-fg">
          <Icon name="errore" size={18} />
          <span className="flex-1 font-semibold">{t(failed)}</span>
        </div>
        <Link to="/accesso" replace className={buttonVariants({ variant: 'primary' })}>
          {t('callback.backToLogin')}
        </Link>
      </div>
    </div>
  )
}
