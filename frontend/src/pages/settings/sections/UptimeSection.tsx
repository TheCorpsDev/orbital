import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useOverview } from '@/api/projects'
import { useLinkUptimeMonitor, useUptimeKuma, useUptimeKumaActions, useUptimeMonitors } from '@/api/uptime'
import { Section } from '@/components/layout/Screen'
import { Field } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton } from '@/components/ui/Menu'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { RowsSkeleton, Skeleton } from '@/components/ui/States'
import { UPTIME_LOOK, uptimePct, uptimeTarget } from '@/components/uptime/uptimeUtils'
import { when } from '@/lib/format'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import type { UptimeKuma, UptimeMonitor } from '@/types/api'

/** Impostazioni › Uptime Kuma: collegamento (indirizzo, chiave, intervallo) e monitor collegati ai progetti. */
export function UptimeSection() {
  const kuma = useUptimeKuma()
  if (!kuma.data) return <Skeleton className="h-[320px] rounded-2xl" />
  return kuma.data.configured ? <Connected kuma={kuma.data} /> : <ConnectForm kuma={kuma.data} />
}

/** Modulo di collegamento: indirizzo e chiave API, verificati dal server su /metrics. */
function ConnectForm({ kuma, onCancel }: { kuma: UptimeKuma; onCancel?: () => void }) {
  const { t } = useTranslation()
  const { save } = useUptimeKumaActions()
  const [url, setUrl] = useState(kuma.url ?? '')
  const [key, setKey] = useState('')
  const submit = () =>
    save.mutate(
      { url: url.trim(), api_key: key.trim(), interval_minutes: kuma.interval_minutes },
      {
        onSuccess: (status) => {
          toast.success(t('uptime.connected', { count: status.monitors_count }))
          setKey('')
          onCancel?.()
        },
        onError: (e) => toast.error(errorMessage(e, t('common.genericError'))),
      },
    )
  return (
    <div className="card pad-l col" style={{ gap: 14 }}>
      <div className="row" style={{ gap: 14 }}>
        <span className="badge" style={{ width: 44, height: 44, padding: 0, justifyContent: 'center', borderRadius: 14 }}>
          <Icon name="globe" size="l" />
        </span>
        <div className="col grow">
          <span className="md">{onCancel ? t('uptime.replaceTitle') : t('uptime.connectTitle')}</span>
          <span className="muted sm">{t('uptime.connectBody')}</span>
        </div>
      </div>
      <Field id="uk-url" label={t('uptime.address')}>
        <input id="uk-url" className="field mono" placeholder="https://uptime.esempio.it" autoComplete="off" spellCheck={false} value={url} onChange={(e) => setUrl(e.target.value)} />
      </Field>
      <Field id="uk-key" label={t('uptime.apiKey')} hint={t('uptime.apiKeyHint')}>
        <input id="uk-key" className="field mono" type="password" placeholder="uk1_…" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} />
      </Field>
      <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
        {onCancel ? <Button onClick={onCancel}>{t('common.cancel')}</Button> : null}
        <Button variant="primary" disabled={save.isPending || !url.trim() || !key.trim()} onClick={submit}>
          <Icon name="link" size="s" />
          {save.isPending ? t('uptime.checking') : t('uptime.connect')}
        </Button>
      </div>
    </div>
  )
}

/** Uptime Kuma collegato: stato del collegamento, impostazioni e monitor. */
function Connected({ kuma }: { kuma: UptimeKuma }) {
  const { t } = useTranslation()
  const { save, disconnect, check } = useUptimeKumaActions()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const host = (kuma.url ?? '').replace(/^https?:\/\//, '')

  if (editing) return <ConnectForm kuma={kuma} onCancel={() => setEditing(false)} />

  return (
    <>
      <div className="card pad-l row wrap" style={{ gap: 14 }}>
        <span className={cn('badge', kuma.error ? 'b-fail' : 'b-ok')} style={{ width: 44, height: 44, padding: 0, justifyContent: 'center', borderRadius: 14 }}>
          <Icon name="globe" size="l" />
        </span>
        <div className="col grow" style={{ minWidth: 200 }}>
          <span className="md">{kuma.error ? t('uptime.connectedWithError') : t('uptime.connectedTitle')}</span>
          <span className="muted sm">
            <span className="mono">{host}</span> · {t('uptime.monitorsCount', { count: kuma.monitors_count })} · {t('uptime.readWhen', { when: when(kuma.checked_at) })}
          </span>
        </div>
        {kuma.url ? (
          <a className="btn" href={kuma.url} target="_blank" rel="noreferrer">
            <Icon name="ext" size="s" />
            {t('uptime.openKuma')}
          </a>
        ) : null}
      </div>
      {kuma.error ? (
        <div className="banner" style={{ background: 'var(--fail-bg)', color: 'var(--fail-fg)', fontWeight: 500 }}>
          <Icon name="alert" size="s" />
          <span className="grow">{kuma.error.message}</span>
        </div>
      ) : null}
      <div className="card list gi">
        <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <div className="col grow" style={{ minWidth: 200 }}>
            <span className="b">{t('uptime.connection')}</span>
            <span className="muted sm">
              <span className="mono">{host}</span> · {t('uptime.keyEnding')} <span className="mono">…{kuma.key_last4}</span>
            </span>
          </div>
          <Button size="sm" onClick={() => setEditing(true)}>
            <Icon name="key" size="s" />
            {t('uptime.replace')}
          </Button>
        </div>
        <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <div className="col grow" style={{ minWidth: 200 }}>
            <span className="b">{t('uptime.every')}</span>
            <span className="muted sm">{t('uptime.everyHint')}</span>
          </div>
          <Segmented<string>
            full={false}
            value={String(kuma.interval_minutes)}
            onChange={(v) => save.mutate({ url: kuma.url ?? '', interval_minutes: Number(v) }, { onSuccess: () => toast.success(t('uptime.intervalSaved')), onError })}
            options={kuma.intervals.map((m) => ({ value: String(m), label: t('uptime.minutes', { count: m }) }))}
          />
          <Button
            className={cn(check.isPending && 'syncing')}
            disabled={check.isPending}
            onClick={() => check.mutate(undefined, { onSuccess: ({ message, status }) => (status.error ? toast.error(message) : toast.success(message)), onError })}
          >
            <Icon name="sync" size="s" />
            {t('uptime.checkNow')}
          </Button>
        </div>
      </div>
      <MonitorsList />
      <div className="card list gi">
        <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <div className="col grow" style={{ minWidth: 200 }}>
            <span className="b c-fail">{t('uptime.disconnect')}</span>
            <span className="muted sm">{t('uptime.disconnectHint')}</span>
          </div>
          <Button size="sm" variant="dangerSoft" onClick={() => setConfirm(true)}>{t('uptime.disconnectBtn')}</Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t('uptime.disconnectTitle')}
        body={t('uptime.disconnectBody')}
        confirmLabel={t('uptime.disconnectBtn')}
        confirmVariant="danger"
        pending={disconnect.isPending}
        onConfirm={() => disconnect.mutate(undefined, { onSuccess: () => { setConfirm(false); toast.success(t('uptime.disconnected')) }, onError })}
      />
    </>
  )
}

/** Tutti i monitor letti da Uptime Kuma, dal più grave, con il menu del progetto. */
function MonitorsList() {
  const { t } = useTranslation()
  const monitors = useUptimeMonitors()
  const overview = useOverview()
  const link = useLinkUptimeMonitor()
  const projects = overview.data?.projects ?? []
  // Stesso ordine del server (dal più grave): collegando un monitor la riga resta dov'è.
  const list = monitors.data ?? []
  const linked = list.filter((m) => m.project_id !== null).length
  const setProject = (m: UptimeMonitor, projectId: number | null) =>
    link.mutate(
      { id: m.id, projectId },
      {
        onSuccess: () => toast.success(projectId ? t('uptime.linked', { name: m.name }) : t('uptime.unlinked', { name: m.name })),
        onError: (e) => toast.error(errorMessage(e, t('common.genericError'))),
      },
    )
  return (
    <Section title={t('uptime.monitorsTitle', { linked, total: list.length })}>
      {monitors.isPending ? (
        <div className="card gi"><RowsSkeleton rows={4} /></div>
      ) : list.length ? (
        <div className="card list gi">
          {list.map((m) => {
            const project = projects.find((p) => p.id === m.project_id)
            return (
              <div key={m.id} className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <span className={cn('dot', UPTIME_LOOK[m.status].dot)} title={t(`uptime.status.${m.status}`)} />
                <div className="col grow" style={{ minWidth: 180 }}>
                  <span className="b ellipsis">{m.name}</span>
                  <span className="muted xs mono ellipsis">
                    {m.missing ? t('uptime.missing') : `${uptimeTarget(m, true)} · ${t('uptime.uptime30', { value: uptimePct(m.uptime_30d) })}`}
                  </span>
                </div>
                <DropdownButton
                  label={project?.name ?? t('uptime.noProject')}
                  align="end"
                  width={260}
                  items={[
                    { header: t('uptime.linkTo') },
                    ...projects.map((p) => ({
                      label: p.name,
                      tile: <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={22} radius={7} />,
                      on: m.project_id === p.id,
                      onSelect: () => setProject(m, p.id),
                    })),
                    '-',
                    { label: t('uptime.noProject'), on: m.project_id === null, onSelect: () => setProject(m, null) },
                  ]}
                />
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card pad muted">{t('uptime.noMonitors')}</div>
      )}
    </Section>
  )
}
