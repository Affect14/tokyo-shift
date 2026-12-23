import { buildFloor, skylineDash, rotaryDash } from './dashboard.js'
import { buildHood } from './hood.js'
import { cabinUniforms, finish3 } from './materials.js'
import { group, mesh } from './primitives.js'
import { buildR32Panel } from './r32.js'
import { cockpit } from './rig.js'
import { buildRx7Panel } from './rx7.js'
import { buildShifter } from './shifter.js'
import { buildTrim } from './trim.js'
import { buildWheel } from './wheel.js'
import { canvas } from '../core/canvas.js'
import { rng } from '../core/math.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { activeCar } from '../vehicles/active.js'
import { probeTarget } from '../vehicles/lighting.js'
import { selection } from '../vehicles/selection.js'

function prepareDash() {
  const noise = canvas(256, 256),
    g = noise.getContext('2d'),
    img = g.createImageData(256, 256),
    rand = rng(2199)
  for (let i = 0; i < img.data.length; i += 4)
    img.data.set([rand() * 255, rand() * 255, rand() * 255, 255], i)
  g.putImageData(img, 0, 0)
  let grain = new T.CanvasTexture(noise)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  cabinUniforms.grainMap.value = grain
  cabinUniforms.skyCube.value = probeTarget.texture
  const vinyl = finish3(selection.rx ? 0x333237 : 0x45464a, 0.27, 0.083, 1),
    leather = finish3(selection.rx ? 0x292a2b : 0x323234, 0.39, 0.14, 1.28),
    soft = finish3(selection.rx ? 0x212327 : 0x2d3034, 0.24, 0.065, 0.66)
  const hard = finish3(0x29292c, 0.54, 0.18, 0.23),
    rubber = finish3(0x111016, 0.14, 0.026, 0.55),
    black = finish3(0x09090c, 0.12, 0.013)
  const seam = finish3(selection.rx ? 0x823933 : 0x68676a, 0.35, 0.08, 0.28),
    chrome = finish3(0x8e979e, 0.83, 0.68),
    steel = finish3(0x403f46, 0.64, 0.27)
  const red = finish3(0x682025, 0.37, 0.11, 0.48),
    body = finish3(0x1a2030, 0.94, 0.71, 0.08, 1)
  const plastic = finish3(0x222528, 0.24, 0.082, 0.56),
    white = finish3(0xcfd1d2, 0.73, 0.4)
  const flat = (col, intensity = 1) =>
    new T.MeshBasicMaterial({
      color: new T.Color(col).multiplyScalar(intensity),
    })
  const redHot = flat(0xff3f18, 1.7),
    lamp = flat(0xc3eeff, 1.13)
  const kit = {
    vinyl,
    leather,
    soft,
    hard,
    rubber,
    black,
    seam,
    chrome,
    steel,
    red,
    body,
    plastic,
    white,
    redHot,
    lamp,
    flat,
  }
  cockpit.add(activeCar.trim, activeCar.bonnet)
  buildHood(kit)
  buildFloor(kit)
  if (selection.rx) rotaryDash(kit)
  else skylineDash(kit)
  const pod = group(activeCar.trim, 0.33, selection.rx ? 0.916 : 0.92, selection.rx ? -0.59 : -0.648)
  pod.rotation.x = -0.079
  if (selection.rx) buildRx7Panel(kit, pod)
  else buildR32Panel(kit, pod)
  buildShifter(kit)
  buildWheel(kit)
  buildTrim(kit)
  // Batch only rigid subassemblies. Pointers, wheel, mirror and wipers remain independent.
  function batch(base, children) {
    base.updateWorldMatrix(true, true)
    const inv = base.matrixWorld.clone().invert(),
      bins = new Map()
    function collect(o) {
      if (children.includes(o)) return
      if (o.isMesh && o.material.isShaderMaterial) {
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
        if (!bins.has(o.material)) bins.set(o.material, [])
        bins.get(o.material).push(g)
        o.visible = false
      }
      for (let p of o.children) collect(p)
    }
    collect(base)
    for (const [m, gs] of bins) mesh(base, mergeGeometries(gs), m)
  }
  batch(activeCar.wheel3, [])
  batch(activeCar.mirrorRig, [])
  batch(activeCar.trim, [
    activeCar.wheel3,
    activeCar.mirrorRig,
    ...activeCar.needles.map((a) => a.arrow),
  ])
  batch(activeCar.bonnet, activeCar.wipers)
}

export { prepareDash }
