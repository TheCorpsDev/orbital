import { useEffect, useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { notificationSettingsKey, useNotificationSettings, useTelegramLink, useTestChannel, useUpdateNotificationSettings } from '@/api/notifications'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Section } from '@/components/layout/Screen'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import type { ChannelKey, NotificationEventKey, NotificationSettings } from '@/types/api'
import { currentSubscription, deviceName, disablePush, enablePush, pushSupported } from '@/lib/push'

const EVENTS: NotificationEventKey[] = ['ci_failed_main', 'ci_failed_pr', 'new_major', 'prs_ready', 'new_issue', 'service_down']
const CHANNELS: ChannelKey[] = ['telegram', 'push', 'email']

/** Impostazioni › Notifiche: canali, matrice eventi/canali, ore di silenzio. */
export function NotificationsSection() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const settings = useNotificationSettings()
  const update = useUpdateNotificationSettings()
  const telegram = useTelegramLink()
  const test = useTestChannel()
  const [subscribed, setSubscribed] = useState(false)
  // Appena la chat risulta collegata (anche se l'utente ha premuto «Avvia» su Telegram) lo dico con un avviso.
  const connected = settings.data?.telegram.connected
  const wasConnected = useRef<boolean | undefined>(undefined)
  useEffect(() => {
    if (wasConnected.current === false && connected) toast.success(t('notifSettings.telegramLinked'))
    if (connected !== undefined) wasConnected.current = connected
  }, [connected, t])
  const [pushBusy, setPushBusy] = useState(false)

  useEffect(() => {
    void currentSubscription().then((s) => setSubscribed(s !== null))
  }, [])

  if (!settings.data) return <Skeleton className="h-[420px] rounded-2xl" />
  const s = settings.data
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const save = (changes: Partial<NotificationSettings>) => update.mutate(changes, { onSuccess: () => toast.success(t('notifSettings.saved')), onError })
  const sendTest = (channel: ChannelKey) => test.mutate(channel, { onSuccess: () => toast.success(t('notifSettings.testSent')), onError })

  const togglePush = async () => {
    setPushBusy(true)
    try {
      if (subscribed) {
        await disablePush()
        setSubscribed(false)
        toast.success(t('notifSettings.pushDisabled'))
      } else if (s.push.public_key) {
        const result = await enablePush(s.push.public_key, deviceName())
        if (result === 'ok') {
          setSubscribed(true)
          toast.success(t('notifSettings.pushEnabled'))
        } else toast.error(t(result === 'denied' ? 'notifSettings.pushDenied' : 'notifSettings.pushUnsupported'))
      }
      void qc.invalidateQueries({ queryKey: notificationSettingsKey })
    } catch (e) {
      onError(e)
    } finally {
      setPushBusy(false)
    }
  }

  const tile = (tone: string, icon: IconName) => (
    <span className={cn('badge', tone)} style={{ width: 36, height: 36, padding: 0, justifyContent: 'center', borderRadius: 11 }}>
      <Icon name={icon} />
    </span>
  )

  return (
    <>
      <Section title={t('notifSettings.channels')}>
        <div className="card list gi">
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            {tile('b-info', 'send')}
            <div className="col grow" style={{ minWidth: 180 }}>
              <span className="b">{t('notifSettings.telegram')}</span>
              <span className="muted sm">
                {!s.telegram.configured ? (
                  t('notifSettings.telegramNotConfigured')
                ) : s.telegram.connected ? (
                  t('notifSettings.telegramConnected', { bot: s.telegram.bot_username ?? 'bot', chat: s.telegram.chat_id })
                ) : s.telegram.link_code ? (
                  <Trans i18nKey={s.telegram.deep_link ? 'notifSettings.telegramLinkAuto' : 'notifSettings.telegramLinkHint'} values={{ bot: s.telegram.bot_username ?? 'bot', code: s.telegram.link_code }} components={[<b key="c" className="mono" />]} />
                ) : (
                  t('notifSettings.notConnected')
                )}
              </span>
            </div>
            {s.telegram.configured && s.telegram.connected && (
              <>
                <Button size="sm" onClick={() => sendTest('telegram')} disabled={test.isPending}>
                  <Icon name="send" size="s" />
                  {t('notifSettings.sendTest')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => telegram.disconnect.mutate(undefined, { onError })}>{t('notifSettings.disconnect')}</Button>
              </>
            )}
            {s.telegram.configured && !s.telegram.connected && (
              s.telegram.link_code ? (
                <>
                  {s.telegram.deep_link && (
                    <a className="btn btn-sm btn-p" href={s.telegram.deep_link} target="_blank" rel="noreferrer">{t('notifSettings.telegramOpen')}</a>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => telegram.confirm.mutate(undefined, { onError })} disabled={telegram.confirm.isPending}>{t('notifSettings.telegramVerify')}</Button>
                </>
              ) : (
                <Button size="sm" variant="primary" onClick={() => telegram.start.mutate(undefined, { onError })}>{t('notifSettings.telegramConnect')}</Button>
              )
            )}
          </div>

          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            {tile('b-acc', 'bell')}
            <div className="col grow" style={{ minWidth: 180 }}>
              <span className="b">{t('notifSettings.push')}</span>
              <span className="muted sm">
                {!s.push.configured
                  ? t('notifSettings.pushNotConfigured')
                  : !pushSupported()
                    ? t('notifSettings.pushUnsupported')
                    : s.push.devices.length
                      ? t('notifSettings.pushDevices', { count: s.push.devices.length, list: s.push.devices.join(', ') })
                      : t('notifSettings.pushNone')}
              </span>
            </div>
            {s.push.configured && pushSupported() && (
              <>
                {subscribed && <Button size="sm" onClick={() => sendTest('push')} disabled={test.isPending}>{t('notifSettings.sendTest')}</Button>}
                <Button size="sm" variant={subscribed ? 'secondary' : 'primary'} onClick={togglePush} disabled={pushBusy}>
                  {subscribed ? t('notifSettings.pushDisable') : t('notifSettings.pushEnable')}
                </Button>
              </>
            )}
          </div>

          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            {tile('', 'mail')}
            <div className="col grow" style={{ minWidth: 180 }}>
              <span className="b">{t('notifSettings.email')}</span>
              <span className="muted sm">{t('notifSettings.emailVia', { from: s.email.from, provider: s.email.provider === 'resend' ? 'Resend' : s.email.provider })}</span>
            </div>
            <Segmented<NotificationSettings['digest']>
              full={false}
              value={s.digest}
              onChange={(digest) => save({ digest })}
              options={[{ value: 'never', label: t('notifSettings.never') }, { value: 'daily', label: t('notifSettings.daily') }, { value: 'weekly', label: t('notifSettings.weekly') }]}
            />
            {s.email.configured && <Button size="sm" onClick={() => sendTest('email')} disabled={test.isPending}>{t('notifSettings.sendTest')}</Button>}
          </div>
        </div>
      </Section>

      <Section title={t('notifSettings.events')}>
        <div className="card tbox">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('notifSettings.event')}</th>
                {CHANNELS.map((c) => <th key={c} style={{ textAlign: 'center' }}>{t(`notifications.${c}`).split(' ')[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {EVENTS.map((event) => (
                <tr key={event}>
                  <td>
                    <span className="b">{t(`notifSettings.ev_${event}`)}</span>
                    <br />
                    <span className="muted sm">{t(`notifSettings.ev_${event}_hint`)}</span>
                  </td>
                  {CHANNELS.map((channel) => (
                    <td key={channel} style={{ textAlign: 'center' }}>
                      <Switch
                        checked={s.matrix[event][channel]}
                        label={t('notifSettings.via', { event: t(`notifSettings.ev_${event}`), channel: t(`notifications.${channel}`) })}
                        onCheckedChange={() => save({ matrix: { ...s.matrix, [event]: { ...s.matrix[event], [channel]: !s.matrix[event][channel] } } })}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t('notifSettings.quiet')}>
        <div className="card list gi">
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <div className="col grow" style={{ minWidth: 200 }}>
              <span className="b">{t('notifSettings.quiet')}</span>
              <span className="muted sm">{t('notifSettings.quietHint')}</span>
            </div>
            <Switch checked={s.quiet_enabled} label={t('notifSettings.quiet')} onCheckedChange={(v) => save({ quiet_enabled: v })} />
          </div>
          {s.quiet_enabled ? (
            <div className="item" style={{ cursor: 'default', flexWrap: 'wrap', gap: 10 }}>
              <label className="muted sm" htmlFor="q-from">{t('notifSettings.from')}</label>
              <input id="q-from" type="time" className="field" style={{ width: 130 }} value={s.quiet_from} onChange={(e) => e.target.value && save({ quiet_from: e.target.value })} />
              <label className="muted sm" htmlFor="q-to">{t('notifSettings.to')}</label>
              <input id="q-to" type="time" className="field" style={{ width: 130 }} value={s.quiet_to} onChange={(e) => e.target.value && save({ quiet_to: e.target.value })} />
            </div>
          ) : null}
        </div>
      </Section>
    </>
  )
}
