import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { ErrorScreen } from './features/projects/ErrorScreen'
import { LoadingScreen } from './features/projects/LoadingScreen'
import { NotFound } from './features/projects/NotFound'
import { ProjectsHome } from './features/projects/ProjectsHome'

// Each project tab is its own chunk, fetched when the tab is first opened, so the projects home
// does not download the stage drawing code (Konva) or the song analysis (decisions/0037).
// `page` picks the named screen out of a loaded module for the router's `lazy`.
const page = async <Name extends string>(load: Promise<Record<Name, ComponentType>>, name: Name) => ({ Component: (await load)[name] })

// URL map:   /                          projects home
//            /privacy                   what is stored and what is sent
//            /projects/:id/overview     the project's summary and problems
//            /projects/:id/stage        the stage editor
//            /projects/:id/cast         parts, sections and the assignment grid
//            /projects/:id/song         the song, tempo and timeline
//            /projects/:id/resources    links to videos and documents
//            /projects/:id/print        the formations as pages, to print or save as a PDF
// Future project tabs become more children below
// (and an entry in `tabs` in ProjectWorkspace).
export const router = createBrowserRouter([
  // A screen that crashes shows the error screen (with a way to download the open project), not a blank page.
  { path: '/', element: <ProjectsHome />, errorElement: <ErrorScreen /> },
  { path: '/privacy', lazy: () => page(import('./features/projects/PrivacyPage'), 'PrivacyPage'), errorElement: <ErrorScreen /> },
  {
    path: '/projects/:projectId',
    // The header and tabs are fetched when a project opens, not with the projects home (decisions/0037).
    lazy: () => page(import('./features/projects/ProjectWorkspace'), 'ProjectWorkspace'),
    // Shown while a deep link's first tab is fetched (the tabs are loaded on demand).
    HydrateFallback: LoadingScreen,
    errorElement: <ErrorScreen />,
    children: [
      { index: true, element: <Navigate to="stage" replace /> },
      { path: 'overview', lazy: () => page(import('./features/overview/OverviewPage'), 'OverviewPage') },
      { path: 'stage', lazy: () => page(import('./features/stage/StagePage'), 'StagePage') },
      { path: 'cast', lazy: () => page(import('./features/cast/CastPage'), 'CastPage') },
      { path: 'song', lazy: () => page(import('./features/song/SongPage'), 'SongPage') },
      { path: 'resources', lazy: () => page(import('./features/resources/ResourcesPage'), 'ResourcesPage') },
      { path: 'print', lazy: () => page(import('./features/print/PrintPage'), 'PrintPage') },
    ],
  },
  { path: '*', element: <NotFound /> },
])
