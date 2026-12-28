import { expect, test, type Page } from '@playwright/test'
import { addDancer, addNote, createProject, goToResources, goToStage, waitForSaved } from './helpers'

// The printed formations (decisions/0044). Chromium can make the PDF itself, so the sheets are counted for real.

async function setUp(page: Page, mode: 'full' | 'simple' = 'full') {
  await createProject(page, mode)
  for (const name of ['Maya Chen', 'Jordan Lee']) await addDancer(page, name)
  await page.getByRole('button', { name: '+ New formation' }).click()
  await page.getByRole('button', { name: '+ New formation' }).click()
  await goToResources(page)
  await addNote(page, 'Arms up on five')
  await waitForSaved(page)
  await goToStage(page)
}

const openPrint = async (page: Page) => {
  await page.getByRole('link', { name: 'Print / PDF' }).click()
  await expect(page).toHaveURL(/\/print$/)
}

/** How many sheets the browser would print: the page objects in the PDF it makes. */
async function sheetCount(page: Page, format: 'Letter' | 'A4') {
  const pdf = await page.pdf({ format, preferCSSPageSize: false, landscape: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } })
  return pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0
}

test.describe('print formations', () => {
  test('one sheet per formation on Letter and A4, without the app around it', async ({ page }) => {
    await setUp(page)
    await openPrint(page)
    await expect(page.getByRole('article')).toHaveCount(3)
    await expect(page.getByRole('article').first()).toContainText('Arms up on five')
    await expect(page).toHaveTitle('Untitled dance formations')
    expect(await sheetCount(page, 'Letter')).toBe(3)
    expect(await sheetCount(page, 'A4')).toBe(3)

    await page.emulateMedia({ media: 'print' })
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden()
    await expect(page.getByRole('link', { name: 'Formism' })).toBeHidden()
  })

  test('stays light on paper in the dark theme, and a phone does not scroll sideways', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await setUp(page)
    await page.setViewportSize({ width: 390, height: 780 })
    await page.getByRole('button', { name: 'Formation details' }).click()
    await openPrint(page)
    await expect(page.getByRole('article').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    expect(await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    await page.getByRole('link', { name: 'Back to stage' }).click()
    await expect(page).toHaveURL(/\/stage$/)
  })

  test('the PDF can go out without names or notes', async ({ page }) => {
    await setUp(page)
    await openPrint(page)
    await page.getByRole('checkbox', { name: 'Show dancer names' }).uncheck()
    await page.getByRole('checkbox', { name: 'Show notes' }).uncheck()
    const first = page.getByRole('article').first()
    await expect(first).toContainText('MC')
    await expect(first).not.toContainText('Maya Chen')
    await expect(first).not.toContainText('Arms up on five')
    expect(await sheetCount(page, 'A4')).toBe(3)
  })

  test('works for a Simple project and after a reload', async ({ page }) => {
    await setUp(page, 'simple')
    await openPrint(page)
    await page.reload()
    await expect(page.getByRole('article')).toHaveCount(3)
    await expect(page.getByRole('article').first()).not.toContainText('Set 1')
  })
})
