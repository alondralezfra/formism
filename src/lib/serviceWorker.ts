// Registers the service worker (decisions/0040) and tells the screen when there is something to say:
// a new version is waiting, or the app has been saved for offline use. A new version never replaces
// the running one by itself; the person is asked, and `applyUpdate` is the answer.

export interface UpdateState {
  /** A newer version is downloaded and waiting for the go-ahead. */
  updateReady: boolean
  /** The app was saved for offline use for the first time. */
  offlineReady: boolean
}

let state: UpdateState = { updateReady: false, offlineReady: false }
const listeners = new Set<() => void>()
let registration: ServiceWorkerRegistration | null = null
let applying = false

const set = (changes: Partial<UpdateState>) => {
  state = { ...state, ...changes }
  listeners.forEach((listener) => listener())
}

/** For `useSyncExternalStore`. */
export const getUpdateState = () => state
export const subscribeToUpdates = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Hides the "new version" notice until the next visit (the new version stays waiting). */
export const postponeUpdate = () => set({ updateReady: false })
/** Hides the "ready offline" notice. */
export const dismissOfflineReady = () => set({ offlineReady: false })

/** Switches to the waiting version; the page reloads itself when the switch happens. */
export function applyUpdate() {
  applying = true
  registration?.waiting?.postMessage('SKIP_WAITING')
}

interface Options {
  container?: ServiceWorkerContainer | undefined
  reload?: () => void
  /** How often to look for a new version while the page stays open. */
  checkEveryMs?: number
}

/** Registers `/sw.js`. Does nothing where service workers are unavailable; never throws. */
export async function registerServiceWorker({
  container = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker,
  reload = () => window.location.reload(),
  checkEveryMs = 60 * 60 * 1000,
}: Options = {}) {
  if (!container) return
  const hadController = Boolean(container.controller)
  try {
    registration = await container.register('/sw.js', { scope: '/' })
  } catch (error) {
    console.warn('The app could not be saved for offline use', error) // a warning: the app itself works fine
    return
  }
  // Some browsers and test tools (Playwright's `serviceWorkers: 'block'`) answer with nothing instead of a registration.
  if (!registration) return
  const current = registration

  const watch = (worker: ServiceWorker | null) => {
    worker?.addEventListener('statechange', () => {
      if (worker.state !== 'installed') return
      // Installed while another version runs: an update. Installed with none running: the first time.
      if (container.controller) set({ updateReady: true })
      else set({ offlineReady: true })
    })
  }
  watch(current.installing)
  current.addEventListener('updatefound', () => watch(current.installing))
  if (current.waiting && container.controller) set({ updateReady: true })

  // The new version took over: load its code. (Not on the very first install, when nothing was running.)
  container.addEventListener('controllerchange', () => {
    if (applying || hadController) reload()
  })

  const check = () => void current.update().catch(() => {}) // offline or the server is busy: try again later
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
  setInterval(check, checkEveryMs)
}
