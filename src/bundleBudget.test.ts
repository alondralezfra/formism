import { describe, expect, it } from 'vitest'
import { BUDGET, bundleBudgetProblems } from '../scripts/bundleBudget.ts'

const chunk = (fileName: string, kb: number, isEntry = false) => ({ fileName, bytes: kb * 1000, isEntry })

describe('bundleBudgetProblems', () => {
  it('has nothing to say about a build within the budget', () => {
    expect(bundleBudgetProblems([chunk('assets/index.js', 330, true), chunk('assets/StagePage.js', 397)])).toEqual([])
  })

  it('names a first-load file over its budget, and says what to do', () => {
    const problems = bundleBudgetProblems([chunk('assets/index.js', 450, true)])
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(/first-load file assets\/index\.js is 450 kB; the budget is 400 kB/)
    expect(problems[0]).toMatch(/lazy route or a dynamic import/)
  })

  it('names any other file over the single-file limit', () => {
    const problems = bundleBudgetProblems([chunk('assets/index.js', 100, true), chunk('assets/StagePage.js', 520)])
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(/assets\/StagePage\.js is 520 kB; no file may be over 500 kB/)
  })

  it('counts a file exactly on the limit as fine, and one byte over as too big', () => {
    expect(bundleBudgetProblems([{ fileName: 'a.js', bytes: BUDGET.maxChunkBytes, isEntry: false }])).toEqual([])
    expect(bundleBudgetProblems([{ fileName: 'a.js', bytes: BUDGET.maxChunkBytes + 1, isEntry: false }])).toHaveLength(1)
  })

  it('reports every file over budget, an oversized entry only once', () => {
    const problems = bundleBudgetProblems([chunk('index.js', 600, true), chunk('a.js', 501), chunk('b.js', 502)])
    expect(problems).toHaveLength(3)
  })
})
