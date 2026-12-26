// Where each dancer's name goes on a printed stage, so names do not sit on each other or on an arrow's head.

import type { Id, Point } from '../../model/types'

interface Named {
  id: Id
  name: string
  x: number
  y: number
}

/** A name's height above or below its dot's centre, nearest first (feet). */
const BELOW = [1.3, 2.05]
const ABOVE = [-1.3, -2.05]
const LINE = 0.75
/** A rough width of one letter at the name's size: enough to tell whether two names would touch. */
const LETTER = 0.38

/**
 * Each name's centre. Below the dot, as on the Stage tab, unless that is taken; a dancer whose arrow arrives from
 * below (`from` downstage of them, more up than sideways) has it above, so the arrow's head stays in sight.
 * When every spot is taken the first choice is used: a name is never left out.
 */
export function labelSpots(dots: Named[], arrivals: Map<Id, Point>): Map<Id, Point> {
  const placed: { x: number; y: number; half: number }[] = []
  const spots = new Map<Id, Point>()
  for (const dot of [...dots].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const from = arrivals.get(dot.id)
    const fromBelow = from !== undefined && from.y - dot.y > Math.abs(from.x - dot.x)
    const choices = fromBelow ? [...ABOVE, ...BELOW] : [...BELOW, ...ABOVE]
    const half = (dot.name.length * LETTER) / 2
    const free = choices.find((dy) => !placed.some((p) => Math.abs(p.y - (dot.y + dy)) < LINE && Math.abs(p.x - dot.x) < p.half + half))
    const spot = { x: dot.x, y: dot.y + (free ?? choices[0]) }
    placed.push({ ...spot, half })
    spots.set(dot.id, spot)
  }
  return spots
}
