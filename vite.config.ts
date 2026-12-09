import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'
import { bundleBudgetProblems } from './scripts/bundleBudget.ts'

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), bundleBudget()],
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
