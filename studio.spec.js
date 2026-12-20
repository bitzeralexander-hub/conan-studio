import { test, expect, webkit, chromium } from '@playwright/test'
import path from 'node:path'
import { alignment } from './src/voice.js'
const target = process.env.STUDIO_URL || 'https://test.local/conan-studio/'
async function studio(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 640 : 844 },
    isMobile: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1',
    hasTouch: true,
  })
  page.on('pageerror', (e) => {
    throw e
  })
  if (!process.env.STUDIO_URL)
    await page.route(target + '**', (route) => {
      const file =
        route.request().url().slice(target.length).split('?')[0] || 'index.html'
      return route.fulfill({ path: path.resolve('dist', file) })
    })
  await page.goto(target)
  await expect(page.locator('.team').first()).toHaveText('Bayern München')
  return page
}
async function solo(p) {
  await expect(p.locator('.phone-pair')).toBeVisible()
  await expect(p.locator('.csp')).toHaveCount(0)
  await p.locator('.phone-pair summary').click()
  await p.locator('[data-a=solo]').click()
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
      await p.locator('.games-picker summary').click()
      await click('bvb')
      await click('comments')
      await click('comment-0')
      await click('script')
      await expect(p.locator('textarea#draft')).toHaveValue(/langen Bällen/)
      await p.locator('#draft').fill('Meine Testfassung')
      await p.locator('.games-picker summary').click()
      await click('fcb')
      await expect(p.locator('#draft')).not.toHaveValue('Meine Testfassung')
      await p.reload()
      await p.locator('.games-picker summary').click()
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
      await solo(p)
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
    p.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error')
        console.log(m.text().slice(0, 250))
    })
    await p.evaluate(() => {
      const capture = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      )
      navigator.mediaDevices.getUserMedia = ({ video, audio }) => {
        window.facing = video.facingMode
        return capture({ video: true, audio })
      }
    })
    await p.getByText('Mit Mac verbinden').click()
    await solo(p)
    expect(await p.evaluate(() => window.facing)).toEqual({
      exact: 'environment',
    })
    await p.locator('.csp-follow').click()
    await expect(p.locator('.csp-follow')).toHaveText('Tempo')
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
    const previous = await p.locator('.csp-review video').getAttribute('src')
    await p
      .getByRole('button', { name: 'Bilder bearbeiten' })
      .click({ timeout: 4000 })
    await expect(p.locator('.pl-caption strong')).toContainText('Upamecano')
    await drag(p, '.pl-target', 25, -72)
    await drag(p, '.pl-clip', 15, 0)
    await p.waitForTimeout(300)
    await p.screenshot({ path: test.info().outputPath('take.png') })
    await p.locator('.pl-save').click()
    await expect(p.locator('.placement')).toHaveCount(0, { timeout: 15000 })
    await expect(p.locator('.csp-review video')).not.toHaveAttribute(
      'src',
      previous,
    )
    await expect
      .poll(() => p.locator('.csp-review video').evaluate((v) => v.videoHeight))
      .toBe(1920)
    const firstEdit = await p.locator('.csp-review video').getAttribute('src')
    await p.getByRole('button', { name: 'Per Text bearbeiten' }).click()
    await expect(p.locator('.pl-caption strong')).toContainText('Upamecano')
    const target = p.locator('.pl-target')
    const clip = p.locator('.pl-clip')
    await expect(target).toBeVisible()
    await expect(clip).toBeVisible()
    const before = (await target.boundingBox()).y
    await drag(p, '.pl-target', 0, 24)
    expect((await target.boundingBox()).y).toBeGreaterThan(before + 15)
    const start = await clip.getAttribute('aria-valuenow')
    await drag(p, '.pl-clip', -12, 0)
    await expect(clip).not.toHaveAttribute('aria-valuenow', start)
    await p.locator('.pl-undo').click()
    await expect(clip).toHaveAttribute('aria-valuenow', start)
    const field = p.getByLabel('Änderungswunsch')
    await field.fill('Alle Bilder 0,1 s einblenden und 0,5 s ausblenden')
    await field.press('Enter')
    await expect(p.locator('.pl-feedback')).toContainText('Aus 0,5 s')
    await p.locator('.pl-undo').click()
    await expect(p.locator('.pl-feedback')).toContainText('zurückgenommen')
    await field.fill('Upamecano 15 % größer und höher')
    await field.press('Enter')
    await expect(p.locator('.pl-feedback')).toContainText('Größer')
    await expect(p.locator('.pl-play')).toHaveText('Pause')
    await p.locator('.pl-play').click()
    await expect(target).toBeVisible()
    await p.screenshot({ path: test.info().outputPath('prompt.png') })
    await p.locator('.pl-save').click()
    await expect(p.locator('.placement')).toHaveCount(0, { timeout: 15000 })
    await expect(p.locator('.csp-review video')).not.toHaveAttribute(
      'src',
      firstEdit,
    )
    await expect(p.locator('.csp-file')).toContainText('Meine Videos')
    const file = p.waitForEvent('download')
    await p.locator('.csp-actions a').click()
    await (await file).saveAs(test.info().outputPath('edit.mp4'))
    await p.reload()
    await p.locator('[data-a=library]').click()
    await expect(p.locator('.vl-list button')).toHaveCount(3)
    await p.locator('.vl-list button').first().click()
    await expect
      .poll(() => p.locator('.vl-player video').evaluate((v) => v.videoHeight))
      .toBe(1920)
    await p
      .locator('.video-library input')
      .setInputFiles(test.info().outputPath('edit.mp4'))
    await expect(p.locator('.vl-list button')).toHaveCount(4)
    p.once('dialog', (d) => d.accept())
    await p.locator('.vl-player button').click()
    await expect(p.locator('.vl-list button')).toHaveCount(3)
  } finally {
    await b.close()
  }
})
test('iPad im Querformat mit Leipziger Spielbildern', async () => {
  const b = await webkit.launch()
  try {
    const p = await studio(b, 1180)
    await p.locator('.games-picker summary').click()
    await p.locator('[data-a=bvb]').click()
    await p.locator('[data-a=camera]').first().click()
    await solo(p)
    await expect(p.locator('canvas')).toHaveAttribute('data-cue', 'loss')
    const box = await p.locator('canvas').boundingBox()
    const band = await p.locator('.csp-window').boundingBox()
    expect(box.x).toBe(0)
    expect(band.width).toBe(box.width)
    expect(band.y).toBeGreaterThan(box.y)
    expect(band.y + band.height).toBeLessThan(box.y + box.height)
    expect(
      await p
        .locator('.csp-script')
        .evaluate((el) => getComputedStyle(el).whiteSpace),
    ).toBe('nowrap')
    expect(box.height).toBeGreaterThan(600)
    await p.screenshot({ path: test.info().outputPath('ipad.png') })
  } finally {
    await b.close()
  }
})

test('Namen reagieren auf Sprache, Wiederholungen und Pausen', () => {
  const f = alignment(
    'fcb',
    'Dayot Upamecano hat so viele Tore wie Harry Kane.',
  )
  expect(f.update('', 0)).toEqual({ cursor: 0, face: null })
  const a = f.update('da opa', 0)
  expect(a.face).toBe('upa')
  expect(f.update('da opa', a.cursor)).toEqual({ cursor: a.cursor, face: null })
  const k = f.update('da opa hat so viele tore wie harry', a.cursor)
  expect(k.face).toBe('kane')
  expect(k.cursor).toBe(8)
  const b = alignment('bvb', 'Antons Ellbogen und Ryersons Doppel-Crashout')
  expect(b.update('anton', 0).face).toBe('anton')
  expect(b.update('anton ellbogen und riese', 1).face).toBe('ryerson')
  expect(b.update('nkunku', 4).face).toBe('nkunku')
})

async function drag(p, selector, dx, dy) {
  const box = await p.locator(selector).boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y + dy, { steps: 10 })
  await p.mouse.up()
}
test('Bildpositionen am iPhone speichern und zurücksetzen', async () => {
  const b = await webkit.launch()
  try {
    const p = await studio(b, 390)
    const open = () => p.locator('[data-a=placement]').click()
    await open()
    await expect(p.locator('.pl-caption strong')).toHaveText('Upamecano')
    const target = p.locator('.pl-target')
    const before = await target.boundingBox()
    await drag(p, '.pl-target', 30, -65)
    const after = await target.boundingBox()
    expect(after.x - before.x).toBeCloseTo(30, 0)
    expect(after.y - before.y).toBeCloseTo(-65, 0)
    await drag(p, '.pl-size', 16, -20)
    const larger = await target.boundingBox()
    expect(larger.width).toBeGreaterThan(after.width + 15)
    await drag(p, '.pl-size', -12, 9)
    const smaller = await target.boundingBox()
    expect(smaller.width).toBeLessThan(larger.width - 8)
    await p.screenshot({ path: test.info().outputPath('layout.png') })
    await p.locator('.pl-save').click()
    await open()
    await expect(p.locator('.pl-caption strong')).toHaveText('Upamecano')
    expect((await target.boundingBox()).width).toBeCloseTo(smaller.width, 0)
    await p.locator('.pl-caption button').click()
    expect((await target.boundingBox()).y).toBeCloseTo(before.y, 0)
    await p.locator('.pl-list button[title="Kopfball"]').click()
    const full = await target.boundingBox()
    await drag(p, '.pl-target', 30, -32)
    expect((await target.boundingBox()).x).toBe(full.x)
    expect((await target.boundingBox()).y).toBeCloseTo(full.y - 32, 0)
  } finally {
    await b.close()
  }
})

test('Spielmenü, Originalausschnitte und neue Spielbilder', async () => {
  const b = await webkit.launch()
  try {
    const p = await studio(b, 320)
    const toggle = p.locator('.games-picker summary')
    await toggle.click()
    await expect(p.locator('.games-options button')).toHaveCount(5)
    await p.screenshot({ path: test.info().outputPath('menu.png') })
    await p.keyboard.press('Escape')
    await expect(p.locator('.games-options')).toBeHidden()
    for (const [id, score, comp, short, player] of [
      ['prag', '3:5', 'CHAMPIONS LEAGUE', 'QMyRqkurgzQ', 'Kim'],
      ['pokal', '5:2', 'DFB-POKAL', 'SknxAcL-9N0', 'Ebnoutalib'],
      ['bayer', '1:2', 'BUNDESLIGA', 'JEjCOqbVh84', 'Schick'],
    ]) {
      await toggle.click()
      await p.locator('[data-a=' + id + ']').click()
      await expect(p.locator('.games-options')).toBeHidden()
      await expect(p.locator('.result')).toContainText(score)
      await expect(p.locator('.reel-link[href*=instagram]')).toHaveAttribute(
        'href',
        /conan[.]furlong[/]reel[/][A-Za-z0-9_-]{11}[/]$/,
      )
      await expect(p.locator('.cap')).toContainText(comp)
      await expect(p.locator('.reel-link[href*=youtube]')).toHaveAttribute(
        'href',
        'https://www.youtube.com/shorts/' + short,
      )
      await expect
        .poll(() =>
          p.evaluate(() => [
            document.documentElement.scrollWidth,
            ...Array.from(
              document.querySelectorAll('.team img'),
              (i) => i.naturalWidth > 0,
            ),
          ]),
        )
        .toEqual([320, true, true])
      await p.screenshot({ path: test.info().outputPath(id + '.png') })
      await p.locator('[data-a=placement]').click()
      await expect(
        p.locator('.pl-list button[title="' + player + '"]'),
      ).toHaveCount(1)
      await p.locator('.placement header button').first().click()
      await p.locator('nav [data-a=transcript]').click()
      await expect(p.locator('.hint').first()).toContainText('Instagram-Reel')
      await expect(p.locator('#lines article').first()).toBeVisible()
      await p.locator('nav [data-a=games]').click()
      await p.locator('nav [data-a=camera]').click()
      await solo(p)
      await expect(p.locator('.csp canvas')).toHaveAttribute('data-cue', /.+/)
      await p
        .getByRole('button', { name: 'Schließen', exact: true })
        .first()
        .click()
    }
  } finally {
    await b.close()
  }
})
test('Stimmerkennung der drei weiteren Spiele', () => {
  for (const [id, spoken, key] of [
    ['prag', 'kim', 'kim'],
    ['pokal', 'ebnoutalib', 'ebnoutalib'],
    ['bayer', 'fernández', 'fernandez'],
  ])
    expect(alignment(id, spoken).update(spoken, 0).face).toBe(key)
})

test('iPhone fordert Kopplung an und verwirft eine falsche Frontkamera', async () => {
  const b = await webkit.launch()
  try {
    const p = await studio(b, 390)
    await p.goto(target + '?take=pokal')
    await expect(p.locator('.phone-pair')).toBeVisible()
    await expect(p.locator('.csp')).toHaveCount(0)
    await p.evaluate(() => {
      window.calls = []
      MediaDevices.prototype.getUserMedia = async ({ video }) => {
        window.calls.push(video.facingMode)
        const track = {
          getSettings: () => ({ facingMode: 'user' }),
          stop: () => (window.stopped = true),
        }
        return { getVideoTracks: () => [track], getTracks: () => [track] }
      }
    })
    await solo(p)
    await expect(p.locator('.csp-message')).toContainText(
      'Keine Rückkamera verfügbar',
    )
    expect(await p.evaluate(() => [window.calls, window.stopped])).toEqual([
      [{ exact: 'environment' }],
      true,
    ])
    await expect(p.locator('.csp.has-camera')).toHaveCount(0)
  } finally {
    await b.close()
  }
})
