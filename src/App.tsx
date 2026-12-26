import { lazy, Suspense } from 'react'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'

// The update notice is not needed for the first screen, so it is fetched after it (decisions/0037, 0040).
const UpdatePrompt = lazy(() => import('./components/UpdatePrompt').then((module) => ({ default: module.UpdatePrompt })))

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <div className="print:hidden">
        <Suspense fallback={null}>
          <UpdatePrompt />
        </Suspense>
      </div>
    </>
  )
}
