import { Drawing } from '../../components/ui/Drawing'
import { PartSwatch } from '../../components/PartSwatch'
import type { HandoutPage } from '../../model/handout'
import type { StageSettings } from '../../model/types'
import { stageShapes, stageViewBox } from './stageShapes'

/** One formation as a sheet of paper: always in the light colours (`data-paper`), and on its own page when printed. */
export function HandoutSheet({ page, stage, projectName }: { page: HandoutPage; stage: StageSettings; projectName: string }) {
  const { timing } = page
  return (
    <article
      data-paper
      aria-label={page.name}
      className="mx-auto w-full max-w-5xl rounded-lg border border-border bg-surface p-3 text-foreground not-last:break-after-page sm:p-5 print:max-w-none print:rounded-none print:border-0 print:p-0"
    >
      <header className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-lg font-semibold">{page.name}</h2>
        {timing && (
          <p className="text-sm">
            {timing.when} · {timing.section}
            {timing.travelCounts !== null && ` · ${timing.travelCounts} travel counts`}
          </p>
        )}
        <p className="ml-auto text-xs text-muted-foreground">
          {projectName} · {page.number} of {page.total}
        </p>
      </header>
      {/* The height cap leaves room on a landscape sheet, Letter or A4, for the key and a few notes. */}
      <Drawing
        label={`Stage for ${page.name}`}
        viewBox={stageViewBox(stage)}
        shapes={stageShapes(stage, page)}
        className="mx-auto my-2 block w-full print:max-h-[125mm]"
      />
      {page.key.length > 0 && (
        <ul aria-label="Parts" className="flex flex-wrap gap-x-4 gap-y-1 text-sm print:text-xs">
          {page.key.map((group) => (
            <li key={group.name} className="flex items-baseline gap-2">
              <PartSwatch color={group.color ?? undefined} neutral={group.color === null} className="h-3 w-3 self-center" />
              <span>
                <span className="font-medium">{group.name}:</span> {group.dancers.join(', ')}
              </span>
            </li>
          ))}
        </ul>
      )}
      {page.notes.length > 0 && (
        <ul aria-label="Notes" className="mt-2 flex flex-col gap-1 border-t border-border pt-2 text-sm print:gap-0.5 print:text-xs">
          {page.notes.map((note) => (
            <li key={note.id} className="break-inside-avoid whitespace-pre-wrap">
              <span className="font-medium">
                {note.about}
                {note.part && ` (${note.part})`}:
              </span>{' '}
              {note.text}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
