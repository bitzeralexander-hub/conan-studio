import { test, expect, webkit, chromium } from '@playwright/test'
import path from 'node:path'
const target = process.env.STUDIO_URL || 'https://test.local/conan-studio/'
async function studio(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 640 : 844 },
    isMobile: true,
    hasTouch: true,
  })
  page.on('pageerror', (e) => {
    throw e
  })
  if (!process.env.STUDIO_URL)
    await page.route(target + '**', (route) => {
      const file = route.request().url().slice(target.length) || 'index.html'
      return route.fulfill({ path: path.resolve('dist', file) })
    })
  await page.goto(target)
  await expect(page.locator('.team').first()).toHaveText('Bayern München')
  return page
}
for (const width of [320, 390, 440])
  test('WebKit ' + width, async () => {
    const b = await webkit.launch()
    try {
      const p = await studio(b, width)
      const click = (a) =>
        p
          .locator('[data-a="' + a + '"]')
          .first()
          .click()
      const fit = async () =>
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width)
      await fit()
      await p.screenshot({ path: test.info().outputPath('start.png') })
      await click('bvb')
      await click('comments')
      await click('comment-0')
      await click('script')
      await expect(p.locator('textarea#draft')).toHaveValue(/langen Bällen/)
      await p.locator('#draft').fill('Meine Testfassung')
      await click('fcb')
      await expect(p.locator('#draft')).not.toHaveValue('Meine Testfassung')
      await p.reload()
      await click('bvb')
      await click('script')
      await expect(p.locator('#draft')).toHaveValue('Meine Testfassung')
      await click('ingest')
      await fit()
      await p.locator('input[type=file]').setInputFiles({
        name: 'Test.srt',
        mimeType: 'text/plain',
        buffer: Buffer.from(
          '1\n01:25:30,000 --> 01:25:35,000\nEin wichtiger Kopfball!\n\n2\n01:25:38,000 --> 01:25:40,000\nAbpfiff.',
        ),
      })
      await p.getByText('Transkript übernehmen').click()
      await p.locator('input[type=search]').fill('Kopfball')
      await expect(p.locator('#lines article')).toHaveCount(1)
      await expect(p.locator('time')).toHaveText('01:25:30')
      await click('fix-0')
      await p.locator('dialog textarea').fill('Kopfball von Upamecano')
      await p.getByRole('button', { name: 'Speichern', exact: true }).click()
      await expect(p.locator('#lines article')).toContainText('Upamecano')
      await click('line-0')
      await click('script')
      await expect(p.locator('#draft')).toHaveValue(/Kopfball von Upamecano/)
      await click('camera')
      await expect(p.locator('.csp')).toBeVisible()
      await p.screenshot({ path: test.info().outputPath('prompter.png') })
      await fit()
    } finally {
      await b.close()
    }
  })
test('Aufnahme mit Testkamera', async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  })
  try {
    const p = await studio(b, 390)
    await p.getByText('Prompter starten').click()
    await p.getByRole('button', { name: 'Aufnehmen', exact: true }).click()
    await expect(p.locator('.csp-state')).toHaveText('REC', { timeout: 8000 })
    await expect(p.locator('canvas')).toHaveAttribute('data-cue', 'upa')
    await expect(p.locator('canvas')).toHaveAttribute('data-cue', 'kane', {
      timeout: 6500,
    })
    await p.waitForTimeout(500)
    await p.getByRole('button', { name: 'Stopp', exact: true }).click()
    await expect(p.locator('.csp-review')).toBeVisible()
    await expect
      .poll(() =>
        p
          .locator('.csp-review video')
          .evaluate((v) => [v.videoWidth, v.videoHeight]),
      )
      .toEqual([1080, 1920])
    await expect(p.locator('.csp-review video')).toHaveAttribute(
      'src',
      /^blob:/,
    )
  } finally {
    await b.close()
  }
})
test('iPad im Querformat mit Leipziger Spielbildern', async () => {
  const b = await webkit.launch()
  try {
    const p = await studio(b, 1180)
    await p.locator('[data-a=bvb]').click()
    await p.locator('[data-a=camera]').first().click()
    await expect(p.locator('canvas')).toHaveAttribute('data-cue', 'loss')
    const box = await p.locator('canvas').boundingBox()
    expect(box.x).toBeGreaterThan(560)
    expect(box.height).toBeGreaterThan(600)
    await p.screenshot({ path: test.info().outputPath('ipad.png') })
  } finally {
    await b.close()
  }
})
