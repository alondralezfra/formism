// The size budget for the built app (decisions/0037). Pure, so it can be tested; vite.config.ts runs it
// at the end of every build, so a build that grows past the budget fails `npm run build`, and with it
// `npm run verify`, CI and the deploy.

/** Limits in bytes, before compression. */
export interface BundleBudget {
  /** The biggest any one JavaScript file may be (Vite's own warning line is 500 kB). */
  maxChunkBytes: number
  /** The file every page loads first: kept small so the projects home opens fast on a phone. */
  maxEntryBytes: number
}

export const BUDGET: BundleBudget = {
  maxChunkBytes: 500 * 1000,
  maxEntryBytes: 400 * 1000,
}

export interface BuiltChunk {
  fileName: string
  bytes: number
  isEntry: boolean
}

const kB = (bytes: number) => `${(bytes / 1000).toFixed(0)} kB`

/** What is over budget, one sentence each; empty when the build is within it. */
export function bundleBudgetProblems(chunks: BuiltChunk[], budget: BundleBudget = BUDGET): string[] {
  const problems: string[] = []
  for (const chunk of chunks) {
    if (chunk.isEntry && chunk.bytes > budget.maxEntryBytes) {
      problems.push(`The first-load file ${chunk.fileName} is ${kB(chunk.bytes)}; the budget is ${kB(budget.maxEntryBytes)}. Load the new code on demand (a lazy route or a dynamic import).`)
    } else if (chunk.bytes > budget.maxChunkBytes) {
      problems.push(`${chunk.fileName} is ${kB(chunk.bytes)}; no file may be over ${kB(budget.maxChunkBytes)}. Split it (a dynamic import).`)
    }
  }
  return problems
}
