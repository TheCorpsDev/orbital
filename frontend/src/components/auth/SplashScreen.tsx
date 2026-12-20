import { useTranslation } from 'react-i18next'
import { OrbitalMark } from '@/components/brand/OrbitalMark'
import { AppRoot } from '@/components/layout/AppRoot'

/** Schermata di attesa mentre si carica l'utente corrente: marchio con alone e nome. */
export function SplashScreen({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <AppRoot>
      <div className="layer" role="status" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="col pop" style={{ alignItems: 'center', gap: 16 }}>
          <span className="halo" style={{ width: 84, height: 84, borderRadius: 24, background: '#2346D6', display: 'grid', placeItems: 'center', boxShadow: '0 20px 44px -16px #2346D6' }}>
            <OrbitalMark size={66} />
          </span>
          <span className="md" style={{ fontSize: 20, letterSpacing: '-.02em' }}>{t('app.name')}</span>
          <span className="muted sm">{label ?? t('common.loading')}</span>
        </div>
      </div>
    </AppRoot>
  )
}
