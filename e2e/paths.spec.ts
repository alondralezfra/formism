import { expect, test, type Page } from '@playwright/test'
import { addDancer, createProject, dotColor, savedProject, stagePixel, waitForSaved } from './helpers'

// Arrows for the selected dancers' moves. The stage is a canvas, so an arrow is seen through the pixels: the ghost dot
// (a faint copy of the dancer's dot) is drawn where the dancer was in the previous formation.

type Feet = { x: number; y: number }
const START: Feet = { x: 4, y: 21 } // where the first dancer starts
const MOVED: Feet = { x: 14, y: 9 }
const EMPTY: Feet = { x: 30, y: 12 } // bare floor, for the colour of the floor itself

async function drag(page: Page, from: Feet, to: Feet) {
  const a = await stagePixel(page, from)
  const b = await stagePixel(page, to)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 8 })
  await page.mouse.up()
}

const differs = (a: number[], b: number[]) => a.some((c, i) => Math.abs(c - b[i]) > 8)

/** Maya in two formations, moved in the second, and selected (dragging a dot selects it). */
async function setUp(page: Page) {
  await createProject(page)
  await addDancer(page, 'Maya')
  await page.getByRole('button', { name: '+ New formation' }).click()
  await drag(page, START, MOVED)
  await waitForSaved(page)
  expect((await savedProject(page)).formations[1].positions).not.toEqual((await savedProject(page)).formations[0].positions)
}

test.describe('paths', () => {
  test('are off at first, then show the move into this formation for the selected dancer', async ({ page }) => {
    await setUp(page)
    const floor = await dotColor(page, EMPTY)
    expect(differs(await dotColor(page, START), floor), 'no ghost dot while off').toBe(false)

    await page.getByRole('button', { name: 'Show paths' }).click()
    await expect.poll(async () => differs(await dotColor(page, START), floor)).toBe(true) // the ghost at the start

    await page.getByRole('button', { name: 'Out to next' }).click() // formation 2 is the last: nothing out of it
    await expect.poll(async () => differs(await dotColor(page, START), floor)).toBe(false)
    await page.getByRole('button', { name: 'Into this' }).click()
    await expect.poll(async () => differs(await dotColor(page, START), floor)).toBe(true)
  })

  test('draw only the selected dancers: tapping empty stage clears them', async ({ page }) => {
    await setUp(page)
    const floor = await dotColor(page, EMPTY)
    await page.getByRole('button', { name: 'Show paths' }).click()
    await expect.poll(async () => differs(await dotColor(page, START), floor)).toBe(true)

    const empty = await stagePixel(page, EMPTY)
    await page.mouse.click(empty.x, empty.y)
    await expect.poll(async () => differs(await dotColor(page, START), floor)).toBe(false)
  })

  test('the choice is remembered on this device', async ({ page }) => {
    await setUp(page)
    await page.getByRole('button', { name: 'Show paths' }).click()
    await page.getByRole('button', { name: 'Out to next' }).click()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Show paths' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Out to next' })).toHaveAttribute('aria-pressed', 'true')
  })
})
