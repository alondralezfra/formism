import { describe, expect, it } from 'vitest'
import { labelSpots } from './labelSpots'

const dot = (id: string, x: number, y = 10, name = 'Ana') => ({ id, name, x, y })
const heights = (spots: Map<string, { y: number }>) => [...spots].map(([id, p]) => [id, p.y])

describe('labelSpots', () => {
  it('puts a name below its dot', () => {
    expect(heights(labelSpots([dot('a', 5), dot('b', 15)], new Map()))).toEqual([['a', 11.3], ['b', 11.3]])
  })

  it('steps a name aside when its neighbour’s would touch it', () => {
    const spots = labelSpots([dot('a', 5, 10, 'Alexandria Montgomery'), dot('b', 9, 10, 'Sam Ortiz')], new Map())
    expect(spots.get('a')!.y).toBe(11.3)
    expect(spots.get('b')!.y).toBe(12.05)
  })

  it('puts the name above when the arrow arrives from below, but not from the side', () => {
    const spots = labelSpots(
      [dot('a', 5), dot('b', 15)],
      new Map([
        ['a', { x: 6, y: 18 }],
        ['b', { x: 25, y: 11 }],
      ]),
    )
    expect(spots.get('a')!.y).toBe(8.7)
    expect(spots.get('b')!.y).toBe(11.3)
  })

  it('still places a name when every spot is taken', () => {
    const crowd = Array.from({ length: 6 }, (_, i) => dot(String(i), 5))
    expect(labelSpots(crowd, new Map()).size).toBe(6)
  })
})
