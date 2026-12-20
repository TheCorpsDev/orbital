import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import { Icon, type IconName } from './Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { useLayout } from '@/hooks/useLayout'
import { cn } from '@/lib/utils'

export interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Riga sotto il titolo. */
  sub?: ReactNode
  icon?: IconName
  children: ReactNode
  /** Barra in fondo con le azioni. */
  footer?: ReactNode
  /** Larghezza massima in pixel sul desktop (540 di base). */
  wide?: number
  /** Senza spaziatura interna: il contenuto gestisce da sé i margini. */
  noPad?: boolean
  /** Sul telefono il foglio occupa quasi tutta l'altezza. */
  phoneFull?: boolean
  /** Titolo visibile (false = solo per gli screen reader, il contenuto ne mostra uno suo). */
  hideTitle?: boolean
  className?: string
}

/**
 * Finestra del design: modale di vetro al centro su desktop e tablet, foglio che sale dal basso
 * sul telefono. Radix Dialog gestisce focus, Esc e accessibilità.
 */
export function Modal({ open, onOpenChange, title, sub, icon, children, footer, wide, noPad, phoneFull, hideTitle, className }: ModalProps) {
  const { t } = useTranslation()
  const layout = useLayout()
  const phone = layout === 'phone'
  const container = useOverlayContainer()

  const head = (
    <div className={cn('row', phone ? 'modal-head-phone' : 'modal-head')}>
      {icon && <Icon name={icon} className="acc" />}
      <div className="col grow">
        <Dialog.Title className={cn(phone ? 'md' : 'lg', hideTitle && 'sr-only')} style={phone ? { fontSize: 17 } : undefined}>
          {title}
        </Dialog.Title>
        {sub ? <span className="muted sm">{sub}</span> : null}
      </div>
      <Dialog.Close className="ibtn q" aria-label={t('common.close')} title={t('common.close')}>
        <Icon name="x" />
      </Dialog.Close>
    </div>
  )

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="scrim" style={phone ? { padding: 0, alignItems: 'flex-end' } : undefined}>
          <Dialog.Content
            aria-describedby={undefined}
            className={cn(phone ? 'bsheet slide-u' : 'modal pop col', className)}
            style={
              phone
                ? { position: 'relative', height: phoneFull ? '94%' : undefined, maxHeight: phoneFull ? '94%' : '92%', width: '100%' }
                : { width: `min(${wide ?? 540}px,100%)`, maxHeight: 'calc(100% - 40px)' }
            }
          >
            {phone && <div className="grab" />}
            {head}
            <div className="scroll col" style={{ flex: 1, gap: 14, padding: noPad ? 0 : phone ? '6px 20px 16px' : '8px 24px 18px' }}>
              {children}
            </div>
            {footer ? (
              <div className="row wrap modal-foot" style={phone ? { padding: '12px 16px calc(14px + env(safe-area-inset-bottom,0px))' } : undefined}>
                {footer}
              </div>
            ) : phone ? (
              <div style={{ height: 20 }} />
            ) : null}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
