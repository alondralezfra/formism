import { beforeEach, describe, expect, it, vi } from 'vitest'

// A stand-in for the browser's service worker machinery, so the test controls every step.
type Listener = () => void
class FakeWorker {
  state = 'installing'
  private listeners: Listener[] = []
  postMessage = vi.fn<(message: unknown) => void>()
  addEventListener(_type: string, listener: Listener) {
    this.listeners.push(listener)
  }
  become(state: string) {
    this.state = state
    this.listeners.forEach((listener) => listener())
  }
}
class FakeRegistration {
  installing: FakeWorker | null = null
  waiting: FakeWorker | null = null
  update = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  private found: Listener[] = []
  addEventListener(_type: string, listener: Listener) {
    this.found.push(listener)
  }
  foundUpdate(worker: FakeWorker) {
    this.installing = worker
    this.found.forEach((listener) => listener())
  }
}
class FakeContainer {
  controller: object | null
  registration = new FakeRegistration()
  register = vi.fn(async (_url: string, _options: object) => this.registration as unknown as ServiceWorkerRegistration)
  private changed: Listener[] = []
  constructor(controlled: boolean) {
    this.controller = controlled ? {} : null
  }
  addEventListener(_type: string, listener: Listener) {
    this.changed.push(listener)
  }
  takeOver() {
    this.controller = {}
    this.changed.forEach((listener) => listener())
  }
}

const fresh = async () => {
  vi.resetModules()
  return import('./serviceWorker')
}
const start = async (container: FakeContainer, options: { checkEveryMs?: number } = {}) => {
  const lib = await fresh()
  const reload = vi.fn()
  await lib.registerServiceWorker({ container: container as unknown as ServiceWorkerContainer, reload, ...options })
  return { ...lib, reload }
}

beforeEach(() => {
  vi.useRealTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('registerServiceWorker', () => {
  it('registers /sw.js for the whole site', async () => {
    const container = new FakeContainer(false)
    await start(container)
    expect(container.register).toHaveBeenCalledWith('/sw.js', { scope: '/' })
  })

  it('does nothing where service workers do not exist', async () => {
    const { registerServiceWorker, getUpdateState } = await fresh()
    await expect(registerServiceWorker({ container: undefined })).resolves.toBeUndefined()
    expect(getUpdateState()).toEqual({ updateReady: false, offlineReady: false })
  })

  it('never throws if registering fails (a private window, a blocked worker); the app still works', async () => {
    const container = new FakeContainer(false)
    container.register.mockRejectedValueOnce(new Error('denied'))
    const { getUpdateState } = await start(container)
    expect(getUpdateState().offlineReady).toBe(false)
    expect(console.warn).toHaveBeenCalled()
  })

  it('does nothing, without an error, when the browser hands back no registration (workers blocked)', async () => {
    const container = new FakeContainer(false)
    container.register.mockResolvedValueOnce(undefined as unknown as ServiceWorkerRegistration)
    const { getUpdateState } = await start(container)
    expect(getUpdateState()).toEqual({ updateReady: false, offlineReady: false })
  })

  it('says the app is ready offline when the first install finishes, with nothing running before', async () => {
    const container = new FakeContainer(false)
    const worker = new FakeWorker()
    container.registration.installing = worker
    const { getUpdateState } = await start(container)
    expect(getUpdateState().offlineReady).toBe(false) // still installing
    worker.become('installed')
    expect(getUpdateState()).toEqual({ updateReady: false, offlineReady: true })
  })

  it('says an update is ready when a new version finishes installing while one is running', async () => {
    const container = new FakeContainer(true)
    const { getUpdateState } = await start(container)
    const worker = new FakeWorker()
    container.registration.foundUpdate(worker)
    worker.become('installing')
    expect(getUpdateState().updateReady).toBe(false)
    worker.become('installed')
    expect(getUpdateState()).toEqual({ updateReady: true, offlineReady: false })
  })

  it('says an update is ready at once if one was already waiting when the page opened', async () => {
    const container = new FakeContainer(true)
    container.registration.waiting = new FakeWorker()
    const { getUpdateState } = await start(container)
    expect(getUpdateState().updateReady).toBe(true)
  })

  it('does not call a waiting worker an update when nothing is running yet', async () => {
    const container = new FakeContainer(false)
    container.registration.waiting = new FakeWorker()
    const { getUpdateState } = await start(container)
    expect(getUpdateState().updateReady).toBe(false)
  })

  it('applyUpdate asks the waiting version to take over, and the page reloads when it has', async () => {
    const container = new FakeContainer(false)
    const waiting = new FakeWorker()
    container.registration.waiting = waiting
    const { applyUpdate, reload } = await start(container)
    applyUpdate()
    expect(waiting.postMessage).toHaveBeenCalledWith('SKIP_WAITING')
    expect(reload).not.toHaveBeenCalled() // not until it has taken over
    container.takeOver()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reloads when another tab applied an update and this page was already under the old version', async () => {
    const container = new FakeContainer(true)
    const { reload } = await start(container)
    container.takeOver()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload at the very first install, when the new worker merely claims a page nothing controlled', async () => {
    const container = new FakeContainer(false)
    const { reload } = await start(container)
    container.takeOver()
    expect(reload).not.toHaveBeenCalled()
  })

  it('applyUpdate with nothing waiting does no harm', async () => {
    const { applyUpdate } = await start(new FakeContainer(true))
    expect(() => applyUpdate()).not.toThrow()
  })

  it('looks for a new version now and then, and shrugs off a failed check', async () => {
    vi.useFakeTimers()
    const container = new FakeContainer(true)
    container.registration.update.mockRejectedValue(new Error('offline'))
    await start(container, { checkEveryMs: 1000 })
    await vi.advanceTimersByTimeAsync(3500)
    expect(container.registration.update).toHaveBeenCalledTimes(3)
  })
})

describe('the notices', () => {
  it('can be hidden: "Later" for an update, "OK" for the offline message, and listeners hear about it', async () => {
    const container = new FakeContainer(true)
    container.registration.waiting = new FakeWorker()
    const { getUpdateState, subscribeToUpdates, postponeUpdate, dismissOfflineReady } = await start(container)
    const heard = vi.fn()
    const stop = subscribeToUpdates(heard)
    postponeUpdate()
    expect(getUpdateState().updateReady).toBe(false)
    dismissOfflineReady()
    expect(heard).toHaveBeenCalledTimes(2)
    stop()
    postponeUpdate()
    expect(heard).toHaveBeenCalledTimes(2)
  })
})
