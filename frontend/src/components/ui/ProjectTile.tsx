import type { GroupColor } from '@/types/api'
import { cn } from '@/lib/utils'

/** Tessera del progetto: il logo caricato oppure l'iniziale su sfumatura nel colore del progetto. */
export function ProjectTile({
  name,
  color,
  logo,
  size = 40,
  radius = 10,
  className,
}: {
  name: string
  color?: GroupColor
  /** Link del logo; se presente sostituisce l'iniziale. */
  logo?: string | null
  size?: number
  radius?: number
  className?: string
}) {
  const c = color ?? 'gray'
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className={cn('shrink-0 object-cover', className)}
        style={{ width: size, height: size, borderRadius: radius, border: '1px solid var(--glass-line)', background: 'var(--card-solid)' }}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn('pt', `pc-${c}`, className)}
      style={{ width: size, height: size, borderRadius: radius, fontSize: Math.max(11, Math.round(size * 0.4)) }}
    >
      {name.replace(/^[^a-zA-Z0-9]+/, '').charAt(0).toUpperCase() || '?'}
    </span>
  )
}
