import { lazy, type ComponentType } from 'react'
import { matchPath } from 'react-router-dom'

/** Schermata scaricata solo quando serve: `View` la mostra, `preload` la prepara in anticipo. */
interface LazyPage {
  View: ComponentType
  preload: () => Promise<unknown>
}

const RELOADED_AT = 'orbital-reloaded-at'

/** Dopo un ricaricamento automatico, per quanto non se ne fa un altro. */
const RELOAD_PAUSE_MS = 30_000

/** Attesa prima di preparare le altre schermate: prima si disegna quella aperta e arrivano i suoi dati. */
const PRELOAD_DELAY_MS = 2_000

/**
 * Una schermata non si scarica quando nel frattempo è uscita una versione nuova e i file di quella aperta
 * non ci sono più: ricaricando si prende la nuova. Se è appena successo l'errore passa a chi mostra la pagina.
 */
function reloadOnce(error: unknown): Promise<never> {
  const last = Number(sessionStorage.getItem(RELOADED_AT) ?? 0)
  if (Date.now() - last < RELOAD_PAUSE_MS) throw error
  sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  window.location.reload()
  return new Promise(() => undefined)
}

function page<M>(load: () => Promise<M>, pick: (module: M) => ComponentType): LazyPage {
  return {
    View: lazy(() => load().then((module) => ({ default: pick(module) }), reloadOnce)),
    preload: () => load().catch(() => undefined),
  }
}

const login = page(() => import('@/pages/auth/LoginPage'), (m) => m.LoginPage)
const gitHubCallback = page(() => import('@/pages/auth/GitHubCallbackPage'), (m) => m.GitHubCallbackPage)
const onboarding = page(() => import('@/pages/onboarding/OnboardingPage'), (m) => m.OnboardingPage)
const overview = page(() => import('@/pages/overview/OverviewPage'), (m) => m.OverviewPage)
const settings = page(() => import('@/pages/settings/SettingsPage'), (m) => m.SettingsPage)

export const LoginPage = login.View
export const GitHubCallbackPage = gitHubCallback.View
export const OnboardingPage = onboarding.View
export const OverviewPage = overview.View

/** Schermate dentro la struttura dell'app, con il loro percorso. */
const SHELL: [path: string, page: LazyPage][] = [
  ['panoramica', overview],
  ['progetti', page(() => import('@/pages/projects/ProjectsListPage'), (m) => m.ProjectsListPage)],
  ['progetti/:id', page(() => import('@/pages/project/ProjectPage'), (m) => m.ProjectPage)],
  ['dependabot', page(() => import('@/pages/dependabot/DependabotPage'), (m) => m.DependabotPage)],
  ['pull-request/:id', page(() => import('@/pages/pullRequest/PullRequestPage'), (m) => m.PullRequestPage)],
  ['actions', page(() => import('@/pages/actions/ActionsPage'), (m) => m.ActionsPage)],
  ['actions/:id', page(() => import('@/pages/actions/RunPage'), (m) => m.RunPage)],
  ['issue', page(() => import('@/pages/issues/IssuesPage'), (m) => m.IssuesPage)],
  ['board', page(() => import('@/pages/board/BoardPage'), (m) => m.BoardPage)],
  ['board/impostazioni', page(() => import('@/pages/board/BoardSettingsPage'), (m) => m.BoardSettingsPage)],
  ['notifiche', page(() => import('@/pages/notifications/NotificationsPage'), (m) => m.NotificationsPage)],
  ['impostazioni', settings],
  ['impostazioni/:section', settings],
  ['altro', page(() => import('@/pages/more/MorePage'), (m) => m.MorePage)],
  ['installa', page(() => import('@/pages/install/InstallPage'), (m) => m.InstallPage)],
]

/** Percorsi e schermate dentro la struttura dell'app (la Home e la ricerca le aggiunge chi le usa). */
export const SHELL_PAGES = SHELL.map(([path, { View }]) => ({ path, View }))

/** Scarica subito la schermata dell'indirizzo aperto, senza aspettare che l'accesso sia verificato. */
export function preloadCurrentPage(pathname: string) {
  const found = pathname === '/' ? overview : SHELL.find(([path]) => matchPath(`/${path}`, pathname))?.[1]
  void found?.preload()
}

/** Prepara le altre schermate una alla volta, ad app ferma: aprirle resta immediato. Restituisce come annullare. */
export function preloadPages(): () => void {
  let stopped = false
  const id = window.setTimeout(async () => {
    for (const { preload } of new Set(SHELL.map(([, item]) => item))) {
      if (stopped) return
      await preload()
    }
  }, PRELOAD_DELAY_MS)
  return () => {
    stopped = true
    window.clearTimeout(id)
  }
}
