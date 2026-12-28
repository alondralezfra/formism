import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../model/project'
import { useProject } from './projectStore'

beforeEach(() => {
  useProject.setState({ ...createEmptyProject(), status: 'ready', projectId: 'test' })
})

const state = () => useProject.getState()

describe('edge cases', () => {
  it('names a dancer "New dancer" when given blank text', () => {
    state().addDancer('   ')
    expect(state().dancers[0].name).toBe('New dancer')
  })

  it('trims dancer names', () => {
    state().addDancer('  Maya  ')
    expect(state().dancers[0].name).toBe('Maya')
  })

  it('adds a formation after the last one when the given id no longer exists', () => {
    const first = state().formations[0]
    const id = state().addFormation('deleted-id')
    expect(state().formations.find((f) => f.id === id)!.count).toBe(first.count + 8)
  })

  describe('placeFormation (a tap or a dragged marker)', () => {
    const three = () => {
      const a = state().formations[0].id
      const b = state().addFormation(a)
      const c = state().addFormation(b)
      return [a, b, c]
    }
    const counts = () => state().formations.map((f) => f.count)

    it('puts a formation on the count', () => {
      const [, b] = three()
      state().placeFormation(b, 5)
      expect(counts()).toEqual([0, 5, 16])
    })

    it('cannot land on or before the formation before it, so the running order never changes', () => {
      const [a, b, c] = three()
      state().placeFormation(c, 2) // before b (count 8)
      expect(counts()).toEqual([0, 8, 9])
      state().placeFormation(b, 0)
      expect(counts()).toEqual([0, 1, 9])
      expect(state().formations.map((f) => f.id)).toEqual([a, b, c])
    })

    it('pushes later formations on just enough', () => {
      const [a, b, c] = three()
      state().placeFormation(b, 20)
      expect(counts()).toEqual([0, 20, 21])
      expect(state().formations.map((f) => f.id)).toEqual([a, b, c])
    })

    it('leaves an unknown id, and a formation already there, alone', () => {
      const [, b] = three()
      const before = state().formations
      state().placeFormation('nope', 3)
      state().placeFormation(b, 8)
      expect(state().formations).toBe(before)
    })
  })

  it('can add a formation to a project that has none', () => {
    useProject.setState({ formations: [] })
    const id = state().addFormation('anything')
    const added = state().formations.find((f) => f.id === id)!
    expect(added.count).toBe(8)
    expect(added.transitionCounts).toBe(4)
    expect(added.positions).toEqual({})
  })

  it('rounds travel counts and never lets them go negative', () => {
    const id = state().formations[0].id
    state().setFormationTransition(id, 2.6)
    expect(state().formations[0].transitionCounts).toBe(3)
    state().setFormationTransition(id, -5)
    expect(state().formations[0].transitionCounts).toBe(0)
  })

  it('renames a formation without touching the others', () => {
    const a = state().formations[0].id
    const b = state().addFormation(a)
    state().renameFormation(b, 'Finale')
    expect(state().formations.map((f) => f.name)).toEqual(['Formation 1', 'Finale'])
  })

  it('moving dancers only changes the formation asked for', () => {
    state().addDancer('Maya')
    const a = state().formations[0]
    const b = state().addFormation(a.id)
    const dancer = state().dancers[0].id
    const start = a.positions[dancer]
    state().moveDancers(b, [dancer], { x: 2, y: -3 })
    expect(state().formations[0].positions[dancer]).toEqual(start)
    expect(state().formations[1].positions[dancer]).toEqual({ x: start.x + 2, y: start.y - 3 })
  })

  it('moves several dancers together by the same amount and leaves the others', () => {
    for (const name of ['Maya', 'Jo', 'Lee']) state().addDancer(name)
    const f = state().formations[0]
    const [maya, jo, lee] = state().dancers.map((d) => d.id)
    state().moveDancers(f.id, [maya, jo], { x: 0, y: -4 })
    const after = state().formations[0].positions
    expect(after[maya]).toEqual({ x: f.positions[maya].x, y: f.positions[maya].y - 4 })
    expect(after[jo]).toEqual({ x: f.positions[jo].x, y: f.positions[jo].y - 4 })
    expect(after[lee]).toEqual(f.positions[lee])
  })

  it('swaps two dancers in one formation only, so their travel changes into and out of it', () => {
    state().addDancer('Maya')
    state().addDancer('Jo')
    const a = state().formations[0]
    const b = state().addFormation(a.id)
    const [maya, jo] = state().dancers.map((d) => d.id)
    state().swapDancers(b, maya, jo)
    expect(state().formations[1].positions[maya]).toEqual(a.positions[jo])
    expect(state().formations[1].positions[jo]).toEqual(a.positions[maya])
    expect(state().formations[0].positions).toEqual(a.positions)
  })

  it('a swap with a dancer who is not in the formation changes nothing', () => {
    state().addDancer('Maya')
    const before = state().formations
    state().swapDancers(before[0].id, state().dancers[0].id, 'ghost')
    expect(state().formations).toEqual(before)
  })

  it('removes a formation by id and leaves the rest in order', () => {
    const a = state().formations[0].id
    const b = state().addFormation(a)
    const c = state().addFormation(b)
    state().removeFormation(b)
    expect(state().formations.map((f) => f.id)).toEqual([a, c])
  })
})

describe('roster', () => {
  it('gives a new dancer a position in every formation', () => {
    state().addFormation(state().formations[0].id)
    state().addDancer('Maya')
    const [dancer] = state().dancers
    expect(state().formations).toHaveLength(2)
    for (const f of state().formations) expect(f.positions[dancer.id]).toBeDefined()
  })

  it('removes a dancer from every formation', () => {
    state().addDancer('Maya')
    const id = state().dancers[0].id
    state().removeDancer(id)
    expect(state().dancers).toHaveLength(0)
    expect(state().formations[0].positions[id]).toBeUndefined()
  })
})

describe('formations', () => {
  it('adds a copy of the previous formation one set later', () => {
    state().addDancer('Maya')
    const first = state().formations[0]
    const newId = state().addFormation(first.id)
    const added = state().formations.find((f) => f.id === newId)!
    expect(added.count).toBe(first.count + 8)
    expect(added.positions).toEqual(first.positions)
  })

  it('keeps formations ordered when a count is changed', () => {
    const a = state().formations[0].id
    const b = state().addFormation(a)
    state().setFormationCount(a, 40) // move the first one past the second
    expect(state().formations.map((f) => f.id)).toEqual([b, a])
  })

  it('never lets two formations share a count', () => {
    const a = state().formations[0].id
    const b = state().addFormation(a)
    state().setFormationCount(b, 0)
    const counts = state().formations.map((f) => f.count)
    expect(new Set(counts).size).toBe(counts.length)
  })

  it('reorders formations while the counts stay in their slots', () => {
    const a = state().formations[0].id
    const b = state().addFormation(a)
    const counts = state().formations.map((f) => f.count)
    state().reorderFormation(b, 0)
    expect(state().formations.map((f) => f.id)).toEqual([b, a])
    expect(state().formations.map((f) => f.count)).toEqual(counts)
  })

  it('does not change the formations array for a no-op reorder', () => {
    const before = state().formations
    state().reorderFormation(before[0].id, 0)
    state().reorderFormation('missing', 0)
    expect(state().formations).toBe(before)
  })

  it('always keeps at least one formation', () => {
    state().removeFormation(state().formations[0].id)
    expect(state().formations).toHaveLength(1)
  })

  it('keeps moved dancers inside the stage', () => {
    state().addDancer('Maya')
    const f = state().formations[0]
    state().moveDancers(f.id, [state().dancers[0].id], { x: -50, y: 999 })
    const p = state().formations[0].positions[state().dancers[0].id]
    const spot = f.positions[state().dancers[0].id]
    expect(p).toEqual({ x: 0, y: state().stage.depth })
    expect(spot.x).toBeGreaterThan(0) // it started inside, and the move was cut back to the edge
  })
})

describe('Simple project dancers', () => {
  beforeEach(() => {
    useProject.setState({ ...createEmptyProject('Simple', 'simple'), status: 'ready', projectId: 'test' })
  })

  it('start with a colour of their own', () => {
    state().addDancer('Maya')
    expect(state().dancers[0].color).toBe('blue')
  })

  it('can be given another colour', () => {
    state().addDancer('Maya')
    state().setDancerColors([state().dancers[0].id], 'red')
    expect(state().dancers[0].color).toBe('red')
  })

  it('colours several dancers, leaving the others alone', () => {
    for (const name of ['Maya', 'Jordan', 'Priya']) state().addDancer(name)
    const [maya, jordan] = state().dancers
    state().setDancerColors([maya.id, jordan.id], 'red')
    expect(state().dancers.map((d) => d.color)).toEqual(['red', 'red', 'blue'])
  })

  it('in a Full project a dancer gets no colour of their own', () => {
    useProject.setState({ ...createEmptyProject() })
    state().addDancer('Maya')
    expect(state().dancers[0].color).toBeUndefined()
  })
})
