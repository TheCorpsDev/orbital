import { isWebUrl } from '@/lib/url'
import { useTranslation } from 'react-i18next'
import type { IconName } from '@/components/ui/Icon'
import type { InboxNotification } from '@/types/api'

/** Aspetto di ogni tipo di notifica: classe del badge e icona. */
export const NOTIFICATION_KIND: Record<InboxNotification['type'], { badge: string; icon: IconName }> = {
  ci: { badge: 'b-fail', icon: 'xc' },
  dep: { badge: 'b-warn', icon: 'bot' },
  major: { badge: 'b-major', icon: 'alert' },
  merge: { badge: 'b-ok', icon: 'merge' },
  issue: { badge: 'b-info', icon: 'issue' },
  service: { badge: 'b-fail', icon: 'globe' },
}

/** Canale con cui è arrivata la notifica, a parole. */
export function useNotificationVia() {
  const { t } = useTranslation()
  return (n: InboxNotification) =>
    n.channels.includes('telegram') ? 'Telegram' : n.channels.includes('push') ? 'push' : n.channels.includes('email') ? 'email' : t('notifications.inApp')
}

/** Apre l'indirizzo di una notifica: interno all'app o esterno. */
export function openNotificationTarget(n: InboxNotification, navigate: (to: string) => void) {
  if (!n.url) return
  if (isWebUrl(n.url)) window.open(n.url, '_blank', 'noreferrer')
  else navigate(n.url)
}
