import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Icon } from './Icon'
import { LookPicker } from './LookPicker'
import { Modal } from './Modal'
import type { GroupColor, LabelIconName } from '@/types/api'

/** Finestra «Aspetto di …»: colore e icona di un ruolo o di un tag, aperta dalla tessera nell'elenco. */
export function LookDialog({
  open,
  onOpenChange,
  name,
  kind,
  color: initialColor,
  icon: initialIcon,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  kind: string
  color: GroupColor
  icon: LabelIconName
  onSave: (color: GroupColor, icon: LabelIconName) => void
}) {
  const { t } = useTranslation()
  const [color, setColor] = useState(initialColor)
  const [icon, setIcon] = useState(initialIcon)
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('settings.lookTitle', { name })}
      icon="image"
      footer={
        <>
          <Button size="lg" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button size="lg" variant="primary" onClick={() => onSave(color, icon)}>{t('common.save')}</Button>
        </>
      }
    >
      <div className="row" style={{ gap: 12 }}>
        <span className={`ltile pc-${color}`} style={{ width: 48, height: 48, borderRadius: 14 }}>
          <Icon name={icon} />
        </span>
        <div className="col">
          <span className="md">{name}</span>
          <span className="muted sm">{kind}</span>
        </div>
      </div>
      <LookPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
    </Modal>
  )
}
