import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Screen } from '@/components/layout/Screen'
import { useLayout } from '@/hooks/useLayout'
import { useSearchDialog } from '@/stores/search'
import { SearchPanel } from './SearchDialog'

/** /cerca: sul telefono è la scheda «Cerca»; su desktop e tablet apre la finestra ⌘K sopra la Panoramica. */
export function SearchRoute() {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const setOpen = useSearchDialog((s) => s.setOpen)
  useEffect(() => {
    if (!phone) setOpen(true)
  }, [phone, setOpen])
  if (!phone) return <Navigate to="/" replace />
  return (
    <Screen tabRoot title={t('nav.searchShort')}>
      <div className="card" style={{ borderRadius: 20, display: 'flex', flexDirection: 'column', minHeight: 540 }}>
        <SearchPanel inDialog={false} />
      </div>
    </Screen>
  )
}
