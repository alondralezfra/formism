// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import type Konva from 'konva'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlayheadClock } from '../../lib/playheadClock'
import type { Formation } from '../../model/types'
import { useUi } from '../../store/uiStore'
import { useBoxSelect } from './useBoxSelect'

// 10 px per foot, the stage starting at pixel (20, 32): a spot (x, y) feet is at (20 + 10x, 32 + 10y).
const layout = { scale: 10, originX: 20, originY: 32, stageW: 400, stageH: 240 }
const px = (x: number, y: number) => ({ x: 20 + 10 * x, y: 32 + 10 * y })

const formations: Formation[] = [
  { id: 'f1', name: 'One', count: 0, transitionCounts: 4, positions: { a: { x: 10, y: 10 }, b: { x: 20, y: 10 }, c: { x: 30, y: 20 } } },
]
const clock = { get: () => 0 } as PlayheadClock

function setup() {
  const pointer = { x: 0, y: 0 }
  const stage = { getPointerPosition: () => ({ ...pointer }), name: () => '', getStage: () => stage }
  const rect = { setAttrs: vi.fn(), visible: vi.fn(), getLayer: () => ({ batchDraw: vi.fn() }) }
  const { result } = renderHook(() => useBoxSelect({ layout, formations, clock, boxRef: { current: rect as unknown as Konva.Rect } }))
  /** An event whose target is the floor, the stage's own margin, or a dot. */
  const on = (what: 'floor' | 'margin' | 'dot') =>
    ({ target: what === 'margin' ? stage : { name: () => (what === 'floor' ? 'floor' : ''), getStage: () => stage } }) as unknown as Konva.KonvaEventObject<Event>
  const drag = (what: 'floor' | 'margin' | 'dot', from: { x: number; y: number }, to: { x: number; y: number }) => {
    Object.assign(pointer, from)
    result.current.onPointerDown(on(what))
    Object.assign(pointer, to)
    result.current.onPointerMove(on(what))
    result.current.onPointerEnd()
  }
  return { box: result.current, rect, pointer, on, drag }
}

beforeEach(() => useUi.getState().reset())

describe('useBoxSelect', () => {
  it('selects the dancers inside a box dragged on the floor', () => {
    const { drag } = setup()
    drag('floor', px(5, 5), px(25, 15))
    expect(useUi.getState().selectedDancerIds).toEqual(['a', 'b'])
  })

  it('works from any corner, and replaces the earlier selection', () => {
    useUi.getState().selectDancers(['c'])
    const { drag } = setup()
    drag('floor', px(25, 15), px(5, 5))
    expect(useUi.getState().selectedDancerIds).toEqual(['a', 'b'])
  })

  it('a box with nobody in it clears the selection', () => {
    useUi.getState().selectDancers(['a'])
    const { drag } = setup()
    drag('floor', px(35, 2), px(39, 4))
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('shows the box while dragging and hides it on release', () => {
    const { box, rect, pointer, on } = setup()
    Object.assign(pointer, px(5, 5))
    box.onPointerDown(on('floor'))
    Object.assign(pointer, px(15, 9))
    box.onPointerMove(on('floor'))
    expect(rect.setAttrs).toHaveBeenLastCalledWith({ visible: true, x: px(5, 5).x, y: px(5, 5).y, width: 100, height: 40 })
    box.onPointerEnd()
    expect(rect.visible).toHaveBeenLastCalledWith(false)
  })

  it('a tap on the floor, even with a little wobble, clears the selection and draws no box', () => {
    useUi.getState().selectDancers(['a', 'b'])
    const { drag, rect } = setup()
    drag('floor', px(5, 5), { x: px(5, 5).x + 2, y: px(5, 5).y + 2 })
    expect(useUi.getState().selectedDancerIds).toEqual([])
    expect(rect.setAttrs).not.toHaveBeenCalled()
  })

  it('a tap on the margin around the floor clears the selection too', () => {
    useUi.getState().selectDancers(['a'])
    const { box, on, pointer } = setup()
    Object.assign(pointer, { x: 5, y: 5 })
    box.onPointerDown(on('margin'))
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('a drag that starts outside the floor, or on a dot, never draws a box or changes the selection', () => {
    useUi.getState().selectDancers(['c'])
    const { drag, rect } = setup()
    drag('dot', px(5, 5), px(25, 15))
    expect(useUi.getState().selectedDancerIds).toEqual(['c'])
    expect(rect.setAttrs).not.toHaveBeenCalled()
  })

  it('moving or releasing without a press does nothing', () => {
    const { box, on } = setup()
    box.onPointerMove(on('floor'))
    box.onPointerEnd()
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })
})
