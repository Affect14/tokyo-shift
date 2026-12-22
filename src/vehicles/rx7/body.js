import { PI, abs, clamp, max, min, mix, round, sin } from '../../core/math.js'
import * as T from 'three'

function fdShell(m) {
  // Longitudinal stations: centre of panel, shoulder width, spine and fender heights (metres).
  const rows = [
    [-2.1425, 0.781, 0.509, 0.474],
    [-2.118, 0.797, 0.551, 0.519],
    [-2.049, 0.814, 0.597, 0.588],
    [-1.88, 0.838, 0.656, 0.686],
    [-1.64, 0.862, 0.695, 0.761],
    [-1.36, 0.877, 0.729, 0.787],
    [-1.14, 0.875, 0.752, 0.789],
    [-0.84, 0.85, 0.793, 0.785],
    [-0.52, 0.829, 0.804, 0.775],
    [-0.085, 0.821, 0.802, 0.768],
    [0.27, 0.828, 0.811, 0.773],
    [0.62, 0.853, 0.82, 0.795],
    [0.998, 0.88, 0.845, 0.833],
    [1.271, 0.879, 0.854, 0.842],
    [1.61, 0.864, 0.848, 0.83],
    [1.89, 0.839, 0.831, 0.809],
    [2.034, 0.815, 0.817, 0.786],
    [2.076, 0.793, 0.781, 0.754],
  ]
  const curve = new T.CatmullRomCurve3(
    rows.map((p) => new T.Vector3(...p.slice(0, 3))),
    false,
    'catmullrom',
  )
  const rise = new T.CatmullRomCurve3(
    rows.map((p) => new T.Vector3(p[0], p[1], p[3])),
    false,
    'catmullrom',
  )
  const axles = [-1.3175, 1.1075],
    half = 0.343,
    hub = 0.316,
    floor = 0.14,
    inset = 0.426
  const pos = [],
    uv = [],
    surf = [],
    ids = [],
    under = [],
    edges = new Map()
  const sq = (x) => x * x,
    bell = (x) => Math.exp(-x * x)
  const axle = (z) => (z < -0.1 ? axles[0] : axles[1]),
    dist = (y, z) => Math.hypot(z - axle(z), max(y - hub, 0)) - half
  function vertex(v, u, t) {
    let i = pos.length / 3
    pos.push(...v.slice(0, 3))
    uv.push(u, t)
    surf.push(v[3] || 0, v[4] || 0, v[5] || 0)
    return i
  }
  const point = (i) => pos.slice(i * 3, i * 3 + 3)
  function tri(a, b, c) {
    under.push(...a, ...b, ...c)
  }
  function wall(a, b, c, d) {
    tri(a, b, c)
    tri(c, d, a)
  }
  function inward(p, x) {
    return [Math.sign(p[0]) * x, p[1], p[2]]
  }
  // Clip the actual shell once. Share every cut vertex with the lip, tub and inner wall.
  function cut(i, j, di, dj) {
    let key = min(i, j) * 100000 + max(i, j)
    if (edges.has(key)) return edges.get(key)
    let k = di / (di - dj),
      p = point(i).map((x, l) => mix(x, pos[3 * j + l], k))
    let index = vertex(p, 0, 0)
    edges.set(key, index)
    return index
  }
  function face(i, j, k) {
    let d = [i, j, k].map((n) => dist(pos[3 * n + 1], pos[3 * n + 2]))
    if (min(...d) >= 0) {
      ids.push(i, j, k)
      return
    }
    if (max(...d) < 0) return
    const f = [i, j, k],
      poly = [],
      edge = []
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3
      if (d[a] >= 0) poly.push(f[a])
      if (d[a] < 0 !== d[b] < 0) {
        let v = cut(f[a], f[b], d[a], d[b])
        poly.push(v)
        edge.push(point(v))
      }
    }
    for (let a = 2; a < poly.length; a++) ids.push(poly[0], poly[a - 1], poly[a])
    let [a, b] = edge,
      c = inward(a, inset),
      e = inward(b, inset)
    wall(a, b, e, c)
    tri(c, e, [c[0], floor, axle(c[2])])
  }
  function patch(N, M, fn, sign = 1, clip = false) {
    let first = pos.length / 3
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) vertex(fn(i / N, j / M, i, j), i / N, j / M)
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        let a = first + j * (N + 1) + i,
          b = a + 1,
          c = a + N + 2,
          d = c - 1
        if (sign < 0) [b, d] = [d, b]
        if (clip) {
          face(a, b, c)
          face(a, c, d)
        } else ids.push(a, b, c, a, c, d)
      }
    return first
  }
  const N = 238,
    M = 52,
    K = 104
  const sections = Array.from(
    {
      length: N + 1,
    },
    (_, i) => {
      const t = i / N,
        { x: z, y: w, z: c } = curve.getPoint(t),
        h = rise.getPoint(t).z
      let bow = 0.313 * bell((z + 2.1425) / 0.52) - 0.287 * bell((z - 2.076) / 0.48)
      function sideZ(q) {
        return z + bow * (0.35 * q * q + 0.65 * q ** 8)
      }
      function deck(q) {
        let b = abs(q),
          hood = clamp((-z - 0.68) * 3.2) * clamp((z + 2.123) * 4)
        return (
          mix(c, h, q * q) +
          0.012 * bell((b - 0.76) / 0.155) -
          0.012 * q ** 6 +
          hood * (0.014 * bell(b / 0.39) - 0.009 * bell((b - 0.59) / 0.069))
        )
      }
      return {
        z,
        w,
        h,
        c,
        deck,
        sideZ,
      }
    },
  )
  const shoulder = 0.771
  function belt(s, v) {
    // Continuous curve from the lower hem, through the door scallop, to the rounded shoulder.
    const y = mix(floor, s.deck(shoulder), sin(v * PI * 0.5))
    let r = (y - floor) / (s.deck(shoulder) - floor),
      q =
        1 -
        0.19 * sq(r - 0.646) -
        0.032 * bell((r - 0.21) / 0.164) +
        0.023 * bell((r - 0.069) / 0.067) -
        0.021 * bell(r / 0.027)
    const top = clamp((v - 0.67) / 0.33)
    q = mix(q, shoulder, top ** 2.95)
    const z = s.sideZ(q),
      d = dist(y, z),
      haunch = bell((z - axle(z)) / 0.395)
    const flare =
      (0.047 * haunch * bell((r - 0.19) / 0.36) +
        0.012 * bell((d - 0.026) / 0.046) -
        0.009 * bell((d + 0.005) / 0.011)) *
      (1 - top)
    const scoop =
      0.046 * bell((z + 0.843 - (0.45 - y) * 0.4) / 0.084) * Math.exp(-(((y - 0.397) / 0.101) ** 4))
    const tuck = 0.051 * clamp((z - 1.5) / 0.38) * clamp((0.346 - y) / 0.202)
    const crease = 0.004 * bell((r - 0.208) / 0.023) * bell((z + 0.14) / 0.773)
    return [s.w * q + flare - scoop * (1 - top) - tuck - crease * (1 - top), y, z]
  }
  patch(
    K,
    N,
    (u, t, i, j) => {
      const s = sections[j],
        q = (2 * u - 1) * shoulder
      return [s.w * q, s.deck(q), s.sideZ(q)]
    },
    -1,
  )
  for (let sign of [-1, 1]) {
    const first = patch(
      N,
      M,
      (t, v, i) => {
        let [x, y, z] = belt(sections[i], v)
        return [sign * x, y, z]
      },
      -sign,
      true,
    )
    // Continue each surviving lower edge to the flat central undertray.
    for (let i = first; i < first + N; i++) {
      let a = point(i),
        b = point(i + 1),
        da = dist(a[1], a[2]),
        db = dist(b[1], b[2])
      if (da < 0 && db < 0) continue
      if (da < 0) a = point(cut(i, i + 1, da, db))
      if (db < 0) b = point(cut(i, i + 1, da, db))
      wall(a, b, inward(b, inset), inward(a, inset))
    }
  }
  const ends = []
  for (let a of [-1, 1]) {
    let st = sections[a < 0 ? 0 : N]
    const first = patch(
      K,
      M,
      (u, v) => {
        let [w, y, edge] = belt(st, v),
          q = u * 2 - 1,
          x = q * w,
          k = x / st.w
        const bumper =
          a > 0
            ? 0.066 * bell((y - 0.448) / 0.105) -
              0.022 * bell((y - 0.604) / 0.037) -
              0.104 * bell((y - 0.152) / 0.081)
            : 0.019 * bell((y - 0.312) / 0.073) + 0.014 * bell((y - 0.155) / 0.024)
        let z = st.sideZ(k) + (edge - st.sideZ(w / st.w)) * q ** 8 + bumper * (1 - q ** 6) * (1 - v ** 6)
        let h = y + (st.deck(k) - st.deck(w / st.w)) * v ** 4
        return [x, h, z, 0, 0, a]
      },
      a,
    )
    let base = point(first)[2],
      mid = [0, floor, base]
    ends.push(base)
    for (let i = first; i < first + K; i++) tri(point(i), point(i + 1), mid)
  }
  wall(
    [-inset, floor, ends[0]],
    [inset, floor, ends[0]],
    [inset, floor, ends[1]],
    [-inset, floor, ends[1]],
  )
  // The window surround meets the deck below the visible belt line.
  const roof = new T.CatmullRomCurve3(
    [
      [-0.872, 0.715, 0.761],
      [-0.803, 0.723, 0.821],
      [-0.55, 0.719, 0.951],
      [-0.241, 0.692, 1.096],
      [0.012, 0.672, 1.184],
      [0.216, 0.672, 1.221],
      [0.467, 0.678, 1.229],
      [0.697, 0.69, 1.207],
      [0.944, 0.709, 1.144],
      [1.194, 0.723, 1.054],
      [1.491, 0.7, 0.951],
      [1.787, 0.65, 0.867],
      [1.924, 0.618, 0.79],
    ].map((p) => new T.Vector3(...p)),
  )
  patch(
    108,
    96,
    (u, v) => {
      let { x: z, y: b, z: h } = roof.getPoint(v),
        q = 2 * u - 1,
        t = abs(q),
        edge = 0.745 + 0.042 * clamp(z)
      const top = 1 - 0.091 * t * t - 0.909 * t ** 12
      return [
        q * (b + 0.047 * t * t),
        mix(edge, h, top),
        z + (0.272 * clamp(0.24 - z) - 0.223 * clamp(z - 0.63)) * t * t,
        1,
        1,
        z > 0.72 ? 1 : z < 0 ? -1 : 0,
      ]
    },
    -1,
  )
  const geo = new T.BufferGeometry()
  for (let [key, data, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['surf', surf, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  // Blend lighting across coincident edges without sharing the glass or panel coordinates.
  const normals = geo.attributes.normal,
    seams = new Map()
  for (let i = 0; i < normals.count; i++) {
    if (uv[i * 2] !== 0 && uv[i * 2] !== 1 && uv[i * 2 + 1] !== 0 && uv[i * 2 + 1] !== 1) continue
    let key = point(i)
      .map((x) => round(x * 1e5))
      .join(',')
    if (!seams.has(key)) seams.set(key, [])
    seams.get(key).push(i)
  }
  for (let list of seams.values())
    if (list.length > 1) {
      let n = new T.Vector3()
      for (let i of list) n.add(new T.Vector3().fromBufferAttribute(normals, i))
      n.normalize()
      for (let i of list) normals.setXYZ(i, n.x, n.y, n.z)
    }
  const inner = new T.BufferGeometry()
  inner.setAttribute('position', new T.Float32BufferAttribute(under, 3))
  const shell = new T.Mesh(geo, m)
  shell.add(
    new T.Mesh(
      inner,
      new T.MeshBasicMaterial({
        color: 0x070810,
        side: T.DoubleSide,
      }),
    ),
  )
  return shell
}

export { fdShell }
