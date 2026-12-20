interface OrbitalMarkProps {
  /** Lato del marchio in pixel. */
  size: number
  /** Colore di pianeta, orbite e satellite secondario. */
  color?: string
  /** Colore del satellite in evidenza (ambra nel brand). */
  accent?: string
}

/**
 * Marchio di Orbital (logo 4 · "Sistema"): pianeta al centro, due orbite
 * concentriche e due satelliti, uno ambra sull'orbita interna.
 */
export function OrbitalMark({ size, color = '#FFFFFF', accent = 'var(--brand-accent)' }: OrbitalMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="none" stroke={color} strokeWidth="2.5" opacity="0.55" />
      <circle cx="24" cy="24" r="11.5" fill="none" stroke={color} strokeWidth="2.5" />
      <circle cx="24" cy="24" r="5.5" fill={color} />
      <circle cx="32.8" cy="16.6" r="3.2" fill={accent} />
      <circle cx="11.8" cy="38.6" r="3" fill={color} />
    </svg>
  )
}

interface OrbitalTileProps {
  /** Lato della tessera blu in pixel. */
  size?: number
  /** Raggio degli angoli in pixel. */
  radius?: number
}

/**
 * Tessera blu con il marchio bianco, usata nell'intestazione e nell'icona dell'app.
 */
export function OrbitalTile({ size = 30, radius = 8 }: OrbitalTileProps) {
  return (
    <span
      className="flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, borderRadius: radius, background: '#2346D6', boxShadow: '0 6px 14px -6px #2346D6' }}
    >
      <OrbitalMark size={Math.round(size * 0.8)} />
    </span>
  )
}
