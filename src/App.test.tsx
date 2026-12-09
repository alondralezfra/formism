// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

// The router is not the point here: stand in for it, and have the service worker say an update is waiting.
vi.mock('./router', () => ({ router: {} }))
vi.mock('react-router/dom', () => ({ RouterProvider: () => <p>the app</p> }))
const waiting = vi.hoisted(() => ({ updateReady: true, offlineReady: false }))
vi.mock('./lib/serviceWorker', () => ({
  getUpdateState: () => waiting,
  subscribeToUpdates: () => () => undefined,
  applyUpdate: vi.fn(),
  postponeUpdate: vi.fn(),
  dismissOfflineReady: vi.fn(),
}))

describe('App', () => {
  it('shows the app straight away and the update notice once its code has loaded on demand', async () => {
    const { default: App } = await import('./App')
    render(<App />)
    expect(screen.getByText('the app')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })
})
