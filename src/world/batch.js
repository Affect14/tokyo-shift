import { PI, cos, floor, pick, round, sin } from '../core/math.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { center, elev } from './routes.js'

let tint = new T.Color(),
  texcoords = []
for (let i = 0; i < 32; i++) {
  let x = (i % 8) / 8 + 0.001,
    y = 1 - floor(i / 8) / 4 - 0.001,
    u = x + 0.123,
    v = y - 0.248
  texcoords.push(
    i == 31
      ? Array(8)
          .fill(0)
          .map((_, j) => (j % 2 ? 0.13 : 0.94))
      : (i >= 22 && i <= 27) || i == 29
        ? [u, v, u, y, x, y, x, v]
        : [x, v, u, v, u, y, x, y],
  )
}
for (let i = 0; i < 12; i++) {
  let x = 0.625 + (i % 2) * 0.0625 + 0.001,
    y = 0.25 - (floor(i / 2) * 85) / 2048 - 0.001,
    u = x + 0.0605,
    v = y - 0.039
  texcoords[32 + i] = [x, v, u, v, u, y, x, y]
}
class Batch {
  constructor() {
    this.p = []
    this.c = []
    this.t = []
    this.idx = []
  }
  q(a, b, c, d, col, i = 31) {
    let n = this.p.length / 3
    this.p.push(...a, ...b, ...c, ...d)
    this.t.push(...(i === 30 ? [0, 0, 1, 0, 1, 1, 0, 1] : texcoords[i]))
    tint.set(col)
    for (let j = 0; j < 4; j++) this.c.push(tint.r, tint.g, tint.b)
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  face(x, y, s, w, h, col, i) {
    this.q(
      [x - w / 2, y, -s],
      [x + w / 2, y, -s],
      [x + w / 2, y + h, -s],
      [x - w / 2, y + h, -s],
      col,
      i,
    )
  }
  side(x, y, s, w, h, col, i) {
    this.q(
      [x, y, -s - w / 2],
      [x, y, -s + w / 2],
      [x, y + h, -s + w / 2],
      [x, y + h, -s - w / 2],
      col,
      i,
    )
  }
  box(x, y, s, w, h, l, col, front = col, top = col) {
    this.face(x, y, s - l / 2, w, h, front)
    this.face(x, y, s + l / 2, w, h, front)
    for (let a of [-1, 1]) this.side(x + (a * w) / 2, y, s, l, h, col)
    this.q(
      [x - w / 2, y + h, -s + l / 2],
      [x + w / 2, y + h, -s + l / 2],
      [x + w / 2, y + h, -s - l / 2],
      [x - w / 2, y + h, -s - l / 2],
      top,
    )
  }
  mesh(m = gfx.mat, bend = false) {
    let g = new T.BufferGeometry()
    if (bend)
      for (let i = 0; i < this.p.length; i += 3) {
        let z = -this.p[i + 2]
        this.p[i] += center(z)
        this.p[i + 1] += elev(z)
      }
    for (let [k, d, size] of [
      ['position', this.p, 3],
      ['color', this.c, 3],
      ['uv', this.t, 2],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(d, size))
    g.setIndex(this.idx)
    return new T.Mesh(g, m)
  }
}
class Blocks extends Batch {
  q(a, b, c, d, col, uv) {
    super.q(a, b, c, d, col)
    const k = this.t.length - 8
    if (uv) for (let i = 0; i < 8; i++) this.t[k + i] = uv[i]
    else this.t.fill(-1, k)
  }
  tower(x, s, w, l, top, r) {
    const x0 = x - w * 0.5,
      x1 = x + w * 0.5,
      z0 = -s - l * 0.5,
      z1 = -s + l * 0.5,
      y = -14
    const shade = pick([0x99a6bb, 0x4c75a4, 0x858caa, 0x5c6780, 0x839fb9, 0x96948f], r)
    const gain = 0.4 + 0.59 * r(),
      pitch = 1.42 + r() * 0.77
    let face = (x, z, X, Z, n) => {
      const u = floor(r() * 120) / 128,
        v = floor(r() * 49) / 64,
        U = u + round(Math.hypot(X - x, Z - z) / pitch) / 128,
        V = v + round((top - y) / 3.35) / 64
      this.q(
        [x, y, z],
        [X, y, Z],
        [X, top, Z],
        [x, top, z],
        new T.Color(shade).multiplyScalar(gain * n),
        [u, v, U, v, U, V, u, V],
      )
    }
    face(x0, z0, x1, z0, 0.92)
    face(x1, z0, x1, z1, 0.6)
    face(x1, z1, x0, z1, 1)
    face(x0, z1, x0, z0, 0.74)
    this.q([x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1], 0x29354d)
    this.box(x + 0.12 * w, top, s, w * 0.53, 1.3 + r() * 3.7, l * 0.59, 0x182338, 0x263048, 0x2d3a56)
    if (top > 51) {
      this.box(x, top, s, 0.32, 9, 0.32, 0x192442)
      this.box(x, top + 9, s, 0.66, 0.68, 0.66, 0xff343b)
    }
    if (r() > 0.58) {
      const color = pick([0x6da4da, 0xc1896c, 0x357598, 0xf8837f, 0x5577ff], r)
      this.box(x, top - 0.69, s, w + 0.17, 0.33, l + 0.17, color)
      if (r() < 0.38) this.side(x1 + 0.02, top * 0.28, s + l * 0.42, 0.33, top * 0.69, color)
    }
  }
}
// Sign faces share a single texture; directions match the two physical roads.
function tire(b, x, s, a) {
  const pt = (j, r, w) => [x + a * w, 0.33 + cos((j * PI) / 6) * r, -s + sin((j * PI) / 6) * r]
  for (let j = 0; j < 12; j++) {
    let q = (i, k, col) => b.q(pt(j, ...i), pt(j + 1, ...i), pt(j + 1, ...k), pt(j, ...k), col)
    q([0.325, -0.117], [0.325, 0.117], 0x090c13)
    q([0.325, 0.117], [0.23, 0.117], 0x060811)
    q([0.23, 0.117], [0.21, 0.117], 0x8693aa)
    q([0.21, 0.117], [0.038, 0.117], j % 2 ? 0x49506a : 0x101324)
  }
}
function girder(b, x, y, d, X, Y, D, w, col) {
  const dx = X - x,
    dy = Y - y,
    dz = D - d,
    len = Math.hypot(dx, dy, dz) || 1
  const flat = Math.hypot(dx, dz)
  const u = flat ? dz / flat : 1,
    v = flat ? -dx / flat : 0
  for (const [a, f, c] of [
    [u, 0, v],
    [(-dy * v) / len, -flat / len, (dy * u) / len],
  ]) {
    const r = a * w * 0.5,
      h = f * w * 0.5,
      z = c * w * 0.5
    b.q(
      [x - r, y - h, -d + z],
      [x + r, y + h, -d - z],
      [X + r, Y + h, -D - z],
      [X - r, Y - h, -D + z],
      col,
    )
  }
}

export { Batch, Blocks, girder }
