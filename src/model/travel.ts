import type { Formation, Id, Point } from './types'

/** Which move to show for the formation being edited: the one into it from the previous formation, or out of it to the next. */
export type TravelDirection = 'into' | 'out'

/** One dancer's straight-line move between the formation being edited and its neighbour. */
export interface TravelLeg {
  id: Id
  /** Where the move starts and ends, in feet. */
  from: Point
  to: Point
  /** The end that is in the *other* formation (where the dancer was, or will be): a faint ghost dot is drawn there. */
  ghost: Point
}

/** A dancer who moves less than this (feet) gets no arrow: it would be a dot with a speck on it. */
export const MIN_TRAVEL_FEET = 0.25

/**
 * The moves to draw as arrows for the given dancers. `into` runs from where they were in the previous formation
 * to where they are now; `out` from where they are now to where the next formation puts them. Nothing for the
 * first formation (`into`) or the last (`out`), for a dancer missing from either formation, or for one who hardly moves.
 * It reads the saved positions only, the same ones `positionsAt` travels between, so the arrows show the real path.
 */
export function travelLegs(formations: Formation[], currentId: Id, direction: TravelDirection, dancerIds: Id[]): TravelLeg[] {
  const index = formations.findIndex((f) => f.id === currentId)
  const other = index < 0 ? undefined : formations[direction === 'into' ? index - 1 : index + 1]
  if (!other) return []
  const here = formations[index]
  const legs: TravelLeg[] = []
  for (const id of dancerIds) {
    const now = here.positions[id]
    const then = other.positions[id]
    if (!now || !then) continue
    if (Math.hypot(now.x - then.x, now.y - then.y) < MIN_TRAVEL_FEET) continue
    legs.push(direction === 'into' ? { id, from: then, to: now, ghost: then } : { id, from: now, to: then, ghost: then })
  }
  return legs
}

/**
 * Why no arrow is showing, in words, or null when there is at least one. Turning paths on and seeing nothing
 * is confusing, and each cause has a different cure (select someone, go to another formation).
 */
export function pathsHint(
  formations: Formation[],
  currentId: Id,
  direction: TravelDirection,
  dancerIds: Id[],
  /** False once the person has learned that paths need a selected dancer: that line is then left out. */
  askToSelect = true,
): string | null {
  if (dancerIds.length === 0) return askToSelect ? 'Select dancers to see their paths.' : null
  const index = formations.findIndex((f) => f.id === currentId)
  if (!formations[direction === 'into' ? index - 1 : index + 1]) {
    return direction === 'into' ? 'This is the first formation, so no move leads into it.' : 'This is the last formation, so no move leads out of it.'
  }
  if (travelLegs(formations, currentId, direction, dancerIds).length === 0) {
    return dancerIds.length === 1 ? 'This dancer does not move here.' : 'These dancers do not move here.'
  }
  return null
}

/**
 * The line from `from` to `to` shortened by `gapFrom` at the start and `gapTo` at the end (so an arrow stops at the
 * edge of a dot instead of running under it), or null when nothing is left to draw.
 */
export function trimSegment(
  from: Point,
  to: Point,
  gapFrom: number,
  gapTo: number,
): { from: Point; to: Point } | null {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  if (length <= gapFrom + gapTo) return null
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  return {
    from: { x: from.x + ux * gapFrom, y: from.y + uy * gapFrom },
    to: { x: to.x - ux * gapTo, y: to.y - uy * gapTo },
  }
}
