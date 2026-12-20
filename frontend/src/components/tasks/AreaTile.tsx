import { Icon } from '@/components/ui/Icon'
import type { GroupColor } from '@/types/api'
import { cn } from '@/lib/utils'

/** Tessera di un'area: icona del server nel colore dell'area (verde acqua se non scelto). */
export function AreaTile({ color, size = 28, radius = 8, className }: { color?: GroupColor | null; size?: number; radius?: number; className?: string }) {
  const c = color ?? 'teal'
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size, borderRadius: radius, background: `var(--g-${c}-bg)`, color: `var(--g-${c}-fg)` }}
    >
      <Icon name="server" size={Math.round(size * 0.58)} />
    </span>
  )
}
