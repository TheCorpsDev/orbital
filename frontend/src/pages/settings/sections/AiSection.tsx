import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useAiSettings, useGroqKey, useUpdateAiSettings } from '@/api/ai'
import { useNotificationSettings } from '@/api/notifications'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton } from '@/components/ui/Menu'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field } from '@/components/ui/Bits'
import { Section } from '@/components/layout/Screen'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { Skeleton } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import type { AiSettings } from '@/types/api'

/** Impostazioni › Intelligenza artificiale: assistente vocale, chiave Groq e dove usarlo. */
export function AiSection() {
  const settings = useAiSettings()
  return settings.data ? <VoiceAssistant settings={settings.data} /> : <Skeleton className="h-[420px] rounded-2xl" />
}

/** Assistente vocale. */
function VoiceAssistant({ settings }: { settings: AiSettings }) {
  const { t, i18n } = useTranslation()
  const update = useUpdateAiSettings()
  const key = useGroqKey()
  const notifications = useNotificationSettings()
  const openVoice = useVoiceDialog((s) => s.openVoice)
  const [value, setValue] = useState('')
  const [replacing, setReplacing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const save = (changes: Parameters<typeof update.mutate>[0]) => update.mutate(changes, { onError })
  const telegram = notifications.data?.telegram
  const showForm = !settings.groq.configured || replacing

  const submit = () => {
    if (!value.trim()) return
    key.save.mutate(value, {
      onSuccess: () => {
        toast.success(t('ai.keySaved'))
        setValue('')
        setReplacing(false)
      },
      onError,
    })
  }
  const verifiedAt = settings.groq.verified_at
    ? new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(settings.groq.verified_at))
    : ''
  const steps: [number, string, ReactNode][] = [
    [1, t('ai.step1Title'), <>{t('ai.step1Before')} <a className="acc b" href="https://console.groq.com/keys" target="_blank" rel="noreferrer">console.groq.com</a>{t('ai.step1After')}</>],
    [2, t('ai.step2Title'), t('ai.step2Body')],
    [3, t('ai.step3Title'), t('ai.step3Body')],
  ]

  return (
    <>
      <div className="card pad-l col" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 12 }}>
          <span className="badge b-acc" style={{ width: 40, height: 40, padding: 0, justifyContent: 'center', borderRadius: 12 }}>
            <Icon name="mic" />
          </span>
          <div className="col grow">
            <span className="md">{t('ai.voiceTitle')}</span>
          </div>
          <Switch checked={settings.voice.enabled} label={t('ai.voiceToggle')} onCheckedChange={(v) => save({ voice_enabled: v })} />
        </div>
        <p className="t2" style={{ lineHeight: 1.55, margin: 0 }}>{t('ai.voiceBody')}</p>
      </div>

      <Section title={t('ai.keyTitle')}>
        <span className="muted sm">{t('ai.keyPerUser')}</span>
        {settings.groq.configured && !replacing ? (
          <div className="card pad row wrap" style={{ gap: 12 }}>
            <Icon name="checkc" size="l" className="c-ok" />
            <div className="col grow" style={{ minWidth: 200 }}>
              <span className="b">
                {t('ai.keyActive')} <span className="mono muted">gsk_…{settings.groq.last4}</span>
              </span>
              <span className="muted sm">{t('ai.keyVerified', { when: verifiedAt })}</span>
            </div>
            <Button size="sm" onClick={() => setReplacing(true)}>{t('ai.keyReplace')}</Button>
            <Button size="sm" variant="dangerSoft" onClick={() => setConfirmRemove(true)}>{t('ai.keyRemove')}</Button>
          </div>
        ) : null}
        {showForm ? (
          <div className="card pad-l col" style={{ gap: 12 }}>
            {steps.map(([n, title, body]) => (
              <div key={n} className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
                <span className="badge b-acc" style={{ width: 26, height: 26, padding: 0, justifyContent: 'center' }}>{n}</span>
                <span className="t2">
                  <b>{title}</b> {body}
                </span>
              </div>
            ))}
            <Field id="groq" label={t('ai.keyLabel')} hint={t('ai.keyEncrypted')}>
              <input id="groq" className="field mono" type="password" placeholder="gsk_…" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} />
            </Field>
            <div className="row" style={{ gap: 8 }}>
              {replacing ? <Button onClick={() => { setReplacing(false); setValue('') }}>{t('common.cancel')}</Button> : null}
              <Button variant="primary" disabled={key.save.isPending || !value.trim()} onClick={submit}>
                {key.save.isPending ? t('ai.keyChecking') : t('ai.keySave')}
              </Button>
            </div>
          </div>
        ) : null}
        <div className="banner" style={{ background: 'var(--ok-bg)', color: 'var(--ok-fg)', fontWeight: 500 }}>
          <span>
            <b>{t('ai.freeTitle')}</b> {t('ai.freeBody')}
          </span>
        </div>
      </Section>

      <Section title={t('ai.whereTitle')}>
        <div className="card list gi">
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <Icon name="phone" className="acc" />
            <div className="col grow" style={{ minWidth: 200 }}>
              <span className="b">{t('ai.inApp')}</span>
              <span className="muted sm">{t('ai.inAppHint')}</span>
            </div>
            <Button size="sm" onClick={() => openVoice()}>
              <Icon name="mic" size="s" />
              {t('ai.try')}
            </Button>
            <Switch checked={settings.voice.in_app} label={t('ai.inApp')} disabled={!settings.voice.enabled} onCheckedChange={(v) => save({ voice_in_app: v })} />
          </div>
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <Icon name="send" className="acc" />
            <div className="col grow" style={{ minWidth: 200 }}>
              <span className="b">{t('ai.inTelegram')}</span>
              <span className="muted sm">
                {telegram?.connected
                  ? t('ai.inTelegramHint', { bot: telegram.bot_username ? `@${telegram.bot_username}` : t('ai.theBot'), chat: telegram.chat_id })
                  : t('ai.inTelegramNotLinked')}
              </span>
            </div>
            <Switch checked={settings.voice.in_telegram} label={t('ai.inTelegram')} disabled={!settings.voice.enabled} onCheckedChange={(v) => save({ voice_in_telegram: v })} />
          </div>
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <div className="col grow">
              <span className="b">{t('ai.language')}</span>
              <span className="muted sm">{t('ai.languageHint')}</span>
            </div>
            <DropdownButton
              label={settings.voice.language === 'it' ? 'Italiano' : 'English'}
              items={[{ label: 'Italiano', on: settings.voice.language === 'it', onSelect: () => save({ voice_language: 'it' }) }, { label: 'English', on: settings.voice.language === 'en', onSelect: () => save({ voice_language: 'en' }) }]}
            />
          </div>
        </div>
      </Section>
      <p className="muted sm" style={{ lineHeight: 1.55, margin: 0 }}>{t('ai.privacy')}</p>
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={t('ai.removeTitle')}
        body={t('ai.removeBody')}
        confirmLabel={t('ai.keyRemove')}
        pending={key.remove.isPending}
        onConfirm={() => key.remove.mutate(undefined, { onSuccess: () => { setConfirmRemove(false); toast.success(t('ai.keyRemoved')) }, onError })}
      />
    </>
  )
}
