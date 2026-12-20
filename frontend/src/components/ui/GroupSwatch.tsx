import type { GroupColor } from '@/types/api'

/** Pallino colorato di un insieme. */
export function GroupDot({ color, size = 12 }: { color: GroupColor; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: `var(--g-${color})` }}
    />
  )
}

/** Tessera con sfumatura nel colore dell'insieme (elenco ruoli e tag). */
export function GroupTile({ color, size = 34 }: { color: GroupColor; size?: number }) {
  return <span aria-hidden="true" className={`ltile pc-${color}`} style={{ width: size, height: size }} />
}
