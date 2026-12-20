import type { ReactNode } from 'react'
import { Modal } from './Modal'

/** Finestra che contiene un modulo (nuovo progetto, nuovo insieme, modifica insieme). */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Titolo letto dagli screen reader (il modulo mostra il suo). */
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} sub={description} wide={620} hideTitle noPad>
      <div style={{ padding: '4px 24px 22px' }}>{children}</div>
    </Modal>
  )
}
