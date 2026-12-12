// Crash reports to Sentry (decisions/0039). Off unless the production build was given a DSN
// (`VITE_SENTRY_DSN`, a public address, not a secret), so development, tests, CI and pull request
// previews never send anything. The SDK is fetched only when it is on, after the first screen, and
// is set up to send nothing beyond what `scrubEvent` allows (loaded with it, so it stays out of the first-load file,
// decisions/0037). Keep `PrivacyPage` true if this changes.

type Sentry = typeof import('@sentry/browser')

const MAX_REPORTS_PER_PAGE_LOAD = 10

let ready: Promise<Sentry | null> | null = null

/** True when this build reports crashes (and the privacy page must say so). */
export const errorReportingEnabled = (dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN) => Boolean(dsn)

/** Starts reporting, if this build has a DSN. Safe to call more than once. */
export function startErrorReporting(dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN, release: string | undefined = import.meta.env.VITE_RELEASE) {
  if (!dsn || ready) return
  ready = Promise.all([import('@sentry/browser'), import('./scrubEvent')])
    .then(([sentry, { createLimiter, scrubEvent }]) => {
      const allow = createLimiter(MAX_REPORTS_PER_PAGE_LOAD)
      sentry.init({
        dsn,
        release,
        environment: 'production',
        // Only crashes, with their cause chain and the browser's type: no clicks, console lines, network or page timing.
        defaultIntegrations: false,
        integrations: [sentry.globalHandlersIntegration(), sentry.linkedErrorsIntegration(), sentry.dedupeIntegration(), sentry.httpContextIntegration()],
        maxBreadcrumbs: 0,
        tracesSampleRate: 0,
        beforeBreadcrumb: () => null,
        beforeSend: (event) => (allow() ? scrubEvent(event) : null),
      })
      return sentry
    })
    .catch(() => null) // blocked by an ad blocker or offline: reporting is optional, never a crash of its own
}

/** Reports an error the app caught (for example the route error screen); a no-op when reporting is off. */
export function reportError(error: unknown) {
  void ready?.then((sentry) => sentry?.captureException(error))
}
