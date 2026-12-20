import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { BY, COLS_LABEL } from './catalog'

/**
 * Finestra «Aggiungi widget»: i widget nascosti, con descrizione e anteprima della misura.
 * Il sottotitolo dice se l'aggiunta vale per tutte le larghezze o solo per quella attuale (`own`).
 */
export function AddWidgetDialog({ open, onOpenChange, cols, own, hidden, onShow }: { open: boolean; onOpenChange: (open: boolean) => void; cols: number; own: boolean; hidden: string[]; onShow: (id: string) => void }) {
  const { t } = useTranslation()
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t('dashboard.addWidget')} icon="grid" sub={own ? t('dashboard.layoutFor', { device: t(`dashboard.device.${COLS_LABEL[cols] ?? 'desktop'}`), cols }) : t('dashboard.layoutAll')}>
      {hidden.length ? (
        <div className="g-auto" style={{ '--min': '220px', '--gap': '10px' } as CSSProperties}>
          {hidden.map((id) => {
            const d = BY[id]
            const def = d.def[8]
            return (
              <button
                key={id}
                type="button"
                className="card col pop"
                style={{ padding: 14, gap: 10, font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
                onClick={() => {
                  onOpenChange(false)
                  onShow(id)
                }}
              >
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge b-acc" style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', borderRadius: 10 }}>
                    <Icon name={d.icon} />
                  </span>
                  <span className="b grow">{t(`dashboard.widgets.${id}.title`)}</span>
                  <Icon name="plus" className="acc" />
                </div>
                <span className="muted sm" style={{ lineHeight: 1.45 }}>{t(`dashboard.widgets.${id}.desc`)}</span>
                <div className="wmini" style={{ '--mw': Math.min(def ? def[0] : 4, cols), '--mh': def ? def[1] : 3 } as CSSProperties} />
              </button>
            )
          })}
        </div>
      ) : (
        <div className="col" style={{ alignItems: 'center', padding: 30, gap: 8, textAlign: 'center' }}>
          <Icon name="checkc" size="xl" className="c-ok" />
          <span className="b">{t('dashboard.allWidgetsIn')}</span>
          <span className="muted sm">{t('dashboard.allWidgetsInHint')}</span>
        </div>
      )}
    </Modal>
  )
}
