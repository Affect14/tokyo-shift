import { PI } from '../core/math.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { activeCar } from './active.js'
import { carShell, vehicleKind } from './catalog.js'
import { carFlare, contact } from './lighting.js'
import { paintShader } from './paint.js'
import { fdShell } from './rx7/body.js'
import { fdDetails } from './rx7/details.js'
import { playerWheel, playerWheelPaint, skylineCaliper } from './player-wheels.js'
import { shellMesh } from './shell.js'
import { wheelFinish, wheelGeometry } from './wheels.js'
import { Batch } from '../world/batch.js'

function buildCar(i) {
  let kind = vehicleKind[i],
    S = carShell(i),
    own = i === 10,
    car = new T.Group(),
    g = new Batch(),
    detail = new T.Group()
  let L = S.len / 2,
    sz = S.len / (S.side[1] - S.side[0]),
    getZ = (x) => (x - S.side[0]) * sz - L
  let shade = new T.Mesh(new T.PlaneGeometry(2.84, S.len + 1.16), contact)
  shade.rotation.x = -PI / 2
  shade.position.y = 0.014
  shade.renderOrder = -2
  car.add(shade, kind === 4 ? fdShell(paintShader(i)) : shellMesh(kind, paintShader(i), S), detail)
  let rubber = new T.MeshBasicMaterial({
    color: 0x05070c,
  })
  let chassis = new T.Mesh(new T.BoxGeometry(1.48, 0.21, S.len - 0.49), rubber)
  chassis.position.y = 0.267
  if (kind !== 4) car.add(chassis)
  let bits = [],
    blackBits = [],
    wheels = [],
    rim = own ? playerWheelPaint(kind === 0) : wheelFinish(kind, S, false)
  function piece(x, y, z, w, h, d, r, rot = 0, dark = false, angle = 0) {
    let q = new RoundedBoxGeometry(w, h, d, own ? 3 : 1, r)
    q.rotateX(rot)
    q.rotateY(angle)
    q.translate(x, y, z)
    let u = q.getAttribute('position').count
    q.setAttribute('surf', new T.Float32BufferAttribute(new Float32Array(u * 3), 3))
    ;(dark ? blackBits : bits).push(q)
  }
  let [gx, gy] = S.rearGlow,
    [fx, fy] = S.frontGlow
  for (let a of [-1, 1]) {
    for (let p = 0; p < 2; p++) {
      let z = getZ(S.axles[p]),
        w = own ? playerWheel(a, kind === 0) : wheelGeometry(S, a, 24),
        x = a * (kind === 4 ? 0.737 : S.w - 0.107)
      if (own) {
        const obj = new T.Mesh(w, rim)
        if (kind === 0) obj.scale.set(1.06, 0.33 / 0.316, 0.33 / 0.316)
        obj.position.set(x, kind === 4 ? 0.316 : 0.331, z)
        obj.rotation.order = 'YXZ'
        activeCar.heroWheels.push(obj)
        car.add(obj)
        const pivot = new T.Group()
        pivot.position.copy(obj.position)
        pivot.scale.copy(obj.scale)
        if (kind === 0) {
          pivot.add(skylineCaliper(a, p === 0, rim))
        } else {
          const caliper = new T.Mesh(
            new RoundedBoxGeometry(0.068, 0.135, 0.049, 3, 0.016),
            new T.MeshBasicMaterial({ color: 0x751727 }),
          )
          caliper.position.set(a * 0.029, 0.017, p === 0 ? 0.139 : -0.139)
          pivot.add(caliper)
        }
        obj.userData.brake = pivot
        const shadow = new T.Mesh(new T.PlaneGeometry(0.496, 0.677), contact)
        shadow.position.set(x, 0.012, z)
        shadow.rotation.x = -PI / 2
        shadow.renderOrder = -1
        car.add(pivot, shadow)
      } else wheels.push(w.translate(x, 0.331, z))
    }
    if (kind !== 4) {
      let mirrorX = a * (S.w + 0.048),
        mirrorY = [0.96, 1.023, 1.082, 1.297, 0.889][kind],
        mirrorZ = [-0.586, -0.713, -0.57, -1.02, -0.419][kind]
      piece(a * (S.w - 0.035), mirrorY - 0.076, mirrorZ, 0.194, 0.044, 0.074, 0.021, 0, true)
      piece(mirrorX, mirrorY, mirrorZ, 0.205, 0.117, 0.136, 0.049, 0.09, false, -a * 0.17)
      piece(mirrorX, mirrorY, mirrorZ + 0.054, 0.188, 0.089, 0.036, 0.016, 0.09, true, -a * 0.17)
    }
    piece(
      a * (S.w - 0.061),
      0.204,
      getZ((S.axles[0] + S.axles[1]) * 0.5),
      0.087,
      0.079,
      (S.axles[1] - S.axles[0]) * sz - 0.762,
      0.024,
      0,
      kind !== 4,
    )
    if (own && kind === 0) {
      // Swept outer wing supports and integral feet.
      piece(a * 0.696, 0.925, 2.008, 0.108, 0.054, 0.256, 0.022)
      piece(a * 0.71, 0.989, 2.055, 0.079, 0.166, 0.171, 0.033, 0.34)
      piece(a * 0.71, 1.048, 2.057, 0.086, 0.061, 0.232, 0.028, -0.07)
      piece(a * 0.851, 0.798, 0.444, 0.023, 0.038, 0.157, 0.011, 0, true)
      piece(a * 0.863, 0.808, 0.444, 0.012, 0.015, 0.141, 0.005)
      piece(a * 0.835, 0.218, -0.047, 0.08, 0.064, 1.836, 0.019)
      piece(a * 0.607, 0.339, -2.226, 0.19, 0.014, 0.043, 0.005)
    } else if (kind === 0) {
      piece(a * 0.632, 0.991, 1.975, 0.05, 0.16, 0.212, 0.023, -0.27)
      piece(a * 0.723, 0.997, 2.026, 0.047, 0.097, 0.192, 0.022, -0.31)
      piece(a * 0.672, 0.968, 1.999, 0.129, 0.054, 0.169, 0.02, -0.29)
    }
    let haloColor = kind === 0 ? 0x4a0405 : 0x550505
    g.face(a * gx, gy - 0.41, -L - 0.014, 1.18, 0.82, haloColor, 30)
    g.face(a * gx, gy - 0.053, -L - 0.018, 1.43, 0.106, 0x520306, 30)
    g.face(a * fx, fy - 0.87, L + 0.027, -2.46, 1.74, 0x44567c, 30)
    g.face(a * fx, fy - 0.08, L + 0.03, -3.01, 0.16, 0x556b93, 30)
  }
  if (!own) detail.add(new T.Mesh(mergeGeometries(wheels), rim))
  if (kind === 4) fdDetails(detail, piece, rubber, bits, blackBits)
  if (kind === 0) {
    if (own) {
      piece(0, 1.054, 2.052, 1.466, 0.047, 0.204, 0.023, -0.074)
      piece(0, 1.063, 2.139, 1.456, 0.026, 0.061, 0.012, -0.082)
      // Wrap the splitter around the corners of the front bumper.
      piece(0, 0.154, -2.187, 1.598, 0.049, 0.158, 0.021, 0, true)
      const lip = blackBits.at(-1)
      const pos = lip.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const t = pos.getX(j) / 0.799
        pos.setZ(j, pos.getZ(j) + 0.035 * t * t + 0.104 * t ** 6)
      }
      lip.computeVertexNormals()
      for (const y of [0.631, 0.672]) piece(0, y, -2.211, 0.658, 0.012, 0.052, 0.005, 0, true)
    } else {
      piece(0, 1.045, 2.052, 1.505, 0.045, 0.191, 0.021, -0.085)
      piece(0, 1.031, 2.083, 1.382, 0.03, 0.137, 0.013, -0.092, true)
    }
    let metal = new T.MeshBasicMaterial({
      color: 0x545967,
      side: T.DoubleSide,
    })
    let tube = new T.Mesh(new T.CylinderGeometry(own ? 0.068 : 0.075, 0.072, 0.31, 40, 1, own, 1, true), metal)
    tube.rotation.x = PI / 2
    tube.position.set(-0.521, 0.222, own ? 2.122 : 2.103)
    detail.add(tube)
    let pipe = new T.Mesh(new T.CircleGeometry(own ? 0.061 : 0.066, 40), rubber)
    pipe.position.set(-0.521, 0.222, own ? 2.267 : 2.273)
    detail.add(pipe)
    if (own) {
      const lip = new T.Mesh(new T.TorusGeometry(0.064, 0.005, 8, 40), metal)
      lip.position.set(-0.521, 0.222, 2.277)
      detail.add(lip)
    }
  } else if (kind === 2 || kind === 3)
    piece(0, S.h - 0.081, kind === 3 ? 2.174 : 1.546, 1.377, 0.054, 0.23, 0.022, 0.053)
  detail.add(
    new T.Mesh(mergeGeometries(bits), paintShader(i, 1)),
    new T.Mesh(mergeGeometries(blackBits), paintShader(i, 2)),
  )
  car.add(g.mesh(carFlare))
  if (own) {
    let stop = new Batch()
    for (let x of [-gx, gx])
      stop.face(x, gy - 0.82, -L - 0.12, 2.62, 1.64, kind === 4 ? 0x9c0d08 : 0xd91309, 30)
    activeCar.redStop = stop.mesh(carFlare)
    activeCar.redStop.visible = false
    car.add(activeCar.redStop)
  }
  return car
}

export { buildCar }
