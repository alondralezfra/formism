import { RouterProvider } from 'react-router/dom'
import { UpdatePrompt } from './components/UpdatePrompt'
import { router } from './router'

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <UpdatePrompt />
    </>
  )
}
