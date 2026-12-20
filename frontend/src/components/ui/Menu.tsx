import type { ReactNode } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Icon, type IconName } from './Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { cn } from '@/lib/utils'
import { ignoreReleaseSelect } from '@/lib/menuPointer'

/** Voce selezionabile di un menu. */
export interface MenuAction {
  label: ReactNode
  icon?: IconName
  /** Pallino colorato (classe d-*). */
  dot?: string
  /** Elemento grafico davanti all'etichetta (es. tessera di un progetto). */
  tile?: ReactNode
  /** Etichetta resa come pillola colorata (classe b-*). */
  badge?: string
  /** Riga di aiuto sotto l'etichetta. */
  hint?: ReactNode
  /** Voce attiva: segno di spunta, testo blu. */
  on?: boolean
  /** Selezione multipla: casella di spunta davanti. */
  multi?: boolean
  /** Il menu resta aperto dopo la scelta. */
  keep?: boolean
  danger?: boolean
  onSelect?: () => void
}

/** Voce di menu: azione, intestazione di gruppo o separatore ('-'). */
export type MenuItem = MenuAction | { header: string } | '-'

interface MenuProps {
  /** Elemento che apre il menu (un bottone): deve accettare le proprietà di Radix. */
  children: ReactNode
  items: MenuItem[]
  align?: 'start' | 'end' | 'center'
  side?: 'top' | 'bottom'
  width?: number
  title?: string
  /** Riga in fondo con il conteggio dei selezionati e «Azzera». */
  footer?: { count: number; label: string; clearLabel: string; clear: () => void }
  onOpenChange?: (open: boolean) => void
}

/**
 * Menu a comparsa del design (vetro, voci con icone e pallini) costruito con Radix DropdownMenu.
 * Le voci `keep` lasciano il menu aperto per la scelta multipla.
 */
export function Menu({ children, items, align = 'start', side = 'bottom', width, title, footer, onOpenChange }: MenuProps) {
  const container = useOverlayContainer()
  return (
    <DropdownMenu.Root onOpenChange={onOpenChange}>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content side={side} align={align} sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={width ? { width } : undefined}>
          {title ? <div className="mh">{title}</div> : null}
          {items.map((it, i) => {
            if (it === '-') return <DropdownMenu.Separator key={i} className="sep" />
            if ('header' in it) return <div key={i} className="mh">{it.header}</div>
            return (
              <DropdownMenu.Item
                key={i}
                className={cn('mi', it.on && 'on', it.danger && 'c-fail')}
                onPointerUp={it.multi || it.keep ? ignoreReleaseSelect : undefined}
                onSelect={(e) => {
                  if (it.keep) e.preventDefault()
                  it.onSelect?.()
                }}
              >
                {it.multi ? <span className={cn('check', it.on && 'on')} style={{ width: 18, height: 18 }}>{it.on ? <Icon name="check" size="s" /> : null}</span> : null}
                {it.dot ? <span className={cn('dot', it.dot)} /> : null}
                {it.tile ?? null}
                {it.icon ? <Icon name={it.icon} size="s" className="muted" /> : null}
                <span className="grow">
                  {it.badge ? <span className={cn('badge', it.badge)}>{it.label}</span> : it.label}
                  {it.hint ? <span className="muted xs" style={{ display: 'block' }}>{it.hint}</span> : null}
                </span>
                {it.on && !it.multi ? <Icon name="check" size="s" /> : null}
              </DropdownMenu.Item>
            )
          })}
          {footer ? (
            <>
              <DropdownMenu.Separator className="sep" />
              <div className="row between" style={{ padding: '6px 10px 4px' }}>
                <span className="muted xs">{footer.label}</span>
                <button type="button" className="btn btn-sm btn-q acc" style={{ height: 26 }} onClick={footer.clear}>
                  {footer.clearLabel}
                </button>
              </div>
            </>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

/** Bottone a pillola (chip o btn) con etichetta e freccia che apre un menu. */
export function DropdownButton({
  label,
  icon,
  items,
  chip = true,
  className,
  align,
  width,
  footer,
  title,
}: {
  label: ReactNode
  icon?: IconName
  items: MenuItem[]
  chip?: boolean
  className?: string
  align?: 'start' | 'end' | 'center'
  width?: number
  footer?: MenuProps['footer']
  title?: string
}) {
  return (
    <Menu items={items} align={align} width={width} footer={footer} title={title}>
      <button type="button" className={cn(chip ? 'chip' : 'btn', className)} aria-haspopup="menu">
        {icon ? <Icon name={icon} size="s" /> : null}
        {label}
        <Icon name="down" size="s" />
      </button>
    </Menu>
  )
}
