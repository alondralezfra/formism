# 0044. The formations PDF is a print view, made by the browser

- Status: Accepted
- Date: 2026-12-26
- Decided with the project owner (plan §8, idea 4).

## Context
Directors want to hand dancers a file of the formations. It must work offline and nothing may leave the device. The first-load budget is nearly full, and dancers' names can be in any language.

## Decision
A screen that lays the formations out as sheets, with a button that opens the browser's print dialog ("Save as PDF"). No PDF library. The stage is drawn as SVG from the saved positions, through a small generic `Drawing` component in `components/ui/` (screens may not hold raw `<svg>`), not as a picture of the Konva canvas.

Also decided: dancers are identified by initials and names; each note is printed once, on the sheet for its stretch of the song; arrows are optional and off. A part is listed with its dancers' names, so colour is never the only clue.

## Consequences
- No new dependency; sharp vector output; every script the device has a font for; the person picks Letter or A4.
- Saving takes the print dialog's steps, which differ by browser and are clumsy on phones. A download button would need a library and embedded fonts; revisit if directors find the dialog too hard.
- The stage is now drawn in two places (canvas on screen, SVG on paper). Positions, colours and moves come from the same `model/` functions; the look can drift.
