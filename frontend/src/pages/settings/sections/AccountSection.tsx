import { useEffect, useState, type FormEvent } from 'react'
import { UserAvatar } from '@/components/ui/UserAvatar'
import { useNavigate } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import QRCode from 'qrcode'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useLogout, useLogoutEverywhere, useMe, useRevokeSession, useSessions, useSetupTwoFactor, useTwoFactorCode } from '@/api/auth'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Bits'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { Section } from '@/components/layout/Screen'
import { when } from '@/lib/format'

/** Campo del codice a 6 cifre. */
function CodeForm({ onSubmit, pending, label }: { onSubmit: (code: string) => void; pending: boolean; label: string }) {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (code.replace(/\D/g, '').length === 6) onSubmit(code.replace(/\D/g, ''))
  }
  return (
    <form onSubmit={submit} className="row wrap" style={{ gap: 8, alignItems: 'flex-end' }}>
      <div className="col" style={{ gap: 6 }}>
        <label className="label" htmlFor="otp-code" style={{ margin: 0 }}>{t('security.code')}</label>
        <input id="otp-code" className="field mono" style={{ width: 150, textAlign: 'center', fontSize: 18, letterSpacing: '.2em' }} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} />
      </div>
      <Button type="submit" variant="primary" disabled={pending}>{label}</Button>
    </form>
  )
}

/** Impostazioni › Account e sicurezza: profilo, 2FA e sessioni. */
export function AccountSection() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const me = useMe()
  const logoutAll = useLogoutEverywhere()
  const sessions = useSessions()
  const revoke = useRevokeSession()
  const setup = useSetupTwoFactor()
  const confirm = useTwoFactorCode('confirm')
  const disable = useTwoFactorCode('disable')
  const [qr, setQr] = useState<string | null>(null)
  const [disabling, setDisabling] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const logout = useLogout()
  const user = me.data?.user
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))

  useEffect(() => {
    if (setup.data) void QRCode.toDataURL(setup.data.otpauth_url, { margin: 1, width: 200 }).then(setQr)
  }, [setup.data])

  const list = sessions.data ?? []
  return (
    <>
      <div className="card pad-l row wrap" style={{ gap: 14 }}>
        <span className="av" style={{ width: 56, height: 56, fontSize: 19 }}><UserAvatar user={user} /></span>
        <div className="col grow">
          <span className="md" style={{ fontSize: 18 }}>{user?.login ?? user?.name}</span>
          <span className="muted sm">{t('settings.accountGitHub')}</span>
        </div>
        {user?.login ? (
          <a className="btn" href={`https://github.com/${user.login}`} target="_blank" rel="noreferrer">
            <Icon name="github" size="s" />
            {t('settings.githubProfile')}
          </a>
        ) : null}
      </div>

      <Section title={t('settings.security')}>
        <div className="card list gi">
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <Icon name="shield" className="acc" />
            <div className="col grow" style={{ minWidth: 180 }}>
              <span className="b">{t('security.twoFactor')}</span>
              <span className="muted sm">{t('security.app')}</span>
            </div>
            <Badge tone={user?.two_factor_enabled ? 'b-ok' : ''}>{user?.two_factor_enabled ? t('security.active') : t('security.inactive')}</Badge>
            {user?.two_factor_enabled ? (
              !disabling && <Button size="sm" onClick={() => setDisabling(true)}>{t('security.disable')}</Button>
            ) : (
              !setup.data && <Button size="sm" variant="primary" onClick={() => setup.mutate(undefined, { onError })}>{t('security.enable')}</Button>
            )}
          </div>
          {setup.data && !user?.two_factor_enabled && (
            <div className="item" style={{ cursor: 'default', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
              {qr && <img src={qr} alt="QR" width={160} height={160} style={{ borderRadius: 12, background: '#fff', padding: 6 }} />}
              <div className="col" style={{ flex: '1 1 240px', gap: 12 }}>
                <p style={{ margin: 0 }}>{t('security.scan')}</p>
                <p className="muted sm" style={{ margin: 0 }}>
                  <Trans i18nKey="security.secret" values={{ secret: setup.data.secret }} components={[<code key="s" className="mono b" style={{ wordBreak: 'break-all' }} />]} />
                </p>
                <CodeForm
                  label={t('security.confirm')}
                  pending={confirm.isPending}
                  onSubmit={(code) => confirm.mutate(code, { onSuccess: () => { toast.success(t('security.enabled')); setup.reset(); setQr(null) }, onError })}
                />
              </div>
            </div>
          )}
          {disabling && user?.two_factor_enabled && (
            <div className="item" style={{ cursor: 'default', flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
              <p style={{ margin: 0 }}>{t('security.disablePrompt')}</p>
              <CodeForm
                label={t('security.disable')}
                pending={disable.isPending}
                onSubmit={(code) => disable.mutate(code, { onSuccess: () => { toast.success(t('security.disabled')); setDisabling(false) }, onError })}
              />
            </div>
          )}
        </div>
      </Section>

      <Section
        title={t('settings.sessions')}
        action={
          <Button size="sm" variant="dangerSoft" disabled={logoutAll.isPending} onClick={() => setConfirmAll(true)}>
            {t('settings.logoutEverywhere')}
          </Button>
        }
      >
        <span className="muted sm">{t('settings.sessionsHint')}</span>
        <div className="card list gi">
          {list.map((s) => (
            <div key={s.id} className="item" style={{ cursor: 'default' }}>
              <Icon name={/iPhone|Android|iPad/.test(s.device) ? 'phone' : 'monitor'} className="muted" />
              <div className="col grow">
                <span className="b">
                  {s.device}
                  {s.current ? <> <span className="badge b-acc">{t('security.thisDevice')}</span></> : null}
                </span>
                <span className="muted sm">{s.last_used_at ? t('security.lastUsed', { when: when(s.last_used_at) }) : t('security.never')}</span>
              </div>
              {s.current ? null : <Button size="sm" onClick={() => revoke.mutate(s.id, { onError })}>{t('security.revoke')}</Button>}
            </div>
          ))}
        </div>
      </Section>

      <Button variant="dangerSoft" onClick={() => setConfirmLogout(true)}>
        <Icon name="logout" size="s" />
        {t('settings.logoutApp')}
      </Button>
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title={t('settings.logoutEverywhereTitle')}
        body={t('settings.logoutEverywhereBody')}
        confirmLabel={t('settings.logoutEverywhere')}
        confirmVariant="danger"
        pending={logoutAll.isPending}
        onConfirm={() => logoutAll.mutate(undefined, { onSuccess: () => navigate('/accesso', { replace: true }), onError })}
      />
      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title={t('settings.logoutTitle')}
        body={t('settings.logoutBody')}
        confirmLabel={t('settings.logout')}
        onConfirm={() => logout.mutate(undefined, { onSettled: () => navigate('/accesso', { replace: true }) })}
      />
    </>
  )
}
