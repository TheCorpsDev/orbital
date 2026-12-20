import { useTranslation } from 'react-i18next'
import type { TaskPriority, TaskType } from '@/types/api'
import { PRIORITY_STYLE, TYPE_STYLE } from './taskStyles'
import { cn } from '@/lib/utils'

/** Badge del tipo (Fix, Feature). */
export function TypeBadge({ type, className }: { type: TaskType; className?: string }) {
  const { t } = useTranslation()
  return (
    <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-bold', TYPE_STYLE[type], className)}>
      {t(`typeLabel.${type}`)}
    </span>
  )
}

/** Badge della priorità (Alta, Media, Bassa). */
export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  const { t } = useTranslation()
  return <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-bold', PRIORITY_STYLE[priority], className)}>{t(`priorityLabel.${priority}`)}</span>
}
