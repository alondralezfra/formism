import { expect, test, type Page } from '@playwright/test'
import { addDancer, createProject, savedProject, stagePixel, waitForSaved } from './helpers'

// Selecting several dancers, moving them together, drawing a box, and swapping two. The stage is a canvas, so a
// selection is seen through the dancer list (selected rows are highlighted) and the Swap button, and the result
// through what is saved.

type Feet = { x: number; y: number }

async function positions(page: Page): Promise<Record<string, Feet>> {
  await waitForSaved(page)
  return (await savedProject(page)).formations[0].positions
}

/** Three dancers in the default row: a left, b and c to its right. Returns their ids in order. */
async function threeDancers(page: Page) {
  for (const name of ['Maya', 'Jo', 'Lee']) await addDancer(page, name)
  await waitForSaved(page)
  return Object.keys((await savedProject(page)).formations[0].positions)
}

const selectedRows = (page: Page) => page.locator('li.bg-selected-soft')

async function tap(page: Page, feet: Feet) {
  const p = await stagePixel(page, feet)
  await page.mouse.click(p.x, p.y)
}

async function drag(page: Page, from: Feet, to: Feet) {
  const a = await stagePixel(page, from)
  const b = await stagePixel(page, to)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 })
  await page.mouse.move(b.x, b.y, { steps: 5 })
  await page.mouse.up()
}

test.describe('stage selection', () => {
  test.beforeEach(async ({ page }) => {
    await createProject(page)
  })

  test('tapping dots selects several, tapping a selected dot deselects it, tapping empty stage clears', async ({ page }) => {
    const [a, b] = await threeDancers(page)
    const at = await positions(page)

    await tap(page, at[a])
    await expect(selectedRows(page)).toHaveCount(1)
    await tap(page, at[b])
    await expect(selectedRows(page)).toHaveCount(2)

    await tap(page, at[a]) // a selected dot, tapped again: out of the selection
    await expect(selectedRows(page)).toHaveCount(1)

    await tap(page, { x: 20, y: 4 }) // empty floor
    await expect(selectedRows(page)).toHaveCount(0)
  })

  test('dragging one selected dot moves all selected dots by the same distance, and not the others', async ({ page }) => {
    const [a, b, c] = await threeDancers(page)
    const before = await positions(page)
    await tap(page, before[a])
    await tap(page, before[b])

    await drag(page, before[a], { x: before[a].x + 2, y: before[a].y - 6 })
    await expect.poll(async () => (await positions(page))[a].y).toBe(before[a].y - 6)
    const after = await positions(page)
    expect(after[a]).toEqual({ x: before[a].x + 2, y: before[a].y - 6 })
    expect(after[b]).toEqual({ x: before[b].x + 2, y: before[b].y - 6 })
    expect(after[c]).toEqual(before[c])
  })

  test('dragging an unselected dot while others are selected adds it to the group', async ({ page }) => {
    const [a, b] = await threeDancers(page)
    const before = await positions(page)
    await tap(page, before[a])

    await drag(page, before[b], { x: before[b].x, y: before[b].y - 4 })
    await expect.poll(async () => (await positions(page))[b].y).toBe(before[b].y - 4)
    expect((await positions(page))[a].y).toBe(before[a].y - 4)
    await expect(selectedRows(page)).toHaveCount(2)
  })

  test('a group dragged past the stage edge stops as a whole and keeps its spacing', async ({ page }) => {
    const [a, b] = await threeDancers(page)
    const before = await positions(page)
    await tap(page, before[a])
    await tap(page, before[b])

    const from = await stagePixel(page, before[a])
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 4000, from.y, { steps: 8 })
    await page.mouse.up()

    await expect.poll(async () => (await positions(page))[b].x).toBe(40)
    const after = await positions(page)
    expect(after[b].x - after[a].x).toBe(before[b].x - before[a].x)
  })

  test('dragging a box on the stage selects the dancers inside it and replaces the selection', async ({ page }) => {
    const [a, b, c] = await threeDancers(page)
    const at = await positions(page)
    await tap(page, at[c])
    await expect(selectedRows(page)).toHaveCount(1)

    // A box round a and b (the first two in the row), starting on empty floor above them.
    await drag(page, { x: at[a].x - 1.5, y: at[a].y - 3 }, { x: at[b].x + 1.5, y: at[b].y + 1.5 })
    await expect(selectedRows(page)).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Swap positions' })).toBeVisible()
    // c was replaced: only a's and b's rows are highlighted
    const names = await selectedRows(page).getByLabel('Dancer name').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))
    expect(names.sort()).toEqual(['Jo', 'Maya'])
  })

  test('the Swap button appears for exactly two selected dancers and trades their places in this formation only', async ({ page }) => {
    const [a, b, c] = await threeDancers(page)
    await page.getByRole('button', { name: '+ New formation' }).click()
    await page.getByRole('button', { name: 'Previous formation' }).click()
    const at = await positions(page) // formation 1

    const swap = page.getByRole('button', { name: 'Swap positions' })
    await tap(page, at[a])
    await expect(swap).toBeHidden()
    await tap(page, at[b])
    await expect(swap).toBeVisible()
    await tap(page, at[c])
    await expect(swap).toBeHidden()
    await tap(page, at[c]) // back to two

    await swap.click()
    await expect.poll(async () => (await positions(page))[a].x).toBe(at[b].x)
    const after = (await savedProject(page)).formations
    expect(after[0].positions[a]).toEqual(at[b])
    expect(after[0].positions[b]).toEqual(at[a])
    expect(after[0].positions[c]).toEqual(at[c])
    // the second formation (a copy made before the swap) is untouched
    expect(after[1].positions[a]).toEqual(at[a])
    expect(after[1].positions[b]).toEqual(at[b])
    await expect(selectedRows(page)).toHaveCount(2) // both stay selected
  })

  test('a swap can be undone in one step', async ({ page }) => {
    const [a, b] = await threeDancers(page)
    const at = await positions(page)
    await tap(page, at[a])
    await tap(page, at[b])
    await page.getByRole('button', { name: 'Swap positions' }).click()
    await expect.poll(async () => (await positions(page))[a].x).toBe(at[b].x)

    await page.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(async () => (await positions(page))[a].x).toBe(at[a].x)
    expect((await positions(page))[b]).toEqual(at[b])
  })
})
