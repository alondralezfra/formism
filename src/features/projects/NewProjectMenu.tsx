import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { ProjectMode } from '../../model/types'

const choices: { mode: ProjectMode; title: string; description: string }[] = [
  {
    mode: 'full',
    title: 'Full project',
    description: 'Formations on counts, with a song, sections and parts.',
  },
  {
    mode: 'simple',
    title: 'Simple project',
    description: 'Just place dancers in an ordered list of formations, and colour each dancer yourself.',
  },
]

/**
 * The "+ New project" button: asks which kind of project to make (decisions/0042).
 * A plain toggled panel (a phone-width one fills the screen's width just below the button), not the Radix popover, which would be fetched with the first screen and overspend its size budget.
 */
export function NewProjectMenu({ onCreate }: { onCreate: (mode: ProjectMode) => void }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)

  // Escape, or a press anywhere outside, closes it.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onPress = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <Button variant="primary" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
        + New project
      </Button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Kind of project"
          className="z-40 mt-1 flex flex-col gap-2 rounded-md border border-border bg-surface p-2 shadow-lg max-sm:fixed max-sm:inset-x-4 sm:absolute sm:right-0 sm:w-72"
        >
          {choices.map((c) => (
            <Button key={c.mode} className="h-auto flex-col items-start gap-0.5 py-2 text-left" onClick={() => onCreate(c.mode)}>
              <span className="font-medium">{c.title}</span>
              <span className="text-xs font-normal whitespace-normal text-muted-foreground">{c.description}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
