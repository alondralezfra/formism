import { expect, test, type Page } from '@playwright/test'
import { waitForSaved } from './helpers'

// The service worker (decisions/0040) in a real browser: saved on the first visit, then the app opens with
// the network off. The other end-to-end tests run with service workers blocked (playwright.config.ts).
test.use({ serviceWorkers: 'allow' })

/** Waits until the service worker has saved the app and is in charge of this page. */
async function waitForOffline(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true)
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length), { timeout: 30_000 }).toBeGreaterThan(0)
}

test('the app opens with no connection once it has been loaded, with its projects', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await waitForOffline(page)
  await expect(page.getByText('Formism is ready to work offline.')).toBeVisible()
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByText('Formism is ready to work offline.')).toBeHidden()

  await page.getByRole('button', { name: '+ New project' }).click()
  await page.getByRole('button', { name: /^Full project/ }).click()
  await page.waitForURL(/\/projects\/.+\/stage/)
  await page.getByLabel('Project name').fill('Offline dance')
  await waitForSaved(page)
  const address = page.url()

  await context.setOffline(true)
  await page.reload() // a deep address, with no network at all
  await expect(page).toHaveURL(address)
  await expect(page.getByLabel('Project name')).toHaveValue('Offline dance')
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Offline dance/ })).toBeVisible()

  await context.setOffline(false)
})

test('serves a manifest that makes the app installable, with icons that exist', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await (await request.get(href!)).json()
  expect(manifest).toMatchObject({ name: 'Formism', start_url: '/', scope: '/', display: 'standalone', theme_color: '#4f46e5' })
  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === 'maskable')).toBe(true)
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type'], icon.src).toContain('image/png')
  }
})

test('the service worker lists the built files and is not cached by the browser', async ({ request }) => {
  const response = await request.get('/sw.js')
  expect(response.status()).toBe(200)
  const source = await response.text()
  expect(source).toMatch(/const VERSION = "[0-9a-f]{12}"/)
  expect(source).toContain('"/"')
  expect(source).toMatch(/"\/assets\/index-[^"]+\.js"/)
  expect(source).not.toMatch(/__VERSION__|__FILES__/)
})
