# 0042. Simple and Full project modes

- Status: Accepted
- Date: 2026-12-13
- Decided with the project owner (plan §8, idea 1). Built in two slices: first making and working in a Simple project, then **upgrading** it to Full (the last decision below).

## Context
Some directors "just need to create some forms to place their dancers". Formations on counts, sections, parts and a song are more than they want to see or set up, and a dancer's colour has to come from a part.

## Decisions
- **A project has a `mode`, `'full'` or `'simple'`, chosen when it is created** (data version 7; every earlier project is migrated to `'full'`, otherwise unchanged). The `+ New project` button asks which. The mode is part of the saved project and of a backup file (a file with no or an unknown mode is refused as damaged).
- **A Simple project can later be upgraded to Full, never back** (slice two). Going back would throw away counts and parts. So the data a Full project needs is *kept* in a Simple project and just not shown: formations still have counts (each new one a set after the one it follows, so they stay in order), and there is still the one default part and section. That is also why upgrading needs no conversion of the formations.
- **A Simple project has no song and no playback.** Tabs: Stage, Cast, Resources (no Overview, whose checks are about parts and timing, and no Song). A link or bookmark to `/overview` or `/song` goes to the stage. On the stage there is no play bar, no part legend and no notes panel, and the formation bar has no Set, Count or Travel counts boxes (the formations are an ordered list, still reorderable by dragging). Links and notes on the Resources tab are always about the whole dance (no section, count or part fields).
- **A dancer's colour is their own in Simple mode.** `Dancer.color` (optional, one of the eight part colours) is set only in a Simple project: a new dancer starts blue and the circle beside their name on the Cast tab (and in the stage's dancer panel) opens the eight colours. A Full project never reads it. `dancerColorAt` in `model/parts.ts` is the one rule that says which colour a dancer is drawn in, for both modes; the stage and the dancer panel both ask it.
- **The choice on the home screen is a plain toggled panel, not a Radix popover**, and the project workspace (header and tabs) is now loaded on demand. The popover would have gone into the first-load file, which has a 400 kB budget (decision 0037) and had 0.1 kB to spare.

- **The upgrade** (`upgradeToFull` in `model/upgrade.ts`, the store action of the same name, the button on a Simple project's Cast tab). It asks first (a confirm saying what is added and that there is no way back to Simple) and is **one undo step**, so a mis-click can be reversed until the project is left. Each colour some dancer uses becomes a part named after it (Blue, Red...), with those dancers in it in every section, so the stage looks the same just after; the default "Everyone" part is replaced. A dancer's own colour is then dropped. A dancer with no colour is left without a part (flagged like any other gap). With no dancers the existing parts stay. Counts, sections, links and notes need no change: a Simple project already kept them.

## Consequences
- Every screen that shows parts, sections, counts or the song checks the mode. If a third mode ever appears this becomes a table, not `if`s.
- A Simple project's hidden data (counts, the default part and section, `assignments`) is real and saved. An upgrade must not assume it is missing.
- Not done: a separate set of Simple-mode checks on the Overview (it is hidden); playback of a Simple project.
- Alternatives considered: fixed for life (simpler, but strands someone who outgrows Simple); switch both ways (every screen would have to cope with hidden-but-present data in both directions).
