// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The service worker's news, controlled by the test.
const lib = vi.hoisted(() => {
  let state = { updateReady: false, offlineReady: false }
  const listeners = new Set<() => void>()
  return {
    getUpdateState: () => state,
    subscribeToUpdates: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    set: (next: typeof state) => {
      state = next
      listeners.forEach((listener) => listener())
    },
    applyUpdate: vi.fn(),
    postponeUpdate: vi.fn(),
    dismissOfflineReady: vi.fn(),
  }
})
vi.mock('../lib/serviceWorker', () => lib)

const { UpdatePrompt } = await import('./UpdatePrompt')

beforeEach(() => {
  vi.clearAllMocks()
  lib.set({ updateReady: false, offlineReady: false })
})

describe('UpdatePrompt', () => {
  it('shows nothing when there is no news', () => {
    const { container } = render(<UpdatePrompt />)
    expect(container).toBeEmptyDOMElement()
  })

  it('appears when a new version is ready, and Reload applies it', async () => {
    render(<UpdatePrompt />)
    act(() => lib.set({ updateReady: true, offlineReady: false }))
    expect(screen.getByRole('status')).toHaveTextContent('new version')
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(lib.applyUpdate).toHaveBeenCalledTimes(1)
  })

  it('Later postpones the update', async () => {
    lib.set({ updateReady: true, offlineReady: false })
    render(<UpdatePrompt />)
    await userEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(lib.postponeUpdate).toHaveBeenCalledTimes(1)
  })

  it('tells the person once the app works offline, and OK dismisses it', async () => {
    lib.set({ updateReady: false, offlineReady: true })
    render(<UpdatePrompt />)
    expect(screen.getByRole('status')).toHaveTextContent('ready to work offline')
    await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(lib.dismissOfflineReady).toHaveBeenCalledTimes(1)
  })

  it('puts the update first when both are true', () => {
    lib.set({ updateReady: true, offlineReady: true })
    render(<UpdatePrompt />)
    expect(screen.getByRole('status')).toHaveTextContent('new version')
  })
})
