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
    () => handoutPages({ name, mode, stage, tempo, song, dancers, formations, parts, sections, assignments, resources, notes }, { arrows }),
    [name, mode, stage, tempo, song, dancers, formations, parts, sections, assignments, resources, notes, arrows],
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
        <Checkbox checked={arrows} onChange={(e) => setArrows(e.target.checked)} className="sm:ml-auto">
          Show arrows from the previous formation
        </Checkbox>
        <Button variant="primary" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
        <p className="basis-full text-sm text-muted-foreground">
          To get a file, choose “Save as PDF” as the printer in the dialog. The pages are landscape and include dancers’ names.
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
