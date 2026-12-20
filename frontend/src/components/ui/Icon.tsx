import { createElement } from 'react'
import type { ReactNode, SVGProps } from 'react'
import { ICON_SET } from './iconSet'
import type { SetIconName } from './iconSet'
import { cn } from '@/lib/utils'

/** Icone storiche (nomi italiani del vecchio design). */
type LegacyIconName =
  | 'panoramica'
  | 'dependabot'
  | 'actions'
  | 'issue'
  | 'board'
  | 'pullRequest'
  | 'notifiche'
  | 'impostazioni'
  | 'cerca'
  | 'sincronizza'
  | 'riuscita'
  | 'fallita'
  | 'inCorso'
  | 'attenzione'
  | 'esterno'
  | 'aggiungi'
  | 'indietro'
  | 'avanti'
  | 'altro'
  | 'griglia'
  | 'lista'
  | 'filtri'
  | 'cestino'
  | 'allegato'
  | 'microfono'
  | 'server'
  | 'copie'
  | 'scintilla'
  | 'lucchetto'
  | 'scudo'
  | 'file'
  | 'link'
  | 'giu'
  | 'errore'
  | 'github'
  | 'trascina'
  | 'modifica'
  | 'chiudi'
  | 'esci'
  | 'tag'
  | 'cartella'
  | 'bandiera'
  | 'bug'
  | 'spunta'

/** Nomi delle icone: quelle del prototipo A Cristallo e le storiche in italiano. */
export type IconName = SetIconName | LegacyIconName

const PATHS: Record<LegacyIconName, ReactNode> = {
  panoramica: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  griglia: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  dependabot: <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" />,
  actions: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5v7l5.5-3.5z" />
    </>
  ),
  issue: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  board: (
    <>
      <rect x="3" y="4" width="5" height="16" rx="1" />
      <rect x="10" y="4" width="5" height="10" rx="1" />
      <rect x="17" y="4" width="4" height="13" rx="1" />
    </>
  ),
  pullRequest: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M6 8.5v7M18 15.5V9a3 3 0 0 0-3-3h-4" />
    </>
  ),
  notifiche: <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />,
  impostazioni: (
    <>
      <path d="M4 6h10M4 12h4M12 12h8M4 18h12" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </>
  ),
  filtri: (
    <>
      <path d="M4 6h10M4 12h4M12 12h8M4 18h12" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </>
  ),
  cerca: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  sincronizza: <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" />,
  riuscita: <path d="m5 12 5 5 9-10" />,
  fallita: <path d="M6 6l12 12M18 6 6 18" />,
  inCorso: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  attenzione: <path d="M12 8v5M12 16.5v.5M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />,
  esterno: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  aggiungi: <path d="M12 5v14M5 12h14" />,
  indietro: <path d="m15 6-6 6 6 6" />,
  avanti: <path d="m9 6 6 6-6 6" />,
  altro: (
    <>
      <circle cx="5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </>
  ),
  lista: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  cestino: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  server: <path d="M5 4h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM5 13h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM7 7.5h.01M7 16.5h.01" />,
  copie: <path d="M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />,
  microfono: <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />,
  scintilla: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
  lucchetto: <path d="M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2ZM8 11V7a4 4 0 0 1 8 0v4" />,
  scudo: <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" />,
  allegato: <path d="m20 11.5-8.1 8.1a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />,
  file: <path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4ZM14 3v4h4M9 13h6M9 17h4" />,
  giu: <path d="m6 9 6 6 6-6" />,
  errore: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16v.5" />
    </>
  ),
  github: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 19c-3 1-3-1.5-4-2M15 21v-3.5a3 3 0 0 0-.8-2.3c2.7-.3 5.3-1.3 5.3-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C6.5 2.5 5.5 2.8 5.5 2.8a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.2c0 4.6 2.6 5.6 5.3 6a3 3 0 0 0-.8 2.3V21" />
    </>
  ),
  trascina: <path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" />,
  modifica: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  chiudi: <path d="M6 6l12 12M18 6 6 18" />,
  esci: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  tag: (
    <>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
      <circle cx="7.5" cy="7.5" r="1" />
    </>
  ),
  cartella: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  bandiera: <path d="M5 21V4M5 4h12l-2 4 2 4H5" />,
  bug: <path d="M9 9a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM12 3v3M5 9l3 1M19 9l-3 1M5 15l3-1M19 15l-3-1M7 20l2-2M17 20l-2-2" />,
  spunta: <path d="M5 12l5 5 9-10" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
}

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Icona da disegnare. */
  name: IconName
  /** Misura: pixel, oppure 's' (15), 'l' (22), 'xl' (28); senza valore 18 come nel design. */
  size?: number | 's' | 'l' | 'xl'
  /** Spessore del tratto (2 nel design). */
  weight?: number
}

/**
 * Icona a tratto del design system: viewBox 24, colore ereditato da currentColor.
 * Il set del prototipo ha la precedenza sui tracciati storici con lo stesso nome.
 */
export function Icon({ name, size, weight = 2, className, style, ...rest }: IconProps) {
  const shapes = name in ICON_SET ? ICON_SET[name as SetIconName] : null
  const px = typeof size === 'number' ? size : undefined
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('ic', `ic-${name}`, typeof size === 'string' && size, className)}
      style={px ? { width: px, height: px, ...style } : style}
      {...rest}
    >
      {shapes ? shapes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs })) : (PATHS as Partial<Record<string, ReactNode>>)[name]}
    </svg>
  )
}
