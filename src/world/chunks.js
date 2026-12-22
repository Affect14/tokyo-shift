import { colors } from '../core/canvas.js'
import { abs, floor, pick, rng } from '../core/math.js'
import { isSprint, session } from '../game/session.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { Batch } from './batch.js'
import { district } from './district.js'
import { junctionSigns, makeFork } from './forks.js'
import { junction, pt } from './routes.js'
import { substructure } from './substructure.js'

const chunks = new Map()
function makeChunk(index) {
  let b = new Batch(),
    g = new Batch(),
    r = rng((index + 3151) * 31873 + session.worldSeed),
    s = index * 50,
    z = s + 25,
    q = ((s % 2500) + 2500) % 2500,
    tunnel = q >= 900 && q < 1300,
    bridge = q >= 1500 && q < 2100
  if (junction(s) >= 0) return makeFork(index, s, junction(s))
  let road = new T.BufferGeometry(),
    pts = [],
    uv = [],
    idx = []
  for (let i = 0; i <= 10; i++) {
    let d = s + i * 5
    for (let x of [-8.7, 8.7]) {
      pts.push(...pt(x, 0, d))
      uv.push(x, d)
    }
    let k = i * 2
    if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  road.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  road.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  road.setIndex(idx)
  road.setAttribute(
    'deck',
    new T.BufferAttribute(new Float32Array(pts.length / 3).fill(isSprint() ? 0.25 : 0), 1),
  )
  let glow = (x, y, d, w, h, col) => g.face(x, y - h / 2, d - 0.09, w, h, col, 30)
  function bar(x, y, u, v, d, width, color) {
    b.q([x, y, -d], [x + width, y, -d], [u + width, v, -d], [u, v, -d], color)
  }
  for (let side of [-1, 1]) {
    let a = side * 8.64
    for (let j = 0; j < 5; j++) {
      let t = s + 5 + j * 10
      b.side(a, -0.2, t, 10, 1.04, tunnel ? 0x635256 : 0x34394d, 9)
      b.side(a - side * 0.02, 0.12, t, 10, 0.37, 0x151d36)
      b.side(
        a - side * 0.025,
        0.72,
        t,
        10,
        0.065,
        tunnel ? 0xffad48 : bridge ? 0x37efff : side > 0 ? 0xfd5683 : 0x6ab8ff,
      )
      b.side(a - side * 0.035, 0.54, t, 1.5, 0.1, 0xd1e8ff)
      b.side(a - side * 0.04, 0.52, t, 0.57, 0.13, 0xff652d)
      b.side(a - side * 0.045, 0, t + 4.94, 0.09, 0.82, 0x121733)
      if (!tunnel) {
        b.side(a, 0.94, t, 10, 0.095, 0x7787a7)
        b.side(a, 1.22, t, 10, 0.05, 0x687296)
        b.box(a, 0.8, t, 0.13, 0.58, 0.12, 0x4d5273)
      } else {
        b.side(a, 0.8, t, 10, 5.9, j % 2 ? 0x996c58 : 0x86695d, 9)
        for (let y of [1, 1.2, 3.8, 5.6]) b.side(a - side * 0.07, y, t, 10, 0.08, 0x231e30)
        b.side(a - side * 0.08, 2, t, 10, 0.37, 0xe8892f)
        b.side(a - side * 0.09, 4.7, t, 8, 0.27, 0xffe6ae)
        b.side(a - side * 0.12, 5, t + 4.8, 0.18, 2, 0x332139)
        b.q([-9, 6.6, -t + 5], [9, 6.6, -t + 5], [9, 6.6, -t - 5], [-9, 6.6, -t - 5], 0x292335)
        b.q(
          [side * 5, 6.53, -t + 4],
          [side * 5.33, 6.53, -t + 4],
          [side * 5.33, 6.53, -t - 4],
          [side * 5, 6.53, -t - 4],
          0xffefa2,
        )
        glow(side * 5.1, 6.4, t, 8, 7, 0xb95014)
        glow(side * 8.4, 4.7, t, 6, 6, 0xb65811)
      }
    }
    if (tunnel) continue
    // Roadside lamps are placed on a continuous 40 m grid.
    for (let d = Math.ceil((s - 12) / 40) * 40 + 12; d < s + 50; d += 40) {
      b.box(a, 0, d, 0.115, 7.15, 0.15, 0x29354e, 0x7584a6)
      bar(a, 6.38, side * 7.61, 7.27, d, 0.12, 0x8792ba)
      b.face(side * 6.92, 7.17, d, 1.62, 0.13, 0x91a1bb)
      b.face(side * 6.35, 7.04, d - 0.05, 1.1, 0.14, 0xfffee7)
      glow(side * 6.35, 7.04, d, 12, 10, 0x7d6557)
      glow(side * 6.35, 7.04, d, 4.7, 0.45, 0xffe1ad)
    }
    if (bridge) {
      let x = side * 10
      for (let j = 0; j < 10; j++) {
        let d = s + 5 * j,
          f = (t) => 4 + 33 * (((((t + 50) % 200) + 200) % 200) / 100 - 1) ** 2,
          h = f(d),
          k = f(d + 5)
        b.q([x, h, -d], [x, k, -d - 5], [x, k + 0.34, -d - 5], [x, h + 0.34, -d], 0x7efaff)
        b.side(x, 0, d, 0.115, h, 0x87a9ec)
        glow(x, h, d, 4, 4, 0x299aff)
        b.face(x, h, d, 0.32, 0.32, 0xc3ffff)
      }
      if (q % 200 == 150 || q == 1500 || q == 2050) {
        let edge = q === 1500 || q === 2050,
          post = q === 2050 ? s + 50 : s
        b.box(x, -4, post, edge ? 0.9 : 2, edge ? 18 : 45, 2, 0x334987, 0x91baff)
        if (edge) continue
        b.face(x - 0.76 * side, 0, s - 1.05, 0.17, 41, 0x69fcff)
        glow(x, 40, s - 1, 8, 9, 0xff1839)
        for (let y of [17, 25, 34, 39]) b.box(0, y, s, 19, 1.1, 2, 0x395da1, 0x718feb)
      }
      continue
    }
    for (let j = 0; j < 2; j++) {
      let d = s + 12 + j * 25,
        h = 11 + r() ** 1.55 * 53,
        w = 12 + r() * 16,
        x = side * (15 + r() * 19),
        fac = floor(r() * 9)
      if (index == 0 && j == 1) {
        x = side * 16.3
        h = 42
      }
      let near = d - 10
      b.side(x, -11, d, 20, h + 11, 0xa4a4c5, fac)
      b.side(x + side * w, -11, d, 20, h + 11, 0x78859b, fac)
      b.box(x + (side * w) / 2, h, d, w, 0.21, 20, 0x212d43)
      b.box(x + side * w * 0.55, h + 0.21, d, w * 0.42, 2, 9, 0x192132, 0x313e52)
      b.side(x - side * 0.03, -10.65, d, 20, 3.8, 0x2d3c51)
      for (let k = 0; k < 6; k++)
        b.side(x - side * 0.07, -9.6, d - 7.5 + k * 3, 2.52, 1.9, k % 3 ? 0x927968 : 0x5c82a6)
      b.face(x + side * w * 0.5, -11, near, w, h + 11, 0xffffff, fac)
      b.face(x + side * w * 0.5, -11, d + 10, w, h + 11, 0x9097bb, fac)
      b.face(x + side * w * 0.5, h - 0.24, near - 0.02, w, 0.24, pick(colors, r))
      b.box(x + side * 2, h, near + 1, 0.16, 2, 0.16, 0x0e142f)
      glow(x + side * 2, h + 2, near + 1, 4, 4, 0xf8022c)
      if (r() < 0.47 || index === 0) {
        let id = index === 0 ? (side > 0 ? (j ? 10 : 11) : j ? 15 : 16) : 10 + floor(r() * 12),
          height = 6 + r() * 7,
          base = 2.9 + r() * 4,
          xx = x + side * 0.4
        if (index === 0) {
          height = 13
          base = 3.1
        }
        b.face(xx, base - 0.24, near - 0.1, height * 0.43 + 0.48, height + 0.48, 0x181933)
        b.face(xx, base, near - 0.12, height * 0.43, height, 0xffffff, id)
        glow(
          xx,
          base + height * 0.5,
          near - 0.2,
          23,
          34,
          new T.Color(colors[(id - 10) % 8]).multiplyScalar(0.025),
        )
        b.side(x - side * 0.15, base + height + 1, d, 6, 12, 0xffffff, 10 + floor(r() * 12))
      }
      if (r() < 0.26) {
        let base = 2 + r() * 10
        for (let k = 0; k < 4; k++)
          b.side(x - side * 0.18, base + k * 0.34, d, 20, 0.14, colors[(index * index + j) % 8])
      }
      let far = side * (49 + r() * 17),
        fh = r() ** 1.5 * 59 + 12,
        fw = 12 + r() * 9,
        skin = floor(r() * 9)
      for (let end of [-1, 1]) {
        b.face(far, -11, d + end * 11, fw, fh + 11, end === 1 ? 0x838fb0 : 0xb9c4eb, skin)
        b.side(far + (end * fw) / 2, -11, d, 22, fh + 11, 0x7d89a6, fac)
      }
      b.box(far, fh, d, fw, 0.3, 22, 0x27364c)
      b.box(far, fh + 0.3, d, fw * 0.61, 1.9, 10, 0x121e32, 0x2d3b52)
    }
  }
  if (q === 900 || q === 1300) {
    let d = q === 900 ? s : s
    b.face(0, 6.6, d, 30, 4, 0x292e49)
    b.face(0, 6.6, d - 0.12, 18, 0.16, 0xffaf53)
    for (let a of [-1, 1]) b.face(a * 11, 0, d, 4.72, 7, 0x343753)
  }
  if ((!tunnel && !bridge && q % 250 === 0) || (s === 2450 && isSprint())) {
    let finish = q === 2450,
      d = finish ? s + 50 : s + 38
    for (let a of [-1, 1]) {
      b.box(a * 8.79, 0, d, 0.29, 9, 0.36, 0x60718e, 0x95aabc)
      b.face(a * 8.79, 0, d - 0.2, 0.31, 2, 0xffffff, 28)
    }
    for (let y of [5.66, 8.72]) b.box(0, y, d, 17.8, 0.21, 0.3, 0x3c465b, 0x7187a1)
    for (let j = -9; j < 9; j += 2) bar(j, 5.75, j + 2, 8.8, d, 0.1, 0x526388)
    for (let a of [-1, 1]) {
      b.face(
        3.21 * a,
        5.76,
        d - 0.35,
        6.25,
        2.88,
        0xffffff,
        finish ? 27 : a < 0 ? 22 + (((index % 3) + 3) % 3) : 25,
      )
      b.face(3.21 * a, 8.75, d - 0.47, 2, 0.07, 0xfaffff)
      glow(3.21 * a, 8.68, d - 0.5, 6, 4, 0x214749)
    }
    if (finish)
      for (let k = -16; k < 16; k++)
        for (let j = 0; j < 4; j++)
          b.q(
            [k / 2, 0.045, -d + j * 0.5],
            [(k + 1) / 2, 0.045, -d + j * 0.5],
            [(k + 1) / 2, 0.045, -d + j * 0.5 + 0.5],
            [k / 2, 0.045, -d + j * 0.5 + 0.5],
            (j + k) % 2 ? 0xffffff : 0x01010a,
          )
  }
  if (!bridge && q !== 2100 && (q % 500 === 100 || q === 650)) {
    let d = s + 20
    b.box(0, 7.7, d, 110, 1.35, 9, 0x1d2541, 0x36395b)
    b.q([-55, 7.7, -d + 4.5], [55, 7.7, -d + 4.5], [55, 7.7, -d - 4.5], [-55, 7.7, -d - 4.5], 0x141935)
    b.face(0, 8.83, d - 4.6, 110, 0.12, 0xd56bff)
    b.face(0, 7.85, d - 4.52, 110, 0.91, 0x44495b, 9)
    for (let x = -13; x <= 13; x += 2.6) b.face(x, 7.83, d - 4.57, 0.14, 0.94, 0x282e3c)
    for (let x of [-13, 13]) b.box(x, -12, d, 2, 20, 6, 0x18223d, 0x323d59)
  }
  let list = [
    new T.Mesh(road, gfx.roadMat),
    b.mesh(gfx.mat, true),
    g.mesh(gfx.lightMat, true),
    district(index, bridge),
    substructure(s, bridge),
  ]
  list[1].layers.enable(2)
  list[2].layers.enable(2)
  if (!isSprint() && (q === 2100 || q === 2200) && s >= 2100)
    list.push(...junctionSigns(s + (q === 2100 ? 36 : 24), floor(s / 2500)))
  return list
}
function updateMap(force = false) {
  let i = floor(session.player.s / 50)
  for (let [n, list] of chunks)
    if (force || n < i - 12 || n > i + 12) {
      list.forEach((o) => {
        gfx.scene.remove(o)
        o.geometry.dispose()
      })
      chunks.delete(n)
    }
  for (let n = i - 12; n <= i + 12; n++) {
    if (!chunks.has(n)) {
      const parts = makeChunk(n)
      parts.forEach((o) => gfx.scene.add(o))
      chunks.set(n, parts)
    }
    const list = chunks.get(n),
      distance = abs(i - n)
    // High-detail decks and lamps disappear only well beyond the haze.
    list[0].visible = distance <= 9
    list[1].visible = distance <= 10
    list[2].visible = distance <= 8
    list[4].visible = distance <= 10
  }
}

export { chunks, updateMap }
