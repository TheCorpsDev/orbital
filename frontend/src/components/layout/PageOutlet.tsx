import { Component, Suspense, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'

/** Mostra `fallback` se la schermata non si carica; cambiando indirizzo riprova. */
class PageBoundary extends Component<{ pathname: string; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previous: { pathname: string }) {
    // Una sola volta e solo dopo un errore: `failed` torna falso e la condizione non vale più.
    // oxlint-disable-next-line react/no-did-update-set-state
    if (this.state.failed && previous.pathname !== this.props.pathname) this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Punto in cui compare la schermata aperta: la struttura attorno resta ferma mentre la schermata si scarica. */
export function PageOutlet() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  return (
    <PageBoundary
      pathname={pathname}
      fallback={<EmptyState icon="alert" title={t('common.genericError')} action={<Button onClick={() => window.location.reload()}>{t('common.retry')}</Button>} />}
    >
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </PageBoundary>
  )
}
