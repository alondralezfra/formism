import { useSyncExternalStore } from 'react'
import { applyUpdate, dismissOfflineReady, getUpdateState, postponeUpdate, subscribeToUpdates } from '../lib/serviceWorker'
import { UpdateNotice } from './UpdateNotice'

/** Shows the service worker's news: a new version to reload into, or that the app now works offline. */
export function UpdatePrompt() {
  const { updateReady, offlineReady } = useSyncExternalStore(subscribeToUpdates, getUpdateState)
  if (updateReady) return <UpdateNotice kind="update" onReload={applyUpdate} onDismiss={postponeUpdate} />
  if (offlineReady) return <UpdateNotice kind="offline" onReload={applyUpdate} onDismiss={dismissOfflineReady} />
  return null
}
