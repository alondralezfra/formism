import { memo } from 'react'
import { Arrow, Circle, Group } from 'react-konva'
import type { TravelLeg } from '../../model/travel'
import { trimSegment } from '../../model/travel'

interface TravelPathsProps {
  legs: TravelLeg[]
  /** Feet -> pixel position on the canvas (the same one the dots use). */
  toPx: (x: number, y: number) => { x: number; y: number }
  /** Dot radius in pixels. */
  radius: number
  /** Each dancer's colour right now (by id). */
  fills: Map<string, string>
  /** Used when a dancer has no colour. */
  fallback: string
}

/** How far an arrow starts from the dot it leaves, and stops short of the dot its head points at (pixels, beyond the dot's edge). */
const GAP_TAIL = 3
const GAP_HEAD = 8

/**
 * The selected dancers' moves as arrows: a faint ghost dot where they were (or will be), and a line with a head in the
 * dancer's colour. Drawn under the dots and never takes a click. Memoised: it only redraws when the legs or the layout change.
 */
export const TravelPaths = memo(function TravelPaths({ legs, toPx, radius, fills, fallback }: TravelPathsProps) {
  return (
    <Group listening={false}>
      {legs.map((leg) => {
        const color = fills.get(leg.id) ?? fallback
        const from = toPx(leg.from.x, leg.from.y)
        const to = toPx(leg.to.x, leg.to.y)
        const ghost = toPx(leg.ghost.x, leg.ghost.y)
        const line = trimSegment(from, to, radius + GAP_TAIL, radius + GAP_HEAD)
        return (
          <Group key={leg.id}>
            <Circle x={ghost.x} y={ghost.y} radius={radius} fill={color} opacity={0.3} />
            {line && (
              <Arrow
                points={[line.from.x, line.from.y, line.to.x, line.to.y]}
                stroke={color}
                fill={color}
                strokeWidth={2}
                pointerLength={Math.max(7, radius * 0.7)}
                pointerWidth={Math.max(7, radius * 0.7)}
                lineCap="round"
              />
            )}
          </Group>
        )
      })}
    </Group>
  )
})
