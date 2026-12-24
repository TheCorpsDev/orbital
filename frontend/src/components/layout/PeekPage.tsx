import { Suspense } from 'react'
import { useRoutes, type RouteObject } from 'react-router-dom'
import { OverviewPage, SHELL_PAGES } from '@/pages/lazyPages'
import { SearchRoute } from '@/components/search/SearchRoute'

/** Le pagine che si possono intravedere ai lati durante il gesto (stesso elenco delle rotte dell'app). */
const PAGES: RouteObject[] = [
  { index: true, element: <OverviewPage /> },
  { path: 'cerca', element: <SearchRoute /> },
  ...SHELL_PAGES.map(({ path, View }) => ({ path, element: <View /> })),
]

/** Disegna una pagina vicina senza spostare l'indirizzo: serve solo da anteprima mentre si trascina. */
export function PeekPage({ to }: { to: string }) {
  const path = to.split('?')[0].split('#')[0] || '/'
  return <Suspense fallback={null}>{useRoutes(PAGES, path)}</Suspense>
}
