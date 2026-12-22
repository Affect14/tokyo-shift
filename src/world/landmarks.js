import { PI, cos, floor, pick, sin } from '../core/math.js'
import * as T from 'three'
import { girder } from './batch.js'
import { axis, elev } from './routes.js'

function landmarks(id, side, t, s, b, g, city, flare, r) {
  const d = s + 25,
    m = side * 4.32,
    base = axis(d, side),
    sky = elev(d)
  const X = (x) => base + x * side
  const glow = (x, y, z, size, col) => flare.face(x, y - size * 0.5, z - 0.21, size, size, col, 30)
  // Buildings and cranes use fixed world axes. Street furniture bends with the deck.
  const tower = (x, z, w, l, h, col, skin) => {
    city.box(x, -15, z, w + 6, 5.9, l + 5, 0x263345, 0x364460, 0x4b5360)
    city.box(x, -9.6, z, w + 6.05, 0.17, l + 5.05, 0xe4ac69)
    city.box(x, -9.1, z, w, h + 9.1, l, 0x263246)
    for (const a of [-1, 1]) {
      city.face(x, -11, z + a * (l / 2 + 0.055), w, h + 11, 0xb3bdd4, skin)
      city.side(x + a * (w / 2 + 0.055), -11, z, l, h + 11, 0x8892aa, skin)
    }
    city.box(x, h, z, w + 0.14, 0.26, l + 0.14, col)
    city.box(x, h + 0.23, z, 0.6 * w, 2, l * 0.54, 0x192139)
    city.box(x, h + 2, z, 0.2, 2, 0.2, 0x374469)
    city.box(x, h + 4, z, 0.39, 0.33, 0.41, 0xff293a)
    glow(x, h + 4, z, 3.8, 0xeb1126)
  }
  if (id === 0) {
    // Odaiba: luminous observation wheel, waterfront promenades and blue arches.
    const ocean = 0x5efaff
    for (let j = 0; j < 2; j++) {
      const z = s + j * 25 + 12.5
      for (let i = 0; i < 18; i++) {
        const a = (PI * i) / 18,
          c = (PI * (i + 1)) / 18
        const arc = (v, k) => [m + k * cos(v), 3.7 + k * sin(v), z]
        girder(b, ...arc(a, 4.59), ...arc(c, 4.59), 0.34, 0x364c79)
        girder(b, ...arc(a, 4.4), ...arc(c, 4.4), 0.088, i % 3 === 1 ? 0x9caaff : ocean)
      }
      for (let v of [-1, 1]) {
        b.box(m + v * 4.44, 0, z, 0.21, 3.75, 0.28, 0x446389)
        b.box(m + v * 4.35, 1, z - 0.15, 0.063, 2.77, 0.09, ocean)
      }
      g.face(m, 5, z - 0.4, 10, 6, 0x073572, 30)
    }
    if (t === 350 || t === 850) {
      const x = X(52),
        y = sky + 28,
        R = 31,
        N = 72
      const dot = (k, rad, z = 0) => [
        x + rad * cos((k * 2 * PI) / N),
        y + rad * sin((k * 2 * PI) / N),
        d + z,
      ]
      city.box(x, -15, d, 58, 8, 35, 0x263754, 0x38547a, 0x426788)
      for (let j of [-1, 1]) {
        for (let k of [-1, 1]) girder(city, x + j * 16, -8, d + k * 7, x, y, d + k * 2, 1.42, 0x8cafd9)
        girder(city, x + j * 16, -8, d - 7.5, x, y, d - 2.5, 0.34, ocean)
      }
      for (let k = 0; k < N; k++) {
        const col = [0x54faff, 0x5298ff, 0xa36eff, 0xff56b9, 0xff9865, 0xffff94][floor(k / 6) % 6]
        for (const rad of [R, R - 2.2, 8])
          girder(city, ...dot(k, rad), ...dot(k + 1, rad), rad === R ? 0.62 : 0.28, col)
        girder(city, ...dot(k, R - 2.2), ...dot(k + 1, R), 0.17, 0xa3ceff)
        girder(city, ...dot(k, 2), ...dot(k, R - 2.2), k % 3 ? 0.089 : 0.22, col)
        if (k % 2 === 0) {
          let [cx, cy] = dot(k, R + 0.53)
          city.box(cx, cy - 1.91, d, 1.68, 1.93, 2.8, 0x335283, col)
          city.face(cx, cy - 1.55, d - 1.45, 1.36, 0.98, 0x192350)
          city.face(cx, cy - 0.46, d - 1.47, 1.41, 0.2, 0xffefb7)
          glow(cx, cy, d - 1.5, 5.5, col)
        }
      }
      city.box(x - 0.1, y - 2.5, d, 5, 5, 6, 0xb9f9ff)
      glow(x, y, d - 3.1, 14, 0x33beff)
    } else if (t % 100 === 0) {
      const x = X(61),
        h = 10 + r() * 17
      tower(x, d, 46, 32, h, ocean, 3)
      for (let j = 0; j < 4; j++)
        city.box(x, h - 2 - j * 2.7, d, 46.6, 0.18, 32.6, j % 2 ? 0x7f68ff : ocean)
    }
    if (t >= 300 && t <= 750 && t % 100 === 50) {
      const x = X(-16)
      tower(x, d, 15, 32, 11 + r() * 31, 0x92dfff, 1)
    }
  } else if (id === 1) {
    // Container port: loading gantries, floodlit stacks and suspended spreaders.
    const steel = 0xba4321,
      amber = 0xff9632,
      navy = 0x283247
    for (const j of [8, 33]) {
      const z = s + j
      b.box(side * 9.35, 0, z, 0.52, 9, 0.65, 0x9f4b24)
      b.box(side * 9.35, 8.4, z, 1.1, 0.78, 0.72, 0xe89d58)
      b.face(side * 9.35, 8.55, z - 0.41, 0.91, 0.46, 0xffedb5)
      g.face(side * 9.35, 5.21, z - 0.51, 7, 7, 0xf78833, 30)
    }
    b.box(side * 46, -15, d, 65, 9, 50, 0x2d3b4e, 0x393e51, 0x4a4b57)
    for (let col = 0; col < 2; col++)
      for (let row = 0; row < 4; row++) {
        const x = side * (17 + col * 4.6),
          z = s + 6.25 + row * 12.5
        const height = 2 + floor(r() * 3)
        for (let k = 0; k < height; k++) {
          const y = -6 + 2.67 * k,
            c = pick([0x95442c, 0x226578, 0x9a5832, 0x4b5975, 0x8c3931, 0x2e455f], r)
          const dark = new T.Color(c).multiplyScalar(0.43),
            rib = new T.Color(c).multiplyScalar(0.69)
          b.box(x, y, z, 3.6, 2.56, 12, c, dark, rib)
          for (let h = -5.7; h <= 5.7; h += 0.58)
            b.side(x - side * 1.87, y + 0.08, z + h, 0.28, 2.39, rib)
          for (const dy of [0.04, 2.45]) b.side(x - side * 1.9, y + dy, z, 12, 0.075, 0x1d2534)
          for (const k of [-1, 1]) {
            b.face(x + k * 0.84, y + 0.21, z - 6.02, 1.56, 2.14, rib)
            for (const edge of [0.38, 1.28])
              b.face(x + k * edge, y + 0.16, z - 6.05, 0.049, 2.26, 0x8c939e)
            for (const dy of [0.31, 1.94]) b.face(x + k * 1.67, y + dy, z - 6.07, 0.23, 0.087, 0x747b89)
          }
          b.face(x + 0.75, y + 1.86, z - 6.08, 0.57, 0.27, 0xd3c98d)
          b.side(x - side * 1.84, y + 1.6, z - 3, 2.22, 0.47, k % 2 ? 0xc1aa88 : 0x91857a)
        }
      }
    if (t % 150 === 0) {
      const x = X(37),
        y = sky
      for (const j of [-1, 1]) {
        const z = d + j * 7
        for (const k of [-1, 1]) {
          girder(city, x + side * k * 11, -9, z, x + side * k * 6, y + 22, z, 1.7, steel)
          girder(city, x + side * k * 10, -6, z, x - side * k * 6, y + 22, z, 0.49, 0x8e452a)
          girder(city, x + side * k * 6, y + 22, z, x, y + 39, z, 1, steel)
          girder(city, x, y + 39, z, x + side * k * 31, y + 23, z, 0.16, 0xbdc1c9)
          girder(city, x, y + 39, z, x + side * k * 18, y + 23, z, 0.14, 0xe4c3a9)
        }
        city.box(x, y + 21, z, 66, 2, 0.66, steel, 0xd95623)
        city.box(x, y + 21, z - 0.38, 66, 0.19, 0.11, amber)
        for (let k = -30; k <= 30; k += 4)
          girder(city, x + k, y + 21, z - 0.38, x + k + 2, y + 22.9, z - 0.38, 0.28, navy)
        for (let k = -30; k <= 30; k += 10) {
          city.box(x + k, y + 20.4, z, 0.87, 0.56, 0.52, 0xffdb9c)
          glow(x + k, y + 20.5, z - 0.3, 5, 0xff7722)
        }
        for (const k of [-1, 1]) city.box(x + side * 15 + k * 1.7, y + 7, z, 0.12, 14, 0.12, 0x8892a6)
        city.box(x, y + 39, z, 0.57, 0.67, 0.67, 0xff2449)
        glow(x, y + 39, z, 6, 0xff2849)
      }
      city.box(x + side * 15, y + 4.4, d, 3.61, 2.64, 14.4, 0xe47827)
      city.box(x, y + 38, d, 1, 1, 15, steel)
      city.box(x - side * 9, y + 18, d, 7, 3, 14, 0x364062, 0xffbc70)
      city.box(x + side * 28, y + 22.8, d, 8, 4, 15, 0x736056, 0xad7553)
    }
    if (t % 100 === 0) {
      b.box(m, 9.45, d, 10, 0.88, 1.3, 0x804126, steel)
      for (let j of [-1, 1]) {
        b.box(m + j * 4.48, 0, d, 0.29, 9.65, 1, steel)
        b.face(m + j * 4.45, 1, d - 0.54, 0.27, 2, 0xffffff, 28)
        b.face(m + j * 2.3, 9.27, d - 0.69, 2.1, 0.18, 0xffeabb)
        g.face(m + j * 2.3, 6.6, d - 1, 8, 5.4, 0xe77b1a, 30)
      }
    }
  } else {
    // Shinjuku: tightly stacked signs, high rises and violet skybridges.
    for (let j = 0; j < 2; j++) {
      const z = s + 12.5 + j * 25
      for (const a of [1, -1]) {
        if (a < 0 && (t < 200 || t > 850)) continue
        const x = side * (a > 0 ? 14 + r() * 4 : -5 - r() * 2),
          w = a > 0 ? 16 : 10
        const outer = side * a,
          skin = floor(r() * 8),
          h = 26 + r() * 47
        b.box(x + (outer * w) / 2, -14, z, w, h + 14, 23, 0x14182f)
        b.face(x + (outer * w) / 2, -13, z - 11.56, w, h + 13, 0xa9aed3, skin)
        b.side(x - outer * 0.06, -12, z, 23, h + 12, 0x8881bc, skin)
        b.face(x + (outer * w) / 2, -13, z + 11.56, w, h + 13, 0x777b97, skin)
        const col = pick([0xff335b, 0x43faff, 0xff45e2, 0x9c60ff, 0x4c79ff], r)
        for (let k = 0; k < 4; k++) b.side(x - outer * 0.09, 2.3 + k * 0.64, z, 22, 0.15, col)
        b.side(x - outer * 0.12, 6, z, 13, 16, 0xfffffd, 10 + floor(r() * 12))
        b.box(x, 3, z - 10.43, 3.88, 14, 0.86, 0x38334a)
        b.face(x, 3.15, z - 10.91, 3.6, 13.7, 0xffffff, 10 + floor(r() * 12))
        b.face(x + outer * 3.1, 12, z - 11.64, 2.31, 9.2, 0xffffff, 10 + floor(r() * 12))
        b.face(x - outer * 1.99, 3, z - 10.96, 0.14, 14, col)
        g.face(x, -3, z - 11, 13, 28, new T.Color(col).multiplyScalar(0.16), 30)
      }
    }
    if (t % 100 === 50) {
      b.box(m, 10, d, 34, 5, 5, 0x1f2039, 0x2d2447)
      for (let j = -10; j <= 10; j++) {
        b.face(m + j * 1.25, 10.6, d - 2.54, 1.1, 3.6, r() < 0.25 ? 0x264177 : 0x7955a8)
      }
      for (const k of [10.1, 14.83]) b.face(m, k, d - 2.58, 32, 0.135, 0xff4ab7)
      for (let j = -2; j <= 2; j++) b.box(m, 9.87, d + j, 9, 0.087, 0.33, 0xea69ff)
      g.face(m, 6.7, d - 2.7, 21, 6, 0x972280, 30)
    }
  }
}

export { landmarks }
