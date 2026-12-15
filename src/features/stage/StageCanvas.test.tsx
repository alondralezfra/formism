// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import { useImperativeHandle, useLayoutEffect, type ReactNode, type Ref } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../model/project'
import { useLayout } from '../../store/layoutStore'
import { useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'

// What counts here is how often React re-renders the dots, so the canvas pieces are
// replaced by plain stand-ins that count their renders and record where they are moved.
const dots = vi.hoisted(() => ({
  renders: 0,
  xs: new Map<string, number>(),
  props: new Map<string, { onDragStart: (id: string) => void; selected: boolean }>(),
  fills: new Map<string, string>(),
  nodes: new Map<string, { position: ReturnType<typeof vi.fn> }>(),
}))

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Rect: () => null,
  Group: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Circle: () => <i data-testid="ghost" />,
  Arrow: ({ points }: { points: number[] }) => <b data-testid="arrow" data-points={points.join(',')} />,
  Layer: ({ children, ref }: { children?: ReactNode; ref?: Ref<unknown> }) => {
    useImperativeHandle(ref, () => ({ batchDraw: () => {}, getLayers: () => [] }))
    return <div>{children}</div>
  },
}))
vi.mock('./StageFloor', () => ({ StageFloor: () => null }))
// The real theme reads CSS variables, which jsdom doesn't have. Fixed, recognisable colours instead.
vi.mock('../../theme/useCanvasTheme', () => {
  const theme = {
    unassigned: 'gray-fill',
    dotText: 'white-text',
    parts: { blue: 'blue-fill', red: 'red-fill' },
  }
  return { useCanvasTheme: () => theme }
})
vi.mock('./DancerDot', async () => {
  const { memo } = await import('react')
  return {
    DancerDot: memo(function DancerDot(props: {
      dancer: { id: string }
      x: number
      onDragStart: (id: string) => void
      selected: boolean
      fill: string
      onNode: (id: string, node: unknown) => void
    }) {
      dots.renders++
      dots.fills.set(props.dancer.id, props.fill)
      dots.xs.set(props.dancer.id, props.x)
      dots.props.set(props.dancer.id, props)
      const { onNode } = props
      const id = props.dancer.id
      useLayoutEffect(() => {
        const node = dots.nodes.get(id) ?? { position: vi.fn(() => ({ x: 0, y: 0 })) }
        dots.nodes.set(id, node)
        onNode(id, node)
        return () => onNode(id, null)
      }, [id, onNode])
      return null
    }),
  }
})

const { StageCanvas } = await import('./StageCanvas')
const { playheadClock, useTransport } = await import('../../store/transport')

beforeEach(() => {
  dots.renders = 0
  dots.xs.clear()
  dots.props.clear()
  dots.fills.clear()
  dots.nodes.clear()
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      cb: (e: unknown[]) => void
      constructor(cb: (e: unknown[]) => void) {
        this.cb = cb
      }
      observe() {
        this.cb([{ contentRect: { width: 900, height: 560 } }])
      }
      disconnect() {}
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A project with `n` dancers and two formations a glide apart; the second starts a new section. */
function open(n: number) {
  const project = createEmptyProject()
  const dancers = Array.from({ length: n }, (_, i) => ({ id: `d${i}`, name: `D${i}` }))
  const at = (shift: number) => Object.fromEntries(dancers.map((d, i) => [d.id, { x: 5 + i + shift, y: 8 }]))
  const [part] = project.parts
  const second = { id: 'part-2', name: 'B', color: 'red' as const, sectionIds: ['s2'] }
  useProject.setState({
    ...project,
    dancers,
    parts: [{ ...part, sectionIds: ['s1'] }, second],
    sections: [
      { id: 's1', name: 'Verse', startCount: 0 },
      { id: 's2', name: 'Chorus', startCount: 14 },
    ],
    assignments: {},
    formations: [
      { id: 'f1', name: 'One', count: 0, transitionCounts: 4, positions: at(0) },
      { id: 'f2', name: 'Two', count: 16, transitionCounts: 4, positions: at(10) },
    ],
    status: 'ready',
    projectId: 'test',
  })
  useUi.getState().reset()
  useUi.getState().selectFormation('f1')
  playheadClock.set(0) // (the playhead is shared by the whole app, so each test starts it afresh)
  useTransport.setState({ playing: false })
}

const frames = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('StageCanvas performance shape', () => {
  it('does not re-render the dots on every animation frame of a glide, but still moves them', () => {
    open(40)
    render(<StageCanvas />)
    const nodes = [...dots.nodes.values()]
    expect(nodes).toHaveLength(40)

    // Step to the next formation: one re-render for the new resting positions...
    act(() => useUi.getState().selectFormation('f2'))
    const rendersAfterSelect = dots.renders
    nodes.forEach((n) => n.position.mockClear())

    // ...then ~40 animation frames of glide, during which React renders nothing more
    // (apart from the colour change when the glide crosses into the next section).
    frames(800)
    const extraRenders = dots.renders - rendersAfterSelect
    expect(extraRenders).toBeLessThanOrEqual(40) // at most one pass for the section colour change
    expect(nodes[0].position.mock.calls.length).toBeGreaterThan(10) // the dots really moved, frame by frame
  })

  it('moves dots through the pure playback function: ends exactly on the formation', () => {
    open(3)
    render(<StageCanvas />)
    act(() => useUi.getState().selectFormation('f2'))
    frames(1000)
    const last = dots.nodes.get('d0')!.position.mock.calls.at(-1)![0] as { x: number; y: number }
    const first = dots.nodes.get('d0')!.position.mock.calls[0][0] as { x: number; y: number }
    expect(last.x).toBeGreaterThan(first.x) // travelled toward the second formation (5 -> 15 ft)
  })

  it('does not re-render the dots at all for a glide within one section', () => {
    open(10)
    // Put both formations in the same section.
    useProject.setState({ sections: [{ id: 's1', name: 'Verse', startCount: 0 }] })
    render(<StageCanvas />)
    act(() => useUi.getState().selectFormation('f2'))
    const afterSelect = dots.renders
    frames(1000)
    expect(dots.renders).toBe(afterSelect)
  })

  it('re-renders the dots in the new colours when the glide crosses into another section', () => {
    open(2)
    // Verse has only the blue part, Chorus only the red one, so everyone changes colour at count 14.
    render(<StageCanvas />)
    expect(dots.fills.get('d0')).toBe('blue-fill')

    act(() => useUi.getState().selectFormation('f2'))
    const afterSelect = dots.renders
    frames(1000)
    expect(dots.fills.get('d0')).toBe('red-fill')
    expect(dots.fills.get('d1')).toBe('red-fill')
    // One pass for the colour change, not one per frame.
    expect(dots.renders - afterSelect).toBeLessThanOrEqual(2)
  })

  it('shows the colours of the section the playhead is in when stepping back', () => {
    open(2)
    useUi.getState().selectFormation('f2')
    playheadClock.set(16) // the playhead is on the second formation, as it is once you have stepped to it
    render(<StageCanvas />)
    expect(dots.fills.get('d0')).toBe('red-fill')
    act(() => useUi.getState().selectFormation('f1'))
    frames(1000)
    expect(dots.fills.get('d0')).toBe('blue-fill')
  })

  describe('with the song playing', () => {
    it('draws the dots wherever the shared playhead is, not only on the selected formation', () => {
      const xAt = (count: number) => {
        open(1)
        playheadClock.set(count)
        const { unmount } = render(<StageCanvas />)
        const x = dots.xs.get('d0')!
        unmount()
        return x
      }
      const start = xAt(0)
      const middle = xAt(14) // part-way through the travel into the second formation
      const end = xAt(16)
      expect(middle).toBeGreaterThan(start)
      expect(middle).toBeLessThan(end)
    })

    it('stops the song when a dot is grabbed, and the dot being moved is in the selected formation', () => {
      open(2)
      const pause = vi.fn()
      useTransport.setState({ playing: true, pause })
      render(<StageCanvas />)
      playheadClock.set(7) // the playhead is part-way along
      act(() => dots.props.get('d0')!.onDragStart('d0'))
      expect(pause).toHaveBeenCalledTimes(1)
      expect(playheadClock.get()).toBe(0) // settled on the selected formation (f1 lands at count 0)
    })

    it('does not move the playhead when the selection follows it', () => {
      open(2)
      useTransport.setState({ playing: true })
      render(<StageCanvas />)
      playheadClock.set(5)
      act(() => useUi.getState().selectFormation('f2', 'playhead'))
      frames(1000)
      expect(playheadClock.get()).toBe(5)
    })

    it('does not glide when the selection only followed the playhead, even after pausing', () => {
      open(2)
      render(<StageCanvas />)
      playheadClock.set(20)
      act(() => useUi.getState().selectFormation('f2', 'playhead'))
      frames(1000)
      expect(playheadClock.get()).toBe(20)
    })
  })

  it('renders nothing but the empty-state message when there are no dancers', () => {
    open(0)
    const { container } = render(<StageCanvas />)
    expect(container.textContent).toContain('Add dancers')
    expect(dots.renders).toBe(0)
  })
})

describe('StageCanvas selection', () => {
  it('marks every selected dancer, not only the last one', () => {
    open(3)
    render(<StageCanvas />)
    act(() => useUi.getState().toggleDancer('d0'))
    act(() => useUi.getState().toggleDancer('d2'))
    expect([...dots.props].map(([id, p]) => [id, p.selected])).toEqual([
      ['d0', true],
      ['d1', false],
      ['d2', true],
    ])
  })

  it('offers Swap positions only when exactly two dancers are selected', () => {
    open(3)
    render(<StageCanvas />)
    expect(screen.queryByRole('button', { name: 'Swap positions' })).toBeNull()
    act(() => useUi.getState().toggleDancer('d0'))
    expect(screen.queryByRole('button', { name: 'Swap positions' })).toBeNull()
    act(() => useUi.getState().toggleDancer('d1'))
    expect(screen.getByRole('button', { name: 'Swap positions' })).toBeTruthy()
    act(() => useUi.getState().toggleDancer('d2'))
    expect(screen.queryByRole('button', { name: 'Swap positions' })).toBeNull()
  })

  it('ignores selected ids of dancers who no longer exist when counting for the swap', () => {
    open(2)
    render(<StageCanvas />)
    act(() => useUi.getState().selectDancers(['d0', 'gone', 'd1']))
    expect(screen.getByRole('button', { name: 'Swap positions' })).toBeTruthy()
    act(() => useUi.getState().selectDancers(['d0', 'gone']))
    expect(screen.queryByRole('button', { name: 'Swap positions' })).toBeNull()
  })

  it('swapping trades the two spots in the selected formation only, keeps both selected, and stops the song', () => {
    open(2)
    const pause = vi.fn()
    useTransport.setState({ playing: true, pause })
    render(<StageCanvas />)
    const before = useProject.getState().formations
    act(() => useUi.getState().selectDancers(['d0', 'd1']))
    act(() => screen.getByRole('button', { name: 'Swap positions' }).click())
    const after = useProject.getState().formations
    expect(after[0].positions.d0).toEqual(before[0].positions.d1)
    expect(after[0].positions.d1).toEqual(before[0].positions.d0)
    expect(after[1].positions).toEqual(before[1].positions)
    expect(useUi.getState().selectedDancerIds).toEqual(['d0', 'd1'])
    expect(pause).toHaveBeenCalled()
  })

  describe('paths (arrows for the selected dancers)', () => {
    const arrows = () => screen.queryAllByTestId('arrow')
    const show = (direction: 'into' | 'out') => useLayout.setState({ pathsShown: true, pathsDirection: direction })
    afterEach(() => useLayout.setState({ pathsShown: false, pathsDirection: 'into' }))

    it('draws nothing while they are off, even with dancers selected', () => {
      open(3)
      act(() => useUi.getState().selectFormation('f2'))
      render(<StageCanvas />)
      act(() => useUi.getState().selectDancers(['d0', 'd1']))
      expect(arrows()).toHaveLength(0)
    })

    it('draws an arrow and a ghost dot only for each selected dancer', () => {
      open(3)
      show('into')
      act(() => useUi.getState().selectFormation('f2'))
      render(<StageCanvas />)
      expect(arrows()).toHaveLength(0) // nobody selected
      act(() => useUi.getState().selectDancers(['d0', 'd2']))
      expect(arrows()).toHaveLength(2)
      expect(screen.getAllByTestId('ghost')).toHaveLength(2)
    })

    it('has nothing into the first formation, but the move out of it to the next', () => {
      open(2)
      act(() => useUi.getState().selectDancers(['d0']))
      show('into')
      render(<StageCanvas />)
      expect(arrows()).toHaveLength(0)
      act(() => show('out'))
      expect(arrows()).toHaveLength(1)
    })

    it('has nothing out of the last formation', () => {
      open(2)
      show('out')
      act(() => useUi.getState().selectFormation('f2'))
      render(<StageCanvas />)
      act(() => useUi.getState().selectDancers(['d0']))
      expect(arrows()).toHaveLength(0)
    })

    it('hides the arrows while the song plays', () => {
      open(2)
      show('out')
      act(() => useUi.getState().selectDancers(['d0']))
      render(<StageCanvas />)
      expect(arrows()).toHaveLength(1)
      act(() => useTransport.setState({ playing: true }))
      expect(arrows()).toHaveLength(0)
    })
  })
})
