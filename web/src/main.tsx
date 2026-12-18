import { StrictMode, Suspense, lazy, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from './components/Layout'
import './index.css'
import './lib/analytics'
import { AtlasProvider, useAtlasState } from './lib/data'
import { CompanyPage } from './pages/Company'
import { Plan } from './pages/Plan'
import { Home } from './pages/Home'
import { ImportantPage } from './pages/Important'
import { LoadError, Skeleton } from './pages/Misc'
import { PrivacyPage, TermsPage } from './pages/Legal'
import { NotFound } from './pages/NotFound'
import { QuestionsPage } from './pages/Questions'
import { TopicPage, TopicsPage } from './pages/Topics'
import { WorkspacePage } from './pages/Workspace'

const Mock = lazy(() => import('./pages/Mock'))

function AtlasGate({ children }: { children: ReactNode }) {
  const s = useAtlasState()
  if (s.status === 'loading') return <Skeleton />
  if (s.status === 'error') return <LoadError message={s.message} />
  return children
}

const gate = (el: ReactNode) => <AtlasGate>{el}</AtlasGate>

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: gate(<Home />) },
      { path: '/company/:slug', element: gate(<CompanyPage />) },
      { path: '/plan', element: gate(<Plan />) },
      { path: '/mock', element: gate(<Suspense fallback={<Skeleton />}><Mock /></Suspense>) },
      { path: '/important', element: gate(<ImportantPage />) },
      { path: '/questions', element: gate(<QuestionsPage />) },
      { path: '/topics', element: gate(<TopicsPage />) },
      { path: '/topics/:topic', element: gate(<TopicPage />) },
      { path: '/q/:id', element: gate(<WorkspacePage />) },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/terms', element: <TermsPage /> },
      { path: '/saved', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AtlasProvider>
      <RouterProvider router={router} />
    </AtlasProvider>
  </StrictMode>,
)
