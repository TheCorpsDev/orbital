import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { AuthFrame } from '@/components/auth/AuthFrame'
import { GuestOnly, RequireAuth } from '@/components/auth/Guards'
import { SearchRoute } from '@/components/search/SearchRoute'
import { StartPage } from '@/components/layout/StartPage'
import { GitHubCallbackPage, LoginPage, OnboardingPage, OverviewPage, SHELL_PAGES, preloadCurrentPage } from '@/pages/lazyPages'

preloadCurrentPage(window.location.pathname)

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
          <Route path="cerca" element={<SearchRoute />} />
          {SHELL_PAGES.map(({ path, View }) => (
            <Route key={path} path={path} element={<View />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
