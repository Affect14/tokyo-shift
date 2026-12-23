import { PI, abs, clamp, cos, min, mix, sin } from '../core/math.js'
import * as T from 'three'
import { shells } from './catalog.js'

function shellMesh(kind, material, S = shells[kind]) {
  const r32 = kind === 0 && S !== shells[0],
    [start, end, floorY, roof] = S.side,
    scale = S.len / (end - start),
    toZ = (x) => (x - (start + end) * 0.5) * scale
  let P = [],
    UV = [],
    params = [],
    idx = [],
    N = 0
  const phase = (t, a, b) => clamp((t - a) / (b - a))
  for (let i = 0; i < S.sections.length; i++) {
    let [sy, F, B, breadth, back, front] = S.sections[i]
    let h = ((floorY - sy) / (floorY - roof)) * S.h,
      glass = phase(sy, S.belt + 2, S.belt - 13) * (1 - phase(sy, roof + 16, roof + 7)),
      top = phase(sy, roof + 19, roof + 6)
    let width = S.w * breadth
    let len = B - F,
      turn = min(len * 0.18, (kind === 0 ? 0.209 : 0.284) / scale)
    let count = 0
    function emit(x, z, face) {
      let t = abs(x),
        sideZ = toZ(z),
        ar = min(abs(z - S.axles[0]), abs(z - S.axles[1])) * scale
      let radius = Math.hypot(ar, h - 0.327)
      let flare =
        (0.028 * Math.exp(-ar * ar * 2.7) +
          0.018 * Math.exp(-((radius - 0.38) ** 2) * 510) -
          0.017 * Math.exp(-((h - 0.46) ** 2) * 36)) *
        phase(sy, S.belt - 12, S.belt + 23)
      let y = h + (1 - t * t) * (0.02 + 0.011 * glass) * phase(h, 0.26, 0.85)
      if (r32) {
        // Pressed wheel lips, straight shoulder and a shallow crease down each side of the bonnet.
        flare = 0.015 * Math.exp(-((radius - 0.374) ** 2) * 1500)
          + 0.009 * Math.exp(-((h - 0.79) ** 2) * 2600)
          - 0.008 * Math.exp(-((h - 0.49) ** 2) * 1900)
        if (face === -1) y += phase(h, 0.71, 0.78) * phase(h, 0.94, 0.88)
          * 0.016 * (1 - Math.tanh((t - 0.53) * 32))
      }
      let X = x * (width + flare)
      P.push(X, y, sideZ)
      let [cx, rw, fx, fw] = S.ends
      let u = face === 1 ? cx + x * breadth * rw : face === -1 ? fx - x * breadth * fw : z
      let v = face === 1 ? back : face === -1 ? front : sy
      UV.push(u / 1536, 1 - v / 1024)
      let surf = glass
      if (!face) surf *= phase(z, F, F + 39) * phase(z, B, B - 40)
      if (face !== 0 && kind === 0 && sy >= 148) surf = 0
      params.push(surf, top, face)
      count++
    }
    for (let sign of [1, -1]) {
      let surf = sign === 1 ? B : F
      for (let k = -15; k <= 15; k++) {
        let t = k / 15,
          xx = t * 0.94,
          corner = Math.pow(abs(t), 5) * turn * 0.42
        emit(sign * xx, surf - sign * (corner + ((1 - top) * t * t * 0.026) / scale), sign)
      }
      for (let k = 0; k <= 5; k++) {
        let q = k / 5
        emit(
          sign * (0.94 + 0.06 * sin((q * PI) / 2)),
          surf - sign * mix(turn * 0.42 + ((1 - top) * 0.026) / scale, turn, 1 - cos(q * PI * 0.5)),
          0,
        )
      }
      for (let k = 1; k < 42; k++) {
        let p = k / 42,
          z = mix(sign > 0 ? B - turn : F + turn, sign > 0 ? F + turn : B - turn, p)
        emit(sign * (1 - 0.016 * (1 - sin(p * PI)) ** 4), z, 0)
      }
      for (let k = 5; k >= 0; k--) {
        let q = k / 5
        emit(
          sign * (0.94 + 0.06 * sin((q * PI) / 2)),
          (sign === 1 ? F : B) +
            sign * mix(turn * 0.42 + ((1 - top) * 0.026) / scale, turn, 1 - cos(q * PI * 0.5)),
          0,
        )
      }
    }
    N = count
    if (i)
      for (let k = 0; k < N; k++) {
        let l = i * N + k,
          r = i * N + ((k + 1) % N)
        if (k % 84 === 30 || k % 84 === 83) continue
        idx.push(l - N, r - N, r, l - N, r, l)
      }
  }
  let geo = new T.BufferGeometry()
  for (let [name, v, n] of [
    ['position', P, 3],
    ['uv', UV, 2],
    ['surf', params, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(v, n))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  let normals = geo.attributes.normal
  for (let i = 0; i < S.sections.length; i++)
    for (let k of [30, 83, 114, 167]) {
      let u = i * N + k,
        v = i * N + ((k + 1) % N),
        n = new T.Vector3()
          .fromBufferAttribute(normals, u)
          .add(new T.Vector3().fromBufferAttribute(normals, v))
          .normalize()
      normals.setXYZ(u, n.x, n.y, n.z)
      normals.setXYZ(v, n.x, n.y, n.z)
    }
  return new T.Mesh(geo, material)
}

// Cross sections from nose to tail: station, half breadth, centre and haunch heights.

export { shellMesh }
