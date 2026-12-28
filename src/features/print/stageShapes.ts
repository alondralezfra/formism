// A page's stage as shapes for `Drawing`, in feet. Laid out like the Stage tab: upstage at the top, audience at the bottom.

import type { Shape } from '../../components/ui/Drawing'
import type { HandoutPage } from '../../model/handout'
import { trimSegment } from '../../model/travel'
import type { PartColorId, Point, StageSettings } from '../../model/types'
import { labelSpots } from './labelSpots'

const DOT_RADIUS = 0.8
/** Grid line spacing in feet, as on the Stage tab. */
const GRID_FEET = 2
/** Room around the floor for the labels and for names beside the edges. */
const MARGIN = { x: 2.5, top: 2, bottom: 3 }

export const stageViewBox = (stage: StageSettings) => ({
  x: -MARGIN.x,
  y: -MARGIN.top,
  width: stage.width + MARGIN.x * 2,
  height: stage.depth + MARGIN.top + MARGIN.bottom,
})

const colorOf = (color: PartColorId | null) => (color ? `var(--part-${color})` : 'var(--dot-unassigned)')

function floor({ width, depth }: StageSettings): Shape[] {
  const shapes: Shape[] = [
    { kind: 'rect', x: 0, y: 0, width, height: depth, style: { fill: 'var(--stage-floor)', stroke: 'var(--stage-outline)', strokeWidth: 0.1 } },
  ]
  const grid = { stroke: 'var(--stage-grid)', strokeWidth: 0.06 }
  const centre = { stroke: 'var(--stage-grid-center)', strokeWidth: 0.1, strokeDasharray: '0.4 0.3' }
  for (let x = GRID_FEET; x < width; x += GRID_FEET) shapes.push({ kind: 'line', x1: x, y1: 0, x2: x, y2: depth, style: x === width / 2 ? centre : grid })
  for (let y = GRID_FEET; y < depth; y += GRID_FEET) shapes.push({ kind: 'line', x1: 0, y1: y, x2: width, y2: y, style: grid })
  const label = { fill: 'var(--muted-foreground)', letterSpacing: '0.15em' }
  shapes.push(
    { kind: 'text', x: width / 2, y: -1, text: 'UPSTAGE', size: 0.8, style: label },
    { kind: 'text', x: width / 2, y: depth + 2.2, text: 'AUDIENCE', size: 0.8, style: label },
  )
  return shapes
}

/** An arrow from where a dancer was to where they are, stopping short of both dots. */
function arrow(from: Point, to: Point): Shape[] {
  // Dark for everyone: a yellow or sky-blue line all but vanishes on paper, and the ghost dot already says whose it is.
  const color = 'var(--muted-foreground)'
  const line = trimSegment(from, to, DOT_RADIUS + 0.2, DOT_RADIUS + 0.3)
  if (!line) return []
  const angle = Math.atan2(line.to.y - line.from.y, line.to.x - line.from.x)
  const back = (turn: number): [number, number] => [line.to.x - 0.7 * Math.cos(angle + turn), line.to.y - 0.7 * Math.sin(angle + turn)]
  return [
    { kind: 'line', x1: line.from.x, y1: line.from.y, x2: line.to.x, y2: line.to.y, style: { stroke: color, strokeWidth: 0.14 } },
    { kind: 'polygon', points: [[line.to.x, line.to.y], back(0.45), back(-0.45)], style: { fill: color } },
  ]
}

export function stageShapes(stage: StageSettings, page: HandoutPage): Shape[] {
  const colors = new Map(page.dots.map((d) => [d.id, colorOf(d.color)]))
  const moves = page.legs.flatMap((leg): Shape[] => {
    const color = colors.get(leg.id) ?? colorOf(null)
    return [{ kind: 'circle', cx: leg.ghost.x, cy: leg.ghost.y, r: DOT_RADIUS, style: { fill: color, opacity: 0.3 } }, ...arrow(leg.from, leg.to)]
  })
  // A ring in the part's colour around a white middle: the initials stay readable on any colour, and in black and white.
  const dots = page.dots.flatMap((d): Shape[] => [
    { kind: 'circle', cx: d.x, cy: d.y, r: DOT_RADIUS, style: { fill: colorOf(d.color) } },
    { kind: 'circle', cx: d.x, cy: d.y, r: DOT_RADIUS * 0.72, style: { fill: 'var(--stage-floor)' } },
    { kind: 'text', x: d.x, y: d.y, text: d.label, size: d.label.length > 2 ? 0.5 : 0.65, bold: true, style: { fill: 'var(--foreground)' } },
  ])
  // Names go last so a neighbouring dot never covers one.
  const named = page.dots.flatMap(({ name, ...d }) => (name === null ? [] : [{ ...d, name }]))
  const spots = labelSpots(named, new Map(page.legs.map((leg) => [leg.id, leg.from])))
  const names = named.map((d): Shape => ({
    kind: 'text',
    ...spots.get(d.id)!,
    text: d.name,
    size: 0.7,
    style: { fill: 'var(--foreground)', stroke: 'var(--stage-floor)', strokeWidth: 0.2, paintOrder: 'stroke' },
  }))
  return [...floor(stage), ...moves, ...dots, ...names]
}
