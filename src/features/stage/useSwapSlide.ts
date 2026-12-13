import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import Konva from 'konva'
import type { Formation, Id } from '../../model/types'

/** How long the two dots take to trade places (seconds). */
const SLIDE_SECONDS = 0.3

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Options {
  /** The canvas node of each dot (by dancer). */
  nodes: RefObject<Map<Id, Konva.Group>>
  formations: Formation[]
  layerRef: RefObject<Konva.Layer | null>
}

/**
 * Makes two dots slide to each other's places after a swap, instead of jumping.
 *
 * Purely for show: the swap is already saved, and React draws the dots at their new
 * places. This puts each dot back where it was for one moment and tweens it to the place
 * React gave it, so there is no second source of positions (those still come only from
 * `positionsAt`). Skipped for people who ask for reduced motion.
 *
 * Call `start(a, b)` just before the swap is made; it slides when the formations next change.
 */
export function useSwapSlide({ nodes, formations, layerRef }: Options) {
  const pending = useRef<{ id: Id; from: { x: number; y: number } }[] | null>(null)
  const running = useRef<Konva.Tween[]>([])

  /** Jump anything still sliding to its place (a new grab, or another swap, starts from a settled stage). */
  const finish = useCallback(() => {
    for (const t of running.current.splice(0)) {
      t.finish()
      t.destroy()
    }
  }, [])

  const start = useCallback(
    (a: Id, b: Id) => {
      finish()
      pending.current = [a, b].flatMap((id) => {
        const node = nodes.current.get(id)
        return node ? [{ id, from: node.position() }] : []
      })
    },
    [nodes, finish],
  )

  useLayoutEffect(() => {
    const slides = pending.current
    pending.current = null
    if (!slides || prefersReducedMotion()) return
    for (const { id, from } of slides) {
      const node = nodes.current.get(id)
      if (!node) continue
      const to = node.position()
      if (to.x === from.x && to.y === from.y) continue
      node.position(from)
      const tween = new Konva.Tween({
        node,
        duration: SLIDE_SECONDS,
        x: to.x,
        y: to.y,
        easing: Konva.Easings.EaseInOut,
        onFinish: () => {
          running.current = running.current.filter((t) => t !== tween)
          tween.destroy()
        },
      })
      running.current.push(tween)
      tween.play()
    }
    layerRef.current?.batchDraw()
  }, [formations, nodes, layerRef])

  useLayoutEffect(() => finish, [finish])

  return { start, finish }
}
