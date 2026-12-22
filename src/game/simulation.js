import { whoosh } from '../audio/mixer.js'
import { resetView, savePose, viewTick } from '../camera/motion.js'
import { abs, approach, clamp, floor, max } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { crash, finish, splitTime } from './rules.js'
import { isSprint, session } from './session.js'
import { updateCars } from './traffic.js'
import { controls } from '../input/state.js'
import { advance } from '../physics/driving.js'
import { gfx } from '../render/context.js'
import { emitSpray } from '../render/spray.js'
import { weather } from '../render/weather.js'
import { message } from '../ui/notices.js'
import { r32Handling, rx7Handling } from '../vehicles/handling.js'
import { selection } from '../vehicles/selection.js'
import { updateMap } from '../world/chunks.js'
import { heading } from '../world/routes.js'

// Fixed 120 Hz physics. The camera interpolates between the last two poses.
const PHYSICS_HZ = 120,
  STEP = 1 / PHYSICS_HZ
function stepFrame(dt) {
  if (!controls.drag) {
    controls.aimX = controls.aimY = 0
  }
  const k = controls.drag ? 32 : 11
  controls.look = approach(controls.look, controls.aimX, dt * k)
  controls.lookY = approach(controls.lookY, controls.aimY, dt * k)
  acc += dt
  while (acc >= STEP && session.state === 'play') {
    savePose(session.player)
    tick(STEP)
    viewTick(session.player, STEP)
    acc -= STEP
  }
  timing.blend = clamp(acc * PHYSICS_HZ)
}
let acc = 0
function reset(spawn = 0) {
  gfx.spray.count = gfx.spray.pending = gfx.spray.cursor = 0
  gfx.spray.last = -10
  gfx.spray.uniforms.cleared.value = -1
  session.player = {
    handling: selection.rx ? rx7Handling : r32Handling,
    distance: 0,
    spin: 0,
    s: spawn,
    x: -2,
    v: 0,
    dx: 0,
    speed: 0,
    yaw: heading(spawn),
    vs: 0,
    yawRate: 0,
    lock: 0,
    lat: 0,
    longG: 0,
    latG: 0,
    turn: 0,
    drift: 0,
    hp: 3,
    pass: 0,
    near: 0,
    hits: 0,
    safe: 0,
    shake: 0,
    penalty: 0,
    time: 0,
    splits: [],
    top: 0,
    gear: 1,
    rpm: 900,
    brake: false,
    started: false,
    wall: 0,
  }
  session.high = 0
  message.expiry = 0
  message.notice = ''
  controls.look = controls.lookY = 0
  acc = 0
  resetView(session.player)
  session.clock = 0
  controls.keys = {}
  weather.streaks = []
  for (let a of session.traffic) gfx.scene.remove(a.car)
  session.traffic = []
  session.worldSeed =
    session.mode === 'sprint' || session.state === 'home' ? 473 : floor(Math.random() * 1e6)
  updateMap(true)
  updateCars(0, spawn > 0)
  weather.sweep = 0
  weather.autoSweep = 0
}
function tick(dt) {
  let p = session.player,
    gas = controls.keys.KeyW || controls.keys.ArrowUp || opts.auto,
    brake = controls.keys.KeyS || controls.keys.ArrowDown,
    turn =
      Number(!!(controls.keys.KeyD || controls.keys.ArrowRight)) -
      Number(!!(controls.keys.KeyA || controls.keys.ArrowLeft)),
    hb = controls.keys.Space
  if (!p.started) {
    if (!(gas || brake)) return
    p.started = true
  }
  session.clock += dt
  p.time += dt
  p.safe = max(0, p.safe - dt)
  p.shake = max(0, p.shake - dt * 1.95)
  p.brake = !!(brake || hb)
  advance(p, dt, gas, brake, turn, !!hb, opts, crash)
  if (!hb) p.spin += (p.v * dt) / p.handling.radius
  p.speed = Math.hypot(p.v, p.lat)
  let speed = abs(p.v)
  p.top = max(p.top, p.speed * 3.6)
  let old = p.gear
  p.gear = p.v < -0.3 ? 'R' : 1 + [63, 109, 161, 215].filter((n) => p.v * 3.6 > n).length
  if (p.gear > old) whoosh(2, 26, true)
  p.rpm = approach(
    p.rpm,
    clamp(
      (speed * 3.6 * 8100) / (p.gear === 'R' ? 62 : [0, 65, 112, 164, 218, 285][p.gear]) +
        (hb && gas ? 1250 : gas ? 320 : 0),
      900,
      8500,
    ),
    dt * 11,
  )
  p.distance += p.speed * dt
  session.high = max(session.high, p.s)
  updateCars(dt)
  emitSpray(dt)
  if (isSprint() && p.s >= 500 * (p.splits.length + 1) && p.splits.length < 4) splitTime(p)
  if (isSprint() && p.s >= 2500 && session.state === 'play') finish()
}

export { reset, stepFrame }
