# 0040. Offline use: a small hand-written service worker, a manifest and a prompted update

- Status: Accepted
- Date: 2026-11-25
- Part of Stage 1 in [operations-and-quality.md](../operations-and-quality.md) (slow networks and offline; the plan wants the app usable in rehearsal rooms with poor wifi).

## Context
Projects live on the device (localStorage) and so do songs (IndexedDB), so the data already works offline; only the app's own files needed the network. The owner chose "installable and works offline once loaded, with a Reload to update prompt".

## Decisions (made with the project owner)
- **A small service worker written by hand**, generated per build, not `vite-plugin-pwa`. The plugin pulled in about 330 packages (Workbox and its build tooling) and two moderate advisories in build tools; the worker we need is about fifty lines. `scripts/serviceWorkerTemplate.js` is the worker; `scripts/serviceWorker.ts` (pure, tested) lists the built files, makes a version from their names and contents, and fills the template; a small plugin in `vite.config.ts` writes `dist/sw.js` after each build.
- **What it does:** on install it saves every built file (all tabs, icons, the manifest; not the headers file, the social image or source maps) under `formism-<version>`. A **page address** goes to the network, waiting up to 4 seconds, and falls back to the saved copy of `/`, so an online visitor always gets the newest page and an offline one still gets the app (the app draws its own screens, so one saved page serves every address). **Everything else** (scripts and styles with a content hash in the name, icons) is served from the saved copy first. Files are looked up by address alone (`ignoreVary`): a server's `Vary` header made saved scripts look like misses in the first test.
- **Updates never swap under someone's hands.** A new version installs in the background and waits; the page shows "A new version of Formism is ready" with Reload or Later (`UpdatePrompt`). Reload tells the worker to take over (`SKIP_WAITING`) and the page reloads when it has. The page also looks for a new version every hour and when the tab becomes visible. The first install shows "Formism is ready to work offline." once. Old caches are deleted when a new version takes over.
- **Installable:** `public/manifest.webmanifest` (standalone, the app colours, 192 and 512 pixel icons and a maskable one) linked from `index.html`. `sw.js` and the manifest are served with `Cache-Control: no-cache` so a new version is noticed.
- Registered only in a production build, after the page's load event, so it never competes with the first screen. Registration problems are a console *warning*; the app works without it.
- **Tests:** the version, file list and template rules (unit); the registration and update flow against a stand-in browser (unit); and a real browser with the network switched off (`e2e/offline.spec.ts`: reload a project address and reopen the projects home, plus the manifest and the worker file). Every other end-to-end test runs with service workers blocked so none is served from a saved copy. The post-deploy smoke test checks the live site really saved itself.

## Consequences
- The first visit downloads every tab in the background (about 1.5 MB today) after the page has loaded. That is the price of working offline on a first rehearsal-room visit.
- A bug here can leave people on an old version, so the worker is network-first for the page and never takes over without being asked, and the version changes with any file's content. If it ever misbehaves, deploy a worker that unregisters itself (a worker with the same address that clears `formism-*` caches and calls `registration.unregister()`).
- The song file is on the device, so a song works offline; a new device still has to re-attach it (0013).
- Not done: background sync, push, and a way to see the cache size or clear it.
- Alternatives: `vite-plugin-pwa` (more tooling than the need; revisit if the worker grows beyond a page or two), installable only (no offline), nothing.

The update notice (`UpdatePrompt`) and the worker registration are loaded on demand, after the first screen: together they pushed the first-load file just over the 400 kB budget of decision 0037, and nothing needs them before the page is drawn.

Registering does nothing when the browser answers with no registration (Playwright's blocked-workers mode does), as well as when it throws: the app never fails because the worker is unavailable.
