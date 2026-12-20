import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  pressed: boolean
  children: ReactNode
  /** Mantenuto per compatibilità: nel design A Cristallo i chip sono sempre pillole. */
  shape?: 'pill' | 'rect'
}

/** Filtro a pillola: selezionato in colore invertito, come nel design. */
export function Chip({ pressed, children, shape: _shape, className, ...rest }: ChipProps) {
  return (
    <button type="button" aria-pressed={pressed} className={cn('chip', pressed && 'on', className)} {...rest}>
      {children}
    </button>
  )
}

interface SegmentedProps<T extends string> {
  value: T
  options: { value: T; label: ReactNode; ariaLabel?: string; count?: number }[]
  onChange: (value: T) => void
  /** Mantenuto per compatibilità: il design ha un solo controllo segmentato. */
  variant?: 'inset' | 'accent'
  className?: string
  itemClassName?: string
  /** Altezza maggiore (36 px). */
  lg?: boolean
  /** Occupa tutta la larghezza e divide lo spazio in parti uguali. */
  full?: boolean
}

/** Controllo segmentato a capsula (viste, densità, stati). */
export function Segmented<T extends string>({ value, options, onChange, className, itemClassName, lg, full = true }: SegmentedProps<T>) {
  return (
    <div className={cn('seg', lg && 'lg', full && 'w-full', className)} role="group">
      {options.map((option) => {
        const on = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(on && 'on', full && 'justify-center', itemClassName)}
            style={full ? { flex: 1 } : undefined}
          >
            {option.label}
            {option.count !== undefined && <span className="mono muted">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
