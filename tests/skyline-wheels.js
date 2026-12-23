import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { serve } from '../scripts/server.js'

const server = await serve()
const errors = []
let browser
try {
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(-800))
      errors.push(m.text().slice(-800))
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 150))
  })
  const click = (selector) => page.locator(selector).click()
  const visible = (selector) => page.waitForSelector(selector)
  const ready = () => page.waitForSelector('#load', { state: 'hidden', timeout: 90000 })
  await page.goto(server.url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await ready()
  assert.match(await page.textContent('#activeCar'), /R32/)
  await click('#garage')
  await click('[data-view="1"]')
  await click('#ready')
  await click('#free')
  await click('#go')
  await visible('#race')
  await click('#camera')
  await page.keyboard.down('w')
  await page.waitForFunction(() => +document.querySelector('#km').textContent >= 12)
  await page.keyboard.down('d')
  await page.waitForFunction(async () => {
    const { heroWheels } = (await import('./src/vehicles/active.js')).activeCar
    return heroWheels.length === 4 && heroWheels.every(w => {
      const brake = w.userData.brake
      return w.geometry.attributes.grade && brake.children.length &&
        Math.abs(w.rotation.x) > .01 && brake.rotation.x === 0 &&
        brake.rotation.y === w.rotation.y &&
        (w.position.z < 0 ? Math.abs(w.rotation.y) > .01 : w.rotation.y === 0)
    })
  })
  assert.deepEqual(errors, [])
  console.log('R32 wheels and calipers OK')
} finally {
  await browser?.close()
  await server?.close()
}
