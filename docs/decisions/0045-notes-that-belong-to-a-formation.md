# 0045. Notes that belong to a formation, written on the stage

- Status: Accepted
- Date: 2026-12-26
- Decided with the project owner. Extends 0028 (notes) and replaces the "read-only" part of 0031 (notes beside the stage).

## Context
Notes could only be written on the Resources tab, but the natural moment is while looking at a formation. A note pinned to a count would not do: reordering formations keeps the counts in their places and moves the formations between them (0010), so the note would stay behind. In a Simple project, which shows no counts, a note could only be about the whole dance.

## Decision
- A fourth note anchor, `{ kind: 'formation', formationId }`. The note follows its formation when that is reordered or retimed; its section is wherever the formation lands.
- Deleting a formation **deletes its notes**, in the same change, so one undo brings both back (the owner chose this over keeping them as whole-dance notes). A new formation, copied from another, starts with no notes.
- The stage's notes panel can **add, edit and delete**, and is shown in Simple projects too. New notes there are for the formation on stage, and are not added while the song plays. What a note is about is changed on the Resources tab.
- Saved data version 8. The migration changes nothing; the new number stops an older app from opening a project it would not understand.

## Consequences
- A director writes a note where they are looking, and it is filed on the Resources tab and printed on that formation's sheet.
- Deleting a formation does not ask first, so its notes can only be recovered with undo, which lasts for the session.
- Unsent notes are kept in screen state (`uiStore`, not saved), one per formation (the owner's choice over one draft that follows the person), so closing the panel, playing the song or looking at another formation loses none. Reloading loses them.
