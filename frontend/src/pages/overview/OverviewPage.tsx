import { useState } from 'react'
import { UserAvatar } from '@/components/ui/UserAvatar'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge, IconButton } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Screen } from '@/components/layout/Screen'
import { useMe } from '@/api/auth'
import { useLayout } from '@/hooks/useLayout'
import { longToday } from '@/lib/format'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { Dashboard } from './dashboard/Dashboard'
import { useDashboardData } from './dashboard/useDashboardData'

/** Pagina senza progetti: invita a scegliere i repository da seguire. */
function NoProjects() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <div className="card">
      <EmptyState
        icon="folder"
        title={t('overview.emptyTitle')}
        body={t('overview.emptyBody')}
        action={
          <Button variant="primary" onClick={() => navigate('/impostazioni/repository')}>
            <Icon name="plus" size="s" />
            {t('overview.addRepo')}
          </Button>
        }
      />
    </div>
  )
}

/** Panoramica di desktop e tablet: griglia di widget personalizzabile. */
function DesktopOverview() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const data = useDashboardData()
  const [edit, setEdit] = useState(false)
  const empty = !data.loading && data.projects.length === 0
  return (
    <Screen
      title={t('overview.title')}
      sub={edit ? t('dashboard.editHint') : null}
      actions={
        <>
          {edit ? null : (
            <Button onClick={() => navigate('/impostazioni/repository')}>
              <Icon name="plus" size="s" />
              {t('overview.addRepo')}
            </Button>
          )}
          <Button
            variant={edit ? 'primary' : 'secondary'}
            onClick={() => {
              setEdit(!edit)
              if (edit) toast(t('dashboard.saved'))
            }}
          >
            <Icon name={edit ? 'check' : 'grid'} size="s" />
            {edit ? t('common.finish') : t('dashboard.customize')}
          </Button>
        </>
      }
    >
      {empty ? <NoProjects /> : <Dashboard edit={edit} setEdit={setEdit} />}
    </Screen>
  )
}

/** «Oggi» sul telefono: la stessa griglia di widget, più i collegamenti rapidi. */
function PhoneToday() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const data = useDashboardData()
  const me = useMe()
  const openVoice = useVoiceDialog((s) => s.openVoice)
  const [edit, setEdit] = useState(false)
  const empty = !data.loading && data.projects.length === 0
  const user = me.data?.user
  const links: [IconName, string, string, number][] = [
    ['bot', t('nav.dependabot'), '/dependabot', data.openPrs.length],
    ['play', t('nav.actions'), '/actions', data.failed.length],
    ['issue', t('nav.issues'), '/issue', data.allIssues.length],
    ['bell', t('nav.notifications'), '/notifiche', data.unread],
  ]
  return (
    <Screen
      tabRoot
      title={t('nav.today')}
      sub={longToday()}
      right={
        <>
          <IconButton
            icon={edit ? 'check' : 'grid'}
            label={edit ? t('common.finish') : t('dashboard.customizePage')}
            lg
            quiet={false}
            className={edit ? 'on-acc' : undefined}
            onClick={() => {
              setEdit(!edit)
              if (edit) toast(t('dashboard.saved'))
            }}
          />
          <IconButton icon="mic" label={t('dashboard.newTaskVoice')} lg quiet={false} onClick={() => openVoice()} />
          <button type="button" className="av" style={{ width: 44, height: 44, border: 0, cursor: 'pointer', fontSize: 14 }} aria-label={t('dashboard.accountAndSettings')} onClick={() => navigate('/altro')}>
            <UserAvatar user={user} />
          </button>
        </>
      }
    >
      {empty ? <NoProjects /> : <Dashboard edit={edit} setEdit={setEdit} />}
      {edit ? null : (
        <div className="card inset list">
          {links.map(([icon, label, to, n]) => (
            <button key={to} type="button" className="item" onClick={() => navigate(to)}>
              <Icon name={icon} className="acc" />
              <span className="grow">{label}</span>
              {n ? <Badge>{n}</Badge> : null}
              <Icon name="right" size="s" className="muted" />
            </button>
          ))}
        </div>
      )}
    </Screen>
  )
}

/** Pagina principale: «Panoramica» a widget su desktop e tablet, «Oggi» sul telefono. */
export function OverviewPage() {
  return useLayout() === 'phone' ? <PhoneToday /> : <DesktopOverview />
}
