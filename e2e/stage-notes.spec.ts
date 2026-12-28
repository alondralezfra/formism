import { expect, test, type Locator, type Page } from '@playwright/test'
import { addDancer, addNote, createProject, goToResources, goToStage, waitForSaved } from './helpers'

// Notes beside the stage: written and edited there, following the playhead (a note at a count stays "now" until the next one).

test.beforeEach(async ({ page }) => {
  await createProject(page)
  await addDancer(page, 'Maya')
  await goToResources(page)
  await page.getByLabel('About the new note').selectOption('count')
  await addNote(page, 'Start low') // Set 1 · Count 1
  await page.getByLabel('Set of the new note').fill('2')
  await addNote(page, 'Hands up') // Set 2 · Count 1
  await goToStage(page)
})

// The text of the note the playhead has reached (each note is a box that can be edited).
const current = (page: Page) => page.locator('li[aria-current="true"] textarea')
const note = (scope: Page | Locator, number: number) => scope.getByRole('textbox', { name: `Text of note ${number}` })

test('the notes panel is hidden until asked for, then follows the playhead, and is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const panel = page.locator('#stage-notes-panel')
  await expect(panel).toBeHidden()

  await page.getByRole('button', { name: 'Show notes (2)' }).click()
  await expect(note(panel, 1)).toHaveValue('Start low')
  await expect(note(panel, 2)).toHaveValue('Hands up')
  await expect(current(page)).toHaveValue('Start low')

  await page.getByRole('button', { name: '+ New formation' }).click() // one set later: count 8
  await expect(current(page)).toHaveValue('Hands up')

  await page.reload()
  await expect(note(page.locator('#stage-notes-panel'), 1)).toHaveValue('Start low')
  await page.getByRole('button', { name: 'Hide notes' }).click()
  await expect(page.locator('#stage-notes-panel')).toBeHidden()
})

test('the edit link goes to the Resources tab', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: 'Show notes (2)' }).click()
  await page.getByRole('link', { name: 'All notes on the Resources tab' }).click()
  await expect(page).toHaveURL(/\/resources$/)
})

test('on a phone the notes open as a drawer, and the page does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: 'Notes (2)' }).click()
  const drawer = page.getByRole('dialog', { name: 'Notes' })
  await expect(note(drawer, 1)).toHaveValue('Start low')
  await expect(note(drawer, 2)).toHaveValue('Hands up')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
})

test('a note written on the stage follows its formation to the Resources tab, and is deleted with it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: '+ New formation' }).click()
  await page.getByRole('button', { name: 'Show notes (2)' }).click()
  const panel = page.locator('#stage-notes-panel')
  await panel.getByRole('textbox', { name: 'New note for this formation' }).fill('Hold the line')
  await panel.getByRole('button', { name: '+ Add note' }).click()
  await note(panel, 3).fill('Hold the line, then turn')
  await waitForSaved(page)

  await goToResources(page)
  await expect(note(page, 3)).toHaveValue('Hold the line, then turn')
  await expect(page.getByLabel('About note 3').locator('option:checked')).toHaveText('Formation 2')

  await goToStage(page)
  await page.getByRole('button', { name: '2. Formation 2' }).click()
  await expect(note(panel, 3)).toHaveValue('Hold the line, then turn')
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(panel.getByRole('textbox', { name: 'Text of note 3' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await page.getByRole('button', { name: '2. Formation 2' }).click() // deleting moved the stage to its neighbour
  await expect(note(panel, 3)).toHaveValue('Hold the line, then turn')
})

test('a Simple project has the notes panel too', async ({ page }) => {
  await createProject(page, 'simple')
  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Notes' })
  await drawer.getByRole('textbox', { name: 'New note for this formation' }).fill('Circle up')
  await drawer.getByRole('button', { name: '+ Add note' }).click()
  await expect(note(drawer, 1)).toHaveValue('Circle up')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
})

test('the notes panel shows no scroll bars, and long names never make it scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await page.getByRole('link', { name: 'Cast & Parts' }).click()
  await page.getByLabel('Name of part 1').fill('Everyone in the very back row by the curtains')
  await page.getByLabel('Name of section 1').fill('Chorusthatgoesonandonwithoutasinglespace')
  await waitForSaved(page)
  await goToStage(page)
  await page.getByRole('textbox', { name: 'Formation name' }).fill('Averylongformationnamewithoutanyspacesatall')
  await page.getByRole('button', { name: /Show notes/ }).click()

  const panel = page.locator('#stage-notes-panel section')
  await expect(panel).toHaveCSS('scrollbar-width', 'none')
  await expect.poll(() => panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  // Nothing is cut off at the side either: every control ends inside the panel.
  const outside = await panel.evaluate((el) => {
    const edge = el.getBoundingClientRect().right
    return [...el.querySelectorAll('h3, textarea, select, button')].filter((c) => c.getBoundingClientRect().right > edge + 0.5 || c.scrollWidth > c.clientWidth + 1 && c.tagName === 'H3').length
  })
  expect(outside).toBe(0)
})
