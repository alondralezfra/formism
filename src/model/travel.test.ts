import { describe, expect, it } from 'vitest'
import { MIN_TRAVEL_FEET, pathsHint, travelLegs, trimSegment } from './travel'
import type { Formation } from './types'

const formation = (id: string, count: number, positions: Formation['positions']): Formation => ({
  id,
  name: id,
  count,
  transitionCounts: 4,
  positions,
})
const list = [
  formation('one', 0, { a: { x: 0, y: 0 }, b: { x: 10, y: 10 }, c: { x: 5, y: 5 } }),
  formation('two', 8, { a: { x: 6, y: 8 }, b: { x: 10, y: 10 }, c: { x: 5, y: 5.1 } }),
  formation('three', 16, { a: { x: 6, y: 8 }, b: { x: 0, y: 0 } }),
]

describe('travelLegs', () => {
  it('into: from where each dancer was in the previous formation to where they are now', () => {
    expect(travelLegs(list, 'two', 'into', ['a'])).toEqual([
      { id: 'a', from: { x: 0, y: 0 }, to: { x: 6, y: 8 }, ghost: { x: 0, y: 0 } },
    ])
  })

  it('out: from where they are now to where the next formation puts them, with the ghost at the destination', () => {
    expect(travelLegs(list, 'two', 'out', ['b'])).toEqual([
      { id: 'b', from: { x: 10, y: 10 }, to: { x: 0, y: 0 }, ghost: { x: 0, y: 0 } },
    ])
  })

  it('has nothing into the first formation or out of the last', () => {
    expect(travelLegs(list, 'one', 'into', ['a', 'b'])).toEqual([])
    expect(travelLegs(list, 'three', 'out', ['a', 'b'])).toEqual([])
  })

  it('skips a dancer who stays put or hardly moves, and one missing from either formation', () => {
    expect(0.1).toBeLessThan(MIN_TRAVEL_FEET)
    expect(travelLegs(list, 'two', 'into', ['b', 'c'])).toEqual([]) // b is still, c moves 0.1 ft
    expect(travelLegs(list, 'three', 'into', ['c'])).toEqual([]) // c is not in 'three'
    expect(travelLegs(list, 'two', 'out', ['c'])).toEqual([]) // c is not in 'three'
  })

  it('draws only the dancers asked for, in the order asked', () => {
    expect(travelLegs(list, 'three', 'into', ['b', 'a']).map((l) => l.id)).toEqual(['b'])
    expect(travelLegs(list, 'two', 'out', []).length).toBe(0)
  })

  it('follows the list order, not ids, and returns nothing for an unknown formation', () => {
    expect(travelLegs(list, 'nope', 'into', ['a'])).toEqual([])
    expect(travelLegs([], 'two', 'into', ['a'])).toEqual([])
  })
})

describe('trimSegment', () => {
  it('shortens both ends along the line', () => {
    const t = trimSegment({ x: 0, y: 0 }, { x: 10, y: 0 }, 2, 3)!
    expect(t.from).toEqual({ x: 2, y: 0 })
    expect(t.to).toEqual({ x: 7, y: 0 })
  })

  it('works on a slant', () => {
    const t = trimSegment({ x: 0, y: 0 }, { x: 3, y: 4 }, 1, 1)!
    expect(t.from.x).toBeCloseTo(0.6)
    expect(t.from.y).toBeCloseTo(0.8)
    expect(t.to.x).toBeCloseTo(2.4)
    expect(t.to.y).toBeCloseTo(3.2)
  })

  it('is null when the two gaps use up the whole line', () => {
    expect(trimSegment({ x: 0, y: 0 }, { x: 4, y: 0 }, 2, 2)).toBeNull()
    expect(trimSegment({ x: 0, y: 0 }, { x: 1, y: 0 }, 2, 2)).toBeNull()
    expect(trimSegment({ x: 1, y: 1 }, { x: 1, y: 1 }, 0, 0)).toBeNull()
  })
})

describe('pathsHint', () => {
  it('asks you to select someone when nobody is selected', () => {
    expect(pathsHint(list, 'two', 'into', [])).toBe('Select dancers to see their paths.')
  })

  it('leaves that line out once the person has learned it, but still explains the other causes', () => {
    expect(pathsHint(list, 'two', 'into', [], false)).toBeNull()
    expect(pathsHint(list, 'two', 'into', ['b'], false)).toBe('This dancer does not move here.')
  })

  it('says there is no move into the first formation or out of the last', () => {
    expect(pathsHint(list, 'one', 'into', ['a'])).toMatch(/first formation/)
    expect(pathsHint(list, 'three', 'out', ['a'])).toMatch(/last formation/)
  })

  it('says when the selected dancers do not move', () => {
    expect(pathsHint(list, 'two', 'into', ['b'])).toBe('This dancer does not move here.')
    expect(pathsHint(list, 'two', 'into', ['b', 'c'])).toBe('These dancers do not move here.')
  })

  it('says nothing when there is an arrow to see', () => {
    expect(pathsHint(list, 'two', 'into', ['a'])).toBeNull()
    expect(pathsHint(list, 'two', 'into', ['a', 'b'])).toBeNull() // b stays, but a moves
  })
})
