import { beforeEach, describe, expect, it } from 'vitest'
import { useUi } from './uiStore'

beforeEach(() => useUi.getState().reset())

describe('uiStore', () => {
  it('starts with nothing selected, and the selection counted as the person\'s own', () => {
    expect(useUi.getState()).toMatchObject({ selectedDancerIds: [], currentFormationId: null, selectionSource: 'user' })
  })

  it('selects several dancers, one after another, and a formation', () => {
    useUi.getState().toggleDancer('d1')
    useUi.getState().toggleDancer('d2')
    useUi.getState().selectFormation('f1')
    expect(useUi.getState()).toMatchObject({ selectedDancerIds: ['d1', 'd2'], currentFormationId: 'f1' })
  })

  it('toggling a selected dancer takes them out of the selection and keeps the rest', () => {
    useUi.getState().toggleDancer('d1')
    useUi.getState().toggleDancer('d2')
    useUi.getState().toggleDancer('d1')
    expect(useUi.getState().selectedDancerIds).toEqual(['d2'])
  })

  it('replaces the whole selection (a box), without repeats, and clears it', () => {
    useUi.getState().toggleDancer('d1')
    useUi.getState().selectDancers(['d3', 'd2', 'd3'])
    expect(useUi.getState().selectedDancerIds).toEqual(['d3', 'd2'])
    useUi.getState().clearSelection()
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('clearing an empty selection changes nothing (no needless re-render)', () => {
    const before = useUi.getState().selectedDancerIds
    useUi.getState().clearSelection()
    expect(useUi.getState().selectedDancerIds).toBe(before)
  })

  it('keeps the selection when the formation changes', () => {
    useUi.getState().toggleDancer('d1')
    useUi.getState().selectFormation('f2')
    expect(useUi.getState().selectedDancerIds).toEqual(['d1'])
  })

  it('remembers who chose the formation: the person, unless the playhead did', () => {
    useUi.getState().selectFormation('f1')
    expect(useUi.getState().selectionSource).toBe('user')
    useUi.getState().selectFormation('f2', 'playhead')
    expect(useUi.getState()).toMatchObject({ currentFormationId: 'f2', selectionSource: 'playhead' })
    useUi.getState().selectFormation('f3')
    expect(useUi.getState().selectionSource).toBe('user')
  })

  it('reset clears everything, including who chose', () => {
    useUi.getState().toggleDancer('d1')
    useUi.getState().selectFormation('f2', 'playhead')
    useUi.getState().reset()
    expect(useUi.getState()).toMatchObject({ selectedDancerIds: [], currentFormationId: null, selectionSource: 'user' })
  })
})
