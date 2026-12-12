import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import type Konva from 'konva'
import { dancersInRect } from '../../model/formations'
import { positionsAt } from '../../model/playback'
import type { Formation } from '../../model/types'
import type { PlayheadClock } from '../../lib/playheadClock'
import { useUi } from '../../store/uiStore'
import type { StageLayout } from './stageLayout'

/** A press that moves less than this many pixels is a tap, not a box. */
const MIN_BOX_PX = 5

interface Options {
  layout: StageLayout
  formations: Formation[]
  clock: PlayheadClock
  /** The rectangle drawn while dragging; it is moved directly on the canvas, never through React state. */
  boxRef: RefObject<Konva.Rect | null>
}

/**
 * Dragging on the stage floor draws a box and selects the dancers inside it (replacing the selection).
 * A tap on the floor, or on the margin around it, clears the selection. A press on a dot is the dot's own
 * (it is moved or toggled there). Presses outside the floor never start a box, so the page can still scroll there.
 */
export function useBoxSelect(options: Options) {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  const box = useRef<{ x: number; y: number; toX: number; toY: number; moved: boolean } | null>(null)

  const hide = () => {
    const rect = latest.current.boxRef.current
    if (!rect) return
    rect.visible(false)
    rect.getLayer()?.batchDraw()
  }

  const onPointerDown = useCallback((e: Konva.KonvaEventObject<Event>) => {
    const stage = e.target.getStage()
    const pos = stage?.getPointerPosition()
    if (e.target.name() === 'floor' && pos) box.current = { x: pos.x, y: pos.y, toX: pos.x, toY: pos.y, moved: false }
    else if (e.target === stage) useUi.getState().clearSelection()
  }, [])

  const onPointerMove = useCallback((e: Konva.KonvaEventObject<Event>) => {
    const b = box.current
    const pos = e.target.getStage()?.getPointerPosition()
    if (!b || !pos) return
    b.toX = pos.x
    b.toY = pos.y
    if (!b.moved && Math.hypot(pos.x - b.x, pos.y - b.y) < MIN_BOX_PX) return
    b.moved = true
    const rect = latest.current.boxRef.current
    if (!rect) return
    rect.setAttrs({ visible: true, x: Math.min(b.x, b.toX), y: Math.min(b.y, b.toY), width: Math.abs(b.toX - b.x), height: Math.abs(b.toY - b.y) })
    rect.getLayer()?.batchDraw()
  }, [])

  const onPointerEnd = useCallback(() => {
    const b = box.current
    box.current = null
    if (!b) return
    hide()
    const { layout, formations, clock } = latest.current
    if (!b.moved) {
      useUi.getState().clearSelection()
      return
    }
    const toFeet = (px: number, origin: number) => (px - origin) / layout.scale
    const inside = dancersInRect(positionsAt(formations, clock.get()), {
      x1: toFeet(b.x, layout.originX),
      y1: toFeet(b.y, layout.originY),
      x2: toFeet(b.toX, layout.originX),
      y2: toFeet(b.toY, layout.originY),
    })
    useUi.getState().selectDancers(inside)
  }, [])

  return { onPointerDown, onPointerMove, onPointerEnd }
}
