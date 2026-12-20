import { useNavigate } from 'react-router-dom'
import { UserAvatar } from '@/components/ui/UserAvatar'
import { useTranslation } from 'react-i18next'
import { useLogout, useMe } from '@/api/auth'
import { useGitHubApp } from '@/api/github'
import { useOverview } from '@/api/projects'
import { Screen } from '@/components/layout/Screen'
import { Badge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useTheme, type ThemePreference } from '@/stores/theme'

const SETTINGS: [string, string, IconName][] = [
  ['repository', 'settings.repository', 'github'],
  ['progetti', 'settings.projects', 'folder'],
  ['ruoli', 'settings.roles', 'layers'],
  ['insiemi', 'settings.groups', 'tag'],
  ['notifiche', 'settings.notifications', 'bell'],
  ['aspetto', 'settings.appearance', 'sun'],
  ['account', 'settings.account', 'shield'],
  ['agenti', 'settings.agents', 'key'],
  ['ai', 'settings.ai', 'spark'],
]

/** Altro (telefono): profilo, lavoro, aspetto, impostazioni, installazione e uscita. */
export function MorePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const me = useMe()
  const app = useGitHubApp()
  const overview = useOverview()
  const logout = useLogout()
  const theme = useTheme((s) => s.preference)
  const setTheme = useTheme((s) => s.setPreference)
  const user = me.data?.user
  const connected = (app.data?.installations.length ?? 0) > 0
  const counters = overview.data?.counters

  const row = (icon: IconName, label: string, to: string, n?: number) => (
    <button key={label} type="button" className="item" onClick={() => navigate(to)}>
      <Icon name={icon} className="acc" />
      <span className="grow">{label}</span>
      {n ? <Badge>{n}</Badge> : null}
      <Icon name="right" size="s" className="muted" />
    </button>
  )
  const themes: [ThemePreference, string][] = [
    ['light', t('settings.themeLight')],
    ['dark', t('settings.themeDark')],
    ['system', t('settings.themeSystemShort')],
  ]

  return (
    <Screen title={t('more.title')} backTo="/" backLabel={t('nav.today')}>
      <div className="card row" style={{ padding: 14, gap: 14 }}>
        <span className="av" style={{ width: 52, height: 52, fontSize: 18 }}><UserAvatar user={user} /></span>
        <div className="col grow">
          <span className="md">{user?.login ?? user?.name}</span>
          <span className="muted sm">{t('more.reposFollowed', { count: me.data?.setup.followed_repositories_count ?? 0 })}</span>
        </div>
        <Badge tone={connected ? 'b-ok' : ''}>{connected ? t('more.connected') : t('more.notConnected')}</Badge>
      </div>
      <span className="sh">{t('more.work')}</span>
      <div className="card inset list">
        {row('bot', t('nav.dependabot'), '/dependabot', counters?.updates)}
        {row('play', t('nav.actions'), '/actions', counters?.failed_runs)}
        {row('issue', t('nav.issues'), '/issue')}
        {row('bell', t('nav.notifications'), '/notifiche', counters?.unread_notifications)}
      </div>
      <span className="sh">{t('more.appearance')}</span>
      <div className="card inset list">
        <div className="item" style={{ cursor: 'default' }}>
          <span className="grow">{t('more.theme')}</span>
          <Segmented<ThemePreference> full={false} value={theme} onChange={setTheme} options={themes.map(([value, label]) => ({ value, label }))} />
        </div>
      </div>
      <span className="sh">{t('more.settings')}</span>
      <div className="card inset list">{SETTINGS.map(([id, label, icon]) => row(icon, t(label), `/impostazioni/${id}`))}</div>
      <span className="sh">{t('more.app')}</span>
      <div className="card inset list">{row('download', t('more.install'), '/installa')}</div>
      <Button size="lg" variant="dangerSoft" className="btn-w" onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/accesso', { replace: true }) })}>
        <Icon name="logout" size="s" />
        {t('more.logout')}
      </Button>
      <span className="muted xs" style={{ textAlign: 'center' }}>{t('app.version')}</span>
    </Screen>
  )
}
