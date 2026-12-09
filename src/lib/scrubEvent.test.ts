import type { ErrorEvent } from '@sentry/browser'
import { describe, expect, it } from 'vitest'
import { createLimiter, scrubEvent, scrubMessage, scrubUrl } from './scrubEvent'

/** A report as the SDK would build it, stuffed with everything that must never leave the device. */
const leaky = (): ErrorEvent => ({
  type: undefined,
  event_id: 'abc123',
  timestamp: 1_700_000_000,
  level: 'error',
  platform: 'javascript',
  release: 'deadbeef',
  environment: 'production',
  message: 'x'.repeat(500),
  transaction: 'https://formism.app/projects/7f3a-secret-id/cast?name=Maya#row',
  user: { id: '1', email: 'director@example.com', ip_address: '1.2.3.4', username: 'Alondra' },
  server_name: 'laptop',
  extra: { dancers: ['Maya', 'Jo'] },
  tags: { project: 'Spring Show' },
  breadcrumbs: [{ category: 'ui.click', message: 'button.dancer-Maya' }],
  contexts: {
    browser: { name: 'Chrome', version: '131' },
    os: { name: 'Windows', version: '11' },
    device: { name: "Alondra's laptop" },
    state: { type: 'state', state: { type: 'redux', value: { project: 'Spring Show', cast: ['Maya'] } } },
  },
  request: {
    url: 'https://formism.app/projects/7f3a-secret-id/stage?dancer=Maya#top',
    headers: { 'User-Agent': 'Mozilla/5.0 Chrome/131', Referer: 'https://formism.app/projects/zzz/notes', Cookie: 'a=b' },
    cookies: { a: 'b' },
    data: '{"notes":["Maya: arms up"]}',
    query_string: 'dancer=Maya',
  },
  exception: {
    values: [
      {
        type: 'TypeError',
        value: 'Cannot read properties of undefined (reading ' + "'Maya'" + ')'.padEnd(400, '!'),
        mechanism: { type: 'onerror', handled: false },
        stacktrace: {
          frames: [
            {
              filename: 'https://formism.app/assets/StagePage-abc.js?v=1',
              function: 'dotAt',
              lineno: 10,
              colno: 4,
              in_app: true,
              context_line: 'const name = dancer.name // Maya',
              pre_context: ['// private'],
              post_context: ['// more'],
              vars: { name: 'Maya' },
            },
          ],
        },
      },
    ],
  },
})

describe('scrubUrl', () => {
  it('drops the query and the hash, and the id from a project address', () => {
    expect(scrubUrl('https://formism.app/projects/abc-123/stage?x=1#y')).toBe('https://formism.app/projects/:id/stage')
    expect(scrubUrl('https://formism.app/')).toBe('https://formism.app/')
    expect(scrubUrl('/projects/abc')).toBe('/projects/:id')
  })
})

describe('scrubMessage', () => {
  it('blanks anything in quotes, whichever quote, and keeps the rest', () => {
    expect(scrubMessage("Cannot read properties of undefined (reading 'Maya')")).toBe("Cannot read properties of undefined (reading '…')")
    expect(scrubMessage('Unexpected token "Jo" in JSON and `Priya`')).toBe('Unexpected token "…" in JSON and `…`')
    expect(scrubMessage("x is not a function")).toBe('x is not a function')
  })

  it('cuts a long message to 200 characters, and leaves no message alone', () => {
    expect(scrubMessage('a'.repeat(500))).toHaveLength(200)
    expect(scrubMessage(undefined)).toBeUndefined()
  })
})

describe('scrubEvent', () => {
  it('removes the user, extra data, tags, breadcrumbs and server name', () => {
    const out = scrubEvent(leaky())
    for (const field of ['user', 'extra', 'tags', 'breadcrumbs', 'server_name'] as const) expect(out[field], field).toBeUndefined()
  })

  it('keeps only the browser and operating system of the contexts, never a device name or app state', () => {
    expect(scrubEvent(leaky()).contexts).toEqual({
      browser: { name: 'Chrome', version: '131' },
      os: { name: 'Windows', version: '11' },
    })
  })

  it('keeps the request address (cleaned) and the browser type, and nothing else of the request', () => {
    expect(scrubEvent(leaky()).request).toEqual({
      url: 'https://formism.app/projects/:id/stage',
      headers: { 'User-Agent': 'Mozilla/5.0 Chrome/131' },
    })
  })

  it('keeps what is needed to fix the bug: the kind, a short message, and where in the code', () => {
    const out = scrubEvent(leaky())
    const [error] = out.exception!.values!
    expect(error.type).toBe('TypeError')
    expect(error.value!.length).toBeLessThanOrEqual(200)
    expect(out.message!.length).toBeLessThanOrEqual(200)
    expect(error.stacktrace!.frames![0]).toEqual({
      filename: 'https://formism.app/assets/StagePage-abc.js',
      function: 'dotAt',
      lineno: 10,
      colno: 4,
      in_app: true,
    })
    expect(out.release).toBe('deadbeef')
    expect(out.event_id).toBe('abc123')
  })

  it('leaves no dancer name, project name, email or secret id anywhere in what would be sent', () => {
    const json = JSON.stringify(scrubEvent(leaky()))
    for (const secret of ['Maya', 'Jo"', 'Spring Show', 'director@example.com', '7f3a-secret-id', 'Alondra', '1.2.3.4', 'a=b', 'arms up', 'private']) {
      expect(json, secret).not.toContain(secret)
    }
  })

  it('does not change the event it was given', () => {
    const event = leaky()
    const before = JSON.stringify(event)
    scrubEvent(event)
    expect(JSON.stringify(event)).toBe(before)
  })

  it('copes with a bare event (no exception, contexts or request)', () => {
    expect(scrubEvent({ type: undefined, event_id: 'e', message: 'boom' })).toMatchObject({ event_id: 'e', message: 'boom' })
  })
})

describe('createLimiter', () => {
  it('lets the first few through and then none', () => {
    const allow = createLimiter(2)
    expect([allow(), allow(), allow(), allow()]).toEqual([true, true, false, false])
  })

  it('lets none through at a limit of zero', () => {
    expect(createLimiter(0)()).toBe(false)
  })
})
