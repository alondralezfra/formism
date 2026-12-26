// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Drawing } from './Drawing'

describe('Drawing', () => {
  it('is an image with a name, drawing each shape in order', () => {
    render(
      <Drawing
        label="A test picture"
        viewBox={{ x: -1, y: 0, width: 10, height: 5 }}
        shapes={[
          { kind: 'rect', x: 0, y: 0, width: 4, height: 2, style: { fill: 'var(--stage-floor)' } },
          { kind: 'line', x1: 0, y1: 0, x2: 1, y2: 1, style: {} },
          { kind: 'circle', cx: 1, cy: 1, r: 1, style: {} },
          { kind: 'polygon', points: [[0, 0], [1, 0], [1, 1]], style: {} },
          { kind: 'text', x: 2, y: 2, text: 'Ana', size: 1, bold: true, style: {} },
        ]}
      />,
    )
    const picture = screen.getByRole('img', { name: 'A test picture' })
    expect(picture).toHaveAttribute('viewBox', '-1 0 10 5')
    expect([...picture.children].map((c) => c.tagName)).toEqual(['rect', 'line', 'circle', 'polygon', 'text'])
    expect(picture.querySelector('polygon')).toHaveAttribute('points', '0,0 1,0 1,1')
    expect(picture.querySelector('rect')).toHaveAttribute('style', 'fill: var(--stage-floor);')
    expect(picture).toHaveTextContent('Ana')
  })
})
