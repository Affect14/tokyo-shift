import { abs, clamp, cos, max, min, sin } from '../core/math.js'
import { axis, gradeX, heading, junction, routeSide } from '../world/routes.js'

// Coordinates are world X and distance along -Z. Traffic stores X relative
// to the road centre, so a sideways impulse also changes its progress rate.
function shiftBody(a, x, z) {
  const origin = axis(a.s, a.x),
    sg = routeSide(a.x)
  a.s += z
  a.x += x + origin - axis(a.s, a.x)
  if (junction(a.s) >= 0) a.x = sg * max(0.96, sg * a.x)
}
function keepOnRoad(a) {
  const h = heading(a.s, a.x),
    c = cos(h)
  const w = a.width * abs(cos(a.angle)) + a.length * abs(sin(a.angle))
  const edge = 8.53 - w / c,
    inner = 0.16 + w / c,
    side = routeSide(a.x)
  const median = junction(a.s) >= 0 && abs(a.x) < inner,
    sign = median ? -side : side
  if (!median && abs(a.x) <= edge) return
  a.x = median ? side * inner : sign * edge
  const into = sign * a.slide * c
  if (into > 0) {
    a.slide = (-sign * min(3, into * 0.26)) / c
    a.v = max(0, a.v * (1 - min(0.28, into * 0.022)))
    a.spin = clamp(0.24 * a.spin - sign * min(1.05, into * 0.18), -1.6, 1.6)
    a.stun = max(a.stun, 0.19)
  }
}
function steerTraffic(a, dt) {
  a.stun = max(0, a.stun - dt)
  const regain = 1 - clamp(a.stun / 0.42)
  const target =
    (junction(a.s) >= 0 ? routeSide(a.x) * abs(a.lane * 4 - 6) : a.lane * 4 - 6) + 0.21 * sin(a.phase)
  const desired = clamp((target - a.x) * 1.25 - a.slide * 0.48, -3.3, 3.3)
  const aim = regain * Math.atan2(desired, max(7, a.v))
  // After a hit tyre grip and steering authority return progressively.
  a.spin += ((aim - a.angle) * (5 + 16 * regain) - (3.9 + 3.9 * regain) * a.spin) * dt
  a.angle = clamp(a.angle + a.spin * dt, -1.02, 1.02)
  const wanted = a.v * Math.tan(a.angle) * (1 + gradeX(a.s, a.x) ** 2)
  const grip = 4.8 + 3.4 * regain
  a.slide += clamp((wanted - a.slide) * (2.1 + 2.7 * regain), -grip, grip) * dt
  a.x += a.slide * dt
  keepOnRoad(a)
}
function hitTraffic(a, vx, vs, turn) {
  const slopeHere = gradeX(a.s, a.x)
  a.slide = clamp(a.slide + vx - slopeHere * vs, -10, 10)
  a.v = clamp(a.v + vs, 0, 55)
  a.spin = clamp(a.spin + turn, -2.65, 2.65)
  const strength = Math.hypot(vx, vs)
  if (strength > 0.35) {
    a.throttle = 0
    a.stun = max(a.stun, min(0.86, 0.19 + strength * 0.06))
    a.wait = max(a.wait, 0.32)
  }
}
// Minimum overlap on the four axes of two oriented footprints. Find the
// centre of their common interval along the contact face for the yaw moment.
function solveCars(a, b, own, halfLength, onCrash, onImpact) {
  const dz = b.s - a.s
  if (abs(dz) > 6) {
    if (own) b.hit = false
    return
  }
  const dx = axis(b.s, b.x) + b.x - axis(a.s, a.x) - a.x
  if (abs(dx) > 6) {
    if (own) b.hit = false
    return
  }
  const ah = own ? a.yaw : heading(a.s, a.x) + a.angle,
    bh = heading(b.s, b.x) + b.angle
  const ax = sin(ah),
    az = cos(ah),
    bx = sin(bh),
    bz = cos(bh)
  const aw = own ? 0.87 : a.width,
    al = own ? halfLength : a.length
  const bw = b.width,
    bl = b.length
  const radiusA = (x, z) => abs(x * ax + z * az) * al + abs(x * az - z * ax) * aw
  const radiusB = (x, z) => abs(x * bx + z * bz) * bl + abs(x * bz - z * bx) * bw
  let nx = 0,
    nz = 0,
    depth = Infinity
  function test(x, z) {
    const dist = x * dx + z * dz,
      overlap = radiusA(x, z) + radiusB(x, z) - abs(dist)
    if (overlap < depth) {
      const sign = dist < 0 ? -1 : 1
      depth = overlap
      nx = x * sign
      nz = z * sign
    }
  }
  test(bx, bz)
  test(bz, -bx)
  test(ax, az)
  test(az, -ax)
  if (depth <= 0) {
    if (own && depth < -0.55) b.hit = false
    return
  }
  const first = !own || !b.hit
  const tx = nz,
    tz = -nx,
    offset = dx * tx + dz * tz
  const ta = radiusA(tx, tz),
    tb = radiusB(tx, tz)
  const armA = 0.5 * (max(-ta, offset - tb) + min(ta, offset + tb)),
    armB = offset - armA
  const vaX = own ? a.v * ax + a.lat * az : a.slide + gradeX(a.s, a.x) * a.v
  const vaZ = own ? a.v * az - a.lat * ax : a.v
  const vbX = b.slide + gradeX(b.s, b.x) * b.v,
    vbZ = b.v
  const closing = (vaX - vbX) * nx + (vaZ - vbZ) * nz
  const along = nx * sin(heading(b.s, b.x)) + nz * cos(heading(b.s, b.x))
  const rear = own && along < -0.72
  const side = abs(along) < 0.72
  const massA = own ? 1.48 : a.mass,
    massB = b.mass
  const share = massA / (massA + massB)
  if (own) {
    b.hit = true
    if (first && a.safe <= 0 && (along > 0.72 || a.vs < -2 || (side && abs(a.dx) > 2))) onCrash(false)
  }
  // Correct penetration separately from velocity, including contacts at rest.
  const separation = min(1.2, depth + 0.003)
  let split = share
  if (rear) split = clamp((b.s - b.oldS) / max(0.001, -nz * separation))
  if (side) {
    // When pinned against a rail only the free vehicle can take up the gap.
    const extent = (body, yaw, w, l) => {
      const h = heading(body.s, body.x),
        r = yaw - h
      return 8.53 - (w * abs(cos(r)) + l * abs(sin(r))) / cos(h)
    }
    if (Math.sign(nx) * b.x >= extent(b, bh, bw, bl) - 0.035) split = 0
    if (-Math.sign(nx) * a.x >= extent(a, ah, aw, al) - 0.035) split = 1
  }
  shiftBody(a, -nx * separation * (1 - split), -nz * separation * (1 - split))
  shiftBody(b, nx * separation * split, nz * separation * split)
  if (closing <= 0) return true
  const rebound = first ? min(3.2, closing * 0.14) : 0
  let pushB = min(side ? 8.6 : 14, share * (closing + rebound))
  let pushA = closing + rebound - pushB
  if (rear) {
    // Preserve the light rear bump when a following driver brakes too late.
    const kick = first ? min(2.3, 0.21 * closing) : 0
    pushA = max(0, vaX * nx + vaZ * nz) + kick
    pushB = min(closing, max(0, -vbX * nx - vbZ * nz))
    if (kick > 0.22 && a.safe <= 0) {
      a.shake = max(a.shake, 0.1 + kick * 0.08)
      onImpact(0.09 + kick * 0.085)
    }
  }
  const slip = (vaX - vbX) * tx + (vaZ - vbZ) * tz
  const rub = clamp(slip * 0.13, -min(1.6, closing * 0.23), min(1.6, closing * 0.23))
  const twistB = clamp(((armB * pushB - rub * radiusB(nx, nz)) * 2.1) / (bl * bl + bw * bw), -2.4, 2.4)
  hitTraffic(b, nx * pushB + tx * rub, nz * pushB + tz * rub, twistB)
  const twistA = ((armA * pushA - rub * radiusA(nx, nz)) * 2.1) / (al * al + aw * aw)
  const ux = -nx * pushA - tx * rub,
    uz = -nz * pushA - tz * rub
  if (own) {
    a.v += ux * ax + uz * az
    a.lat += ux * az - uz * ax
    const limit = rear ? 0.19 : 0.68
    a.yawRate = clamp(a.yawRate + clamp(twistA, -limit, limit), -3.35, 3.35)
    a.speed = Math.hypot(a.v, a.lat)
    a.vs = a.v * az - a.lat * ax
    const h = heading(a.s, a.x)
    a.dx = (a.v * ax + a.lat * az) * cos(h) - a.vs * sin(h)
  } else hitTraffic(a, ux, uz, twistA)
  return true
}
function contacts(p, list, halfLength, onCrash, onImpact) {
  // Iterate nearby pairs to propagate a shove through a queue. Most frames
  // contain no contacts, so the first pass can end the solver immediately.
  for (let k = 0; k < 3; k++) {
    let any = false
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      if (abs(a.s - p.s) < 6) {
        if (solveCars(p, a, true, halfLength, onCrash, onImpact)) any = true
      } else a.hit = false
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]
        if (abs(a.s - b.s) < 6 && solveCars(a, b, false, halfLength, onCrash, onImpact)) any = true
      }
      keepOnRoad(a)
    }
    if (!any) break
  }
}

export { contacts, steerTraffic }
