# 0041. Selecting several dancers, moving them together, swapping two, and a 1 ft snap

- Status: Accepted
- Date: 2026-12-11
- Decided with the project owner; the plan (§8, "Stage editing enhancements") has the requests and the answers.

## Context
The stage selected one dancer at a time, a drag moved one dot, and dots snapped to 0.5 ft on a grid drawn every 2 ft, so a dancer could sit a quarter of a grid square off a line. The owner wants to move groups, trade two dancers' places, and place dancers only on a grid line or halfway between.

## Decisions
- **The selection is a list, and several dancers is the default.** `uiStore.selectedDancerIds` holds the selected dancers in the order they were chosen (the last is the most recent). Pressing a dot that is not selected adds it at once, so it can be dragged with the group; a tap on a selected dot removes it; a tap on empty stage clears the selection. Screen state only: nothing saved changes, so there is no migration.
- **A drag moves the whole group by the same amount** (`useGroupDrag`). While dragging, the move is cut back so the group stops at the stage edge as a whole and keeps its shape. On release the *dragged* dot lands on the grid and the others move by the same number of feet, and the store gets one change (`moveDancers`), so it is one undo step. Dragging a dot that was not selected adds it to the group first (pressing it selects it), so it moves with the others.
- **A box drawn on the floor selects the dancers inside it and replaces the selection** (`useBoxSelect`). A press must start on the floor itself, not on a dot or on the margin around it; a press on the margin only clears the selection. The page is not scrolled by a drag on the floor; everything outside the stage canvas (the bars and panels) scrolls as before. The box is a Konva rectangle moved directly on the canvas, never through React state, so a drag costs no re-renders (decision 0014). It is drawn in the dancers' layer: a separate layer was a third canvas, which costs memory on a phone. Grid lines and labels no longer take clicks (`listening={false}`), so pressing on a grid line starts a box or clears the selection like the floor beside it.
- **Swap** appears when exactly two selected dancers are in the project, and exchanges their places in the *current formation only* (`swapDancers`). Their travel into and out of that formation changes with it, because travel is always recomputed from the formations' positions; no other formation is touched. One undo step. The song is paused first, like grabbing a dot.
- **Swapped dancers keep their own parts and colours, and the dots slide.** Parts are assigned to dancers per section, so swapping positions never touches them (decided with the owner, who was offered "parts follow the positions" and "ask when they differ"). On the Swap press the two dots slide to each other's places over 0.3 s (`useSwapSlide`): it puts each dot back for one moment and tweens it to the place React drew, so it is for show only, adds no second source of positions (rule 2 still holds: the saved positions are the new ones at once), and is skipped under `prefers-reduced-motion`. Undo and redo do not slide.
- **One snap, in `model/formations.ts`:** `SNAP_FEET = 1` (a grid line, or halfway between), used by dragging and by where a new dancer goes (`defaultSpot`). Positions saved earlier at 0.5 ft stay as they are; a group moved by a whole number of feet keeps their offsets.
- **The pure parts are in `model/`** (`moveGroup`, `swapPositions`, `dancersInRect`, `snapToGrid`) with tests; the hooks and `StageCanvas` only wire them to the canvas.

## Consequences
- The one-dancer API (`selectDancer`, `selectedDancerId`, `moveDancer`) is gone; the dancer list highlights every selected row and clicking a row toggles it.
- A person who wants to move one dancer alone taps empty stage first (or taps the selected dots off). This follows from making several-at-once the default.
- Touch: the box needs a one-finger drag on the floor; a press on a dot still moves it. Not yet tried on a real phone.
- Not done: moving a selection with the arrow keys, select-all, and a "select this part" shortcut.
