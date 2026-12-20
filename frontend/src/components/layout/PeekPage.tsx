import { useRoutes, type RouteObject } from 'react-router-dom'
import { OverviewPage } from '@/pages/overview/OverviewPage'
import { ProjectsListPage } from '@/pages/projects/ProjectsListPage'
import { ProjectPage } from '@/pages/project/ProjectPage'
import { DependabotPage } from '@/pages/dependabot/DependabotPage'
import { PullRequestPage } from '@/pages/pullRequest/PullRequestPage'
import { ActionsPage } from '@/pages/actions/ActionsPage'
import { RunPage } from '@/pages/actions/RunPage'
import { IssuesPage } from '@/pages/issues/IssuesPage'
import { BoardPage } from '@/pages/board/BoardPage'
import { BoardSettingsPage } from '@/pages/board/BoardSettingsPage'
import { NotificationsPage } from '@/pages/notifications/NotificationsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { MorePage } from '@/pages/more/MorePage'
import { SearchRoute } from '@/components/search/SearchRoute'

/** Le pagine che si possono intravedere ai lati durante il gesto (stesso elenco delle rotte dell'app). */
const PAGES: RouteObject[] = [
  { index: true, element: <OverviewPage /> },
  { path: 'panoramica', element: <OverviewPage /> },
  { path: 'progetti', element: <ProjectsListPage /> },
  { path: 'progetti/:id', element: <ProjectPage /> },
  { path: 'dependabot', element: <DependabotPage /> },
  { path: 'pull-request/:id', element: <PullRequestPage /> },
  { path: 'actions', element: <ActionsPage /> },
  { path: 'actions/:id', element: <RunPage /> },
  { path: 'issue', element: <IssuesPage /> },
  { path: 'board', element: <BoardPage /> },
  { path: 'board/impostazioni', element: <BoardSettingsPage /> },
  { path: 'notifiche', element: <NotificationsPage /> },
  { path: 'cerca', element: <SearchRoute /> },
  { path: 'impostazioni', element: <SettingsPage /> },
  { path: 'impostazioni/:section', element: <SettingsPage /> },
  { path: 'altro', element: <MorePage /> },
]

/** Disegna una pagina vicina senza spostare l'indirizzo: serve solo da anteprima mentre si trascina. */
export function PeekPage({ to }: { to: string }) {
  const path = to.split('?')[0].split('#')[0] || '/'
  return useRoutes(PAGES, path)
}
