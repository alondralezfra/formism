import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'
import { bundleBudgetProblems } from './scripts/bundleBudget.ts'
import { filesToSave, serviceWorkerSource, versionOf } from './scripts/serviceWorker.ts'

// Fails the build when the app grows past its size budget (decisions/0037).
const bundleBudget = (): Plugin => ({
  name: 'bundle-budget',
  generateBundle(_options, bundle) {
    const chunks = Object.values(bundle).flatMap((file) =>
      file.type === 'chunk' ? [{ fileName: file.fileName, bytes: Buffer.byteLength(file.code), isEntry: file.isEntry }] : [],
    )
    const problems = bundleBudgetProblems(chunks)
    if (problems.length > 0) this.error(['Over the size budget:', ...problems.map((p) => `  ${p}`)].join('\n'))
  },
})

// Writes dist/sw.js once the build has finished: the service worker template with this build's files
// and a version (decisions/0040). The version changes with any file, so a new deploy is noticed.
const serviceWorker = (): Plugin => {
  let root = ''
  let outDir = ''
  const walk = (dir: string, prefix = ''): string[] =>
    readdirSync(path.join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name
      return entry.isDirectory() ? walk(dir, relative) : [relative]
    })
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const built = walk(outDir)
      const urls = filesToSave(built)
      const saved = built.filter((file) => urls.includes(file === 'index.html' ? '/' : `/${file}`))
      const version = versionOf(saved.map((name) => ({ name, content: readFileSync(path.join(outDir, name)) })))
      const template = readFileSync(path.join(root, 'scripts/serviceWorkerTemplate.js'), 'utf8')
      writeFileSync(path.join(outDir, 'sw.js'), serviceWorkerSource(template, urls, version))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), bundleBudget(), serviceWorker()],
  test: {
    // Unit + integration tests live next to the code. Browser tests are in e2e/ (Playwright).
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      // Coverage is enforced on the logic layers. UI is covered by component + e2e tests.
      include: ['src/model/**', 'src/persistence/**', 'src/store/**'],
      exclude: ['**/*.test.ts', 'src/persistence/fixtures/**', 'src/**/index.ts', 'src/store/storeTypes.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 90 },
    },
  },
})
