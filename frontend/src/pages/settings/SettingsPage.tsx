import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLogout } from '@/api/auth'
import { GroupsManager } from '@/components/groups/GroupsManager'
import { Screen } from '@/components/layout/Screen'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useLayout } from '@/hooks/useLayout'
import { cn } from '@/lib/utils'
import { AccountSection } from './sections/AccountSection'
import { AgentsSection } from './sections/AgentsSection'
import { AiSection } from './sections/AiSection'
import { AppearanceSection } from './sections/AppearanceSection'
import { RolesSection } from './sections/RolesSection'
import { ProjectsSection } from './sections/ProjectsSection'
import { NotificationsSection } from './sections/NotificationsSection'
import { RepositorySection } from './sections/RepositorySection'
import { UptimeSection } from './sections/UptimeSection'

const SECTIONS: readonly (readonly [string, string, IconName])[] = [
  ['repository', 'settings.repository', 'github'],
  ['progetti', 'settings.projects', 'folder'],
  ['ruoli', 'settings.roles', 'layers'],
  ['insiemi', 'settings.groups', 'tag'],
  ['notifiche', 'settings.notifications', 'bell'],
  ['aspetto', 'settings.appearance', 'sun'],
  ['ai', 'settings.ai', 'spark'],
  ['uptime', 'settings.uptime', 'globe'],
  ['agenti', 'settings.agents', 'key'],
  ['account', 'settings.account', 'shield'],
]

/** Contenuto di una sezione. */
function SectionBody({ section }: { section: string }) {
  return (
    <>
      {section === 'repository' && <RepositorySection />}
      {section === 'progetti' && <ProjectsSection />}
      {section === 'ruoli' && <RolesSection />}
      {section === 'insiemi' && <GroupsManager />}
      {section === 'notifiche' && <NotificationsSection />}
      {section === 'aspetto' && <AppearanceSection />}
      {section === 'ai' && <AiSection />}
      {section === 'uptime' && <UptimeSection />}
      {section === 'agenti' && <AgentsSection />}
      {section === 'account' && <AccountSection />}
    </>
  )
}

/** Impostazioni: menu delle sezioni a sinistra e sezione a destra (su telefono, elenco e poi la sezione). */
export function SettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const logout = useLogout()
  const { section } = useParams<{ section: string }>()
  const [confirmLogout, setConfirmLogout] = useState(false)
  const known = SECTIONS.find(([id]) => id === section)

  if (!phone && !known) return <Navigate to="/impostazioni/repository" replace />

  const doLogout = () => logout.mutate(undefined, { onSettled: () => navigate('/accesso', { replace: true }) })
  const confirm = (
    <ConfirmDialog
      open={confirmLogout}
      onOpenChange={setConfirmLogout}
      title={t('settings.logoutTitle')}
      body={t('settings.logoutBody')}
      confirmLabel={t('settings.logout')}
      onConfirm={doLogout}
    />
  )

  if (phone) {
    if (!known) {
      return (
        <Screen title={t('settings.title')} backTo="/altro" backLabel={t('nav.more')}>
          <div className="card inset list">
            {SECTIONS.map(([id, label, icon]) => (
              <button key={id} type="button" className="item" onClick={() => navigate(`/impostazioni/${id}`)}>
                <Icon name={icon} className="acc" />
                <span className="grow">{t(label)}</span>
                <Icon name="right" size="s" className="muted" />
              </button>
            ))}
          </div>
        </Screen>
      )
    }
    return (
      <Screen title={t(known[1])} backTo="/impostazioni" backLabel={t('settings.title')}>
        <SectionBody section={known[0]} />
        {confirm}
      </Screen>
    )
  }

  const current = known!
  return (
    <Screen title={t('settings.title')}>
      <div className="set">
        <nav className="card list gi" aria-label={t('settings.sections')}>
          {SECTIONS.map(([id, label, icon]) => (
            <button key={id} type="button" className={cn('item tight', current[0] === id && 'sel')} aria-current={current[0] === id ? 'page' : undefined} onClick={() => navigate(`/impostazioni/${id}`)}>
              <Icon name={icon} className="muted" />
              <span className="grow b">{t(label)}</span>
            </button>
          ))}
          <button type="button" className="item tight c-fail" onClick={() => setConfirmLogout(true)}>
            <Icon name="logout" />
            <span className="grow b">{t('settings.logout')}</span>
          </button>
        </nav>
        <div className="col secin" style={{ gap: 18, minWidth: 0 }} key={current[0]}>
          <h2 className="lg" style={{ fontSize: 22 }}>{t(current[1])}</h2>
          <SectionBody section={current[0]} />
        </div>
      </div>
      {confirm}
    </Screen>
  )
}
