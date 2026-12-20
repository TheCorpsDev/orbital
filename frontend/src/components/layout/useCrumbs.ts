import { matchPath, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useOverview } from '@/api/projects'
import { usePullRequest } from '@/api/pullRequests'
import { useRun } from '@/api/runs'

/** Un passo del percorso: etichetta e, se cliccabile, la destinazione. */
export interface Crumb {
  label: string
  to?: string
}

const SETTINGS_LABEL: Record<string, string> = {
  repository: 'settings.repository',
  progetti: 'settings.projects',
  ruoli: 'settings.roles',
  insiemi: 'settings.groups',
  notifiche: 'settings.notifications',
  aspetto: 'settings.appearance',
  ai: 'settings.ai',
  agenti: 'settings.agents',
  account: 'settings.account',
}

/** Dove sta l'elenco dei progetti: sul desktop è un riquadro della Panoramica (la pagina scorre fin lì). */
export const PROJECTS_HOME = '/#progetti'

/**
 * Percorso mostrato nella barra strumenti, calcolato dall'indirizzo e dai dati già in cache
 * (progetti, pull request, esecuzioni). Ritorna anche se la pagina ha il tasto «Indietro».
 */
export function useCrumbs(): { crumbs: Crumb[]; canBack: boolean; backTo: string } {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const overview = useOverview()
  const projectName = (id: number | undefined) => overview.data?.projects.find((p) => p.id === id)?.name ?? ''

  const prId = Number(matchPath('/pull-request/:id', pathname)?.params.id ?? 0)
  const runId = Number(matchPath('/actions/:id', pathname)?.params.id ?? 0)
  const pr = usePullRequest(prId)
  const run = useRun(runId)

  const simple: Record<string, string> = {
    '/': 'nav.overview',
    '/panoramica': 'nav.overview',
    '/dependabot': 'nav.dependabot',
    '/actions': 'nav.actions',
    '/issue': 'nav.issues',
    '/board': 'nav.board',
    '/notifiche': 'nav.notifications',
    '/cerca': 'nav.searchShort',
    '/altro': 'nav.more',
    '/installa': 'nav.install',
    '/impostazioni': 'nav.settings',
  }
  if (simple[pathname]) return { crumbs: [{ label: t(simple[pathname]) }], canBack: false, backTo: '/' }

  const project = matchPath('/progetti/:id', pathname)
  if (project) {
    const id = Number(project.params.id)
    return { crumbs: [{ label: t('nav.projects'), to: PROJECTS_HOME }, { label: projectName(id) }], canBack: true, backTo: PROJECTS_HOME }
  }
  if (prId) {
    const p = pr.data?.repository
    return {
      crumbs: [
        { label: t('nav.dependabot'), to: '/dependabot' },
        { label: p?.project?.name ?? projectName(p?.project_id), to: p?.project_id ? `/progetti/${p.project_id}` : undefined },
        { label: t('nav.pullRequest', { n: pr.data?.number ?? prId }) },
      ],
      canBack: true,
      backTo: '/dependabot',
    }
  }
  if (runId) {
    const r = run.data
    return {
      crumbs: [
        { label: t('nav.actions'), to: '/actions' },
        { label: r?.repository?.project?.name ?? projectName(r?.repository?.project_id), to: r?.repository?.project_id ? `/progetti/${r.repository.project_id}` : undefined },
        { label: `${r?.workflow ?? ''} #${runId}` },
      ],
      canBack: true,
      backTo: '/actions',
    }
  }
  if (pathname === '/board/impostazioni') {
    return { crumbs: [{ label: t('nav.board'), to: '/board' }, { label: t('nav.boardSettings') }], canBack: true, backTo: '/board' }
  }
  const section = matchPath('/impostazioni/:section', pathname)?.params.section
  if (section) {
    return { crumbs: [{ label: t('nav.settings'), to: '/impostazioni' }, { label: SETTINGS_LABEL[section] ? t(SETTINGS_LABEL[section]) : '' }], canBack: false, backTo: '/' }
  }
  return { crumbs: [{ label: '' }], canBack: false, backTo: '/' }
}
