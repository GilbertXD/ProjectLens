import { lazy, Suspense } from 'react'
import { Link, Navigate, NavLink, Outlet, useParams } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { ConsoleLayout } from '@/App'
import { PageHeading } from '@/components/shared/SectionRule'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ApiContent } from '@/api/ApiFeedback'
import { useProjectQuery } from '@/api/queries'
import { useI18n } from '@/i18n/I18nProvider'
import { JobsPage } from '@/pages/global/JobsPage'
import { ProjectsPage } from '@/pages/global/ProjectsPage'
import { SettingsPage } from '@/pages/global/SettingsPage'
import { DocumentsPage } from '@/pages/project/DocumentsPage'
import { OverviewPage } from '@/pages/project/OverviewPage'
import { RepositoriesPage } from '@/pages/project/RepositoriesPage'
import { RepositoryDetailPage } from '@/pages/project/RepositoryDetailPage'
import { SearchPage } from '@/pages/project/SearchPage'

const ActivityPage = lazy(() => import('@/pages/project/ActivityPage').then(({ ActivityPage }) => ({ default: ActivityPage })))
const DocumentDetailPage = lazy(() => import('@/pages/project/DocumentDetailPage')
  .then(({ DocumentDetailPage }) => ({ default: DocumentDetailPage })))

const workspaceSections = [
  { path: 'overview', key: 'overview' as const, element: <OverviewPage /> },
  { path: 'repositories', key: 'repositories' as const, element: <RepositoriesPage /> },
  { path: 'search', key: 'search' as const, element: <SearchPage /> },
  { path: 'documents', key: 'documents' as const, element: <DocumentsPage /> },
  { path: 'activity', key: 'activity' as const, element: <ActivityPage /> },
]

function ProjectLayout() {
  const { projectId } = useParams()
  const { messages } = useI18n()
  const query = useProjectQuery(projectId ?? '')
  const project = query.data

  if (!project || query.error) return <main id="main-content" tabIndex={-1} className="home-container global-page">
    <ApiContent query={query} loading={messages.router.loadingProject}>{null}</ApiContent>
    <Link className="text-link" to="/">{messages.router.returnToProjects}</Link>
  </main>

  return (
    <div className="workspace">
      <aside className="workspace-rail">
        <Link className="workspace-rail__back" to="/">{messages.router.allProjects}</Link>
        <div className="workspace-rail__project">
          <strong>{project.name}</strong><code>{project.slug}</code>
          <StatusBadge status={project.status} />
        </div>
        <nav className="workspace-nav" aria-label={messages.router.projectNavigation}>
          {workspaceSections.map(({ path, key }) => <NavLink key={path} to={path}>{messages.router.sections[key]}</NavLink>)}
        </nav>
      </aside>
      <main id="main-content" tabIndex={-1} className="workspace-main" key={project.id}>
        <Suspense fallback={<p className="rule-message" role="status">{messages.router.loadingWorkspace}</p>}>
          <Outlet context={project} />
        </Suspense>
      </main>
    </div>
  )
}

function MissingPage() {
  const { messages } = useI18n()
  return (
    <main id="main-content" tabIndex={-1} className="home-container global-page">
      <PageHeading title={messages.router.pageNotFound} description={messages.router.pageNotFoundDesc} />
      <Link className="text-link" to="/">{messages.router.returnToProjects}</Link>
    </main>
  )
}

function MissingWorkspacePage() {
  const { messages } = useI18n()
  return <PageHeading title={messages.router.workspaceNotFound} description={messages.router.workspaceNotFoundDesc} />
}

export const routes: RouteObject[] = [
  {
    element: <ConsoleLayout />,
    children: [
      { index: true, element: <ProjectsPage /> },
      { path: 'jobs', element: <JobsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      {
        path: 'projects/:projectId',
        element: <ProjectLayout />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          ...workspaceSections.map(({ path, element }) => ({ path, element })),
          { path: 'repositories/:repoId/*', element: <RepositoryDetailPage /> },
          { path: 'documents/:docId', element: <DocumentDetailPage /> },
          { path: '*', element: <MissingWorkspacePage /> },
        ],
      },
      { path: '*', element: <MissingPage /> },
    ],
  },
]
