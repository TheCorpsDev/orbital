import { useTranslation } from 'react-i18next'

const KNOWN_EVENTS = ['push', 'pull_request', 'schedule', 'workflow_dispatch']

/** Nome breve dell'evento che ha avviato un'esecuzione (push, pull request, pianificato…). */
export function useEventLabel() {
  const { t } = useTranslation()
  return (event: string) => t(`actions.ev_${KNOWN_EVENTS.includes(event) ? event : 'other'}`)
}
