import { PI, abs, clamp, cos, max, min, mix, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { controls } from '../input/state.js'
import { gfx } from '../render/context.js'
import { activeCar } from '../vehicles/active.js'
import { selection } from '../vehicles/selection.js'
import { axis, elev, forkAt, junction, pt, routeSide } from '../world/routes.js'

function followCar(p, yaw, look) {
  activeCar.hero.position.set(...pt(p.x, selection.rx ? 0.009 : 0.02, p.s))
  let grade = (elev(p.s + 1) - elev(p.s - 1)) * 0.5
  activeCar.hero.rotation.set(grade * cos(p.yaw) + p.longG * 0.00186, -p.yaw, -p.latG * 0.00281, 'YXZ')
  for (let wheel of activeCar.heroWheels) {
    wheel.rotation.y = wheel.position.z < 0 ? -p.lock : 0
    wheel.rotation.x = -p.spin
    if (wheel.userData.brake) wheel.userData.brake.rotation.y = wheel.rotation.y
  }
  activeCar.redStop.visible = !!p.brake
  const distance = 6.9 + min(p.velocity * 0.014, 1)
  gfx.cam.position.copy(activeCar.hero.position)
  gfx.cam.position.x -= distance * sin(yaw)
  gfx.cam.position.z += distance * cos(yaw)
  // Slide the camera along the guardrail. Correct the aim and raise the
  // viewpoint only when a wall constrains the following distance.
  const cs = -gfx.cam.position.z,
    sg = routeSide(p.x),
    middle = axis(cs, p.x)
  const junc = junction(p.s),
    dist = p.s - forkAt(junc)
  const narrow = clamp(min(dist, 1100 - dist) / 9)
  const branch = junc >= 0 && junction(cs) === junc
  const offset = gfx.cam.position.x - middle
  const edge = max(0, abs(offset) - 6.64)
  const slide = edge - 1.19 * Math.tanh(edge / 1.19)
  gfx.cam.position.x -= Math.sign(offset) * slide
  if (branch) {
    const inside = sg * (gfx.cam.position.x - middle)
    if (inside < 1.85)
      gfx.cam.position.x += sg * (1.85 + 1.18 * Math.tanh((inside - 1.85) / 1.18) - inside) * narrow
  }
  const dx = activeCar.hero.position.x - gfx.cam.position.x,
    dz = gfx.cam.position.z - activeCar.hero.position.z
  const reach = Math.hypot(dx, dz),
    lift = clamp(1 - reach / distance)
  const close = clamp(lift * 1.52),
    rise = close * close * (3 - 2 * close)
  const height = mix(2.58 + opts.seat, 5.75, rise)
  gfx.cam.position.y = elev(-gfx.cam.position.z) + height
  yaw = Math.atan2(dx, dz)
  const aim =
    Math.atan2(activeCar.hero.position.y + 0.74 - gfx.cam.position.y, reach) +
    Math.atan2(1.82 + opts.seat, distance)
  gfx.cam.rotation.set(
    clamp(
      -0.164 + controls.lookY * (controls.lookY > 0 ? 0.51 : 1) * (1 - rise) + aim - rise * 0.072,
      -1.54,
      0.31,
    ),
    -yaw,
    -p.sway * 0.00055,
    'YXZ',
  )
  gfx.cam.userData.minFov = (360 / PI) * Math.atan2(3.05, Math.hypot(reach, height - 1.1))
  // The elevated camera clears traffic roofs. Keep the following car visible during contact.
}
// Simulate the camera on the 120 Hz physics clock. Render only interpolated poses.
// Two damped stages keep the view continuous on steering release or a wall strike.

export { followCar }
