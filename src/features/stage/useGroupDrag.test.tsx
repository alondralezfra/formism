// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import type Konva from 'konva'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Formation, Id } from '../../model/types'
import { useUi } from '../../store/uiStore'
import { useGroupDrag } from './useGroupDrag'

// Stage 40 x 24 ft drawn at 10 px per foot, starting at pixel (20, 32): a spot (x, y) feet is at (20 + 10x, 32 + 10y).
const layout = { scale: 10, originX: 20, originY: 32, stageW: 400, stageH: 240 }
const px = (x: number, y: number) => ({ x: 20 + 10 * x, y: 32 + 10 * y })

const formation: Formation = {
  id: 'f1',
  name: 'One',
  count: 0,
  transitionCounts: 4,
  positions: { a: { x: 10, y: 10 }, b: { x: 30, y: 12 }, c: { x: 5, y: 5 } },
}

/** A stand-in for a canvas dot: it remembers where it was put. */
function fakeNode(at: { x: number; y: number }) {
  const node = {
    at: { ...at },
    x: () => node.at.x,
    y: () => node.at.y,
    position: vi.fn((p: { x: number; y: number }) => void (node.at = { ...p })),
    getLayer: () => ({ batchDraw: vi.fn() }),
  }
  return node
}
const asEvent = (node: ReturnType<typeof fakeNode>) => ({ target: node }) as unknown as Konva.KonvaEventObject<DragEvent>

function setup() {
  const nodes = new Map(Object.entries(formation.positions).map(([id, p]) => [id, fakeNode(px(p.x, p.y))]))
  const onGrab = vi.fn()
  const moveDancers = vi.fn()
  const { result } = renderHook(() =>
    useGroupDrag({
      layout,
      dpr: 1,
      formation,
      stage: { width: 40, depth: 24 },
      nodes: { current: nodes as unknown as Map<Id, Konva.Group> },
      onGrab,
      moveDancers,
    }),
  )
  return { drag: result.current, nodes, onGrab, moveDancers }
}

beforeEach(() => useUi.getState().reset())

describe('useGroupDrag', () => {
  it('moves the selected dots along with the one being dragged, by the same distance', () => {
    useUi.getState().selectDancers(['a', 'c'])
    const { drag, nodes, onGrab } = setup()
    drag.onDragStart('a')
    expect(onGrab).toHaveBeenCalledTimes(1)

    nodes.get('a')!.at = { x: px(10, 10).x + 40, y: px(10, 10).y - 20 } // Konva moved the dragged dot
    drag.onDragMove(asEvent(nodes.get('a')!))
    expect(nodes.get('c')!.at).toEqual({ x: px(5, 5).x + 40, y: px(5, 5).y - 20 })
    expect(nodes.get('b')!.position).not.toHaveBeenCalled() // not selected: stays
  })

  it('stops the whole group at the stage edge, so the dots keep their spacing', () => {
    useUi.getState().selectDancers(['a', 'b'])
    const { drag, nodes } = setup()
    drag.onDragStart('a')
    nodes.get('a')!.at = { x: 9999, y: px(10, 10).y } // dragged far past the right edge
    drag.onDragMove(asEvent(nodes.get('a')!))
    // b is the right-most dot (30 ft): it stops at the edge (40 ft) after moving 10 ft, and a goes with it.
    expect(nodes.get('b')!.at.x).toBe(px(40, 12).x)
    expect(nodes.get('a')!.at.x).toBe(px(20, 10).x)
  })

  it('drags a dot that is not selected on its own', () => {
    useUi.getState().selectDancers(['a', 'b'])
    const { drag, nodes, moveDancers } = setup()
    drag.onDragStart('c')
    nodes.get('c')!.at = px(8, 5)
    drag.onDragMove(asEvent(nodes.get('c')!))
    expect(nodes.get('a')!.position).not.toHaveBeenCalled()
    drag.onDragEnd('c', asEvent(nodes.get('c')!))
    expect(moveDancers).toHaveBeenCalledWith('f1', ['c'], { x: 3, y: 0 })
  })

  it('on release the dragged dot lands on the grid and the others move the same number of feet', () => {
    useUi.getState().selectDancers(['a', 'c'])
    const { drag, nodes, moveDancers } = setup()
    drag.onDragStart('a')
    nodes.get('a')!.at = px(14.4, 7.6) // dropped between whole feet
    drag.onDragMove(asEvent(nodes.get('a')!))
    drag.onDragEnd('a', asEvent(nodes.get('a')!))
    expect(moveDancers).toHaveBeenCalledTimes(1)
    expect(moveDancers).toHaveBeenCalledWith('f1', ['a', 'c'], { x: 4, y: -2 })
    // each dot is put where the store is about to place it
    expect(nodes.get('a')!.at).toEqual(px(14, 8))
    expect(nodes.get('c')!.at).toEqual(px(9, 3))
  })

  it('a drop past the edge is cut back for the whole group when saved', () => {
    useUi.getState().selectDancers(['a', 'b'])
    const { drag, nodes, moveDancers } = setup()
    drag.onDragStart('a')
    nodes.get('a')!.at = px(60, 10)
    drag.onDragEnd('a', asEvent(nodes.get('a')!))
    // the store cuts the move to 10 ft; the dots are shown there straight away
    expect(nodes.get('b')!.at).toEqual(px(40, 12))
    expect(nodes.get('a')!.at).toEqual(px(20, 10))
    expect(moveDancers).toHaveBeenCalledWith('f1', ['a', 'b'], { x: 50, y: 0 })
  })

  it('ignores a move or a drop when no drag was started', () => {
    const { drag, nodes, moveDancers } = setup()
    drag.onDragMove(asEvent(nodes.get('a')!))
    drag.onDragEnd('a', asEvent(nodes.get('a')!))
    expect(moveDancers).not.toHaveBeenCalled()
  })

  it('a drag that has finished does not leak into the next one', () => {
    useUi.getState().selectDancers(['a', 'c'])
    const { drag, nodes, moveDancers } = setup()
    drag.onDragStart('a')
    drag.onDragEnd('a', asEvent(nodes.get('a')!))
    drag.onDragEnd('a', asEvent(nodes.get('a')!))
    expect(moveDancers).toHaveBeenCalledTimes(1)
  })
})
