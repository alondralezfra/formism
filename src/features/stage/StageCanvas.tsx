import { useCallback, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { Layer, Rect, Stage } from 'react-konva'
import type Konva from 'konva'
import { Button } from '../../components/ui/Button'
import { readableOn } from '../../lib/color'
import { snapToDevice } from '../../lib/devicePixels'
import { useDevicePixelRatio } from '../../lib/useDevicePixelRatio'
import { useElementSize } from '../../lib/useElementSize'
import { dancerColorAt, sectionIndexAt } from '../../model/parts'
import { travelLegs } from '../../model/travel'
import { useLayout } from '../../store/layoutStore'
import { positionsAt } from '../../model/playback'
import type { Id } from '../../model/types'
import { useCanvasTheme } from '../../theme/useCanvasTheme'
import { useCurrentFormation, useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { playheadClock, useTransport } from '../../store/transport'
import { DancerDot } from './DancerDot'
import { StageFloor } from './StageFloor'
import { fitStage } from './stageLayout'
import { useBoxSelect } from './useBoxSelect'
import { useDotMotion } from './useDotMotion'
import { useGroupDrag } from './useGroupDrag'
import { usePlayhead } from './usePlayhead'
import { TravelPaths } from './TravelPaths'
import { useSwapSlide } from './useSwapSlide'

/** Dot diameter in feet. Kept below the grid spacing (2 ft) so a dot always fits in a grid square. */
const DOT_FEET = 1.2

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/**
 * The stage: floor, grid and dancers.
 *
 * Performance shape (see docs/features/stage.md): this component renders when
 * something *structural* changes (an edit, the selection, the size, entering a new
 * section), never once per animation frame. Frame-by-frame motion goes through the
 * playhead clock and `useDotMotion`, which moves the dots on the canvas directly.
 */
export function StageCanvas() {
  const [containerRef, size] = useElementSize<HTMLDivElement>()
  const theme = useCanvasTheme()
  const dpr = useDevicePixelRatio()
  const stageRef = useRef<Konva.Stage>(null)
  const dancerLayerRef = useRef<Konva.Layer>(null)
  const boxRef = useRef<Konva.Rect>(null)
  // Konva reads the pixel ratio once, when a layer is created. After browser zoom (which changes it)
  // the layers would keep their old resolution and the browser would stretch them: blurry text and lines.
  useLayoutEffect(() => {
    for (const layer of stageRef.current?.getLayers() ?? []) {
      layer.getCanvas().setPixelRatio(dpr)
      layer.batchDraw()
    }
  }, [dpr])
  const stage = useProject((s) => s.stage)
  const dancers = useProject((s) => s.dancers)
  const formations = useProject((s) => s.formations)
  const mode = useProject((s) => s.mode)
  const parts = useProject((s) => s.parts)
  const sections = useProject((s) => s.sections)
  const assignments = useProject((s) => s.assignments)
  const moveDancers = useProject((s) => s.moveDancers)
  const swapDancers = useProject((s) => s.swapDancers)
  const selectedDancerIds = useUi((s) => s.selectedDancerIds)
  const toggleDancer = useUi((s) => s.toggleDancer)
  const formation = useCurrentFormation()

  // Pixels per foot, chosen so the whole stage fits in the available space.
  const layout = fitStage(size, stage, dpr)
  const { scale, originX, originY } = layout

  // Dots are drawn on whole device pixels so their edges and text stay sharp.
  const toDotPx = (x: number, y: number) => ({
    x: snapToDevice(originX + x * scale, dpr),
    y: snapToDevice(originY + y * scale, dpr),
  })

  // The count the stage is showing, kept outside React. A glide moves it every
  // frame; the dots follow it directly (useDotMotion). Order matters: the motion
  // hook must run before the one that starts a glide.
  const clock = playheadClock // shared with the timeline and driven by the song while it plays (store/transport.ts)
  const playing = useTransport((s) => s.playing)
  const selectionSource = useUi((s) => s.selectionSource)
  const registerDot = useDotMotion({ clock, formations, toDotPx, layerRef: dancerLayerRef })
  // The canvas node of each dot, so the dots of a selected group can follow the one being dragged.
  const dotNodes = useRef(new Map<Id, Konva.Group>())
  const handleNode = useCallback(
    (id: Id, node: Konva.Group | null) => {
      registerDot(id, node)
      if (node) dotNodes.current.set(id, node)
      else dotNodes.current.delete(id)
    },
    [registerDot],
  )
  const { settle } = usePlayhead(clock, formations, formation, {
    frozen: playing,
    followedPlayhead: selectionSource === 'playhead',
  })
  // Grabbing a dot (or swapping) stops the song and settles on the selected formation, so what you change is in that formation.
  const { start: startSwapSlide, finish: finishSlide } = useSwapSlide({ nodes: dotNodes, formations, layerRef: dancerLayerRef })
  const handleGrab = useCallback(() => {
    useTransport.getState().pause()
    finishSlide()
    settle()
  }, [settle, finishSlide])
  const drag = useGroupDrag({ layout, dpr, formation, stage, nodes: dotNodes, onGrab: handleGrab, moveDancers })
  const box = useBoxSelect({ layout, formations, clock, boxRef })

  // React only learns which section the playhead is in (that decides the dot
  // colours), so it re-renders when a glide crosses a section boundary, not every frame.
  const sectionIndex = useSyncExternalStore(clock.subscribe, () => sectionIndexAt(sections, clock.get()))
  const sectionStart = sections[sectionIndex]?.startCount ?? 0

  // Where each dot is when this renders: wherever the playhead is (usually on the selected formation, but
  // it can be part-way along a transition after the song is paused). While it moves, the dots are moved directly.
  const playheadCount = clock.get()
  const resting = useMemo(() => positionsAt(formations, playheadCount), [formations, playheadCount])

  // Each dancer's colours in the current section, worked out once per change, not per frame.
  const looks = useMemo(
    () =>
      new Map(
        dancers.map((d) => {
          const color = dancerColorAt({ mode, sections, parts, assignments }, d, sectionStart)
          const fill = color ? theme.parts[color] : theme.unassigned
          return [d.id, { fill, textColor: color ? readableOn(fill) : theme.dotText }] as const
        }),
      ),
    [dancers, mode, sections, parts, assignments, sectionStart, theme],
  )

  // Dots and labels scale with the stage, so they shrink on smaller screens.
  const radius = snapToDevice((DOT_FEET / 2) * scale, dpr)
  const labelSize = Math.round(clamp(scale * 0.55, 8, 12))

  // The selected dancers who are still in the project (an id can outlive a removed dancer).
  const selected = useMemo(() => new Set(selectedDancerIds.filter((id) => dancers.some((d) => d.id === id))), [selectedDancerIds, dancers])
  const pair = selected.size === 2 ? [...selected] : null

  // Arrows for the selected dancers' move into this formation or out of it, when the person turned them on (not while the song plays).
  const pathsShown = useLayout((s) => s.pathsShown)
  const pathsDirection = useLayout((s) => s.pathsDirection)
  const legs = useMemo(
    () => (pathsShown && !playing ? travelLegs(formations, formation.id, pathsDirection, [...selected]) : []),
    [pathsShown, playing, formations, formation.id, pathsDirection, selected],
  )
  const fills = useMemo(() => new Map([...looks].map(([id, look]) => [id, look.fill])), [looks])

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {size.width > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          onMouseDown={box.onPointerDown}
          onTouchStart={box.onPointerDown}
          onMouseMove={box.onPointerMove}
          onTouchMove={box.onPointerMove}
          onMouseUp={box.onPointerEnd}
          onTouchEnd={box.onPointerEnd}
          onMouseLeave={box.onPointerEnd}
        >
          <StageFloor layout={layout} stage={stage} theme={theme} dpr={dpr} />

          <Layer ref={dancerLayerRef}>
            {legs.length > 0 && <TravelPaths legs={legs} toPx={toDotPx} radius={radius} fills={fills} fallback={theme.unassigned} />}
            {dancers.map((d) => {
              const pos = resting[d.id]
              if (!pos) return null
              const px = toDotPx(pos.x, pos.y)
              const look = looks.get(d.id)!
              return (
                <DancerDot
                  key={d.id}
                  dancer={d}
                  x={px.x}
                  y={px.y}
                  radius={radius}
                  labelSize={labelSize}
                  fill={look.fill}
                  textColor={look.textColor}
                  selected={selected.has(d.id)}
                  theme={theme}
                  onNode={handleNode}
                  onToggle={toggleDancer}
                  onDragStart={drag.onDragStart}
                  onDragMove={drag.onDragMove}
                  onDragEnd={drag.onDragEnd}
                />
              )
            })}
            {/* The box drawn while dragging on the floor, above the dots; moved directly on the canvas (useBoxSelect). */}
            <Rect ref={boxRef} visible={false} listening={false} stroke={theme.dotSelected} strokeWidth={1.5} dash={[6, 4]} />
          </Layer>
        </Stage>
      )}
      {dancers.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-lg bg-surface/90 px-4 py-2 text-sm text-muted-foreground shadow">
            Add dancers in the left panel to place them on stage.
          </p>
        </div>
      )}
      {pair && (
        <Button
          className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2"
          onClick={() => {
            handleGrab()
            startSwapSlide(pair[0], pair[1])
            swapDancers(formation.id, pair[0], pair[1])
          }}
        >
          Swap positions
        </Button>
      )}
    </div>
  )
}
