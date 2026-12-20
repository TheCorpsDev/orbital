import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { fetchGitHubLoginUrl, useLogin, useTwoFactorChallenge } from '@/api/auth'
import { errorMessage } from '@/api/client'
import { OrbitalMark } from '@/components/brand/OrbitalMark'
import { Icon } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { useLayout } from '@/hooks/useLayout'

/** Tessera bianca con il marchio nel colore dell'hero (schermata di accesso). */
function HeroTile({ size, mark, radius }: { size: number; mark: number; radius: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: size, height: size, borderRadius: radius, background: '#2346D6', boxShadow: '0 6px 14px -6px #2346D6' }}>
      <OrbitalMark size={mark} />
    </span>
  )
}

/** Avvia il login GitHub: chiede l'URL all'API e ci manda il browser. */
function useGitHubRedirect() {
  const { t } = useTranslation()
  const [pending, setPending] = useState(false)
  const start = async () => {
    setPending(true)
    try {
      const { url } = await fetchGitHubLoginUrl()
      window.location.assign(url)
    } catch (error) {
      setPending(false)
      toast.error(errorMessage(error, t('callback.failed')))
    }
  }
  return { start, pending }
}

/** Secondo passo: codice dell'app di autenticazione. */
export function TwoFactorStep({ challenge, remember, onRestart }: { challenge: string; remember: boolean; onRestart: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const verify = useTwoFactorChallenge()
  const [code, setCode] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    verify.mutate(
      { challenge, code: code.replace(/\D/g, ''), remember },
      {
        onSuccess: () => navigate('/', { replace: true }),
        onError: (error) => toast.error(errorMessage(error, t('common.genericError'))),
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <h3 className="m-0 text-lg font-extrabold">{t('security.challengeTitle')}</h3>
        <p className="mt-1 mb-0 text-muted">{t('security.challengeBody')}</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t('security.code')}
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="field text-center font-mono text-xl tracking-[0.3em]" style={{ height: 52 }}
        />
      </label>
      <Button type="submit" variant="primary" size="lg" disabled={verify.isPending || code.replace(/\D/g, '').length !== 6}>
        {t('security.challengeSubmit')}
      </Button>
      <button type="button" onClick={onRestart} className="cursor-pointer self-center border-0 bg-transparent text-sm font-bold text-accent-text">
        {t('security.challengeBack')}
      </button>
    </form>
  )
}

/** Form email e password (accesso di riserva). */
function EmailForm() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [challenge, setChallenge] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    login.mutate(
      { email, password, remember },
      {
        onSuccess: (data) => (data.two_factor_challenge ? setChallenge(data.two_factor_challenge) : navigate('/', { replace: true })),
        onError: (error) => toast.error(errorMessage(error, t('common.genericError'))),
      },
    )
  }

  const input = 'field'

  if (challenge) return <TwoFactorStep challenge={challenge} remember={remember} onRestart={() => setChallenge(null)} />

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t('login.email')}
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('login.emailPlaceholder')}
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t('login.password')}
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={input}
        />
      </label>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 text-muted">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-[18px] accent-accent"
          />
          {t('login.remember')}
        </label>
        <button
          type="button"
          onClick={() => toast(t('login.forgotHint'))}
          className="cursor-pointer border-0 bg-transparent p-0 font-bold text-accent-text"
        >
          {t('login.forgot')}
        </button>
      </div>
      <Button type="submit" variant="primary" size="lg" disabled={login.isPending}>
        {t('login.submit')}
      </Button>
    </form>
  )
}

/**
 * Accesso (canvas: Desktop › Accesso e Mobile › Accesso). Sopra i 640 px hero blu a
 * sinistra e form a destra; sotto, hero a tutta altezza con i bottoni in basso.
 */
export function LoginPage() {
  const { t } = useTranslation()
  const github = useGitHubRedirect()
  const [mobileEmail, setMobileEmail] = useState(false)

  const phone = useLayout() === 'phone'
  const ghBtn = (h?: number) => (
    <button type="button" className="btn btn-lg btn-w" style={{ background: 'var(--text)', color: 'var(--bg)', borderColor: 'transparent', ...(h ? { height: h, fontSize: 16 } : {}) }} onClick={github.start} disabled={github.pending}>
      <Icon name="github" />
      {github.pending ? t('login.redirecting') : t('login.github')}
    </button>
  )

  if (phone) {
    return (
      <div className="col fade" style={{ minHeight: '100%', padding: '84px 24px calc(30px + env(safe-area-inset-bottom,0px))', gap: 16 }}>
        <HeroTile size={72} mark={58} radius={22} />
        <h1 className="m-title" style={{ fontSize: 34 }}>{t('login.mobileHeroTitle')}</h1>
        <p className="t2" style={{ fontSize: 16, lineHeight: 1.5, margin: 0 }}>{t('login.mobileHeroBody')}</p>
        <span className="grow" />
        {mobileEmail ? (
          <div className="card pad col" style={{ gap: 12 }}>
            <EmailForm />
          </div>
        ) : (
          <>
            {ghBtn(54)}
            <button type="button" className="btn btn-lg btn-w" onClick={() => toast(t('login.passkeyHint'))}>
              <Icon name="key" />
              {t('login.passkey')}
            </button>
          </>
        )}
        <button type="button" className="btn btn-q btn-w acc" onClick={() => setMobileEmail((v) => !v)}>
          {mobileEmail ? t('login.github') : t('login.withEmail')}
        </button>
        <span className="muted xs" style={{ textAlign: 'center' }}>{t('login.footnote')}</span>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="glass-x pop" style={{ width: 'min(980px,100%)', borderRadius: 34, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', overflow: 'hidden' }}>
        <div style={{ padding: 44, display: 'flex', flexDirection: 'column', gap: 22, background: 'linear-gradient(160deg,#2346D6,#1A2E9A)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', width: 380, height: 380, borderRadius: '50%', border: '2px solid rgba(255,255,255,.12)', right: -140, top: -120 }} />
          <div style={{ position: 'absolute', width: 240, height: 240, borderRadius: '50%', border: '2px solid rgba(255,255,255,.1)', right: -70, top: -50 }} />
          <OrbitalMark size={56} />
          <h1 style={{ fontSize: 38, fontWeight: 760, letterSpacing: '-.03em', lineHeight: 1.08, position: 'relative', margin: 0 }}>{t('login.heroTitle')}</h1>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,.86)', position: 'relative', margin: 0 }}>{t('login.heroBody')}</p>
          <div className="row wrap" style={{ gap: 8, marginTop: 'auto' }}>
            {[t('login.chipMerge'), t('login.chipTelegram'), t('login.chipBoard')].map((chip) => (
              <span key={chip} className="badge" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>{chip}</span>
            ))}
          </div>
        </div>
        <div style={{ padding: 44, display: 'flex', flexDirection: 'column', gap: 16, justifyContent: 'center' }}>
          <div className="col" style={{ gap: 4 }}>
            <h2 className="xl">{t('login.title')}</h2>
            <p className="muted" style={{ margin: 0 }}>{t('login.subtitle')}</p>
          </div>
          {ghBtn()}
          <div className="row" style={{ gap: 12 }}>
            <hr className="hr grow" />
            <span className="muted sm">{t('login.orEmail')}</span>
            <hr className="hr grow" />
          </div>
          <EmailForm />
          <button type="button" className="btn btn-q btn-w" onClick={() => toast(t('login.passkeyHint'))}>
            <Icon name="key" size="s" />
            {t('login.passkey')}
          </button>
          <p className="muted sm" style={{ textAlign: 'center', margin: 0 }}>{t('login.footnote')}</p>
        </div>
      </div>
    </div>
  )
}
