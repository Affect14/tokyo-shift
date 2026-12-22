import { abs, approach, clamp, cos, max, min, sin, wrap } from '../core/math.js'
import { axis, heading, junction, routeSide } from '../world/routes.js'

function advance(p, dt, gas, brake, steer, hb, options, onCrash) {
  // Body frame, +u forward, +w right. Axle distances in metres.
  let u = p.v,
    w = p.lat,
    r = p.yawRate,
    mag = Math.hypot(u, w),
    speed = abs(u),
    vsign = u < 0 ? -1 : 1
  p.turn = approach(p.turn, steer, (steer ? 7.2 : 10.2) * dt)
  let grip = options.assist ? 1.12 : 1
  let steerLimit =
    0.757 /
      (1 + max(0, speed - 6) ** 2 / (43 - 20 * clamp((speed - 8) / 5) * clamp((28 - speed) / 11))) +
    0.019
  // Steering follows the driver's input only. Stability control uses body-frame slip.
  const angle = p.turn * steerLimit * options.steer
  p.lock = angle
  let accel =
    (gas && !brake ? 8.6 - 2.95 * clamp(u / 75) : 0) - 0.00099 * u * speed - 0.32 * clamp(u * 3, -1, 1)
  if (speed < 16 && !hb && gas && u > 0)
    accel -= clamp((abs(angle) - 0.36) * 3) * max(0, speed - 6.15) * 6
  if (brake) accel = u > 0.05 ? -15.4 : u > -11 ? -4.6 : 0
  if (hb) accel -= clamp(u * 4, -1, 1) * 9.4
  if (!gas && !brake) accel -= clamp(u * 3, -1, 1) * 0.86
  if (gas && !brake && u < 0) accel = 12
  p.longG = approach(p.longG, accel, dt * 6)
  // Saturating lateral forces and dynamic front/rear load transfer.
  let Lf = p.handling.front,
    Lr = p.handling.rear,
    D = max(3.2, speed)
  let alphaF = Math.atan((w + Lf * r) / D) - angle * vsign * clamp(speed / 3.2),
    alphaR = Math.atan((w - Lr * r) / D)
  let load = clamp(p.handling.frontLoad - p.longG * 0.007, 0.44, 0.69)
  let front = -17 * grip * load * Math.tanh(alphaF * 10.4),
    rear = -17.5 * grip * (1 - load) * Math.tanh(alphaR * 11.4) * (hb ? 0.15 : 1)
  let lat = front + rear,
    moment = (front * Lf - rear * Lr) / 1.34
  let target = (u * Math.tan(angle)) / (Lf + Lr)
  let slow = clamp((13 - mag) / 7)
  if (hb) slow *= clamp((5 - mag) / 4)
  r += dt * (moment - r * (hb ? 0.92 : 1.04))
  r = approach(r, target, dt * slow * 17)
  if (hb && steer && mag > 3.5)
    r = approach(r, steer * 2.65 * (vsign < 0 && abs(w) < 3 ? -1 : 1), dt * 3.1)
  if (!hb && options.assist && mag > 7) {
    let beta = Math.atan2(w, max(3, speed))
    r += dt * (beta * vsign * 3.5 - r * 0.85) * clamp((abs(beta) - 0.07) * 5)
  }
  r = clamp(r, -3.35, 3.35)
  u += dt * (accel - abs(front * sin(angle)) * vsign * 0.72)
  if (!gas && !brake && abs(u) < 0.04) u = 0
  w += dt * lat
  let step = r * dt
  p.yaw = wrap(p.yaw + step)
  let f = u * cos(step) + w * sin(step),
    side = w * cos(step) - u * sin(step)
  side = approach(side, r * Lr, dt * slow * 19)
  if (abs(f) < 0.08 && !gas && !brake && abs(side) < 0.16) {
    f = 0
    side = 0
    r *= 0.79
  }
  p.v = f
  p.lat = side
  p.yawRate = r
  p.drift = clamp(-side / 12, -1, 1)
  p.latG = approach(p.latG, lat, dt * 6.3)
  let vx = sin(p.yaw) * f + cos(p.yaw) * side,
    vs = cos(p.yaw) * f - sin(p.yaw) * side
  const prev = p.s,
    oldX = p.x,
    sg = routeSide(oldX)
  const X = axis(prev, oldX) + oldX + vx * dt
  p.s += vs * dt
  p.x = X - axis(p.s, oldX)
  let h = heading(p.s, oldX),
    a = wrap(p.yaw - h),
    bound = 8.56 - (0.905 * abs(cos(a)) + p.handling.halfLength * abs(sin(a))) / cos(h)
  p.dx = vx * cos(h) - vs * sin(h)
  p.vs = vs
  const divided = junction(p.s) >= 0
  const inner = 8.56 - bound + 0.15
  const median = divided && p.x * sg < inner
  if (median || abs(p.x) > bound) {
    let sign = median ? -sg : Math.sign(p.x),
      normal = sign * p.dx
    p.x = median ? sg * inner : sign * bound
    if (median && junction(prev) < 0 && abs(vs) > 4) {
      p.v *= 0.66
      p.lat *= 0.66
      vx *= 0.66
      vs *= 0.66
      if (p.wall <= 0) onCrash(true)
    }
    if (normal > 2.9 && p.wall <= 0) onCrash(true)
    if (normal > 0) {
      let tang = (vs * cos(h) + vx * sin(h)) * (1 - min(0.36, 0.024 * normal + 0.012))
      let bounce = -sign * min(4.8, normal * 0.32)
      p.v = cos(a) * tang + sin(a) * bounce
      p.lat = -sin(a) * tang + cos(a) * bounce
      p.yawRate = clamp(
        p.yawRate * 0.32 - sign * clamp(normal * 0.17, 0, 1.8) * Math.sign(cos(a)) * Math.sign(p.v || 1),
        -2,
        2,
      )
    }
    p.wall = 0.25
  } else p.wall -= dt
}

export { advance }
