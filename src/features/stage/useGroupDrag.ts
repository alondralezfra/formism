import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import type Konva from 'konva'
import { snapToDevice } from '../../lib/devicePixels'
import { moveGroup, snapToGrid } from '../../model/formations'
import type { Formation, Id, Point } from '../../model/types'
import { useUi } from '../../store/uiStore'
import type { StageLayout } from './stageLayout'

interface Options {
  layout: StageLayout
  dpr: number
  /** The formation being edited, and the stage size in feet. */
  formation: Formation
  stage: { width: number; depth: number }
  /** The canvas node of each dot, so the others can follow the one being dragged. */
  nodes: RefObject<Map<Id, Konva.Group>>
  /** Called when a dot is grabbed: stops the song and settles on the formation, so the dots are where it puts them. */
  onGrab: () => void
  moveDancers: (formationId: Id, ids: Id[], delta: Point) => void
}

/**
 * Dragging a dot moves every selected dot with it, by the same distance. While dragging the group is cut
 * back at the stage edge as a whole; on release the dragged dot lands on the grid (`snapToGrid`) and the others
 * move by the same number of feet, so they keep their spacing. The store gets one change for the whole drop.
 * The handlers are stable (the dots are memoised); they read the latest layout from a ref.
 */
export function useGroupDrag(options: Options) {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  const drag = useRef<{ ids: Id[]; anchor: Id; start: Map<Id, Point> } | null>(null)

  const toPx = (p: Point) => {
    const { layout, dpr } = latest.current
    return { x: snapToDevice(layout.originX + p.x * layout.scale, dpr), y: snapToDevice(layout.originY + p.y * layout.scale, dpr) }
  }

  const onDragStart = useCallback((anchor: Id) => {
    const { formation, onGrab } = latest.current
    onGrab()
    const picked = useUi.getState().selectedDancerIds
    const ids = (picked.includes(anchor) ? picked : [anchor]).filter((id) => formation.positions[id])
    drag.current = { ids, anchor, start: new Map(ids.map((id) => [id, toPx(formation.positions[id])])) }
  }, [])

  const onDragMove = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    const d = drag.current
    if (!d) return
    const { layout, nodes } = latest.current
    const from = d.start.get(d.anchor)
    if (!from) return
    const starts = [...d.start.values()]
    const xs = starts.map((p) => p.x)
    const ys = starts.map((p) => p.y)
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
    // Cut the move back so the dot nearest each edge stops at it and the rest of the group keeps its shape.
    const dx = clamp(e.target.x() - from.x, layout.originX - Math.min(...xs), layout.originX + layout.stageW - Math.max(...xs))
    const dy = clamp(e.target.y() - from.y, layout.originY - Math.min(...ys), layout.originY + layout.stageH - Math.max(...ys))
    e.target.position({ x: from.x + dx, y: from.y + dy })
    for (const id of d.ids) {
      const start = d.start.get(id)
      if (id !== d.anchor && start) nodes.current.get(id)?.position({ x: start.x + dx, y: start.y + dy })
    }
    e.target.getLayer()?.batchDraw()
  }, [])

  const onDragEnd = useCallback((_id: Id, e: Konva.KonvaEventObject<DragEvent>) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const { layout, formation, stage, nodes, moveDancers } = latest.current
    const origin = formation.positions[d.anchor]
    const dropped = { x: snapToGrid((e.target.x() - layout.originX) / layout.scale), y: snapToGrid((e.target.y() - layout.originY) / layout.scale) }
    const delta = { x: dropped.x - origin.x, y: dropped.y - origin.y }
    // Put every dot where the store is about to place it right away (the store update may not re-render a dot
    // whose resting spot is unchanged), using the same function the store uses.
    const next = moveGroup(formation.positions, d.ids, delta, stage.width, stage.depth)
    for (const id of d.ids) nodes.current.get(id)?.position(toPx(next[id]))
    moveDancers(formation.id, d.ids, delta)
  }, [])

  return { onDragStart, onDragMove, onDragEnd }
}
