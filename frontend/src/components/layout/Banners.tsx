import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { registerSW } from 'virtual:pwa-register'
import { Button } from '@/components/ui/Button'
import { Banner } from '@/components/ui/States'

/** Avvisi della pagina Stati: offline e nuova versione disponibile; `floating` sul telefono, sopra la barra in basso. */
export function Banners({ floating = false }: { floating?: boolean }) {
  const { t, i18n } = useTranslation()
  const [offlineSince, setOfflineSince] = useState<Date | null>(() => (navigator.onLine ? null : new Date()))
  const [update, setUpdate] = useState<((reload?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    const off = () => setOfflineSince(new Date())
    const on = () => setOfflineSince(null)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    if (import.meta.env.PROD) {
      const updateSW = registerSW({ onNeedRefresh: () => setUpdate(() => updateSW) })
    }
    return () => {
      window.removeEventListener('offline', off)
      window.removeEventListener('online', on)
    }
  }, [])

  if (!offlineSince && !update) return null

  return (
    <div className="col" style={{ gap: 8, marginBottom: floating ? 0 : 14 }}>
      {offlineSince && (
        <Banner tone="warn">
          {t('pwa.offline', { time: new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(offlineSince) })}
        </Banner>
      )}
      {update && (
        <Banner tone="info" action={<Button variant="primary" size="xs" onClick={() => void update(true)}>{t('pwa.updateBtn')}</Button>}>
          {t('pwa.update')}
        </Banner>
      )}
    </div>
  )
}
