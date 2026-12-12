import { describe, expect, it } from 'vitest'
import {
  SNAP_FEET,
  clampToStage,
  dancersInRect,
  defaultSpot,
  formationIndexAt,
  moveFormation,
  moveGroup,
  normalizeCounts,
  snapToGrid,
  swapPositions,
} from './formations'
import type { Formation } from './types'

const f = (id: string, count: number): Formation => ({
  id,
  name: id,
  count,
  transitionCounts: 4,
  positions: {},
})

describe('normalizeCounts', () => {
  it('sorts by count', () => {
    expect(normalizeCounts([f('b', 16), f('a', 0)]).map((x) => x.id)).toEqual(['a', 'b'])
  })

  it('pushes colliding formations later, rippling forward only as needed', () => {
    const out = normalizeCounts([f('a', 8), f('b', 8), f('c', 9), f('d', 40)])
    expect(out.map((x) => x.count)).toEqual([8, 9, 10, 40])
  })

  it('clamps negatives to zero and rounds fractions', () => {
    expect(normalizeCounts([f('a', -3), f('b', 4.6)]).map((x) => x.count)).toEqual([0, 5])
  })

  it('does not copy formations that are already fine', () => {
    const a = f('a', 0)
    expect(normalizeCounts([a])[0]).toBe(a)
  })
})

describe('stage helpers', () => {
  it('clamps points inside the stage', () => {
    expect(clampToStage({ x: -5, y: 99 }, 40, 24)).toEqual({ x: 0, y: 24 })
  })

  it('places new dancers inside the stage, in rows', () => {
    const first = defaultSpot(0, 40, 24)
    const ninth = defaultSpot(8, 40, 24)
    expect(first.y).toBeGreaterThan(ninth.y) // second row is further upstage
    for (let i = 0; i < 30; i++) {
      const p = defaultSpot(i, 40, 24)
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('moveFormation', () => {
  const abc = () => [f('a', 0), f('b', 8), f('c', 24)]

  it('moves content into the new place while the counts stay in their slots', () => {
    const out = moveFormation(abc(), 'c', 0)
    expect(out.map((x) => x.id)).toEqual(['c', 'a', 'b'])
    expect(out.map((x) => x.count)).toEqual([0, 8, 24])
  })

  it('moves later too', () => {
    const out = moveFormation(abc(), 'a', 2)
    expect(out.map((x) => x.id)).toEqual(['b', 'c', 'a'])
    expect(out.map((x) => x.count)).toEqual([0, 8, 24])
  })

  it('keeps each formation its own name, positions and travel counts', () => {
    const input = [
      { ...f('a', 0), transitionCounts: 2, positions: { d: { x: 1, y: 1 } } },
      { ...f('b', 8), transitionCounts: 6 },
    ]
    const out = moveFormation(input, 'a', 1)
    expect(out[1]).toMatchObject({ id: 'a', count: 8, transitionCounts: 2, positions: { d: { x: 1, y: 1 } } })
    expect(out[0]).toMatchObject({ id: 'b', count: 0, transitionCounts: 6 })
  })

  it('leaves the input untouched', () => {
    const input = abc()
    moveFormation(input, 'c', 0)
    expect(input.map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })

  it('returns the same list for no-op moves and unknown ids', () => {
    const input = abc()
    expect(moveFormation(input, 'b', 1)).toBe(input)
    expect(moveFormation(input, 'nope', 0)).toBe(input)
  })

  it('clamps an out-of-range target to the ends', () => {
    expect(moveFormation(abc(), 'a', 99).map((x) => x.id)).toEqual(['b', 'c', 'a'])
    expect(moveFormation(abc(), 'c', -5).map((x) => x.id)).toEqual(['c', 'a', 'b'])
  })

  it('does nothing with a single formation', () => {
    const one = [f('a', 0)]
    expect(moveFormation(one, 'a', 3)).toBe(one)
  })

  it('produces counts that normalizeCounts leaves alone', () => {
    const out = moveFormation(abc(), 'c', 1)
    expect(normalizeCounts(out)).toEqual(out)
  })
})

describe('formationIndexAt', () => {
  const list = [f('a', 0), f('b', 16), f('c', 40)]

  it('is the last formation that has landed by that count', () => {
    expect(formationIndexAt(list, 0)).toBe(0)
    expect(formationIndexAt(list, 15.9)).toBe(0)
    expect(formationIndexAt(list, 16)).toBe(1) // landing exactly counts as landed
    expect(formationIndexAt(list, 39)).toBe(1)
    expect(formationIndexAt(list, 40)).toBe(2)
    expect(formationIndexAt(list, 9999)).toBe(2)
  })

  it('is the first formation before any has landed (the dancers hold it)', () => {
    expect(formationIndexAt([f('a', 8), f('b', 16)], 3)).toBe(0)
    expect(formationIndexAt(list, -12)).toBe(0)
  })

  it('is -1 when there are no formations', () => {
    expect(formationIndexAt([], 5)).toBe(-1)
  })

  it('agrees with where positionsAt says the dancers have come from', () => {
    for (const count of [0, 10, 16, 20, 40, 100]) {
      const i = formationIndexAt(list, count)
      expect(list[i].count <= count || i === 0).toBe(true)
      if (list[i + 1]) expect(list[i + 1].count > count).toBe(true)
    }
  })
})

describe('snapping to the grid', () => {
  it('snaps to whole feet: on a grid line (2 ft apart) or halfway between, nothing finer', () => {
    expect(SNAP_FEET).toBe(1)
    expect(snapToGrid(3.4)).toBe(3)
    expect(snapToGrid(3.5)).toBe(4)
    expect(snapToGrid(0.49)).toBe(0)
    expect(snapToGrid(-0.6)).toBe(-1)
  })

  it('puts a new dancer on a whole foot, so it is on a line or halfway between', () => {
    for (let i = 0; i < 30; i++) {
      const p = defaultSpot(i, 40, 24)
      expect(Number.isInteger(p.x)).toBe(true)
      expect(Number.isInteger(p.y)).toBe(true)
    }
  })
})

describe('moveGroup', () => {
  const at = { a: { x: 10, y: 10 }, b: { x: 14, y: 12 }, c: { x: 30, y: 5 } }

  it('moves only the chosen dancers, all by the same amount', () => {
    const out = moveGroup(at, ['a', 'b'], { x: 2, y: -1 }, 40, 24)
    expect(out.a).toEqual({ x: 12, y: 9 })
    expect(out.b).toEqual({ x: 16, y: 11 })
    expect(out.c).toBe(at.c)
  })

  it('stops the whole group at the stage edge, so its shape is kept', () => {
    // b is 6 ft from the right edge when a is at 34: the group can move only 6 more.
    const out = moveGroup({ a: { x: 30, y: 10 }, b: { x: 38, y: 10 } }, ['a', 'b'], { x: 10, y: 0 }, 40, 24)
    expect(out.a).toEqual({ x: 32, y: 10 })
    expect(out.b).toEqual({ x: 40, y: 10 })
    const left = moveGroup({ a: { x: 3, y: 1 }, b: { x: 9, y: 6 } }, ['a', 'b'], { x: -10, y: -10 }, 40, 24)
    expect(left.a).toEqual({ x: 0, y: 0 })
    expect(left.b).toEqual({ x: 6, y: 5 })
  })

  it('ignores ids that have no position, and changes nothing for an empty or zero move', () => {
    expect(moveGroup(at, ['ghost'], { x: 5, y: 5 }, 40, 24)).toEqual(at)
    expect(moveGroup(at, [], { x: 5, y: 5 }, 40, 24)).toBe(at)
    expect(moveGroup(at, ['a'], { x: 0, y: 0 }, 40, 24)).toBe(at)
  })
})

describe('swapPositions', () => {
  it('exchanges two dancers\' spots and leaves everyone else alone', () => {
    const at = { a: { x: 1, y: 2 }, b: { x: 3, y: 4 }, c: { x: 5, y: 6 } }
    const out = swapPositions(at, 'a', 'b')
    expect(out).toEqual({ a: { x: 3, y: 4 }, b: { x: 1, y: 2 }, c: { x: 5, y: 6 } })
    expect(at.a).toEqual({ x: 1, y: 2 }) // the original is not changed
  })

  it('does nothing when either dancer has no spot, or both are the same dancer', () => {
    const at = { a: { x: 1, y: 2 }, b: { x: 3, y: 4 } }
    expect(swapPositions(at, 'a', 'ghost')).toBe(at)
    expect(swapPositions(at, 'a', 'a')).toBe(at)
  })
})

describe('dancersInRect', () => {
  const at = { a: { x: 5, y: 5 }, b: { x: 10, y: 10 }, c: { x: 20, y: 20 } }

  it('lists the dancers inside the box, whichever corner it was dragged from', () => {
    expect(dancersInRect(at, { x1: 0, y1: 0, x2: 12, y2: 12 })).toEqual(['a', 'b'])
    expect(dancersInRect(at, { x1: 12, y1: 12, x2: 0, y2: 0 })).toEqual(['a', 'b'])
  })

  it('counts a dancer exactly on the edge, and returns nothing for an empty box', () => {
    expect(dancersInRect(at, { x1: 5, y1: 5, x2: 10, y2: 10 })).toEqual(['a', 'b'])
    expect(dancersInRect(at, { x1: 30, y1: 30, x2: 35, y2: 35 })).toEqual([])
  })
})
