import type { ErrorEvent } from '@sentry/browser'

// What an error report may contain (decisions/0039). A report is built from an allow-list: only the
// kind of error, a short message, the code location and the browser/device type go out. A cast
// roster is personal data and may be about children, so project, dancer, note and song content must
// never be in a report: no quoted text in messages, no user, no clicks or console lines (breadcrumbs), no extra data, no request
// body, cookies or query string, no source lines, and project addresses lose their ids.

const MAX_VALUE = 200
const KEPT_CONTEXTS = ['browser', 'os']

/** An address with its identifying parts removed: no query, no hash, and `/projects/<id>` becomes `/projects/:id`. */
export function scrubUrl(url: string): string {
  const withoutExtras = url.split(/[?#]/)[0]
  return withoutExtras.replace(/\/projects\/[^/]+/, '/projects/:id')
}

/**
 * A message cut to a sensible length, with anything in quotes blanked: the browser's own messages quote
 * values ("reading 'Maya'"), and a quoted value could be a dancer's name. The location in the code says
 * where it failed, so little is lost.
 */
export const scrubMessage = (text: string | undefined) =>
  text === undefined ? undefined : text.replace(/(["'`])(?:(?!\1).)*\1/g, '$1…$1').slice(0, MAX_VALUE)

/** The event to send, or null to send nothing. Pure: it returns a new event and leaves the original alone. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const scrubbed: ErrorEvent = {
    event_id: event.event_id,
    timestamp: event.timestamp,
    level: event.level,
    platform: event.platform,
    release: event.release,
    environment: event.environment,
    sdk: event.sdk,
    type: event.type,
    message: scrubMessage(event.message),
    transaction: event.transaction === undefined ? undefined : scrubUrl(event.transaction),
  }

  if (event.exception?.values) {
    scrubbed.exception = {
      values: event.exception.values.map((value) => ({
        type: value.type,
        value: scrubMessage(value.value),
        mechanism: value.mechanism,
        stacktrace: value.stacktrace && {
          frames: value.stacktrace.frames?.map((frame) => ({
            filename: frame.filename === undefined ? undefined : scrubUrl(frame.filename),
            function: frame.function,
            lineno: frame.lineno,
            colno: frame.colno,
            in_app: frame.in_app,
          })),
        },
      })),
    }
  }

  if (event.contexts) {
    const kept = Object.fromEntries(Object.entries(event.contexts).filter(([name]) => KEPT_CONTEXTS.includes(name)))
    if (Object.keys(kept).length > 0) scrubbed.contexts = kept
  }

  if (event.request) {
    const userAgent = event.request.headers?.['User-Agent']
    scrubbed.request = {
      url: event.request.url === undefined ? undefined : scrubUrl(event.request.url),
      ...(userAgent ? { headers: { 'User-Agent': userAgent } } : {}),
    }
  }

  return scrubbed
}

/** Lets only the first `max` events through, so one stuck error cannot flood the service or the free allowance. */
export function createLimiter(max: number) {
  let sent = 0
  return () => sent++ < max
}
