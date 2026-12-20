import { useTranslation } from 'react-i18next'
import { pillStyle, STATUS_COLOR, STATUS_DOT } from './taskStyles'
import { ColorPicker } from '@/components/ui/ColorPicker'
import type { GroupColor, TaskStatus } from '@/types/api'
import { cn } from '@/lib/utils'

/** Pallino della colonna: colore scelto o, in mancanza, quello del significato. */
export function ColumnDot({ color, category, size = 10 }: { color: GroupColor | null; category: TaskStatus; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block shrink-0 rounded-full', !color && STATUS_DOT[category])}
      style={{ width: size, height: size, background: color ? `var(--g-${color})` : undefined }}
    />
  )
}

/** Nome della colonna con lo sfondo del suo colore (quello scelto o, in mancanza, quello del significato). */
export function ColumnBadge({ name, color, category, className }: { name: string; color: GroupColor | null; category: TaskStatus; className?: string }) {
  return (
    <span className={cn('inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-[13px] font-extrabold', className)} style={pillStyle(color ?? STATUS_COLOR[category])}>
      <span className="truncate">{name}</span>
    </span>
  )
}

/** Pallino cliccabile che apre gli otto colori degli insiemi e "Automatico". */
export function ColumnColorPicker({
  color,
  category,
  name,
  disabled,
  onChange,
}: {
  color: GroupColor | null
  category: TaskStatus
  name: string
  disabled?: boolean
  onChange: (color: GroupColor | null) => void
}) {
  const { t } = useTranslation()
  return (
    <ColorPicker
      color={color}
      label={t('boardSettings.colorOf', { name })}
      title={t('boardSettings.color')}
      auto={{ label: t('boardSettings.colorAuto'), preview: <ColumnDot color={null} category={category} /> }}
      disabled={disabled}
      onChange={onChange}
      triggerClassName="size-7 rounded-full hover:bg-inset"
      trigger={<ColumnDot color={color} category={category} size={12} />}
    />
  )
}
