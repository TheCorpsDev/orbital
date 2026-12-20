import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { AuthFrame } from '@/components/auth/AuthFrame'
import { GuestOnly, RequireAuth } from '@/components/auth/Guards'
import { LoginPage } from '@/pages/auth/LoginPage'
import { GitHubCallbackPage } from '@/pages/auth/GitHubCallbackPage'
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage'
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
import { InstallPage } from '@/pages/install/InstallPage'
import { SearchRoute } from '@/components/search/SearchRoute'
import { StartPage } from '@/components/layout/StartPage'

/** Rotte dell'app: ogni schermata del canvas ha la sua rotta. */
export default function App() {
  return (
    <Routes>
      <Route element={<AuthFrame />}>
        <Route element={<GuestOnly />}>
          <Route path="accesso" element={<LoginPage />} />
        </Route>
        <Route path="accesso/github" element={<GitHubCallbackPage />} />

        <Route element={<RequireAuth allowOnboarding />}>
          <Route path="primo-avvio" element={<OnboardingPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<StartPage><OverviewPage /></StartPage>} />
          <Route path="panoramica" element={<OverviewPage />} />
          <Route path="progetti" element={<ProjectsListPage />} />
          <Route path="progetti/:id" element={<ProjectPage />} />
          <Route path="dependabot" element={<DependabotPage />} />
          <Route path="pull-request/:id" element={<PullRequestPage />} />
          <Route path="actions" element={<ActionsPage />} />
          <Route path="actions/:id" element={<RunPage />} />
          <Route path="issue" element={<IssuesPage />} />
          <Route path="board" element={<BoardPage />} />
          <Route path="board/impostazioni" element={<BoardSettingsPage />} />
          <Route path="notifiche" element={<NotificationsPage />} />
          <Route path="cerca" element={<SearchRoute />} />
          <Route path="impostazioni" element={<SettingsPage />} />
          <Route path="impostazioni/:section" element={<SettingsPage />} />
          <Route path="altro" element={<MorePage />} />
          <Route path="installa" element={<InstallPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
