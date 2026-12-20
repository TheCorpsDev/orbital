import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'

interface PlaceholderPageProps {
  /** Titolo della schermata, come nel design. */
  title: string
}

/**
 * Schermata provvisoria: usa lo stato vuoto del design finché la fase che la
 * implementa non è completata.
 */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  const { t } = useTranslation()

  return (
    <div className="mx-auto flex max-w-[1800px] flex-col gap-6 px-4 pt-8 sm:px-6">
      <h1 className="m-0 text-[32px] font-extrabold tracking-[-0.02em]">{title}</h1>
      <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-strong bg-surface px-4 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-text">
          <Icon name="inCorso" size={22} />
        </span>
        <strong className="text-base">{t('placeholder.title')}</strong>
        <span className="max-w-md text-[13px] text-muted">{t('placeholder.body')}</span>
      </div>
    </div>
  )
}
