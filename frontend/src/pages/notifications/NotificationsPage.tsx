import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMarkRead, useMute, useNotificationSettings, useNotifications, type NotificationFilter } from '@/api/notifications'
import { Screen } from '@/components/layout/Screen'
import { NotificationRow } from '@/components/notifications/NotificationRow'
import { openNotificationTarget } from '@/components/notifications/notificationUtils'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { Menu } from '@/components/ui/Menu'
import { EmptyState, RowsSkeleton } from '@/components/ui/States'
import { useLayout } from '@/hooks/useLayout'
import type { InboxNotification } from '@/types/api'

/** Etichetta del giorno: Oggi, Ieri, Prima. */
function dayLabel(iso: string, t: (k: string) => string): string {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return t('notifications.today')
  if (d.toDateString() === yesterday.toDateString()) return t('notifications.yesterday')
  return t('notifications.earlier')
}

/** Centro notifiche (telefono): filtri, giorni, silenzia, segna lette e impostazioni. */
export function NotificationsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const list = useNotifications(filter)
  const settings = useNotificationSettings()
  const markRead = useMarkRead()
  const mute = useMute()
  const [now] = useState(() => Date.now())

  const items = list.data?.items ?? []
  const unread = list.data?.unread ?? 0
  const days = [...new Set(items.map((n) => dayLabel(n.created_at, t)))].map((label) => ({ label, items: items.filter((n) => dayLabel(n.created_at, t) === label) }))
  const s = settings.data
  const mutedUntil = s?.muted_until && new Date(s.muted_until).getTime() > now ? s.muted_until : null
  const mutedTime = mutedUntil ? new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(mutedUntil)) : ''
  const open = (n: InboxNotification) => {
    if (!n.read) markRead.mutate([n.id])
    openNotificationTarget(n, navigate)
  }

  return (
    <Screen
      title={t('notifications.title')}
      sub={unread ? t('notifications.unread', { count: unread }) : t('notifications.allRead')}
      backTo="/"
      backLabel={t('nav.today')}
      actions={
        <>
          <Menu
            align="end"
            width={220}
            items={
              mutedUntil
                ? [{ label: t('notifications.unmute'), icon: 'bell', onSelect: () => mute.mutate('off') }]
                : [{ header: t('notifications.mute') }, { label: t('notifications.hour'), icon: 'clock', onSelect: () => mute.mutate('hour') }, { label: t('notifications.morning'), icon: 'moon', onSelect: () => mute.mutate('morning') }]
            }
          >
            <button type="button" className="btn" aria-haspopup="menu">
              <Icon name={mutedUntil ? 'belloff' : 'clock'} size="s" />
              {mutedUntil ? t('notifications.mutedUntil', { time: mutedTime }) : t('notifications.mute')}
            </button>
          </Menu>
          {unread ? (
            <Button onClick={() => markRead.mutate(undefined)}>
              <Icon name="check" size="s" />
              {t('notifications.readAll')}
            </Button>
          ) : null}
          <Button onClick={() => navigate('/impostazioni/notifiche')}>
            <Icon name="settings" size="s" />
            {t('notifications.settingsBtn')}
          </Button>
        </>
      }
    >
      <div className="col" style={{ gap: 14 }}>
        <div className={phone ? 'hscroll' : undefined}>
          <Segmented<NotificationFilter>
            full={false}
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: t('notifications.all') },
              { value: 'unread', label: t('notifications.unreadTab'), count: unread },
              { value: 'ci', label: t('notifications.ci') },
              { value: 'dep', label: t('notifications.dep') },
              { value: 'issue', label: t('notifications.issue') },
              { value: 'service', label: t('notifications.service') },
            ]}
          />
        </div>
        {list.isPending ? <div className="card gi"><RowsSkeleton rows={5} /></div> : null}
        {!list.isPending && items.length === 0 ? (
          <div className="card">
            <EmptyState icon="bell" title={t('notifications.empty')} />
          </div>
        ) : null}
        {days.map((day) => (
          <div key={day.label} className="col" style={{ gap: 8 }}>
            <span className="eyebrow">{day.label}</span>
            <div className="card list gi">
              {day.items.map((n) => (
                <div key={n.id} className="row" style={{ gap: 0 }}>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <NotificationRow n={n} onOpen={() => open(n)} />
                  </div>
                  {!n.read ? (
                    <button type="button" className="ibtn q" style={{ marginRight: 8 }} aria-label={t('notifications.markRead')} title={t('notifications.markRead')} onClick={() => markRead.mutate([n.id])}>
                      <Icon name="check" size="s" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Screen>
  )
}
