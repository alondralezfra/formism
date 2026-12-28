# Print formations (PDF)

*Code: `src/features/print/`, `src/model/handout.ts`. Route: `/projects/:id/print`. Plan: §8, idea 4.*

## What it does today

- **Print / PDF** in the Stage tab's formation bar (on a phone, under **Formation details**) opens a preview: one sheet per formation, in order.
- **Print or save as PDF** opens the browser's print dialog; choosing "Save as PDF" there makes the file, named after the project. The app makes no file itself and sends nothing anywhere, so it works offline ([decisions/0044](../decisions/0044-printing-formations-with-the-browser.md)). The sheets are landscape and fit Letter and A4.
- **Each sheet** has the formation's name; in a Full project its Set · Count, section and travel counts (none into the first); the project name and "2 of 7"; the stage with upstage at the top and the audience at the bottom; each dancer as a ring in their colour with their initials, and their name below (unless names are hidden). A name moves above its dot when an arrow arrives from below, or steps aside when a neighbour's name is in the way; a very crowded formation can still overlap.
- **Parts key** (Full projects): who is in each part at that formation, by name, so it still works printed in black and white. "Everyone" where the dance is not split, "No part" for a dancer still to be assigned. A Simple project's colours are each dancer's own, so it has no key.
- **Notes** are each printed once: a note at a count goes on the sheet for the formation the dance is in at that count (from one formation's count until the next); a section's note on the sheet where the section starts; whole-dance notes on the first; a formation's own notes on its sheet. The first sheet also takes notes before the first formation.
- **Show dancer names** (on each time the screen opens). Off, no dancer's name is printed: the dots keep their initials and the parts key lists initials. Dancers who would share initials are told apart, and only they: Maya Chen and Mia Cole become "MaC" and "MiC", Maya Chen and Maya Cole "MCh" and "MCo", and names that still match are numbered ("SL1", "SL2"). A name typed inside a note or a formation's name is printed as written.
- **Show notes** (on each time the screen opens). Off, no note is printed. It is all or nothing: a note can't be marked as private on its own.
- **Arrows:** the **Show arrows from the previous formation** box (off each time the screen opens) draws every dancer's move as a dark line from a ghost dot (in their colour) where they were.
- Always the light colours, also in the dark theme. The app's header, tabs and this screen's toolbar are not printed.

A formation with very many notes runs onto a second sheet. Links are not printed.

## How it works

`handoutPages(project, { arrows })` (`model/handout.ts`, pure) decides what is on each sheet, using the same rules as the stage (`dancerColorAt`, `travelLegs`, `groupNotes`). `stageShapes.ts` turns a sheet into shapes for the `Drawing` component (vector, so sharp on paper), `HandoutSheet` lays one out and `PrintPage` is the screen. `data-paper` keeps the light theme tokens on a sheet; the page size and print-only rules are in `src/index.css`.

## Not yet built

Choosing which formations to print, paper in portrait, printing links, a one-tap file download.

## Tests

`src/model/handout.test.ts` (what goes on which sheet), `src/model/initials.test.ts`, `PrintPage.test.tsx`, `src/components/ui/Drawing.test.tsx`, `e2e/print.spec.ts` (the browser makes a real PDF: one sheet per formation on Letter and A4; dark theme; phone; Simple project), and the print screen in `e2e/accessibility.spec.ts`.

The print dialog itself, a real printer and saving from a phone are checked by hand.
