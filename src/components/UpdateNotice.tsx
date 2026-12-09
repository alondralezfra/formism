import { Button } from './ui/Button'

interface UpdateNoticeProps {
  /** `update`: a new version is waiting. `offline`: the app was saved for offline use. */
  kind: 'update' | 'offline'
  onReload: () => void
  onDismiss: () => void
}

/** A small notice along the bottom of the screen (above the phone tab bar), announced politely to screen readers. */
export function UpdateNotice({ kind, onReload, onDismiss }: UpdateNoticeProps) {
  return (
    <div className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-lg border border-border-strong bg-surface p-3 text-sm text-foreground shadow-lg lg:bottom-4">
      <p role="status" className="min-w-0 flex-1 basis-48">
        {kind === 'update' ? 'A new version of Formism is ready.' : 'Formism is ready to work offline.'}
      </p>
      {kind === 'update' ? (
        <>
          <Button variant="primary" onClick={onReload}>
            Reload
          </Button>
          <Button variant="ghost" onClick={onDismiss}>
            Later
          </Button>
        </>
      ) : (
        <Button variant="ghost" onClick={onDismiss}>
          OK
        </Button>
      )}
    </div>
  )
}
