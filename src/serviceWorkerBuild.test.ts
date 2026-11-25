import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { filesToSave, serviceWorkerSource, versionOf } from '../scripts/serviceWorker.ts'

const template = readFileSync(new URL('../scripts/serviceWorkerTemplate.js', import.meta.url), 'utf8')
const bytes = (text: string) => new TextEncoder().encode(text)

describe('filesToSave', () => {
  it('saves every built file, with index.html as the address /, sorted', () => {
    expect(filesToSave(['index.html', 'assets/index-abc.js', 'favicon.svg', 'assets/StagePage-1.js'])).toEqual(['/', '/assets/StagePage-1.js', '/assets/index-abc.js', '/favicon.svg'])
  })

  it('leaves out the service worker itself, the headers file, the social image and source maps', () => {
    expect(filesToSave(['index.html', 'sw.js', '_headers', 'social-image.png', 'assets/index-a.js.map', 'assets/index-a.js'])).toEqual(['/', '/assets/index-a.js'])
  })

  it('has nothing to save for an empty build', () => {
    expect(filesToSave([])).toEqual([])
  })
})

describe('versionOf', () => {
  const files = [
    { name: 'index.html', content: bytes('<html>') },
    { name: 'favicon.svg', content: bytes('<svg>') },
  ]

  it('is the same for the same files, whatever their order', () => {
    expect(versionOf(files)).toBe(versionOf([...files].reverse()))
    expect(versionOf(files)).toMatch(/^[0-9a-f]{12}$/)
  })

  it('changes when a file changes, even with the same name (an icon redrawn)', () => {
    expect(versionOf([files[0], { name: 'favicon.svg', content: bytes('<svg id="new">') }])).not.toBe(versionOf(files))
  })

  it('changes when a file is added, removed or renamed', () => {
    expect(versionOf(files.slice(0, 1))).not.toBe(versionOf(files))
    expect(versionOf([files[0], { name: 'icon.svg', content: files[1].content }])).not.toBe(versionOf(files))
  })

  it('does not confuse where one file ends and the next begins', () => {
    expect(versionOf([{ name: 'a', content: bytes('bc') }])).not.toBe(versionOf([{ name: 'ab', content: bytes('c') }]))
  })
})

describe('serviceWorkerSource', () => {
  it('fills in the version and the files, and the result is a script with no placeholders left', () => {
    const source = serviceWorkerSource(template, ['/', '/assets/a.js'], 'abc123def456')
    expect(source).toContain('const VERSION = "abc123def456"')
    expect(source).toContain('"/assets/a.js"')
    expect(source).not.toMatch(/__VERSION__|__FILES__/)
    expect(() => new Function(source)).not.toThrow() // it parses
  })

  it('refuses a template that has lost a placeholder, rather than shipping a worker with no files', () => {
    expect(() => serviceWorkerSource('const VERSION = "x"', [], 'v')).toThrow(/placeholder/)
    expect(() => serviceWorkerSource("const VERSION = '__VERSION__'", [], 'v')).toThrow(/placeholder/)
  })

  it('keeps the rules that make updates safe: no automatic skipWaiting, a page waits on the network, old caches are deleted', () => {
    expect(template).not.toMatch(/^\s*self\.skipWaiting\(\)/m) // only in answer to the page's message
    expect(template).toMatch(/event\.data === 'SKIP_WAITING'/)
    expect(template).toMatch(/name\.startsWith\('formism-'\) && name !== CACHE/)
    expect(template).toMatch(/caches\.match\('\/', MATCH\)/) // the offline page is the address /, never a redirected /index.html
    expect(template).toMatch(/const MATCH = \{ ignoreVary: true \}/) // a Vary header must not turn a saved file into a miss
  })
})
