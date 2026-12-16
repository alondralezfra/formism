import { useEffect, useMemo } from 'react'
import { Button } from '../../components/ui/Button'
import { pathsHint, type TravelDirection } from '../../model/travel'
import { useLayout } from '../../store/layoutStore'
import { useCurrentFormation, useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'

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
  const learned = useLayout((s) => s.pathsHintLearned)
  const learn = useLayout((s) => s.learnPathsHint)
  const formations = useProject((s) => s.formations)
  const dancers = useProject((s) => s.dancers)
  const selectedIds = useUi((s) => s.selectedDancerIds)
  const formation = useCurrentFormation()
  const selected = useMemo(() => selectedIds.filter((id) => dancers.some((d) => d.id === id)), [selectedIds, dancers])
  const hint = useMemo(
    () => (shown ? pathsHint(formations, formation.id, direction, selected, !learned) : null),
    [shown, formations, formation.id, direction, selected, learned],
  )
  // Once paths are on with a dancer selected, the person has the idea: stop asking them to select one (on this device).
  useEffect(() => {
    if (shown && selected.length > 0 && !learned) learn()
  }, [shown, selected.length, learned, learn])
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
      {/* Arrows are drawn only for selected dancers, so say why none are showing. */}
      {hint && (
        <p role="status" className="basis-full rounded-md bg-surface/90 px-2 py-1 text-xs text-muted-foreground shadow">
          {hint}
        </p>
      )}
    </div>
  )
}
