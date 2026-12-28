import { useEffect, useRef } from 'react'
import { PartSelect } from '../../components/PartSelect'
import { PartSwatch } from '../../components/PartSwatch'
import { IconButton } from '../../components/ui/IconButton'
import { Textarea } from '../../components/ui/Textarea'
import { cn } from '../../lib/cn'
import { MAX_NOTE_LENGTH } from '../../model/notes'
import { formatCount } from '../../model/tempo'
import type { Note } from '../../model/types'
import { useProject } from '../../store/projectStore'

/** One note beside the stage, edited in place. `now` marks the count note the playhead has reached. */
export function StageNote({ note, number, now }: { note: Note; number: number; now: boolean }) {
  const parts = useProject((s) => s.parts)
  const updateNote = useProject((s) => s.updateNote)
  const removeNote = useProject((s) => s.removeNote)
  const part = parts.find((p) => p.id === note.partId)
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    // (scrollIntoView is missing from the test environment's DOM)
    if (now) ref.current?.scrollIntoView?.({ block: 'nearest' })
  }, [now])
  return (
    <li
      ref={ref}
      aria-current={now ? 'true' : undefined}
      className={cn('grid grid-cols-1 gap-1 rounded-lg border p-2 text-sm', now ? 'border-primary bg-primary-soft' : 'border-border bg-background')}
    >
      {note.anchor.kind === 'count' && <p className="text-xs font-medium text-foreground">{formatCount(note.anchor.count)}</p>}
      <Textarea
        value={note.text}
        onChange={(e) => updateNote(note.id, { text: e.target.value })}
        aria-label={`Text of note ${number}`}
        maxLength={MAX_NOTE_LENGTH}
        rows={2}
      />
      <div className="flex items-center gap-2">
        {parts.length > 0 && (
          <>
            {part && <PartSwatch color={part.color} className="h-3 w-3" />}
            <PartSelect parts={parts} value={note.partId} onChange={(partId) => updateNote(note.id, { partId })} label={`Part of note ${number}`} className="min-w-0 grow" />
          </>
        )}
        <IconButton variant="danger-ghost" icon="close" className="ml-auto" label={`Remove note ${number}`} title="Remove note" onClick={() => removeNote(note.id)} />
      </div>
    </li>
  )
}
