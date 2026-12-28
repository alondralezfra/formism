import { describe, expect, it } from 'vitest'
import { handoutPages } from './handout'
import type { Note, NoteAnchor, Project } from './types'

const note = (id: string, anchor: NoteAnchor, partId: string | null = null): Note => ({ id, text: id, anchor, partId })

function project(over: Partial<Project> = {}): Project {
  return {
    name: 'Show',
    mode: 'full',
    stage: { width: 40, depth: 24 },
    tempo: { bpm: 120, startOffsetSec: 0, changes: [] },
    song: null,
    dancers: [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Bo' },
    ],
    formations: [
      { id: 'f1', name: 'Open', count: 8, transitionCounts: 4, positions: { a: { x: 4, y: 5 }, b: { x: 9, y: 5 } } },
      { id: 'f2', name: 'Line', count: 16, transitionCounts: 4, positions: { a: { x: 20, y: 5 }, b: { x: 9, y: 5 } } },
      { id: 'f3', name: 'End', count: 32, transitionCounts: 2, positions: { a: { x: 20, y: 9 } } },
    ],
    sections: [
      { id: 's1', name: 'Intro', startCount: 0 },
      { id: 's2', name: 'Chorus', startCount: 24 },
    ],
    parts: [
      { id: 'p1', name: 'Floor', color: 'blue', sectionIds: ['s1'] },
      { id: 'p2', name: 'Standing', color: 'red', sectionIds: ['s1'] },
    ],
    assignments: { s1: { a: 'p1' } },
    resources: [],
    notes: [],
    ...over,
  }
}

const all = { arrows: false, names: true, notes: true }

const noteIds = (p: Project) => handoutPages(p, all).map((page) => page.notes.map((n) => n.id))

describe('handoutPages', () => {
  it('makes one page per formation, with when it lands and how long the move into it takes', () => {
    const pages = handoutPages(project(), all)
    expect(pages.map((p) => [p.name, p.number, p.total])).toEqual([['Open', 1, 3], ['Line', 2, 3], ['End', 3, 3]])
    expect(pages[0].timing).toEqual({ when: 'Set 2 · Count 1', section: 'Intro', travelCounts: null })
    expect(pages[2].timing).toEqual({ when: 'Set 5 · Count 1', section: 'Chorus', travelCounts: 2 })
  })

  it('places each dancer with their colour, leaving out one the formation does not have', () => {
    const pages = handoutPages(project(), all)
    expect(pages[0].dots).toEqual([
      { id: 'a', name: 'Ana', label: 'AN', x: 4, y: 5, color: 'blue' },
      { id: 'b', name: 'Bo', label: 'BO', x: 9, y: 5, color: null },
    ])
    expect(pages[2].dots.map((d) => d.id)).toEqual(['a'])
  })

  it('lists who is in which part, and who has none', () => {
    const pages = handoutPages(project(), all)
    expect(pages[0].key).toEqual([
      { name: 'Floor', color: 'blue', dancers: ['Ana'] },
      { name: 'No part', color: null, dancers: ['Bo'] },
    ])
    expect(pages[2].key).toEqual([{ name: 'Everyone', color: null, dancers: ['Ana', 'Bo'] }])
  })

  it('prints every note once, on the page for its stretch of the song', () => {
    const notes = [
      note('late', { kind: 'count', count: 90 }),
      note('chorus', { kind: 'section', sectionId: 's2' }),
      note('second', { kind: 'count', count: 16 }),
      note('before', { kind: 'count', count: 2 }),
      note('intro', { kind: 'section', sectionId: 's1' }),
      note('all', { kind: 'dance' }),
    ]
    // The chorus starts at count 24, which is on the second page's stretch (16 to 31).
    expect(noteIds(project({ notes }))).toEqual([['all', 'intro', 'before'], ['second', 'chorus'], ['late']])
  })

  it('prints a formation’s note on that formation’s page', () => {
    const pages = handoutPages(project({ notes: [note('hold', { kind: 'formation', formationId: 'f3' })] }), all)
    expect(pages.map((p) => p.notes.map((n) => n.about))).toEqual([[], [], ['This formation']])
  })

  it('says what each note is about and which part it names', () => {
    const [page] = handoutPages(project({ notes: [note('arms', { kind: 'count', count: 9 }, 'p2')] }), all)
    expect(page.notes).toEqual([{ id: 'arms', about: 'Set 2 · Count 2', part: 'Standing', text: 'arms' }])
  })

  it('has arrows only when asked, for the dancers who move, and none into the first page', () => {
    expect(handoutPages(project(), all)[1].legs).toEqual([])
    const pages = handoutPages(project(), { ...all, arrows: true })
    expect(pages[0].legs).toEqual([])
    expect(pages[1].legs.map((l) => l.id)).toEqual(['a'])
  })

  it('has no counts and no key in a Simple project, and uses each dancer’s own colour', () => {
    const simple = project({ mode: 'simple', dancers: [{ id: 'a', name: 'Ana', color: 'green' }], notes: [note('all', { kind: 'dance' })] })
    const pages = handoutPages(simple, all)
    expect(pages[0].timing).toBeNull()
    expect(pages[0].key).toEqual([])
    expect(pages[0].dots[0].color).toBe('green')
    expect(pages[0].notes.map((n) => n.id)).toEqual(['all'])
  })

  it('can leave every name out, calling dancers by initials that tell them apart', () => {
    const dancers = [
      { id: 'a', name: 'Maya Chen' },
      { id: 'b', name: 'Mia Cole' },
    ]
    const [page] = handoutPages(project({ dancers }), { ...all, names: false })
    expect(page.dots.map((d) => [d.name, d.label])).toEqual([[null, 'MaC'], [null, 'MiC']])
    expect(page.key.map((g) => g.dancers)).toEqual([['MaC'], ['MiC']])
    expect(JSON.stringify(page)).not.toMatch(/Maya|Mia|Chen|Cole/)
  })

  it('can leave out every note', () => {
    const notes = [note('all', { kind: 'dance' }), note('hold', { kind: 'formation', formationId: 'f3' })]
    const pages = handoutPages(project({ notes }), { ...all, notes: false })
    expect(pages.flatMap((p) => p.notes)).toEqual([])
  })

  it('still makes a page when there are no dancers', () => {
    const pages = handoutPages(project({ dancers: [] }), { ...all, arrows: true })
    expect(pages).toHaveLength(3)
    expect(pages[0].dots).toEqual([])
    expect(pages[0].key).toEqual([])
  })
})
