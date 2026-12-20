import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, type ButtonProps } from './Button'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  body?: ReactNode
  confirmLabel: string
  confirmVariant?: ButtonProps['variant']
  pending?: boolean
  onConfirm: () => void
  children?: ReactNode
}

/** Finestra di conferma (es. "Mergiare 3 pull request?"). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  confirmVariant = 'primary',
  pending,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const { t } = useTranslation()
  const danger = confirmVariant === 'danger' || confirmVariant === 'dangerSoft'
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      icon={danger ? 'alert' : undefined}
      footer={
        <>
          <Button size="lg" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button size="lg" variant={confirmVariant} onClick={onConfirm} disabled={pending}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body ? <p className="t2" style={{ lineHeight: 1.55, margin: 0 }}>{body}</p> : null}
      {children}
    </Modal>
  )
}
