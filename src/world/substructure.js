import { gfx } from '../render/context.js'
import { Batch } from './batch.js'

function substructure(s, bridge) {
  const b = new Batch(),
    q = ((s % 2500) + 2500) % 2500
  const flat = (x1, x2, y, d, l, col) =>
    b.q([x1, y, -d], [x2, y, -d], [x2, y, -d - l], [x1, y, -d - l], col)
  for (let j = 0; j < 10; j++) {
    const t = s + j * 5,
      m = t + 2.5
    flat(-9.45, 9.45, -1.45, t, 5, 0x101626)
    for (const a of [-1, 1]) {
      flat(8.61 * a, 9.45 * a, -0.09, t, 5, 0x3c4656)
      b.side(9.45 * a, -1.45, m, 5, 1.36, 0x2b3852)
      b.side(9.48 * a, -0.36, m, 5, 0.11, bridge ? 0x6485aa : 0x556279)
      b.side(a * 8.81, -0.12, m, 5, 0.97, 0x364157)
      flat(8.61 * a, 8.82 * a, 0.838, t, 5, 0x677089)
      flat(a * 8.48, a * 8.78, 1.26, t, 5, 0x7787a7)
      if (bridge) {
        flat(a * 9.4, a * 10.24, -0.26, t, 5, 0x3b4e6a)
        b.side(a * 10.18, -0.82, m, 5, 0.56, 0x254368)
        b.box(a * 10, -1, t, 0.49, 1.18, 0.52, 0x364873)
        b.side(a * 10.21, -0.37, m, 4.99, 0.067, 0x85eaff)
      }
    }
    if (!bridge) {
      flat(-320, 320, -10.51, t, 5, 0x121b2b)
      flat(-12.2, 12.2, -10.38, t, 5, 0x1e2839)
      for (let a of [-1, 1]) {
        flat(a * 0.12, a * 0.25, -10.33, t, 5, 0xcb8829)
        flat(a * 11.74, a * 11.89, -10.33, t, 5, 0xa9bbc8)
        for (let i of [4, 8]) flat(a * i, a * (i + 0.13), -10.33, t, 2.4, 0x8899af)
        b.box(a * 12.23, -10.4, m, 0.54, 0.42, 5, 0x435064)
        if (j % 2 === 0) {
          b.box(a * 12.2, -10, m, 0.095, 5.9, 0.1, 0x485166)
          b.box(a * 11.79, -4.13, m, 1.05, 0.14, 0.33, 0xffdea6)
          flat(8.35 * a, 11.74 * a, -10.35, t, 4.6, 0x423e46)
        }
      }
    }
  }
  if (!bridge) {
    b.box(0, -11, s + 25, 2.2, 9.5, 2.2, 0x272d43, 0x51566a)
    b.box(0, -3, s + 25, 16, 1.55, 2.32, 0x262d43, 0x48536d)
    if (q === 1450 || q === 2100) b.box(0, -21, q === 1450 ? s + 49 : s + 1, 430, 10.55, 2, 0x222f43)
  } else if (q % 200 === 150 || q === 1500 || q === 2050) {
    const at = q === 2050 ? s + 50 : s
    for (const a of [-1, 1]) {
      b.box(a * 10, -21, at, 2.22, 19.7, 2.3, 0x283a54, 0x637195)
      b.box(a * 10, -21, at, 5.6, 11.5, 6.6, 0x202c44, 0x384966)
      b.box(a * 10, -9.6, at, 5.85, 0.57, 6.85, 0x536279)
      b.box(a * 10, -8.97, at, 3.55, 0.18, 4, 0x9abdfb)
    }
    b.box(0, -3.22, at, 22, 1.6, 2.3, 0x273d61)
  }
  const mesh = b.mesh(gfx.mat, true)
  mesh.layers.set(1)
  return mesh
}

export { substructure }
