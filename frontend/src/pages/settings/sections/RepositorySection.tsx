import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useGitHubApp, useSyncInstallations } from '@/api/github'
import { useAppSettings, useUpdateAppSettings } from '@/api/projects'
import { useRepositories, useUpdateRepository } from '@/api/repositories'
import { Section } from '@/components/layout/Screen'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { RowsSkeleton } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import { cn } from '@/lib/utils'
import { relativeTime } from '@/lib/time'
import type { Installation } from '@/types/api'

/** Intervalli di sincronizzazione ammessi dal server (minuti). */
type SyncInterval = 5 | 15 | 60

/** Pagina di GitHub dove gestire i repository concessi all'installazione. */
function manageUrl(installation: Installation): string {
  return installation.account_type === 'Organization'
    ? `https://github.com/organizations/${installation.account_login}/settings/installations/${installation.github_id}`
    : `https://github.com/settings/installations/${installation.github_id}`
}

/** Riquadro 44 × 44 a sinistra della scheda della GitHub App (stesso ingombro del badge del design). */
const APP_TILE = { width: 44, height: 44, padding: 0, justifyContent: 'center', borderRadius: 14 } as const

/**
 * Riquadro della scheda della GitHub App: con un'installazione mostra l'avatar dell'account GitHub
 * (quello salvato o, se manca, quello pubblico del login); se non c'è o non si carica, il badge con l'icona.
 */
function AppTile({ installation }: { installation: Installation | undefined }) {
  const [failed, setFailed] = useState<string | null>(null)
  const src = installation ? (installation.account_avatar_url ?? `https://github.com/${installation.account_login}.png`) : null

  if (src && failed !== src) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(src)}
        className="shrink-0 rounded-full object-cover"
        style={{ width: APP_TILE.width, height: APP_TILE.height }}
      />
    )
  }

  return (
    <span className={cn('badge', installation ? 'b-ok' : 'b-warn')} style={APP_TILE}>
      <Icon name={installation ? 'github' : 'alert'} size="l" />
    </span>
  )
}

/** Impostazioni › Repository e GitHub: stato della GitHub App, sincronizzazione e repository seguiti. */
export function RepositorySection() {
  const { t } = useTranslation()
  const app = useGitHubApp()
  const repos = useRepositories()
  const update = useUpdateRepository()
  const sync = useSyncInstallations()
  const appSettings = useAppSettings()
  const updateAppSettings = useUpdateAppSettings()
  const [q, setQ] = useState('')
  const syncInterval = (appSettings.data?.sync_interval_minutes ?? null) as SyncInterval | null

  const installations = app.data?.installations ?? []
  const installation = installations[0]
  const total = installations.reduce((sum, i) => sum + (i.repositories_count ?? 0), 0)
  const onError = (error: unknown) => toast.error(errorMessage(error, t('common.genericError')))
  const all = repos.data ?? []
  const list = all.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <>
      <div className="card pad-l row wrap" style={{ gap: 14 }}>
        <AppTile installation={installation} />
        <div className="col grow" style={{ minWidth: 200 }}>
          <span className="md">{installation ? t('settings.appConnected') : t('settings.appMissing')}</span>
          <span className="muted sm">
            {installation ? t('settings.appConnectedBody', { account: installation.account_login, count: total }) : t('settings.appMissingBody')}
          </span>
        </div>
        {installation ? (
          <a className="btn" href={manageUrl(installation)} target="_blank" rel="noreferrer">
            <Icon name="ext" size="s" />
            {t('settings.manageOnGitHub')}
          </a>
        ) : app.data?.install_url ? (
          <a className="btn btn-p" href={app.data.install_url}>
            {t('settings.install')}
          </a>
        ) : null}
      </div>
      <div className="card list gi">
        <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <div className="col grow">
            <span className="b">{t('settings.syncEvery')}</span>
            <span className="muted sm">{t('settings.syncEveryHint')}</span>
          </div>
          <Segmented<string>
            full={false}
            value={syncInterval ? String(syncInterval) : ''}
            onChange={(v) => updateAppSettings.mutate({ sync_interval_minutes: Number(v) as SyncInterval }, { onSuccess: () => toast.success(t('settings.syncSaved')), onError })}
            options={[
              { value: '5', label: t('settings.interval5') },
              { value: '15', label: t('settings.interval15') },
              { value: '60', label: t('settings.interval60') },
            ]}
          />
          <Button
            className={cn(sync.isPending && 'syncing')}
            disabled={sync.isPending || installations.length === 0}
            onClick={() => sync.mutate(installations.map((i) => i.id), { onSuccess: () => toast.success(t('settings.synced')), onError })}
          >
            <Icon name="sync" size="s" />
            {t('settings.syncNow')}
          </Button>
        </div>
      </div>
      <Section title={t('settings.followedCount', { followed: all.filter((r) => r.is_followed).length, total: all.length })}>
        <label className="searchbox" style={{ cursor: 'text', height: 40 }}>
          <Icon name="search" size="s" />
          <input className="grow" style={{ border: 0, background: 'transparent', font: 'inherit', color: 'var(--text)', outline: 'none', minWidth: 0 }} placeholder={t('settings.searchRepo')} aria-label={t('settings.searchRepo')} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {repos.isPending ? (
          <div className="card gi"><RowsSkeleton rows={6} /></div>
        ) : (
          <div className="card list gi">
            {list.map((repo) => (
              <div key={repo.id} className="item" style={{ cursor: 'default' }}>
                <Icon name={repo.is_private ? 'lock' : 'globe'} size="s" className="muted" />
                <div className="col grow" style={{ minWidth: 0 }}>
                  <span className="mono sm b ellipsis">{repo.name}</span>
                  <span className="muted xs">
                    {repo.is_private ? t('common.privateLower') : t('common.publicLower')}
                    {repo.pushed_at ? ` · ${t('settings.lastPush', { when: relativeTime(repo.pushed_at) })}` : ''}
                    {repo.is_followed && repo.project ? ` · ${t('settings.inProjectRole', { project: repo.project.name, role: repo.role ?? '—' })}` : ''}
                  </span>
                </div>
                <Switch checked={repo.is_followed} label={t('settings.followRepo', { name: repo.name })} onCheckedChange={(checked) => update.mutate({ id: repo.id, is_followed: checked }, { onError })} />
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  )
}
