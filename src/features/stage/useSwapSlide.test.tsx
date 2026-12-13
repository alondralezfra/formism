// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import Konva from 'konva'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Formation } from '../../model/types'
import { useSwapSlide } from './useSwapSlide'

const formation = (): Formation => ({ id: 'f', name: 'f', count: 0, transitionCounts: 4, positions: {} })

// A real canvas node (a bare Konva group needs no browser canvas).
const fakeNode = (x: number, y: number) => new Konva.Group({ x, y })

function setup() {
  const a = fakeNode(10, 10)
  const b = fakeNode(50, 10)
  const nodes = { current: new Map([['a', a], ['b', b]]) as never }
  const layer = { batchDraw: vi.fn() }
  const layerRef = { current: layer as never }
  const hook = renderHook((p: { formations: Formation[] }) => useSwapSlide({ nodes, layerRef, ...p }), {
    initialProps: { formations: [formation()] },
  })
  return { a, b, layer, hook }
}

// What React does on a swap: the dots are redrawn at each other's places.
const reactMoves = (a: ReturnType<typeof fakeNode>, b: ReturnType<typeof fakeNode>) => {
  a.x(50)
  b.x(10)
}

describe('useSwapSlide', () => {
  let play: ReturnType<typeof vi.spyOn>
  let reduced = false
  beforeEach(() => {
    reduced = false
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
    play = vi.spyOn(Konva.Tween.prototype, 'play').mockReturnThis()
    vi.spyOn(Konva.Tween.prototype, 'finish').mockReturnThis()
    vi.spyOn(Konva.Tween.prototype, 'destroy').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('puts both dots back where they were and tweens them to their new places', () => {
    const { a, b, hook } = setup()
    hook.result.current.start('a', 'b')
    reactMoves(a, b)
    hook.rerender({ formations: [formation()] })
    expect(a.x()).toBe(10) // back at the start, about to slide to 50
    expect(b.x()).toBe(50)
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('does nothing when no swap was started (any other edit)', () => {
    const { a, b, hook } = setup()
    reactMoves(a, b)
    hook.rerender({ formations: [formation()] })
    expect(a.x()).toBe(50)
    expect(play).not.toHaveBeenCalled()
  })

  it('snaps without sliding for people who ask for reduced motion', () => {
    reduced = true
    const { a, b, hook } = setup()
    hook.result.current.start('a', 'b')
    reactMoves(a, b)
    hook.rerender({ formations: [formation()] })
    expect(a.x()).toBe(50)
    expect(play).not.toHaveBeenCalled()
  })

  it('slides only once per swap', () => {
    const { a, b, hook } = setup()
    hook.result.current.start('a', 'b')
    reactMoves(a, b)
    hook.rerender({ formations: [formation()] })
    hook.rerender({ formations: [formation()] })
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('ignores a dot that is not on the stage', () => {
    const { hook } = setup()
    expect(() => hook.result.current.start('a', 'gone')).not.toThrow()
  })
})
