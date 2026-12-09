# 0037. Project tabs load on demand, and the build has a size budget

- Status: Accepted
- Date: 2026-11-25
- Part of Stage 1 in [operations-and-quality.md](../operations-and-quality.md) (the performance budget row).

## Context
The app was one 908 kB JavaScript file (285 kB compressed): every visit to the projects home downloaded the stage drawing library (Konva), the song analysis and every tab. On a phone on a slow connection that is the first thing a director waits for, and CI only warned.

## Decisions
- **Each project tab is its own file**, loaded the first time it is opened (`lazy` routes in `src/router.tsx`). The first-load file fell to about 330 kB (105 kB compressed); the Stage tab, which holds Konva, is about 397 kB and is fetched when a project opens. The projects home no longer downloads any tab. A deep link straight to a tab shows a short "Loading…" (`LoadingScreen`) while its file arrives. The Privacy page (`/privacy`) loads on demand the same way: with the crash-reporting loader added to the first-load file it was 402 kB, just over the budget.
- **A size budget fails the build**: a small Vite plugin (`bundleBudget` in `vite.config.ts`, rules in `scripts/bundleBudget.ts`) stops `npm run build` if the first-load file is over 400 kB or any file is over 500 kB (before compression). That makes `verify`, CI and the deploy fail on it. The limits sit a little above today's sizes so growth is noticed early; raise one only in a change that says why.
- No separate "vendor" chunks and no splitting inside the Stage tab for now: the Stage tab is needed to do anything in a project, so splitting Konva out of it would add a request without saving a download.

## Consequences
- The song analysis (tempo estimate, waveform) now loads with the Song tab, not with the first page.
- A browser tab left open across a deploy can no longer find the old tab files (hashed names change). The route's error screen appears with Reload; an "update available" prompt comes with the offline work (a service worker).
- Not measured: how this feels on a real slow phone; that is part of the hands-on release checks.
- Alternatives: leave it as one file and only warn (what we had; ignored); a budget in a CI script (a build step catches it locally too); splitting vendors by hand (more files, no first-load gain here).
