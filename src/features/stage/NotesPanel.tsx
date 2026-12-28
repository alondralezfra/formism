import { useId, useSyncExternalStore, type ReactNode } from 'react'
import { Link } from 'react-router'
import { notesAtCount } from '../../model/notes'
import type { Note } from '../../model/types'
import { useCurrentFormation, useProject } from '../../store/projectStore'
import { playheadClock } from '../../store/transport'
import { NewStageNote } from './NewStageNote'
import { StageNote } from './StageNote'

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-2 wrap-anywhere text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </div>
  )
}

/**
 * The notes that matter where the dance is: those for the formation on stage (new ones are written here), those about
 * this section (the count just reached is highlighted and stays so until the next note's count) and those about the
 * whole dance. Each can be edited or removed here; what a note is about is changed on the Resources tab.
 */
export function NotesPanel() {
  // (the side panel and the phone drawer are separate copies, so the heading's id must be unique)
  const headingId = useId()
  const notes = useProject((s) => s.notes)
  const sections = useProject((s) => s.sections)
  const simple = useProject((s) => s.mode === 'simple')
  const formation = useCurrentFormation()
  // Re-renders once per count (not per frame), and only this small panel.
  const count = useSyncExternalStore(playheadClock.subscribe, () => Math.floor(playheadClock.get()))
  const { section, whole, inSection, inFormation, activeCount } = notesAtCount(notes, sections, count, formation.id)

  const list = (items: Note[]) => (
    <ul className="grid grid-cols-1 gap-2">
      {items.map((n) => (
        <StageNote key={n.id} note={n} number={notes.indexOf(n) + 1} now={n.anchor.kind === 'count' && n.anchor.count === activeCount} />
      ))}
    </ul>
  )

  return (
    <section aria-labelledby={headingId} className="scrollbar-none flex h-full flex-col gap-3 overflow-x-hidden overflow-y-auto p-3">
      <h2 id={headingId} className="text-sm font-semibold">
        Notes
      </h2>
      <Group title={formation.name}>
        <div className="grid grid-cols-1 gap-2">
          {inFormation.length > 0 && list(inFormation)}
          <NewStageNote />
        </div>
      </Group>
      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <>
          {/* A Simple project has no sections to speak of. */}
          {!simple && (
            <Group title={section?.name ?? 'This section'}>
              {inSection.length === 0 ? <p className="text-sm text-muted-foreground">No notes for this section.</p> : list(inSection)}
            </Group>
          )}
          {whole.length > 0 && <Group title="Whole dance">{list(whole)}</Group>}
        </>
      )}
      <Link to="../resources" className="mt-auto inline-flex min-h-11 items-center text-sm text-link underline">
        All notes on the Resources tab
      </Link>
    </section>
  )
}
