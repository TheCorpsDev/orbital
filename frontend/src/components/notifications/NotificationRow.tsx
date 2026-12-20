import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { NOTIFICATION_KIND, useNotificationVia } from './notificationUtils'
import { when } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { InboxNotification } from '@/types/api'

/**
 * Riga di una notifica: tessera colorata col tipo, titolo (in grassetto se non letta),
 * repository, orario e canale, puntino blu se da leggere.
 */
export function NotificationRow({ n, onOpen, popover }: { n: InboxNotification; onOpen: () => void; popover?: boolean }) {
  const { t } = useTranslation()
  const via = useNotificationVia()
  const kind = NOTIFICATION_KIND[n.type]
  return (
    <button type="button" className={cn('item', popover && 'np-row')} onClick={onOpen}>
      <span className={cn('badge', kind.badge)} style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', borderRadius: 11, flex: 'none' }}>
        <Icon name={kind.icon} />
      </span>
      <div className="col grow" style={{ gap: 2, minWidth: 0 }}>
        <span className={cn('ellipsis', !n.read && 'b')}>{n.title}</span>
        <span className="muted xs ellipsis">
          <span className="b t2">{n.repository ?? t('notifications.multiProject')}</span> · {when(n.created_at)} · {via(n)}
        </span>
      </div>
      <span className={cn('dot', !n.read && 'd-acc')} style={{ alignSelf: 'center' }} />
    </button>
  )
}
