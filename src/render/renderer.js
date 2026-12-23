import { followCar } from '../camera/chase.js'
import { viewSample } from '../camera/motion.js'
import { clipGlass, driveCabin } from '../cockpit/animate.js'
import { eye, rearMap } from '../cockpit/rig.js'
import { circle, line } from '../core/canvas.js'
import { ctx, inside } from '../core/dom.js'
import { PI, abs, clamp, cos, floor, max, min, round, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { session } from '../game/session.js'
import { controls } from '../input/state.js'
import { gfx } from './context.js'
import { finalView } from './film.js'
import { reflectScene } from './road.js'
import { drawSpray } from './spray.js'
import { lens, weather } from './weather.js'
import { activeCar } from '../vehicles/active.js'
import { showLight, updateLighting } from '../vehicles/lighting.js'
import { exterior, selection, viewing } from '../vehicles/selection.js'
import { updateMap } from '../world/chunks.js'
import { elev, gradeX, pt } from '../world/routes.js'
import { reflectBay } from '../world/sky.js'

function resize() {
  let maxW = opts.quality === 'auto' ? timing.quality * 1800 : +opts.quality
  gfx.dpr = min(devicePixelRatio, maxW / innerWidth, (maxW * 0.75) / innerHeight)
  gfx.W = round(innerWidth * gfx.dpr)
  gfx.H = round(innerHeight * gfx.dpr)
  inside.width = gfx.W
  inside.height = gfx.H
  gfx.gl.setSize(gfx.W, gfx.H, false)
}
function render() {
  showLight.value = +exterior()
  if (!viewing()) return renderFrame()
  const { cockpit, hood } = opts
  opts.cockpit = !exterior()
  opts.hood = false
  try {
    renderFrame()
  } finally {
    opts.cockpit = cockpit
    opts.hood = hood
  }
}
function renderFrame() {
  let p = viewSample(timing.blend),
    v = p.speed,
    shake = p.shake * opts.shake * 0.62,
    dr = clamp(p.velocity / 72),
    menu = session.state === 'home',
    s = p.s,
    x = p.x,
    curve = gradeX(s, x),
    f = opts.fov + dr * 7
  let aspect = gfx.W / gfx.H
  if (aspect < 1.46) f += min(26, (1.46 - aspect) * 28)
  let height = opts.cockpit
    ? 1.193 + opts.seat * 0.24
    : opts.hood
      ? 1.126 + opts.seat * 0.32
      : 1.46 + opts.seat
  height += shake * sin(timing.uiTime * 57) * 0.083
  let chase = !opts.cockpit && !opts.hood && (!menu || exterior())
  activeCar.hero.visible = chase
  let yaw = (chase ? p.chase : p.cab) + controls.look + (menu ? -0.039 : 0)
  let pitch =
    Math.atan((elev(s + 5) - elev(s - 5)) * 0.1) * cos(yaw) -
    0.086 +
    controls.lookY +
    shake * 0.027 * sin(timing.uiTime * 37) +
    p.pitch * 0.0008
  let roll = -p.sway * 0.00097 + shake * 0.018 * sin(timing.uiTime * 41)
  updateMap()
  gfx.cam.position.set(...pt(x, height, s))
  gfx.cam.rotation.set(pitch, -yaw, roll, 'YXZ')
  if (chase) {
    followCar(p, yaw, controls.look)
    height = gfx.cam.position.y - elev(-gfx.cam.position.z)
    yaw = -gfx.cam.rotation.y
    pitch = gfx.cam.rotation.x
    roll = gfx.cam.rotation.z
    f -= 12
  }
  if (exterior()) {
    yaw = p.yaw + selection.orbit
    pitch = -selection.lift
    roll = 0
    let dist = 5.56,
      focus = 0.545 + selection.lift * 0.29
    gfx.cam.position.copy(activeCar.hero.position)
    gfx.cam.position.x -= dist * sin(yaw)
    gfx.cam.position.z += dist * cos(yaw)
    gfx.cam.position.x += 0.355 * sin(2 * selection.orbit) * cos(yaw)
    gfx.cam.position.z += 0.355 * sin(2 * selection.orbit) * sin(yaw)
    gfx.cam.position.y += focus + dist * Math.tan(selection.lift)
    height = gfx.cam.position.y - elev(-gfx.cam.position.z)
    gfx.cam.rotation.set(pitch, -yaw, 0, 'YXZ')
    f =
      (360 / PI) *
      Math.atan(
        max(0.344 + selection.lift * 0.17, 0.535 / aspect) *
          min(1.09, 1.08 + abs(sin(selection.orbit)) * 0.26 - 0.24),
      )
    gfx.cam.setViewOffset(gfx.W, gfx.H, 0, aspect < 1 ? 0.083 * gfx.H : 0.041 * gfx.H, gfx.W, gfx.H)
  } else if (gfx.cam.view?.enabled) gfx.cam.clearViewOffset()
  gfx.cam.fov = exterior()
    ? f
    : max(
        chase ? gfx.cam.userData.minFov : 0,
        (360 / PI) * Math.atan(Math.tan((f * PI) / 360) / clamp(aspect, 1.08, 2.1)),
      )
  gfx.cam.aspect = aspect
  gfx.cam.updateProjectionMatrix()
  if (opts.cockpit || opts.hood) driveCabin(p, aspect, menu)
  if (viewing() && opts.cockpit) {
    // The cabin renders separately. Transform its local eye into the parked car's
    // world pose so the street and dashboard share one horizon and projection.
    const grade = (elev(s + 1) - elev(s - 1)) * 0.5 * cos(p.yaw)
    gfx.cam.position.set(...pt(x, selection.rx ? 0.009 : 0.02, s))
    gfx.cam.rotation.set(grade, -p.yaw, 0, 'YXZ')
    gfx.cam.translateX(eye.position.x)
    gfx.cam.translateY(eye.position.y)
    gfx.cam.translateZ(eye.position.z)
    gfx.cam.quaternion.multiply(eye.quaternion)
    gfx.cam.fov = eye.fov
    gfx.cam.updateProjectionMatrix()
    height = gfx.cam.position.y - elev(-gfx.cam.position.z)
    yaw = -gfx.cam.rotation.y
    pitch = gfx.cam.rotation.x
    roll = gfx.cam.rotation.z
  }
  gfx.roadMat.uniforms.reflectivity.value = 0
  updateLighting(p)
  drawSpray(p)
  gfx.waterSurface.material.uniforms.useMap.value = 0
  if (opts.mirror && opts.cockpit && (timing.frame % 2 === 0 || timing.frame < 2)) {
    gfx.rear.position.copy(gfx.cam.position)
    gfx.rear.position.x -= sin(p.yaw)
    gfx.rear.position.z += cos(p.yaw)
    gfx.rear.rotation.set(-pitch - 0.161, PI - p.cab, 0, 'YXZ')
    gfx.gl.setRenderTarget(rearMap)
    gfx.gl.render(gfx.scene, gfx.rear)
    gfx.gl.setRenderTarget(null)
  }
  gfx.gl.setViewport(0, 0, gfx.W, gfx.H)
  reflectBay(p)
  reflectScene(p, height, yaw, pitch, roll)
  finalView()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, gfx.W, gfx.H)
  let cock = opts.cockpit
  let c = ctx
  c.save()
  if (cock) clipGlass(c)
  if (opts.rain) {
    let tunnel = ((s % 2500) + 2500) % 2500
    if (tunnel < 900 || tunnel > 1300) {
      c.strokeStyle = '#c9e6ff47'
      c.lineWidth = 0.85 * gfx.dpr
      c.beginPath()
      for (let j = 0; j < 76; j++) {
        let a = (j * 413.15 + floor(timing.uiTime * 9) * 33.51) % 1,
          b = (j * 333.23 + timing.uiTime * (1.31 + 0.46 * dr)) % 1
        let xx = a * gfx.W,
          yy = b * gfx.H
        c.moveTo(xx, yy)
        c.lineTo(xx + (a - 0.5) * dr * 55 * gfx.dpr, yy + (10 + dr * 16 * (b - 0.4)) * gfx.dpr)
      }
      c.stroke()
      if (!chase && weather.drops.length < 148 && Math.random() < timing.delta * 51)
        weather.drops.push([Math.random(), Math.random(), 0.45 + Math.random() * 1.7, timing.uiTime])
    }
    if (weather.sweep > 0 && weather.sweep < 0.61)
      weather.drops = weather.drops.filter((k) => k[0] < 0.07 || k[0] > 0.94 || k[1] < 0.085)
    weather.drops = weather.drops.filter((k) => timing.uiTime - k[3] < 7)
    if (!chase)
      for (let [u, b, r, t] of weather.drops) {
        let xx = u * gfx.W,
          yy = (b + (timing.uiTime - t) * 0.002 * r) * gfx.H
        circle(c, xx, yy, r * gfx.dpr, '#03092250', '#c2e5ff78', 0.75 * gfx.dpr, 0.28, 2.72)
      }
  }
  if (weather.sweep > 0) weather.sweep = max(0, weather.sweep - timing.delta * 1.12)
  if (opts.optics && !viewing()) lens(c, s, p)
  let shade = c.createRadialGradient(
    gfx.W / 2,
    gfx.H * 0.49,
    gfx.H * 0.23,
    gfx.W / 2,
    gfx.H * 0.5,
    max(gfx.W * 0.6, gfx.H * 0.64),
  )
  shade.addColorStop(0, '#00000000')
  shade.addColorStop(1, '#030517a9')
  if (opts.optics) {
    c.fillStyle = shade
    c.fillRect(0, 0, gfx.W, gfx.H)
  }
  c.restore()
  if (opts.optics && !menu && v > 52) {
    for (let i = 0; i < 18; i++) {
      let side = i % 2,
        y = (((timing.uiTime * 2.1 + i * 0.141) % 1) - 0.5) * gfx.H,
        x = side ? gfx.W : 0
      line(
        c,
        x,
        gfx.H * 0.5 + y,
        x + (side ? -1 : 1) * gfx.W * 0.08,
        gfx.H * 0.5 + y * 0.84,
        'rgba(162,209,255,' + (v - 52) * 0.003 + ')',
        1.25,
      )
    }
  }
}

export { render, resize }
