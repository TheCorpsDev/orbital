import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { ChannelKey, InboxNotification, NotificationSettings } from '@/types/api'

export type NotificationFilter = 'all' | 'unread' | 'ci' | 'dep' | 'issue' | 'service'

/** Notifiche in app. */
export function useNotifications(filter: NotificationFilter) {
  return useQuery({
    queryKey: ['notifications', filter],
    queryFn: () =>
      unwrap<{ items: InboxNotification[]; unread: number }>(
        api.get('/notifications', { params: { filter: filter === 'all' ? undefined : filter } }),
      ),
    refetchInterval: 60_000,
  })
}

export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids?: number[]) => api.post('/notifications/read', ids ? { ids } : {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] })
      void qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

export const notificationSettingsKey = ['notification-settings'] as const

export function useNotificationSettings() {
  return useQuery({
    queryKey: notificationSettingsKey,
    queryFn: () => unwrap<NotificationSettings>(api.get('/notifications/settings')),
    // In attesa che la chat si colleghi (l'utente preme «Avvia» nel bot) si riascolta ogni due secondi.
    refetchInterval: (query) => {
      const telegram = query.state.data?.telegram
      return telegram && !telegram.connected && telegram.link_code ? 2000 : false
    },
  })
}

/** Mutazione che restituisce le impostazioni aggiornate. */
function useSettingsMutation<T>(fn: (input: T) => Promise<NotificationSettings>) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: (data) => qc.setQueryData(notificationSettingsKey, data) })
}

export function useUpdateNotificationSettings() {
  return useSettingsMutation((changes: Partial<NotificationSettings>) =>
    unwrap<NotificationSettings>(api.patch('/notifications/settings', changes)),
  )
}

export function useTelegramLink() {
  return {
    start: useSettingsMutation(() => unwrap<NotificationSettings>(api.post('/notifications/telegram/start'))),
    confirm: useSettingsMutation(() => unwrap<NotificationSettings>(api.post('/notifications/telegram/confirm'))),
    disconnect: useSettingsMutation(() => unwrap<NotificationSettings>(api.delete('/notifications/telegram'))),
  }
}

export function useMute() {
  return useSettingsMutation((forWhat: 'hour' | 'morning' | 'off') =>
    unwrap<NotificationSettings>(api.post('/notifications/mute', { for: forWhat })),
  )
}

export function useTestChannel() {
  return useMutation({ mutationFn: (channel: ChannelKey) => api.post('/notifications/test', { channel }) })
}
