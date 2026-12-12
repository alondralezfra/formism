import type { Formation, Id, Point } from './types'

type Positions = Formation['positions']

/** Keep a point inside the stage boundaries. */
export function clampToStage(p: Point, width: number, depth: number): Point {
  return {
    x: Math.min(Math.max(p.x, 0), width),
    y: Math.min(Math.max(p.y, 0), depth),
  }
}

/**
 * Dancers are placed on whole feet: on a grid line (the grid is drawn every 2 ft) or halfway between,
 * nothing finer. One value, used by dragging and by where a new dancer goes.
 */
export const SNAP_FEET = 1

export const snapToGrid = (v: number): number => Math.round(v / SNAP_FEET) * SNAP_FEET

/**
 * Move some dancers by the same amount. The group stops at the stage edge as a whole (the move is cut
 * back so the dancer nearest the edge reaches it), so the shape of the group is kept.
 * Dancers with no position are ignored; returns `positions` itself when nothing changes.
 */
export function moveGroup(positions: Positions, ids: Id[], delta: Point, width: number, depth: number): Positions {
  const moving = ids.filter((id) => positions[id])
  if (moving.length === 0) return positions
  const xs = moving.map((id) => positions[id].x)
  const ys = moving.map((id) => positions[id].y)
  const dx = Math.min(Math.max(delta.x, -Math.min(...xs)), width - Math.max(...xs))
  const dy = Math.min(Math.max(delta.y, -Math.min(...ys)), depth - Math.max(...ys))
  if (dx === 0 && dy === 0) return positions
  const out = { ...positions }
  for (const id of moving) out[id] = { x: positions[id].x + dx, y: positions[id].y + dy }
  return out
}

/** Two dancers trade places. Returns `positions` itself when either has no spot or they are the same dancer. */
export function swapPositions(positions: Positions, a: Id, b: Id): Positions {
  if (a === b || !positions[a] || !positions[b]) return positions
  return { ...positions, [a]: positions[b], [b]: positions[a] }
}

/** The dancers standing inside a box (edges count), whichever corner it was dragged from. */
export function dancersInRect(positions: Positions, rect: { x1: number; y1: number; x2: number; y2: number }): Id[] {
  const [left, right] = [Math.min(rect.x1, rect.x2), Math.max(rect.x1, rect.x2)]
  const [top, bottom] = [Math.min(rect.y1, rect.y2), Math.max(rect.y1, rect.y2)]
  return Object.keys(positions).filter((id) => {
    const p = positions[id]
    return p.x >= left && p.x <= right && p.y >= top && p.y <= bottom
  })
}

/** Pick a starting spot for a newly added dancer: a loose row across the front. */
export function defaultSpot(index: number, width: number, depth: number): Point {
  const perRow = 8
  const row = Math.floor(index / perRow)
  const col = index % perRow
  const spacing = width / (perRow + 1)
  return clampToStage({ x: snapToGrid(spacing * (col + 1)), y: snapToGrid(depth - 3 - row * 3) }, width, depth)
}

/**
 * Sort formations by count and make the counts strictly increasing, so two
 * formations never land on the same count. If a formation collides with the one
 * before it, it (and anything after) is pushed later by the minimum needed.
 * Ties keep their existing relative order.
 */
export function normalizeCounts(formations: Formation[]): Formation[] {
  const sorted = formations
    .map((f, i) => ({ f, i }))
    .sort((a, b) => a.f.count - b.f.count || a.i - b.i)
    .map(({ f }) => f)

  let last = -Infinity
  return sorted.map((f) => {
    const count = Math.max(Math.max(0, Math.round(f.count)), last + 1)
    last = count
    return count === f.count ? f : { ...f, count }
  })
}

/**
 * Which formation the playhead is in: the last one that has landed by `count`
 * (the same one `positionsAt` treats as the dancers' starting point), or the
 * first if none has yet. -1 when there are no formations. `formations` must be sorted by count.
 */
export function formationIndexAt(formations: Formation[], count: number): number {
  if (formations.length === 0) return -1
  let index = 0
  for (let i = 0; i < formations.length; i++) {
    if (formations[i].count <= count) index = i
    else break
  }
  return index
}

/**
 * Move one formation to a new place in the running order.
 *
 * The song's landing counts belong to the *slots*, not the formations: the
 * first slot keeps landing at its count whoever is in it. So the formation
 * content (name, positions, travel counts) moves and the counts stay where they
 * are. Dragging formation 4 to place 2 therefore doesn't change when anything
 * happens in the song, only which picture happens then.
 * `toIndex` is the position (0-based) the formation ends up in.
 * An unknown id, or a move to where it already is, returns the input unchanged.
 */
export function moveFormation(formations: Formation[], id: string, toIndex: number): Formation[] {
  const from = formations.findIndex((f) => f.id === id)
  const to = Math.min(Math.max(Math.round(toIndex), 0), formations.length - 1)
  if (from === -1 || from === to) return formations

  const reordered = [...formations]
  const [moved] = reordered.splice(from, 1)
  reordered.splice(to, 0, moved)
  return reordered.map((f, i) =>
    f.count === formations[i].count ? f : { ...f, count: formations[i].count },
  )
}
