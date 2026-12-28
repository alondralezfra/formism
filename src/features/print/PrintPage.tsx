import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { buttonVariants } from '../../components/ui/buttonVariants'
import { Checkbox } from '../../components/ui/Checkbox'
import { handoutPages } from '../../model/handout'
import { useProject } from '../../store/projectStore'
import { HandoutSheet } from './HandoutSheet'

/**
 * The formations as pages, to print or save as a PDF with the browser's own print dialog (decisions/0044).
 * Nothing is sent anywhere. The toolbar and the app's header are left off the paper.
 */
export function PrintPage() {
  // Not remembered: each visit starts with everything shown and no arrows.
  const [showNames, setShowNames] = useState(true)
  const [showNotes, setShowNotes] = useState(true)
  const [arrows, setArrows] = useState(false)
  const name = useProject((s) => s.name)
  const mode = useProject((s) => s.mode)
  const stage = useProject((s) => s.stage)
  const tempo = useProject((s) => s.tempo)
  const song = useProject((s) => s.song)
  const dancers = useProject((s) => s.dancers)
  const formations = useProject((s) => s.formations)
  const parts = useProject((s) => s.parts)
  const sections = useProject((s) => s.sections)
  const assignments = useProject((s) => s.assignments)
  const resources = useProject((s) => s.resources)
  const notes = useProject((s) => s.notes)
  const pages = useMemo(
    () => handoutPages({ name, mode, stage, tempo, song, dancers, formations, parts, sections, assignments, resources, notes }, { arrows, names: showNames, notes: showNotes }),
    [name, mode, stage, tempo, song, dancers, formations, parts, sections, assignments, resources, notes, arrows, showNames, showNotes],
  )

  // The browser suggests the page's title as the PDF's file name.
  useEffect(() => {
    const before = document.title
    document.title = `${name || 'Untitled dance'} formations`
    return () => {
      document.title = before
    }
  }, [name])

  return (
    <main className="min-h-0 flex-1 overflow-y-auto p-4 print:overflow-visible print:p-0">
      <div className="mx-auto mb-4 flex w-full max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 print:hidden">
        <Link to="../stage" className={buttonVariants({ variant: 'ghost' })}>
          Back to stage
        </Link>
        <h1 className="text-xl font-semibold">Print formations</h1>
        <Button variant="primary" className="sm:ml-auto" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
        <fieldset className="flex basis-full flex-wrap gap-x-4">
          <legend className="sr-only">What the pages show</legend>
          <Checkbox checked={showNames} onChange={(e) => setShowNames(e.target.checked)}>
            Show dancer names
          </Checkbox>
          <Checkbox checked={showNotes} onChange={(e) => setShowNotes(e.target.checked)}>
            Show notes
          </Checkbox>
          <Checkbox checked={arrows} onChange={(e) => setArrows(e.target.checked)}>
            Show arrows from the previous formation
          </Checkbox>
        </fieldset>
        <p className="basis-full text-sm text-muted-foreground">
          To get a file, choose “Save as PDF” as the printer in the dialog. The pages are landscape. {showNames ? 'They include dancers’ names.' : 'Dancers are shown by their initials.'}
        </p>
      </div>
      <div className="flex flex-col gap-4 print:block">
        {pages.map((page) => (
          <HandoutSheet key={page.id} page={page} stage={stage} projectName={name} />
        ))}
      </div>
    </main>
  )
}
