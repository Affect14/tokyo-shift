import { abs, clamp, cos, max, min, sin, sqrt } from '../core/math.js'
import { steerTraffic } from './collisions.js'
import { heading, junction } from '../world/routes.js'

function driveTraffic(a, list, p, dt) {
  let cap = a.cruise
  // Leave room for reaction and braking, using lane progress in m and m/s.
  function follow(clear, speed) {
    const b = 4.8,
      t = 0.78
    cap = min(cap, max(0, sqrt(max(0, speed * speed + 2 * b * clear + (b * t) ** 2)) - b * t))
  }
  // Follow the car physically ahead, even when a collision displaced it.
  for (const b of list) {
    const gap = b.oldS - a.oldS
    if (gap <= 0 || gap > 165) continue
    if (junction(a.s) >= 0 && a.x * b.x < 0) continue
    const side = b.oldX - a.oldX
    if (abs(side) > 5) continue
    const span = b.width * abs(cos(b.oldAngle)) + b.length * abs(sin(b.oldAngle))
    if (abs(side) * cos(heading(a.s, a.x)) < a.width + span) follow(gap - a.length - b.length - 1.6, b.v)
  }
  const d = p.s - a.s
  if (d > 0 && d < 155 && (junction(a.s) < 0 || a.x * p.x > 0)) {
    const h = heading(p.s, p.x),
      r = p.yaw - h,
      c = cos(h)
    const halfWidth = 0.9 * abs(cos(r)) + 2.12 * abs(sin(r))
    const halfLength = 2.12 * abs(cos(r)) + 0.9 * abs(sin(r))
    if (abs(p.x - a.x) * c < halfWidth + 0.85) {
      const along = (p.v * cos(r) - p.lat * sin(r)) * c
      follow(d - (a.length + halfLength + 1.65) * c, max(0, along))
    }
  }
  a.wait = max(0, a.wait - dt)
  if (a.wait > 0) cap = min(cap, a.v)
  const rate = a.power * (1 - 0.48 * clamp(a.v / a.cruise))
  a.throttle = cap > a.v ? min(rate, a.throttle + 6 * dt) : 0
  // Shed excess momentum by coasting unless a real obstruction requires braking.
  const prev = a.v,
    braking = cap < a.cruise ? 8.8 : 2.65
  a.v = clamp(cap, max(0, prev - braking * dt), prev + a.throttle * dt)
  if (a.v < 0.025 && cap < 0.025) {
    a.v = 0
    a.throttle = 0
  }
  a.s += (prev + a.v) * 0.5 * dt
  a.phase += ((a.s - a.oldS) * 0.45) / a.cruise
  steerTraffic(a, dt)
}

export { driveTraffic }
