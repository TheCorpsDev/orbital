import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'

/** Numeri di pagina da mostrare: prima, ultima e quelle vicino alla corrente, con i puntini nei vuoti. */
function pageNumbers(page: number, pages: number): (number | 'gap')[] {
  const wanted = [...new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b)
  return wanted.flatMap((n, i) => (i > 0 && n - wanted[i - 1] > 1 ? (['gap', n] as const) : [n]))
}

/**
 * Piè di pagina di un elenco a pagine: intervallo mostrato («1–25 di 64»), indietro, numeri e avanti.
 * Non compare se tutto sta in una pagina.
 */
export function Pagination({ total, page, pageSize, onPage }: { total: number; page: number; pageSize: number; onPage: (page: number) => void }) {
  const { t } = useTranslation()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return null

  const current = Math.min(page, pages)
  const from = (current - 1) * pageSize + 1
  const to = Math.min(total, current * pageSize)

  return (
    <nav aria-label={t('pagination.label')} className="row between wrap" style={{ padding: '10px 4px' }}>
      <span className="muted sm">{t('pagination.range', { from, to, total })}</span>
      <span className="grow" />
      <button type="button" className="ibtn" aria-label={t('pagination.prev')} disabled={current <= 1} onClick={() => onPage(current - 1)}>
        <Icon name="left" />
      </button>
      {pageNumbers(current, pages).map((n, i) =>
        n === 'gap' ? (
          <span key={`gap${i}`} aria-hidden="true" className="muted">…</span>
        ) : (
          <button
            key={n}
            type="button"
            aria-current={n === current ? 'page' : undefined}
            aria-label={t('pagination.page', { page: n })}
            onClick={() => onPage(n)}
            className={cn('kbtn', n === current && 'kbtn-on')}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" className="ibtn" aria-label={t('pagination.next')} disabled={current >= pages} onClick={() => onPage(current + 1)}>
        <Icon name="right" />
      </button>
    </nav>
  )
}
