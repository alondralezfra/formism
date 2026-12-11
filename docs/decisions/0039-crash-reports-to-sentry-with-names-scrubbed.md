# 0039. Crash reports to Sentry, built from an allow-list

- Status: Accepted
- Date: 2026-11-25
- Part of Stage 1 in [operations-and-quality.md](../operations-and-quality.md) (logging and error tracking). Changes what the privacy page may promise ([features/projects.md](../features/projects.md)).

## Context
An error in a director's browser is visible only to that director. Until now, `ErrorScreen` and the console were the only trace. The owner chose Sentry (free tier), provided nothing identifying is sent: a cast roster is personal data and may be about children.

## Decisions (made with the project owner)
- **Sentry, loaded on demand and only in the production build.** `src/lib/errorReporting.ts` starts it when the build has `VITE_SENTRY_DSN`; without it nothing is loaded or sent (development, tests, CI and pull request previews). The address is public by design, so it is a GitHub repository **variable** `SENTRY_DSN`, not a secret; the deploy workflow passes it (with the commit as the release) to the production build only. The SDK is a dynamic import, so it is not in the first-load file (0037).
- **Only crashes, with the default extras off.** Just the global error handlers, the cause chain and the browser's type: no clicks, console lines, network calls, page timing or tracing, no breadcrumbs. `ErrorScreen` also reports the errors the router caught. At most ten reports are sent per page load.
- **A report is built from an allow-list** (`src/lib/scrubEvent.ts`), not by deleting known-bad fields: the error kind, a message cut to 200 characters with anything in quotes blanked, code locations (file, function, line), the release, and the browser and operating system. Everything else is dropped: user, extra data, tags, breadcrumbs, request body, cookies, query string and referrer, source lines and variables, device names. Project addresses lose their id. A test stuffs a report with names, an email, ids and cookies and checks none survive.
- **The privacy page says so, but only in a build that reports** (`PrivacyPage` reads the same switch), so it is never wrong either way.
- **The security policy** allows Sentry's intake hosts in `connect-src` and nothing else outside the app (`*.ingest.sentry.io`, `.us.` and `.de.`); a test allows no other host.

## Consequences
- Owner setup, once: create a Sentry project (JavaScript), copy its DSN into the repository variable `SENTRY_DSN` (Settings, Secrets and variables, Actions, Variables), and in the Sentry project turn on **Prevent Storing of IP Addresses** and server-side data scrubbing. Until the variable is set the app reports nothing, and the privacy page does not mention reports.
- Remaining risk: an error message that contains a name *without quotes* (browser and library messages quote the values they mention, and anything in quotes is blanked; the app's own messages are generic). Messages are also cut to 200 characters; if one ever leaks, scrub it in `scrubEvent` and add a test.
- **No source maps are uploaded**, so stack frames are minified names and line numbers. That is enough to tell what failed in a beta; readable traces need a Sentry auth token as a secret and an upload step, a later slice.
- Adds the dependency `@sentry/browser` (covered by the audit workflow, 0022) and a CSP host.
- Not done: alert rules and who is notified (set in Sentry), performance monitoring (stage 3), and errors in a service worker (none yet).

## Update 2026-12-11: set up, and the location Sentry adds
- The project `formism` (US region) exists, `SENTRY_DSN` is set, and a real error from formism.app was read back through the Sentry CLI.
- **Sentry adds an approximate location (city and region) from the connection's IP address on its own servers**, after our code has built the report, so `scrubEvent` cannot remove it, and "Prevent Storing of IP Addresses" removes the address but keeps the location. The project therefore has an Advanced Data Scrubbing rule (`remove` on `user.geo.**`), and the next test event had an empty location. The rule is a Sentry setting, not code: if the project is recreated, add it again (the project's `relayPiiConfig`: `{"rules":{"remove_geo":{"type":"anything","redaction":{"method":"remove"}}},"applications":{"user.geo.**":["remove_geo"]}}`) and send a test error to check.
- Still open: an alert rule for new issues, and the organization-level scrubbers (off; the project-level ones are on).
