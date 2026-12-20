import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useMarkRead, useMute, useNotificationSettings, useNotifications, type NotificationFilter } from '@/api/notifications'
import { NotificationRow } from '@/components/notifications/NotificationRow'
import { openNotificationTarget } from '@/components/notifications/notificationUtils'
import { Icon } from '@/components/ui/Icon'
import { Segmented } from '@/components/ui/Chip'
import { useOverlayContainer } from './overlayContext'
import { useUi } from '@/stores/ui'
import type { InboxNotification } from '@/types/api'

/**
 * Pannello delle notifiche sotto la campanella (desktop e tablet): filtri, silenzia,
 * segna lette e scorciatoia alle impostazioni. Si chiude con Esc o cliccando fuori.
 */
export function NotificationsPopover() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const setOpen = useUi((s) => s.setNotifOpen)
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const list = useNotifications(filter)
  const settings = useNotificationSettings()
  const markRead = useMarkRead()
  const mute = useMute()
  const container = useOverlayContainer()
  const [now] = useState(() => Date.now())

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element
      if (!el.closest('.notifpop') && !el.closest('.notifbell') && !el.closest('.menu') && !el.closest('.nav')) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const timer = setTimeout(() => document.addEventListener('pointerdown', onDown), 0)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
      clearTimeout(timer)
    }
  }, [setOpen])

  const items = list.data?.items ?? []
  const unread = list.data?.unread ?? 0
  const s = settings.data
  const mutedUntil = s?.muted_until && new Date(s.muted_until).getTime() > now ? s.muted_until : null
  const mutedTime = mutedUntil ? new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(mutedUntil)) : ''

  const open = (n: InboxNotification) => {
    if (!n.read) markRead.mutate([n.id])
    setOpen(false)
    openNotificationTarget(n, navigate)
  }

  return (
    <div className="notifpop glass-x pop" role="dialog" aria-label={t('notifications.title')}>
      <div className="row" style={{ padding: '16px 14px 8px 18px', gap: 6 }}>
        <h2 className="lg grow">{t('notifications.title')}</h2>
        {unread ? (
          <button type="button" className="btn btn-sm btn-q" onClick={() => markRead.mutate(undefined)}>
            {t('notifications.readAllShort')}
          </button>
        ) : (
          <span className="muted sm">{t('notifications.allRead')}</span>
        )}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            className="ibtn q"
            aria-label={mutedUntil ? t('notifications.mutedTitle', { time: mutedTime }) : t('notifications.mute')}
            title={mutedUntil ? t('notifications.mutedTitle', { time: mutedTime }) : t('notifications.mute')}
          >
            <Icon name={mutedUntil ? 'belloff' : 'clock'} size="s" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal container={container}>
            <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={{ width: 220 }}>
              {mutedUntil ? (
                <DropdownMenu.Item className="mi" onSelect={() => mute.mutate('off')}>
                  <Icon name="bell" size="s" className="muted" />
                  <span className="grow">{t('notifications.unmute')}</span>
                </DropdownMenu.Item>
              ) : (
                <>
                  <div className="mh">{t('notifications.mute')}</div>
                  <DropdownMenu.Item className="mi" onSelect={() => mute.mutate('hour')}>
                    <Icon name="clock" size="s" className="muted" />
                    <span className="grow">{t('notifications.hour')}</span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item className="mi" onSelect={() => mute.mutate('morning')}>
                    <Icon name="moon" size="s" className="muted" />
                    <span className="grow">{t('notifications.morning')}</span>
                  </DropdownMenu.Item>
                </>
              )}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <button
          type="button"
          className="ibtn q"
          aria-label={t('notifications.settingsLabel')}
          title={t('notifications.settingsLabel')}
          onClick={() => {
            setOpen(false)
            navigate('/impostazioni/notifiche')
          }}
        >
          <Icon name="settings" size="s" />
        </button>
      </div>
      {mutedUntil ? (
        <div className="banner" style={{ margin: '0 14px 8px', background: 'var(--warn-bg)', color: 'var(--warn-fg)', padding: '8px 12px' }}>
          <Icon name="belloff" size="s" />
          <span className="grow sm">{t('notifications.mutedUntil', { time: mutedTime })}</span>
          <button type="button" className="btn btn-sm btn-q" style={{ color: 'inherit' }} onClick={() => mute.mutate('off')}>
            {t('notifications.unmute')}
          </button>
        </div>
      ) : null}
      <div style={{ padding: '0 14px 8px' }}>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('notifications.all') },
            { value: 'unread', label: t('notifications.unreadTab') },
            { value: 'ci', label: t('notifications.ci') },
            { value: 'dep', label: t('notifications.depShort') },
          ]}
        />
      </div>
      <div className="col scroll" style={{ padding: '0 6px 8px', flex: 1, minHeight: 0 }}>
        {items.length ? (
          items.map((n) => <NotificationRow key={n.id} n={n} popover onOpen={() => open(n)} />)
        ) : (
          <div className="muted" style={{ padding: 30, textAlign: 'center' }}>
            {t('notifications.empty')}
          </div>
        )}
      </div>
    </div>
  )
}
