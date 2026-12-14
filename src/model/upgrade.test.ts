import { describe, expect, it } from 'vitest'
import { dancerColorAt } from './parts'
import { upgradeToFull } from './upgrade'
import type { Dancer, Part, Section } from './types'

const sections: Section[] = [{ id: 's1', name: 'Section 1', startCount: 0 }]
const everyone: Part[] = [{ id: 'p0', name: 'Everyone', color: 'blue', sectionIds: null }]
const dancer = (id: string, color?: Dancer['color']): Dancer => ({ id, name: id, ...(color ? { color } : {}) })
const ids = () => {
  let n = 0
  return () => `new-${++n}`
}

describe('upgradeToFull', () => {
  it('makes one part per colour in use, named after it, in palette order', () => {
    const r = upgradeToFull({ dancers: [dancer('a', 'red'), dancer('b', 'blue'), dancer('c', 'red')], parts: everyone, sections }, ids())
    expect(r.mode).toBe('full')
    expect(r.parts).toEqual([
      { id: 'new-1', name: 'Blue', color: 'blue', sectionIds: null },
      { id: 'new-2', name: 'Red', color: 'red', sectionIds: null },
    ])
  })

  it('puts each dancer in the part of their colour in every section', () => {
    const two: Section[] = [...sections, { id: 's2', name: 'Section 2', startCount: 32 }]
    const r = upgradeToFull({ dancers: [dancer('a', 'red'), dancer('b', 'blue')], parts: everyone, sections: two }, ids())
    expect(r.assignments).toEqual({
      s1: { a: 'new-2', b: 'new-1' },
      s2: { a: 'new-2', b: 'new-1' },
    })
  })

  it('leaves the stage looking the same: every dancer is drawn in the colour they had', () => {
    const dancers = [dancer('a', 'red'), dancer('b', 'blue'), dancer('c', 'green'), dancer('d', 'red')]
    const r = upgradeToFull({ dancers, parts: everyone, sections })
    for (const d of dancers) {
      const after = r.dancers.find((x) => x.id === d.id)!
      expect(dancerColorAt({ mode: 'full', sections, parts: r.parts, assignments: r.assignments }, after, 0)).toBe(d.color)
    }
  })

  it("drops each dancer's own colour and changes nothing else about them", () => {
    const r = upgradeToFull({ dancers: [dancer('a', 'red')], parts: everyone, sections })
    expect(r.dancers).toEqual([{ id: 'a', name: 'a' }])
  })

  it('with one colour in use makes one part, which everyone is in', () => {
    const r = upgradeToFull({ dancers: [dancer('a', 'blue'), dancer('b', 'blue')], parts: everyone, sections }, ids())
    expect(r.parts.map((p) => p.name)).toEqual(['Blue'])
    expect(r.assignments).toEqual({ s1: { a: 'new-1', b: 'new-1' } })
  })

  it('leaves a dancer with no colour without a part', () => {
    const r = upgradeToFull({ dancers: [dancer('a', 'red'), dancer('b')], parts: everyone, sections }, ids())
    expect(r.assignments.s1).toEqual({ a: 'new-1' })
  })

  it('with no dancers keeps the existing parts and has no assignments', () => {
    const r = upgradeToFull({ dancers: [], parts: everyone, sections })
    expect(r.parts).toBe(everyone)
    expect(r.assignments).toEqual({})
  })

  it('never uses more parts than the eight colours allow', () => {
    const colours = ['blue', 'red', 'green', 'orange', 'sky', 'pink', 'yellow', 'gray'] as const
    const r = upgradeToFull({ dancers: colours.map((c) => dancer(c, c)), parts: everyone, sections })
    expect(r.parts).toHaveLength(8)
  })
})
