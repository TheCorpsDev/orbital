import type { ReactNode } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useTranslation } from 'react-i18next'
import { GROUP_COLORS, type GroupColor } from '@/types/api'
import { Icon } from './Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { cn } from '@/lib/utils'

interface ColorPickerProps {
  /** Colore scelto; null = automatico. */
  color: GroupColor | null
  /** Contenuto del bottone che apre la tavolozza (pallino, tessera…). */
  trigger: ReactNode
  /** Etichetta accessibile del bottone. */
  label: string
  /** Titolo della tavolozza. */
  title: string
  /** Voce "automatico" in fondo, con il suo segno. */
  auto: { label: string; preview: ReactNode }
  disabled?: boolean
  triggerClassName?: string
  /** Voci in più in fondo (es. carica o togli il logo). */
  children?: ReactNode
  onChange: (color: GroupColor | null) => void
}

/** Tavolozza con gli otto colori degli insiemi e una voce "automatico" (colonne della board, progetti). */
export function ColorPicker({ color, trigger, label, title, auto, disabled, triggerClassName, children, onChange }: ColorPickerProps) {
  const { t } = useTranslation()
  const container = useOverlayContainer()
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={disabled}
        aria-label={label}
        className={cn('flex shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent disabled:cursor-default', triggerClassName)}
      >
        {trigger}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={{ width: 248, padding: 12, gap: 8 }}>
          <span className="eyebrow">{title}</span>
          <div className="row wrap" style={{ gap: 8 }}>
            {GROUP_COLORS.map((c) => (
              <DropdownMenu.Item
                key={c}
                onSelect={() => onChange(c)}
                aria-label={t('colors.label', { name: t(`colors.${c}`) })}
                className={cn('swatch outline-none', `pc-${c}`, c === color && 'on')}
              >
                {c === color && <Icon name="check" size="s" />}
              </DropdownMenu.Item>
            ))}
          </div>
          <DropdownMenu.Item
            onSelect={() => onChange(null)}
            className={cn('mi', color === null && 'on')}
          >
            {auto.preview}
            {auto.label}
          </DropdownMenu.Item>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

/** Voce aggiuntiva della tavolozza, nello stile di "automatico". */
export function ColorPickerItem({ onSelect, tone, children }: { onSelect: () => void; tone?: 'danger'; children: ReactNode }) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={cn('mi', tone === 'danger' && 'c-fail')}
    >
      {children}
    </DropdownMenu.Item>
  )
}

/** Separatore tra i colori e le voci aggiuntive. */
export function ColorPickerSeparator() {
  return <DropdownMenu.Separator className="sep" />
}
