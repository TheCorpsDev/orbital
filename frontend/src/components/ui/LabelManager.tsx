import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { IconButton } from './Bits'
import { Icon } from './Icon'
import { Sortable } from './Sortable'

/** Riga di un elenco di etichette (ruoli e tag). */
export interface LabelRow {
  key: string | number
  title: string
  /** Tessera a sinistra (colore e icona). */
  lead: ReactNode
  badge?: ReactNode
  sub: string
  onEdit: () => void
  /** Assente = non eliminabile: compare il lucchetto con `lockHint`. */
  onDelete?: () => void
  lockHint?: string
}

/**
 * Elenco di etichette con lo stesso aspetto per Ruoli e Tag: introduzione e «Nuovo…», titoletto, righe
 * riordinabili con maniglia, modifica ed elimina (o lucchetto), nota in fondo.
 */
export function LabelManager({
  intro,
  eyebrow,
  newLabel,
  onNew,
  rows,
  onReorder,
  note,
}: {
  intro: string
  eyebrow: string
  newLabel: string
  onNew: () => void
  rows: LabelRow[]
  /** Se manca, le righe non si riordinano e la maniglia non compare. */
  onReorder?: (from: number, to: number) => void
  note?: string
}) {
  const { t } = useTranslation()
  return (
    <>
      <div className="row wrap" style={{ gap: 12, alignItems: 'flex-start' }}>
        <p className="t2 grow" style={{ lineHeight: 1.55, minWidth: 240, maxWidth: 760, margin: 0 }}>{intro}</p>
        <Button variant="primary" onClick={onNew}>
          <Icon name="plus" size="s" />
          {newLabel}
        </Button>
      </div>
      <span className="eyebrow">{eyebrow}</span>
      <Sortable
        className="card list gi"
        items={rows}
        keyOf={(r) => r.key}
        onMove={(from, to) => onReorder?.(from, to)}
        render={(r, _i, handle) => (
          <div className="item lrow" style={{ cursor: 'default' }}>
            {onReorder ? (
              <button type="button" {...handle} aria-label={t('settings.dragHandle', { name: r.title })} title={t('settings.dragHint')}>
                <Icon name="grip" />
              </button>
            ) : null}
            {r.lead}
            <div className="col grow" style={{ minWidth: 0 }}>
              <div className="row" style={{ gap: 8 }}>
                <span className="b ellipsis">{r.title}</span>
                {r.badge}
              </div>
              <span className="muted sm ellipsis">{r.sub}</span>
            </div>
            <div className="row lacts" style={{ gap: 6 }}>
              <IconButton icon="pencil" label={t('settings.editNamed', { name: r.title })} onClick={r.onEdit} />
              {r.onDelete ? (
                <IconButton icon="trash" label={t('settings.deleteGroup', { name: r.title })} onClick={r.onDelete} />
              ) : (
                <span className="ibtn q" style={{ opacity: 0.35, cursor: 'not-allowed' }} title={r.lockHint} aria-label={r.lockHint}>
                  <Icon name="lock" />
                </span>
              )}
            </div>
          </div>
        )}
      />
      {note ? <span className="muted sm">{note}</span> : null}
    </>
  )
}
