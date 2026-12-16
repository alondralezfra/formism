# 0043. Paths: arrows for the selected dancers' moves

- Status: Accepted
- Date: 2026-12-14
- Decided with the project owner (plan §8, idea 2, first half). Shaping a path (waypoints, curves) is the second half and is not decided or built.

## Context
Directors ask "does this dancer pass in front of or behind that one?". Every dancer travels in a straight line between two formations (decision 0003), so the answer is already in the saved positions; it only has to be drawn. With many dancers, arrows for everyone would be unreadable.

## Decisions
- **Drawn from the saved positions, never stored.** `travelLegs` in `model/travel.ts` reads the formation being edited and its neighbour and gives one leg per dancer who moves (at least 0.25 ft); `trimSegment` shortens each so the head is not under a dot. Nothing is added to the saved data, so there is no migration, and `positionsAt` is untouched (rule 2: the arrows show the same path the dots will take).
- **Only the selected dancers get an arrow** (nobody selected: nothing). A **Show paths** toggle, off by default, and a choice of **Into this** (from the previous formation to here) or **Out to next** sit over the stage; both are remembered on this device (`pathsShown`, `pathsDirection` in the device preferences, not in the project). The first formation has no arrows into it and the last none out of it.
- **Look:** a line with a head in the dancer's colour, from a faint ghost dot (30% of that colour) where the dancer was (or will be) to the dancer's dot. Drawn in the dancers' layer under the dots (a third canvas costs memory on a phone, decision 0041), takes no clicks, and is hidden while the song plays. It works in Simple and Full projects alike.
- **A hint says why nothing is showing** (`pathsHint`): select dancers, first or last formation, or the selected dancers do not move. The select-dancers line is an introduction, so it stops for good on this device (`pathsHintLearned`) once paths have been on with a dancer selected; the other causes are always explained. The head stops 8 px short of the dot it points at (3 px at the tail) so it does not touch it.
- **Arrows follow the saved positions, so while a dot is being dragged the arrow stays where it was until the dot is dropped.**

## Consequences
- The PDF export (idea 4) can reuse `travelLegs` for its pages.
- Shaped paths will need to change `positionsAt` and the saved data; `travelLegs` would then read the shape.
