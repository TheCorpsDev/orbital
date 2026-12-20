import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Icon } from './Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { cn } from '@/lib/utils'
import type { GroupColor } from '@/types/api'

export interface SelectOption<T extends string | number> {
  value: T
  label: string
  disabled?: boolean
  /** Pallino colorato davanti all'etichetta (es. colore del progetto). */
  dot?: GroupColor
}

interface SelectMenuProps<T extends string | number> {
  value: T | null
  options: SelectOption<T>[]
  onChange: (value: T) => void
  /** Etichetta accessibile del controllo. */
  label: string
  /** Testo mostrato quando nessun valore è selezionato. */
  placeholder?: string
  disabled?: boolean
  className?: string
  /** Voce in fondo al menu (es. "+ Nuovo insieme…"). */
  footer?: { label: string; onSelect: () => void }
}

/**
 * Selettore a tendina del design: campo di vetro con menu a comparsa, costruito con
 * Radix DropdownMenu come da convenzione del progetto.
 */
export function SelectMenu<T extends string | number>({
  value,
  options,
  onChange,
  label,
  placeholder = '—',
  disabled,
  className,
  footer,
}: SelectMenuProps<T>) {
  const current = options.find((o) => o.value === value)
  const container = useOverlayContainer()

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={disabled}
        aria-label={label}
        className={cn('field row', className)}
        style={{ cursor: 'pointer', textAlign: 'left', opacity: disabled ? 0.6 : undefined }}
      >
        {current?.dot && <Dot color={current.dot} />}
        <span className="grow ellipsis">{current?.label ?? placeholder}</span>
        <Icon name="down" size="s" className="muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop">
          {options.map((option) => (
            <DropdownMenu.Item
              key={option.value}
              disabled={option.disabled}
              onSelect={() => onChange(option.value)}
              className={cn('mi', option.value === value && 'on')}
            >
              {option.dot && <Dot color={option.dot} />}
              <span className="grow">{option.label}</span>
              {option.value === value && <Icon name="check" size="s" />}
            </DropdownMenu.Item>
          ))}
          {footer && (
            <>
              <DropdownMenu.Separator className="sep" />
              <DropdownMenu.Item onSelect={footer.onSelect} className="mi acc b">
                {footer.label}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

/** Pallino del colore di un'opzione. */
function Dot({ color }: { color: GroupColor }) {
  return <span aria-hidden="true" className="dot" style={{ background: `var(--g-${color})` }} />
}
