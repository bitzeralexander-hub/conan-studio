import { test, expect, chromium, webkit } from '@playwright/test'
import jsQR from 'jsqr'
import path from 'node:path'
test('iPhone über WLAN, Aufnahme nur mit Fernkamera', async () => {
  test.setTimeout(80000)
  const target = process.env.WIFI_URL || 'https://camera.test/'
  const desktop = await chromium.launch({ channel: 'chrome' })
  const mobile = process.env.WIFI_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({
        channel: 'chrome',
        args: [
          '--use-fake-device-for-media-stream',
          '--use-fake-ui-for-media-stream',
        ],
      })
  try {
    const desk = await desktop.newPage({
      viewport: { width: 1250, height: 850 },
    })
    const phone = await mobile.newPage({
      permissions: ['camera', 'microphone'],
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    })
    for (const p of [desk, phone]) {
      p.on('pageerror', (e) => {
        throw e
      })
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 125))
      })
      if (!process.env.WIFI_URL)
        await p.route(target + '**', (route) =>
          route.fulfill({
            path: path.resolve(
              'dist',
              new URL(route.request().url()).pathname.slice(1) || 'index.html',
            ),
          }),
        )
    }
    await desk.addInitScript(() => {
      window.macCalls = 0
      navigator.mediaDevices.getUserMedia = () => {
        window.macCalls++
        throw Error('Keine Mac-Kamera')
      }
    })
    await desk.goto(
      target +
        '?take=fcb' +
        (process.env.WIFI_IP ? '#lan=' + process.env.WIFI_IP : ''),
    )
    const qr = desk.locator('.wifi-code canvas')
    await expect(qr).toBeVisible({ timeout: 18000 })
    const pixels = await qr.evaluate((c) => [
      c.width,
      Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data),
    ])
    const link = jsQR(
      new Uint8ClampedArray(pixels[1]),
      pixels[0],
      pixels[0],
    ).data
    expect(new URL(link).searchParams.get('mode')).toBe('camera')
    await phone.goto(link)
    await expect(phone.locator('.wifi-phone')).toBeVisible()
    await expect(phone.locator('.csp')).toHaveCount(0)
    await phone.evaluate(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      )
      MediaDevices.prototype.getUserMedia = async (c) => {
        window.requestedCamera = c.video.facingMode.exact
        if (navigator.userAgent.includes('Chrome'))
          return original({ audio: true, video: true })
        const cv = document.createElement('canvas')
        cv.width = 540
        cv.height = 960
        const ctx = cv.getContext('2d')
        setInterval(() => {
          ctx.fillStyle = 'red'
          ctx.fillRect(0, 0, 540, 960)
          ctx.fillStyle = 'white'
          ctx.fillText(String(performance.now()), 80, 270)
        }, 40)
        const stream = cv.captureStream(24),
          ac = new AudioContext(),
          dest = ac.createMediaStreamDestination(),
          osc = ac.createOscillator()
        osc.connect(dest)
        osc.start()
        ac.resume()
        stream.addTrack(dest.stream.getAudioTracks()[0])
        return stream
      }
    })
    await phone.locator('.wifi-phone button').evaluate((b) => b.click())
    await expect
      .poll(() => phone.evaluate(() => window.requestedCamera))
      .toBe('environment')
    try {
      await expect(desk.locator('.csp.has-camera')).toBeVisible({
        timeout: 26000,
      })
    } catch (e) {
      console.log(
        await desk.locator('.wifi-code strong').textContent(),
        await phone.locator('body').innerText(),
      )
      throw e
    }
    await expect
      .poll(() => desk.locator('.csp-live').evaluate((v) => v.videoWidth))
      .toBeGreaterThan(0)
    await expect(desk.locator('.csp-live')).toHaveJSProperty('muted', true)
    if ((await desk.locator('.csp-follow').innerText()) !== 'Tempo')
      await desk.locator('.csp-follow').click()
    await desk.locator('.csp-start').click()
    await expect(phone.locator('.wifi-bottom strong')).toHaveText(
      'Aufnahme läuft',
      { timeout: 8500 },
    )
    await expect(desk.locator('.csp-script')).toBeVisible()
    await expect(desk.locator('.csp-script .read').first()).toBeAttached()
    await expect(phone.locator('.csp-script,.csp-start')).toHaveCount(0)
    await desk.waitForTimeout(1400)
    await desk.locator('.csp-start').click()
    await expect(desk.locator('.csp-review')).toBeVisible()
    await expect
      .poll(() =>
        desk.locator('.csp-review video').evaluate((v) => v.videoWidth),
      )
      .toBe(1080)
    expect(await desk.evaluate(() => window.macCalls)).toBe(0)
    const original = await desk.locator('.csp-review video').getAttribute('src')
    await desk
      .getByRole('button', { name: 'Bilder bearbeiten' })
      .click({ timeout: 5000 })
    await expect(desk.locator('.pl-caption strong')).toContainText('Upamecano')
    await desk.locator('.pl-target').press('ArrowUp')
    await desk.locator('.pl-save').click()
    await expect(desk.locator('.placement')).toHaveCount(0, { timeout: 15000 })
    await expect(desk.locator('.csp-review video')).not.toHaveAttribute(
      'src',
      original,
    )
    const file = desk.waitForEvent('download')
    await desk.locator('.csp-actions a').click()
    await (await file).saveAs(test.info().outputPath('take.mp4'))
    await desk.getByRole('button', { name: 'Erneut' }).click()
    await expect(desk.locator('.csp.has-camera')).toBeVisible()
    await desk.locator('.csp-start').click()
    await expect(phone.locator('.wifi-bottom strong')).toHaveText(
      'Aufnahme läuft',
      { timeout: 8500 },
    )
    await desk.waitForTimeout(1000)
    await phone.locator('.wifi-phone button').evaluate((b) => b.click())
    await expect(desk.locator('.csp-review')).toBeVisible({ timeout: 10000 })
    await phone.reload()
    await expect(phone.getByText('Kamera neu verbinden')).toBeVisible()
    await expect(phone.locator('.csp')).toHaveCount(0)
    expect(await desk.evaluate(() => window.macCalls)).toBe(0)
  } finally {
    await desktop.close()
    await mobile.close()
  }
})
