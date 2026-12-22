import { canvas, rect, tex } from '../core/canvas.js'
import { abs, cos, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { isSprint, session } from '../game/session.js'
import { art } from '../render/assets.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { activeCar } from './active.js'
import { pt } from '../world/routes.js'

let contact,
  carFlare,
  probe,
  probeTarget,
  bodyMaps = [],
  brakeLevel = {
    value: 0,
  },
  lamps = {
    value: new T.Vector4(),
  },
  driverLoc = {
    value: new T.Vector3(),
  },
  lightClock = {
    value: 0,
  }
const showLight = {
  value: 0,
}
function initCars() {
  bodyMaps = [art.r32Tex, art.trafficTex].map((img) => {
    let t = new T.Texture(img)
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })
  probeTarget = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  probe = new T.CubeCamera(0.35, 935, probeTarget)
  carFlare = gfx.lightMat.clone()
  carFlare.side = T.FrontSide
  let a = canvas(128, 256),
    c = a.getContext('2d')
  for (let j = 0; j < 25; j++)
    rect(c, 3 + j * 1.1, 3 + j * 1.42, 122 - 2.2 * j, 250 - 2.84 * j, 32, '#00000520')
  contact = new T.MeshBasicMaterial({
    map: tex(a),
    opacity: 0.92,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -1,
  })
}

// Axial sections of the tyre, barrel, brake disc, turned lip and centre cap.
// All sections and five cast spokes are one indexed mesh per side.
function updateLighting(p) {
  let dx = sin(p.yaw),
    dz = -cos(p.yaw)
  lamps.value.set(dx, dz, isSprint() ? 0 : 1, 0)
  driverLoc.value.set(...pt(p.x, 0.0, p.s))
  brakeLevel.value = p.brake ? 1 : 0
  lightClock.value = session.clock
  gfx.spray.mesh.visible = false
  for (let obj of session.traffic) {
    let d = abs(p.s - obj.s)
    obj.car.children[2].visible = d < 52
    obj.car.children[0].visible = d < 110
  }
  if (
    (!activeCar.hero.visible &&
      session.state === 'play' &&
      opts.optics &&
      timing.quality > 0.73 &&
      gfx.W >= 1100 &&
      p.speed > 3) ||
    timing.frame % 2 === 1 ||
    timing.frame < 2 ||
    abs(probe.position.z + p.s) > 6
  ) {
    let cars = session.traffic.filter((t) => t.car.visible),
      own = activeCar.hero.visible
    for (let a of cars) a.car.visible = false
    activeCar.hero.visible = false
    probe.position.set(...pt(p.x, 1.01, p.s))
    // The cubemap sees the surrounding buildings, luminaires and asphalt, excluding the car paint.
    let prev = gfx.sky.visible
    gfx.sky.visible = true
    probe.update(gfx.gl, gfx.scene)
    gfx.sky.visible = prev
    for (let a of cars) a.car.visible = true
    activeCar.hero.visible = own
  }
}

export {
  bodyMaps,
  brakeLevel,
  carFlare,
  contact,
  driverLoc,
  initCars,
  lamps,
  lightClock,
  probeTarget,
  showLight,
  updateLighting,
}
