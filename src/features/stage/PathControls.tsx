import { Button } from '../../components/ui/Button'
import { useLayout } from '../../store/layoutStore'
import type { TravelDirection } from '../../model/travel'

const directions: { id: TravelDirection; label: string }[] = [
  { id: 'into', label: 'Into this' },
  { id: 'out', label: 'Out to next' },
]

/**
 * Over the stage: show arrows for the selected dancers' moves, and whether they are the move into this formation or
 * out of it to the next. Both are remembered on this device (not in the project).
 */
export function PathControls({ className }: { className?: string }) {
  const shown = useLayout((s) => s.pathsShown)
  const setShown = useLayout((s) => s.setPathsShown)
  const direction = useLayout((s) => s.pathsDirection)
  const setDirection = useLayout((s) => s.setPathsDirection)
  return (
    <div className={className}>
      <Button variant="chip" aria-pressed={shown} onClick={() => setShown(!shown)}>
        Show paths
      </Button>
      {shown && (
        <div role="group" aria-label="Which move the paths show" className="flex gap-1">
          {directions.map((d) => (
            <Button key={d.id} variant="chip" aria-pressed={direction === d.id} onClick={() => setDirection(d.id)}>
              {d.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
