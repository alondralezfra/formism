import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Textarea } from '../../components/ui/Textarea'
import { MAX_NOTE_LENGTH } from '../../model/notes'
import { useCurrentFormation, useProject } from '../../store/projectStore'
import { useTransport } from '../../store/transport'
import { useUi } from '../../store/uiStore'

/** Write a note for the formation on stage (not while the song plays). It appears on the Resources tab too. */
export function NewStageNote() {
  const formation = useCurrentFormation()
  const addNote = useProject((s) => s.addNote)
  const text = useUi((s) => s.noteDrafts[formation.id] ?? '')
  const setDraft = useUi((s) => s.setNoteDraft)
  const playing = useTransport((s) => s.playing)
  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (addNote({ text, anchor: { kind: 'formation', formationId: formation.id } }) !== null) setDraft(formation.id, '')
  }

  // The formation on stage keeps changing while the song plays. Half-written notes wait in their drafts.
  if (playing) return <p className="text-sm text-muted-foreground">Pause to add a note.</p>

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-2" noValidate>
      <Textarea
        value={text}
        onChange={(e) => setDraft(formation.id, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
        }}
        aria-label="New note for this formation"
        placeholder={`A note for ${formation.name}`}
        maxLength={MAX_NOTE_LENGTH}
        rows={2}
      />
      <Button type="submit" variant="primary" disabled={text.trim() === ''}>
        + Add note
      </Button>
    </form>
  )
}
