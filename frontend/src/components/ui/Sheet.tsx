import type { ReactNode } from 'react'
import { Modal } from './Modal'

/** Pannello che sale dal basso sul telefono e si apre al centro su desktop (Filtri, Task). */
export function Sheet({
  open,
  onOpenChange,
  title,
  action,
  footer,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} footer={footer}>
      {action ? <div className="row" style={{ justifyContent: 'flex-end' }}>{action}</div> : null}
      {children}
    </Modal>
  )
}
