import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { useLayout } from '@/hooks/useLayout'
import { cn } from '@/lib/utils'
import { isSwipeNavigation } from './swipeState'
import { useBack } from './useBack'

interface ScreenProps {
  title: ReactNode
  sub?: ReactNode
  /** Bottoni a destra del titolo (desktop) o sotto il titolo (telefono). */
  actions?: ReactNode
  /** Telefono: pagina di una scheda in basso, con titolo grande e senza «Indietro». */
  tabRoot?: boolean
  /** Telefono: dove torna «Indietro» se non c'è cronologia. */
  backTo?: string
  backLabel?: string
  /** Telefono: bottoni a destra nella barra o accanto al titolo grande. */
  right?: ReactNode
  /** Titolo personalizzato al posto del testo. */
  titleEl?: ReactNode
  children: ReactNode
}

/**
 * Contenitore di pagina: intestazione grande su desktop e tablet; sul telefono titolo grande
 * (pagine delle schede) oppure barra di vetro con «Indietro». L'ingresso con dissolvenza parte
 * quando la pagina viene aperta, mai ai clic successivi.
 */
export function Screen({ title, sub, actions, tabRoot, backTo, backLabel, right, titleEl, children }: ScreenProps) {
  const { t } = useTranslation()
  const layout = useLayout()
  const back = useBack(backTo ?? '/')
  // Dopo un gesto la pagina entra senza dissolvenza: sarebbe un secondo movimento dopo quello già fatto.
  const [instant] = useState(isSwipeNavigation)

  if (layout === 'phone') {
    return (
      <div className={cn('pscreen layer', !instant && 'fade')}>
        {tabRoot ? (
          <div className="ptitle">
            <div className="col grow" style={{ minWidth: 0 }}>
              {sub ? <span className="muted b sm" style={{ textTransform: 'uppercase', letterSpacing: '.04em' }}>{sub}</span> : null}
              <h1 className="m-title">{title}</h1>
            </div>
            {right}
          </div>
        ) : (
          <>
            <div className="pbar glass">
              <button type="button" className="backbtn" onClick={back}>
                <Icon name="left" size="l" />
                {backLabel ?? t('nav.back')}
              </button>
              <span className="grow" />
              {right}
            </div>
            <div className="col" style={{ padding: '14px 20px 0', gap: 4 }}>
              {titleEl ?? <h1 className="xl">{title}</h1>}
              {sub ? <span className="muted">{sub}</span> : null}
            </div>
          </>
        )}
        <div className="pbody">
          {actions ? <div className="row wrap" style={{ gap: 8 }}>{actions}</div> : null}
          {children}
        </div>
      </div>
    )
  }

  return (
    <div className="page fade">
      <div className="page-head">
        <div className="col" style={{ gap: 6, minWidth: 0 }}>
          {titleEl ?? <h1 className="xl">{title}</h1>}
          {sub ? <span className="muted">{sub}</span> : null}
        </div>
        {actions ? <div className="row wrap" style={{ gap: 8 }}>{actions}</div> : null}
      </div>
      {children}
    </div>
  )
}

/** Sezione di una pagina: titolo (con azione a destra) e contenuto. */
export function Section({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  const phone = useLayout() === 'phone'
  return (
    <div className={cn('col', className)} style={{ gap: 10 }}>
      {title ? (
        <div className="row between" style={phone ? { padding: '0 4px' } : undefined}>
          <h2 className={phone ? 'sh' : 'lg'} style={phone ? { padding: 0 } : undefined}>
            {title}
          </h2>
          {action}
        </div>
      ) : null}
      {children}
    </div>
  )
}
