import { expect, test } from '@playwright/test'
import { addDancer, createProject, expectDotColor, waitForSaved } from './helpers'

// Where the first dancer starts (the row across the front), and the red the stage draws for "Red".
const FIRST_SPOT = { x: 4, y: 21 }
const RED = [213, 94, 0]

// A Simple project (decisions/0042): chosen when the project is made, fewer tabs, colours picked per dancer.
test.describe('simple project', () => {
  test('has only Stage, Cast and Resources, and no timing fields', async ({ page }) => {
    await createProject(page, 'simple')
    const tabs = page.getByRole('navigation', { name: 'Project sections' })
    await expect(tabs.getByRole('link')).toHaveText(['Stage', 'Cast', 'Resources'])
    await expect(page.getByRole('button', { name: /^Play/ })).toHaveCount(0)
    await expect(page.getByLabel('Travel counts')).toHaveCount(0)
  })

  test("a dancer's colour is picked from the circle by their name, and kept after a reload", async ({ page }) => {
    await createProject(page, 'simple')
    await addDancer(page, 'Maya')
    await page.getByRole('button', { name: 'Colour of Maya: Blue' }).click()
    await page.getByRole('button', { name: 'Red', exact: true }).click()
    await expectDotColor(page, FIRST_SPOT, RED) // the dot on the stage follows the colour
    await waitForSaved(page)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Colour of Maya: Red' })).toBeVisible()
  })

  test('a link to the Song tab goes back to the stage', async ({ page }) => {
    await createProject(page, 'simple')
    const stage = page.url()
    await page.goto(stage.replace(/stage$/, 'song'))
    await expect(page).toHaveURL(/\/stage$/)
  })

  test('a Full project is unchanged: five tabs', async ({ page }) => {
    await createProject(page)
    const tabs = page.getByRole('navigation', { name: 'Project sections' })
    await expect(tabs.getByRole('link')).toHaveText(['Overview', 'Stage', 'Cast & Parts', 'Song', 'Resources'])
  })
})

test('a Simple project can be upgraded to Full, keeping the colours, and the tabs follow', async ({ page }) => {
  await createProject(page, 'simple')
  await addDancer(page, 'Maya')
  await page.getByRole('button', { name: 'Colour of Maya: Blue' }).click()
  await page.getByRole('button', { name: 'Red', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Cast', exact: true }).click()

  page.once('dialog', (d) => void d.dismiss())
  await page.getByRole('button', { name: 'Upgrade to Full project' }).click()
  await expect(page.getByRole('button', { name: 'Upgrade to Full project' })).toBeVisible() // cancelled: still Simple

  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Upgrade to Full project' }).click()
  const tabs = page.getByRole('navigation', { name: 'Project sections' })
  await expect(tabs.getByRole('link')).toHaveText(['Overview', 'Stage', 'Cast & Parts', 'Song', 'Resources'])
  await expect(page.getByLabel('Name of part 1')).toHaveValue('Red')
  await page.getByRole('link', { name: 'Stage' }).click()
  await expectDotColor(page, FIRST_SPOT, RED) // the stage looks the same after the upgrade
  await waitForSaved(page)
  await page.reload()
  await expect(tabs.getByRole('link')).toHaveText(['Overview', 'Stage', 'Cast & Parts', 'Song', 'Resources'])
})
