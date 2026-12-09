import { createHash } from 'node:crypto'

// Builds the service worker (decisions/0040): which built files it saves, a version that changes whenever
// any of them does, and the finished script. Pure, so it can be tested; vite.config.ts does the file work.

/** Files in dist/ that the browser never needs to run the app (the host reads _headers; crawlers read the social image). */
const NOT_SAVED = new Set(['sw.js', '_headers', 'social-image.png'])

/** The addresses to save for offline use: every built file, with index.html saved as the address `/`. */
export function filesToSave(builtFiles: string[]): string[] {
  return builtFiles
    .filter((file) => !NOT_SAVED.has(file) && !file.endsWith('.map'))
    .map((file) => (file === 'index.html' ? '/' : `/${file}`))
    .sort()
}

/** A short version that changes when any saved file's name or content does. */
export function versionOf(files: { name: string; content: Uint8Array }[]): string {
  const hash = createHash('sha256')
  for (const file of [...files].sort((a, b) => (a.name < b.name ? -1 : 1))) hash.update(file.name).update('\0').update(file.content).update('\0')
  return hash.digest('hex').slice(0, 12)
}

/** The service worker script for one build. */
export function serviceWorkerSource(template: string, urls: string[], version: string): string {
  if (!template.includes("'__VERSION__'") || !template.includes('__FILES__')) throw new Error('The service worker template has lost its __VERSION__ or __FILES__ placeholder.')
  return template.replace("'__VERSION__'", JSON.stringify(version)).replace('__FILES__', JSON.stringify(urls, null, 2))
}
