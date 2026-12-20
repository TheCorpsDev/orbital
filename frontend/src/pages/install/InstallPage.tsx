import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Screen } from '@/components/layout/Screen'
import { OrbitalTile } from '@/components/brand/OrbitalMark'
import { Badge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Installa l'app: pulsante di installazione e istruzioni per iPhone, iPad e Android. */
export function InstallPage() {
  const { t } = useTranslation()
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const installed = window.matchMedia('(display-mode: standalone)').matches

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const step = (n: number, text: string) => (
    <div key={n} className="row" style={{ gap: 10 }}>
      <span className="badge b-acc" style={{ width: 24, height: 24, padding: 0, justifyContent: 'center' }}>{n}</span>
      <span className="t2">{text}</span>
    </div>
  )

  return (
    <Screen title={t('install.title')} sub={t('install.body')} backTo="/altro" backLabel={t('nav.more')}>
      <div className="card pad-l row wrap" style={{ gap: 18, alignItems: 'center' }}>
        <OrbitalTile size={64} radius={18} />
        <div className="col grow" style={{ minWidth: 200 }}>
          <span className="md" style={{ fontSize: 18 }}>{t('app.name')}</span>
          <span className="muted sm">{window.location.host}</span>
        </div>
        {installed ? (
          <Badge tone="b-ok" icon="checkc">{t('install.installed')}</Badge>
        ) : prompt ? (
          <Button variant="primary" size="lg" onClick={() => void prompt.prompt()}>
            <Icon name="download" size="s" />
            {t('install.button')}
          </Button>
        ) : null}
      </div>
      <div className="g-auto" style={{ '--min': '260px', '--gap': '16px' } as React.CSSProperties}>
        <div className="card pad-l col" style={{ gap: 10 }}>
          <h3 className="md">{t('install.iosTitle')}</h3>
          {[t('install.ios1'), t('install.ios2'), t('install.ios3')].map((s, i) => step(i + 1, s))}
        </div>
        <div className="card pad-l col" style={{ gap: 10 }}>
          <h3 className="md">{t('install.androidTitle')}</h3>
          {step(1, t('install.android1'))}
        </div>
        <div className="card pad-l col" style={{ gap: 10 }}>
          <h3 className="md">{t('install.benefits')}</h3>
          {[t('install.b1'), t('install.b2'), t('install.b3')].map((b) => (
            <div key={b} className="row" style={{ gap: 10 }}>
              <Icon name="check" size="s" className="c-ok" />
              <span className="t2">{b}</span>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  )
}
