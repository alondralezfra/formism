import type { CSSProperties } from 'react'

/**
 * One shape of a `Drawing`, in the drawing's own units. Colours are CSS values, so theme tokens work
 * ('var(--stage-grid)'): they are applied as styles, which is what resolves a variable in an SVG.
 */
export type Shape =
  | { kind: 'rect'; x: number; y: number; width: number; height: number; style: CSSProperties }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; style: CSSProperties }
  | { kind: 'circle'; cx: number; cy: number; r: number; style: CSSProperties }
  | { kind: 'polygon'; points: [number, number][]; style: CSSProperties }
  /** Centred on x and y. */
  | { kind: 'text'; x: number; y: number; text: string; size: number; bold?: boolean; style: CSSProperties }

interface DrawingProps {
  /** What the picture shows, for someone who cannot see it. */
  label: string
  viewBox: { x: number; y: number; width: number; height: number }
  /** Drawn in order: later shapes are on top. */
  shapes: Shape[]
  className?: string
}

function draw(shape: Shape, key: number) {
  switch (shape.kind) {
    case 'rect':
      return <rect key={key} x={shape.x} y={shape.y} width={shape.width} height={shape.height} style={shape.style} />
    case 'line':
      return <line key={key} x1={shape.x1} y1={shape.y1} x2={shape.x2} y2={shape.y2} style={shape.style} />
    case 'circle':
      return <circle key={key} cx={shape.cx} cy={shape.cy} r={shape.r} style={shape.style} />
    case 'polygon':
      return <polygon key={key} points={shape.points.map((p) => p.join(',')).join(' ')} style={shape.style} />
    case 'text':
      return (
        <text
          key={key}
          x={shape.x}
          y={shape.y}
          fontSize={shape.size}
          fontWeight={shape.bold ? 700 : 400}
          textAnchor="middle"
          dominantBaseline="central"
          style={shape.style}
        >
          {shape.text}
        </text>
      )
  }
}

/** A vector picture built from a list of shapes: sharp at any size and on paper. It scales to the width it is given. */
export function Drawing({ label, viewBox, shapes, className }: DrawingProps) {
  return (
    <svg role="img" aria-label={label} viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`} className={className}>
      {shapes.map(draw)}
    </svg>
  )
}
