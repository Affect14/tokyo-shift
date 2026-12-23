import { cabinUniforms } from './materials.js'
import { eye } from './rig.js'
import { PI, abs, clamp, cos, max, min, mix, round, sin, wrap } from '../core/math.js'
import { opts } from '../core/options.js'
import { session } from '../game/session.js'
import { controls } from '../input/state.js'
import { gfx } from '../render/context.js'
import { weather } from '../render/weather.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { selection, viewing } from '../vehicles/selection.js'
import { axis, elev, interchanges, junction } from '../world/routes.js'

function driveCabin(p, aspect, menu) {
  const u = cabinUniforms,
    s = p.s,
    q = ((s % 2500) + 2500) % 2500,
    insideTube = q > 900 && q < 1300
  const tunnel = clamp(min(q - 893, 1307 - q) / 14),
    bay = clamp(min(q - 1470, 2100 - q) / 50)
  u.studio.value = +viewing()
  u.passPhase.value = s * 0.149
  u.tunnel.value = tunnel
  u.wetness.value = opts.rain ? 1 - tunnel : 0
  u.orientation.value.setFromMatrix4(new T.Matrix4().makeRotationY(-p.yaw))
  const dx = cos(p.yaw),
    dz = sin(p.yaw)
  let spacing = insideTube ? 10 : 40,
    offset = insideTube ? 0 : 12
  let grid = round((s - offset) / spacing) * spacing + offset
  for (let j = 0; j < 3; j++)
    for (let a of [-1, 1]) {
      const z = grid + (j - 1) * spacing,
        d = s - z,
        x = axis(z, p.x) - axis(s, p.x) - p.x + a * (insideTube ? 5.1 : 6.35)
      u.bulbs.value[j * 2 + (a + 1) / 2].set(
        dx * x + dz * d,
        (insideTube ? 5.4 : 7.04) + elev(z) - elev(s),
        dx * d - dz * x,
      )
    }
  for (let a of [-1, 1]) {
    let t = 0.5 + 0.5 * sin(s * 0.045 + a * 1.57),
      v =
        (0.597 + 0.24 * sin(0.121 * s + a * 2.15) + 0.11 * sin(s * 0.38 + a)) * (0.92 + a * p.x * 0.065)
    let r = mix(mix(0.035, 1.51, t), 0.017, bay),
      g = mix(mix(0.51, 0.016, t), 0.77, bay),
      b = mix(mix(2.15, 0.39, t), 2.08, bay)
    const junc = junction(s)
    if (junc >= 0) {
      const place = interchanges[junc % 3][+(p.x > 0)]
      const tint = [
        [0.04, 0.93, 2.16],
        [2.25, 0.72, 0.15],
        [1.84, 0.085, 1.75],
      ][place]
      const q = 0.66 + 0.16 * sin(s * 0.2)
      r = mix(r, tint[0], q)
      g = mix(g, tint[1], q)
      b = mix(b, tint[2], q)
    }
    let hue = a < 0 ? u.leftHue : u.rightHue
    hue.value.set(mix(r, 0.95, tunnel) * v, mix(g, 0.36, tunnel) * v, mix(b, 0.112, tunnel) * v)
  }
  activeCar.wheel3.rotation.z = -(p.steer * 4.85 + p.turn * 0.22)
  for (let n of activeCar.needles) {
    let t =
      n.style === 'speed'
        ? p.speed / 50
        : n.style === 'torque'
          ? clamp(0.05 + max(p.pitch, 0) * 0.042 + abs(p.sway) * 0.022)
          : n.style === 'oilT'
            ? 0.48 + p.rpm * 0.000008
            : n.style === 'tach'
              ? p.rpm / (selection.rx ? 9000 : 10000)
              : n.style === 'fuel'
                ? 0.77
                : n.style === 'boost'
                  ? clamp(0.24 + p.rpm * 0.000069 + p.pitch * 0.029)
                  : n.style === 'volts'
                    ? 0.748
                    : n.style === 'temp'
                      ? 0.46 + p.rpm * 0.000005
                      : 0.23 + p.rpm * 0.000058
    n.arrow.rotation.z = -mix(n.start, n.end, clamp(t))
  }
  for (let w of activeCar.wipers) {
    w.visible = opts.cockpit
    w.rotation.order = 'YXZ'
    w.rotation.z = -sin(PI * weather.sweep) * 1.99
    w.rotation.x = 0.79
  }
  activeCar.trim.visible = opts.cockpit
  activeCar.mirrorRig.visible = opts.mirror
  activeCar.blind3.visible = session.traffic.some((t) => {
    let x = t.car.position.x - axis(p.s, p.x) - p.x,
      z = t.s - p.s,
      side = x * dx - z * dz,
      a = x * dz + z * dx
    return side > 1.3 && side < 5.2 && a < 2 && a > -11
  })
  const head = controls.look + (menu ? -0.039 : 0),
    lean = clamp(p.sway, -12, 12)
  const camYaw = wrap(p.cab - p.yaw) * 0.51 + head
  eye.position.set(
    0.299 + sin(head) * 0.093 - lean * 0.0016,
    1.193 + opts.seat * 0.24 + p.pitch * 0.0009 + controls.lookY * 0.08,
    (selection.rx ? 0.088 : 0.045) + 0.023 * (1 - cos(head)) + 0.0015 * p.pitch,
  )
  if (opts.hood && !opts.cockpit) eye.position.set(0, 1.126 + opts.seat * 0.32, -0.975)
  eye.rotation.set(
    (opts.cockpit ? (selection.rx ? -0.153 : -0.126) : -0.101) + controls.lookY + p.pitch * 0.0013,
    -camYaw,
    -lean * 0.0011,
    'YXZ',
  )
  if (viewing()) {
    eye.position.set(0.298, 1.217, 0.169)
    eye.rotation.set(-0.19, 0.121, 0, 'YXZ')
  }
  eye.aspect = aspect
  const horizontal = opts.cockpit
    ? clamp(86.5 + (opts.fov - 84) * 0.34 + p.velocity * 0.029, 82, 92)
    : clamp(94 + (opts.fov - 84) * 0.34 + p.velocity * 0.044, 87, 104)
  eye.fov = clamp((360 / PI) * Math.atan(Math.tan((horizontal * PI) / 360) / aspect), 41, 81)
  if (viewing()) eye.fov = clamp((360 / PI) * Math.atan(1.18 / aspect), 56, 101)
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
}
function clipGlass(c) {
  const pt = new T.Vector3(),
    v = [
      [-0.62, 1.38, -0.424],
      [0.62, 1.38, -0.424],
      [0.714, 0.979, -0.765],
      [0.49, 1.016, -0.83],
      [-0.714, 0.984, -0.765],
    ]
  c.beginPath()
  const corners = v.map((a) => new T.Vector3(...a).applyMatrix4(eye.matrixWorldInverse)),
    cut = -0.065
  function vertex(q) {
    pt.copy(q).applyMatrix4(eye.projectionMatrix)
    c.lineTo((1 + pt.x) * gfx.W * 0.5, (1 - pt.y) * gfx.H * 0.5)
  }
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i],
      b = corners[(i + 1) % corners.length]
    if (a.z <= cut) vertex(a)
    if (a.z <= cut !== b.z <= cut) vertex(a.clone().lerp(b, (cut - a.z) / (b.z - a.z)))
  }
  c.closePath()
  c.clip()
}

export { clipGlass, driveCabin }
