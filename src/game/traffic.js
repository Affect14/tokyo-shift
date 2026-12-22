import { impact, tone, whoosh } from '../audio/mixer.js'
import { abs, floor, max, rng, sin } from '../core/math.js'
import { crash } from './rules.js'
import { isChill, isSprint, session } from './session.js'
import { contacts } from '../physics/collisions.js'
import { driveTraffic } from '../physics/traffic.js'
import { gfx } from '../render/context.js'
import { announce } from '../ui/notices.js'
import { shells, vehicleKind } from '../vehicles/catalog.js'
import { axis } from '../world/routes.js'

// The timetable seeds cars at the edge of the loaded road only. Once present,
// each driver keeps a real position and speed, even when stopped in a queue.
let lastTrafficS = 0
function updateCars(dt, resuming = false) {
  let p = session.player,
    L = [],
    menu = session.state === 'home'
  const enabled = !session.training && (!isChill() || session.chillTraffic)
  for (let lane = 0; enabled && lane < 4; lane++) {
    const cruise =
      [18, 22, 25, 29][lane] + (!menu && !isSprint() ? sin(session.worldSeed + lane * 19) * 2.1 : 0)
    const step = [122, 148, 165, 181][lane],
      offset =
        [53, 84, 32, 88][lane] + (!menu && !isSprint() ? 19 * sin(session.worldSeed + lane * 11) : 0)
    const base = offset + cruise * session.clock,
      start = floor((p.s - 365 - base) / step) - 1
    const cars = dt
      ? session.traffic.filter((a) => a.lane === lane && a.s >= p.s - 365 && a.s <= p.s + 390)
      : []
    for (let j = start; j <= start + 10; j++) {
      const spread =
        !menu && !isSprint() && j > 0
          ? (sin(j * 26.04 + session.worldSeed + lane * 0.86) * 0.19 +
              sin(j * 6.67 + session.worldSeed * 0.03) * 0.106) *
            step
          : 0
      const dist = base + step * j + spread,
        prev = dist - cruise * dt
      if (dist < p.s - 365 || dist > p.s + 390) continue
      if (dt && prev >= lastTrafficS - 365 && prev <= lastTrafficS + 390) continue
      if (resuming && abs(dist - p.s) < max(50, p.speed * 1.6)) continue
      const id = j * 4 + lane
      if (cars.some((t) => t.id === id || abs(t.s - prev) < 28)) continue
      const r = rng((session.worldSeed + id * 17391) >>> 0),
        model = j === 0 ? [4, 6, 1, 5][lane] : floor(r() * gfx.models.length)
      const car = gfx.models[model].clone()
      gfx.scene.add(car)
      const kind = vehicleKind[model],
        S = shells[kind],
        phase = r() * 6 + session.clock * 0.45
      cars.push({
        car,
        id,
        model,
        lane,
        cruise,
        v: cruise,
        s: prev,
        x: lane * 4 - 6 + 0.21 * sin(phase),
        phase,
        mass: [1.48, 1.56, 1.73, 2.08][kind],
        width: S.w - 0.015,
        length: S.len * 0.5 - 0.11,
        slide: 0,
        angle: 0,
        spin: 0,
        stun: 0,
        power: 3.05 + r() * 0.65,
        wait: 0,
        throttle: 0,
        passed: false,
        hit: false,
      })
    }
    cars.sort((a, b) => b.s - a.s)
    for (const a of cars) {
      a.oldS = a.s
      a.oldX = a.x
      a.oldAngle = a.angle
      L.push(a)
    }
  }
  if (dt) {
    for (const a of L) driveTraffic(a, L, p, dt)
    contacts(p, L, p.handling.halfLength, crash, impact)
    for (const a of L) {
      const d = a.s - p.s,
        gap = abs(p.x - a.x + axis(p.s, p.x) - axis(p.s, a.x))
      if (!a.passed && d < -3 && d > -6 && p.vs > a.v) {
        a.passed = true
        if (!a.hit && p.started && p.safe <= 0) {
          p.pass++
          if (gap < 5) whoosh(gap, p.v - a.v)
          if (!isChill() && gap < 2.78 && gap > 1.82 && p.v > 32) {
            p.near++
            announce('ВПРИТИРКУ  +1', 0.84)
            tone(740, 0.09, 0.05)
          }
        }
      }
    }
  }
  lastTrafficS = p.s
  for (const a of session.traffic) if (!L.includes(a)) gfx.scene.remove(a.car)
  session.traffic = L
  session.lightCars = L.filter((a) => a.car.visible)
    .sort((a, b) => abs(a.s - p.s) - abs(b.s - p.s))
    .slice(0, 6)
}

export { updateCars }
