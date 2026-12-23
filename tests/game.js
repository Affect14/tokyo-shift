import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { serve } from '../scripts/server.js'

const target = process.argv[2]
const server = target ? null : await serve()
const url = target || server.url
const modules = !url.startsWith('file:')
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
  const key = (name) => page.keyboard.press(name)
  const attr = (selector, name) => page.getAttribute(selector, name)
  const visible = (selector) => page.waitForSelector(selector)
  const ready = () => page.waitForSelector('#load', { state: 'hidden', timeout: 90000 })
  const checkMusic = (playing) =>
    page.waitForFunction((on) => {
      const track = document.querySelector('#soundtrack')
      return on ? !track.paused && track.currentTime > 0 : track.paused
    }, playing)
  const traffic = () =>
    page.evaluate(async () => (await import('./src/game/session.js')).session.traffic.length)
  const menu = async () => {
    await key('Escape')
    await click('button[data-id="menu"]')
    await visible('#home')
  }
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await ready()
  assert.match(await page.textContent('#activeCar'), /R32/)
  await checkMusic(false)
  console.log('Ready', url)
  for (const rx of modules ? [false, true] : []) {
    // Render with the browser's real decoder and audio graph, independent of GPU speed.
    const result = await page.evaluate(async (rx) => {
      const { createEngine } = await import('./src/audio/engine.js')
      const a = new OfflineAudioContext(1, 3 * 24000, 24000)
      const player = createEngine(a, a.destination, rx)
      const changes = []
      for (let frame = 1; frame < 88; frame++) {
        const t = frame / 30
        changes.push(
          a.suspend(t).then(() => {
            if (frame === 87) player.stop()
            else
              player.update(
                t < 0.4 ? 900 : t < 1.4 ? 7800 : 7100,
                t >= 0.4 && t < 2.2,
                t < 1.4 ? 1 : 2,
                false,
              )
            return a.resume()
          }),
        )
      }
      const rendered = await a.startRendering()
      await Promise.all(changes)
      const samples = rendered.getChannelData(0)
      function rms(start, end) {
        const slice = samples.slice(start * 24000, end * 24000)
        return Math.sqrt(slice.reduce((sum, v) => sum + v * v, 0) / slice.length)
      }
      return {
        peak: samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0),
        idle: rms(0.1, 0.35),
        gas: rms(0.9, 1.3),
        coast: rms(2.65, 2.85),
        stopped: rms(2.98, 3),
      }
    }, rx)
    assert.ok(result.peak < 1 && result.idle > 0.01 && result.gas > result.idle)
    assert.ok(result.coast > 0.01 && result.coast < result.gas && result.stopped < 0.001)
    console.log(rx ? 'RX-7' : 'R32', 'audio levels OK', result)
  }

  await click('#garage')
  for (const [model, code, layout, drive] of [
    [0, 'RB26DETT', 'AWD', 'Полный привод'],
    [1, '13B-REW', 'RWD', 'Задний привод'],
  ]) {
    await click('[data-model="' + model + '"]')
    assert.equal(await attr('#listen', 'aria-pressed'), 'false')
    assert.equal(await page.textContent('#engineCode'), code)
    assert.equal(await page.textContent('#layout'), layout)
    assert.equal(await page.textContent('#drive'), drive)
    await click('#listen')
    assert.equal(await attr('#listen', 'aria-pressed'), 'true')
    if (modules) {
      const current = await page.evaluate(async () => {
        const { snd } = await import('./src/audio/mixer.js')
        if (!(snd.voice?.previewDuration > 6)) return null
        return snd.voice?.code
      })
      assert.equal(current, code)
    }
    await checkMusic(false)
  }
  await click('#listen')
  assert.equal(await attr('#listen', 'aria-pressed'), 'false')
  console.log('Both engines, garage preview and drivetrain labels OK')
  await click('[data-color="5"]')
  await click('[data-view="2"]')
  assert.equal(await attr('[data-view="2"]', 'aria-pressed'), 'true')
  if (modules) {
    for (const model of [1, 0]) {
      await click('[data-model="' + model + '"]')
      await page.waitForFunction(async () => {
        const { gfx } = await import('./src/render/context.js')
        const { eye } = await import('./src/cockpit/rig.js')
        return gfx.cam.fov === eye.fov && !gfx.cam.view?.enabled &&
          Math.abs(gfx.cam.rotation.x - eye.rotation.x) < 0.05
      })
    }
  }
  await click('[data-model="0"]')
  assert.equal(await attr('[data-color="0"]', 'aria-pressed'), 'true')
  await click('[data-view="1"]')
  await click('[data-model="1"]')
  assert.equal(await attr('[data-color="5"]', 'aria-pressed'), 'true')
  await click('#ready')
  assert.match(await page.textContent('#activeCar'), /RX-7/)
  console.log('Garage, models, camera angles, paints OK')

  await click('#settings')
  const sliders = page.locator('.level input')
  assert.deepEqual(
    await sliders.evaluateAll((list) => list.map((el) => +el.value)),
    [0.5, 0.55, 0.35, 0.35],
  )
  for (const [i, level] of ['0.44', '0.32', '0.21', '0.18'].entries()) {
    await sliders.nth(i).fill(level)
  }
  await key('Escape')
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 })
  await ready()
  assert.match(await page.textContent('#activeCar'), /RX-7/)
  await click('#settings')
  assert.deepEqual(
    await sliders.evaluateAll((list) => list.map((el) => +el.value)),
    [0.44, 0.32, 0.21, 0.18],
  )
  await key('Escape')
  console.log('Sound levels and garage persistence OK')

  await click('#free')
  await click('#go')
  await visible('#race')
  assert.equal(await page.textContent('#label'), 'Бесконечный')
  await checkMusic(true)
  await page.keyboard.down('w')
  await page.waitForFunction(() => +document.querySelector('#km').textContent >= 12)
  await page.keyboard.down('d')
  if (modules) {
    await page.waitForFunction(async () => {
      const { session } = await import('./src/game/session.js')
      const { snd } = await import('./src/audio/mixer.js')
      return (
        session.player.turn > 0.1 &&
        session.player.yawRate > 0 &&
        snd.a.state === 'running' &&
        Math.abs(snd.motor.gain.value - 0.21) < 0.01 &&
        Math.abs(snd.ambient.gain.value - 0.18) < 0.01 &&
        snd.voice?.code === '13B-REW' &&
        snd.engine.gain.value > 0 &&
        snd.wind.g.gain.value > 0
      )
    })
  }
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  await page.keyboard.down('s')
  await page.waitForFunction(() => +document.querySelector('#km').textContent < 10)
  await page.keyboard.up('s')
  await click('#camera')
  assert.match(await attr('#camera', 'title'), /За машиной/)
  await key('c')
  assert.match(await attr('#camera', 'title'), /Капот/)
  await key('c')
  assert.match(await attr('#camera', 'title'), /Салон/)
  await key('n')
  await checkMusic(false)
  await click('#music')
  await checkMusic(true)
  await key('m')
  await checkMusic(false)
  await key('m')
  await checkMusic(true)
  await click('#pause')
  await checkMusic(false)
  if (modules)
    assert.ok(await page.evaluate(async () => !(await import('./src/audio/mixer.js')).snd.voice))
  await click('[data-id="resume"]')
  await checkMusic(true)
  await menu()
  await checkMusic(false)
  console.log('Free drive, controls, cameras, audio and pause OK')

  await click('#sprint')
  await key('Enter')
  await visible('#track')
  assert.match(await page.textContent('#label'), /Спринт/)
  await key('r')
  await visible('#race')
  if (modules) {
    // Cross the last metre using the normal fixed-step update and test board persistence.
    await page.evaluate(async () => {
      const { session } = await import('./src/game/session.js')
      const { heading } = await import('./src/world/routes.js')
      const { stepFrame } = await import('./src/game/simulation.js')
      Object.assign(session.player, {
        started: true,
        s: 2499,
        yaw: heading(2499),
        v: 32,
        time: 87,
        splits: [17, 34, 52, 70],
      })
      stepFrame(0.06)
    })
    await visible('#panel')
    assert.match(await page.textContent('#panel'), /Финиш/)
    const board = await page.evaluate(() => JSON.parse(localStorage.getItem('tsR32board')))
    assert.equal(board.sprint.length, 1)
    assert.equal(board.sprint[0].splits.length, 4)
    await click('[data-id="menu"]')
  } else {
    await menu()
  }
  await click('#chill')
  await click('#menuTraffic')
  await click('#go')
  assert.equal(await page.textContent('#label'), 'Чилл')
  assert.equal(await attr('#roadTraffic', 'aria-checked'), 'false')
  if (modules) assert.equal(await traffic(), 0)
  await key('t')
  assert.equal(await attr('#roadTraffic', 'aria-checked'), 'true')
  if (modules) assert.ok((await traffic()) > 0)
  await menu()
  await click('#practice')
  assert.equal(await page.textContent('#label'), 'Тренировка')
  if (modules) assert.equal(await traffic(), 0)
  await menu()
  assert.deepEqual(errors, [])
  console.log('Sprint, restart, chill, traffic switch and practice OK')
} finally {
  await browser?.close()
  await server?.close()
}
