import type { ErrorEvent } from '@sentry/browser'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// A stand-in for the SDK, so nothing is sent and the test sees exactly how it is set up.
const sentry = vi.hoisted(() => ({
  init: vi.fn<(options: Record<string, unknown>) => void>(),
  captureException: vi.fn<(error: unknown) => void>(),
  globalHandlersIntegration: vi.fn(() => ({ name: 'GlobalHandlers' })),
  linkedErrorsIntegration: vi.fn(() => ({ name: 'LinkedErrors' })),
  dedupeIntegration: vi.fn(() => ({ name: 'Dedupe' })),
  httpContextIntegration: vi.fn(() => ({ name: 'HttpContext' })),
}))
const loaded = vi.hoisted(() => ({ count: 0 }))
vi.mock('@sentry/browser', () => {
  loaded.count++
  return sentry
})

const fresh = async () => {
  vi.resetModules()
  const reporting = await import('./errorReporting')
  await import('./scrubEvent') // loaded with the SDK in the app; ready here, so one tick is enough to wait for both
  return reporting
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const event = (message: string) => ({ type: undefined, message, user: { email: 'x@y.z' } }) as ErrorEvent

beforeEach(() => {
  vi.clearAllMocks()
  loaded.count = 0
})

describe('errorReportingEnabled', () => {
  it('is on only when there is an address to send to', async () => {
    const { errorReportingEnabled } = await fresh()
    expect(errorReportingEnabled('https://key@o1.ingest.sentry.io/2')).toBe(true)
    expect(errorReportingEnabled('')).toBe(false)
    expect(errorReportingEnabled(undefined)).toBe(false)
  })
})

describe('startErrorReporting', () => {
  it('does nothing, and does not even load the SDK, without an address', async () => {
    const { startErrorReporting, reportError } = await fresh()
    startErrorReporting(undefined, 'abc')
    reportError(new Error('boom'))
    await flush()
    expect(loaded.count).toBe(0)
    expect(sentry.init).not.toHaveBeenCalled()
    expect(sentry.captureException).not.toHaveBeenCalled()
  })

  it('starts the SDK with only crash capturing, no breadcrumbs or tracing, and the release', async () => {
    const { startErrorReporting } = await fresh()
    startErrorReporting('https://key@o1.ingest.sentry.io/2', 'abc123')
    await flush()
    expect(sentry.init).toHaveBeenCalledTimes(1)
    const options = sentry.init.mock.calls[0][0]
    expect(options).toMatchObject({ dsn: 'https://key@o1.ingest.sentry.io/2', release: 'abc123', defaultIntegrations: false, maxBreadcrumbs: 0, tracesSampleRate: 0 })
    expect((options.integrations as { name: string }[]).map((i) => i.name)).toEqual(['GlobalHandlers', 'LinkedErrors', 'Dedupe', 'HttpContext'])
    expect((options.beforeBreadcrumb as () => unknown)()).toBeNull()
  })

  it('scrubs every report and sends at most ten per visit', async () => {
    const { startErrorReporting } = await fresh()
    startErrorReporting('https://key@o1.ingest.sentry.io/2', undefined)
    await flush()
    const beforeSend = sentry.init.mock.calls[0][0].beforeSend as (e: ErrorEvent) => ErrorEvent | null
    const results = Array.from({ length: 12 }, (_, i) => beforeSend(event(`error ${i}`)))
    expect(results.filter((r) => r !== null)).toHaveLength(10)
    expect(results[0]).not.toHaveProperty('user')
    expect(results[0]).toMatchObject({ message: 'error 0' })
  })

  it('starts only once however often it is called', async () => {
    const { startErrorReporting } = await fresh()
    startErrorReporting('https://key@o1.ingest.sentry.io/2', 'a')
    startErrorReporting('https://key@o1.ingest.sentry.io/2', 'a')
    await flush()
    expect(sentry.init).toHaveBeenCalledTimes(1)
  })
})

describe('reportError', () => {
  it('hands an error the app caught to the SDK once it is running', async () => {
    const { startErrorReporting, reportError } = await fresh()
    startErrorReporting('https://key@o1.ingest.sentry.io/2', 'a')
    const error = new Error('route crashed')
    reportError(error) // before the SDK finished loading: it waits
    await flush()
    expect(sentry.captureException).toHaveBeenCalledWith(error)
  })

  it('does nothing when reporting was never started', async () => {
    const { reportError } = await fresh()
    expect(() => reportError(new Error('x'))).not.toThrow()
    expect(sentry.captureException).not.toHaveBeenCalled()
  })

  it('never throws if the SDK cannot be started (an ad blocker, a failed download)', async () => {
    sentry.init.mockImplementationOnce(() => {
      throw new Error('blocked')
    })
    const { startErrorReporting, reportError } = await fresh()
    startErrorReporting('https://key@o1.ingest.sentry.io/2', 'a')
    reportError(new Error('x'))
    await flush()
    expect(sentry.captureException).not.toHaveBeenCalled()
  })
})
