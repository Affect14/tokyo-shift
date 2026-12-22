import { approach, clamp, cos, mix, sin, wrap } from '../core/math.js'
import { timing } from '../core/timing.js'
import { session } from '../game/session.js'
import { controls } from '../input/state.js'
import { gfx } from '../render/context.js'
import { axis, branchOffset, center, elev, heading, pt, routeSide } from '../world/routes.js'

let rig,
  prevPose = {},
  drawPose = {}
const poseFields = [
  's',
  'x',
  'v',
  'lat',
  'speed',
  'turn',
  'spin',
  'latG',
  'longG',
  'shake',
  'rpm',
  'lock',
]
const lensFields = ['cab', 'chase', 'sway', 'pitch', 'velocity', 'steer', 'slip']
function resetView(p) {
  rig = {
    cab: p.yaw,
    chase: p.yaw,
    cabLead: p.yaw,
    chaseLead: p.yaw,
    sway: 0,
    pitch: 0,
    velocity: p.speed,
    steer: p.lock,
    slip: 0,
  }
  controls.aimX = controls.aimY = 0
  controls.drag = null
  timing.blend = 1
  savePose(p)
}
function savePose(p) {
  for (let f of poseFields) prevPose[f] = p[f]
  prevPose.yaw = p.yaw
  for (let f of lensFields) prevPose[f] = rig[f]
}
function viewTick(p, dt) {
  // Track angles along their shortest arc, including the +/- pi crossing in a U-turn.
  let d = wrap(p.yaw - rig.cabLead)
  rig.cabLead = wrap(rig.cabLead + d * (1 - Math.exp(-dt * 38)))
  rig.cab = wrap(rig.cab + wrap(rig.cabLead - rig.cab) * (1 - Math.exp(-dt * 42)))
  rig.slip = approach(rig.slip, clamp(p.drift, -1, 1) * clamp(p.speed / 14), dt * 8)
  let target = p.yaw - 0.135 * rig.slip
  rig.chaseLead = wrap(rig.chaseLead + wrap(target - rig.chaseLead) * (1 - Math.exp(-dt * 17)))
  rig.chase = wrap(rig.chase + wrap(rig.chaseLead - rig.chase) * (1 - Math.exp(-dt * 19)))
  rig.sway = approach(rig.sway, clamp(p.latG, -14, 14), dt * 10)
  rig.pitch = approach(rig.pitch, clamp(p.longG, -16, 12), dt * 11)
  rig.velocity = approach(rig.velocity, p.speed, dt * 6.8)
  rig.steer = approach(rig.steer, p.lock, dt * 30)
}
function viewSample(t) {
  const p = drawPose
  for (let f of poseFields) p[f] = mix(prevPose[f], session.player[f], t)
  for (let f of lensFields) p[f] = mix(prevPose[f], rig[f], t)
  p.yaw = prevPose.yaw + wrap(session.player.yaw - prevPose.yaw) * t
  p.cab = prevPose.cab + wrap(rig.cab - prevPose.cab) * t
  p.chase = prevPose.chase + wrap(rig.chase - prevPose.chase) * t
  p.brake = session.player.brake
  // Keep nearby traffic and tail-light reflections on the same timeline.
  for (let a of session.traffic) {
    const z = mix(a.oldS, a.s, t),
      x = mix(a.oldX, a.x, t)
    const angle = mix(a.oldAngle, a.angle, t),
      yaw = heading(z, x) + angle
    a.car.position.set(...pt(x, 0.015, z))
    a.car.rotation.set(
      (elev(z + 1) - elev(z - 1)) * 0.5 * cos(yaw),
      -yaw,
      -clamp(a.spin * 0.024, -0.055, 0.055),
      'YXZ',
    )
    a.car.visible = true
  }
  gfx.roadMat.uniforms.p.value.set(p.x + branchOffset(p.s, routeSide(p.x)), p.s, 0)
  gfx.roadMat.uniforms.cars.value.forEach((v, i) => {
    const a = session.lightCars[i]
    if (!a) {
      v.set(0, 0, 0)
      return
    }
    const z = mix(a.oldS, a.s, t),
      yaw = heading(z, a.x) + mix(a.oldAngle, a.angle, t)
    const tail = z - a.length * cos(yaw)
    v.set(axis(z, a.x) + mix(a.oldX, a.x, t) - a.length * sin(yaw) - center(tail), tail, 1)
  })
  return p
}

export { resetView, savePose, viewSample, viewTick }
