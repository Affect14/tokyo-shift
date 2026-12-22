import { JP, canvas, label, rect, tex } from '../core/canvas.js'
import { rng } from '../core/math.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { Batch, Blocks, girder } from './batch.js'
import { district } from './district.js'
import { landmarks } from './landmarks.js'
import { branchOffset, center, districtColors, elev, forkAt, interchanges, names } from './routes.js'

let forkSigns
function junctionSigns(d, n) {
  if (!forkSigns) {
    const board = canvas(1024, 768),
      c = board.getContext('2d')
    for (let id = 0; id < 3; id++)
      for (let j = 0; j < 2; j++) {
        c.save()
        c.translate(j * 512, id * 256)
        c.fillStyle = '#08212c'
        c.fillRect(0, 0, 512, 256)
        rect(c, 7, 7, 498, 242, 14, '#f1ffff')
        rect(c, 13, 13, 486, 230, 9, '#006452')
        const col = ['#54fff8', '#ffc467', '#ff80c7'][id]
        rect(c, 32, 28, 66, 54, 10, col)
        label(c, ['B', 'K', '4'][id], 65, 56, '900 38px Exo', '#00282a')
        label(c, ['台場', '港湾', '新宿'][id], 296, 68, '900 67px ' + JP)
        label(c, ['ODAIBA', 'PORT', 'SHINJUKU'][id], 292, 147, '900 53px Exo')
        label(c, names[id].toUpperCase(), 292, 204, '700 32px Exo', '#cefff2')
        c.translate(74, 161)
        c.scale(j ? -1 : 1, 1)
        c.lineWidth = 15
        c.strokeStyle = '#fff'
        c.beginPath()
        c.moveTo(29, 37)
        c.lineTo(-27, -27)
        c.moveTo(-26, 22)
        c.lineTo(-27, -27)
        c.lineTo(22, -26)
        c.stroke()
        c.restore()
      }
    forkSigns = new T.MeshBasicMaterial({
      map: tex(board),
      side: T.DoubleSide,
    })
  }
  const b = new Batch(),
    faces = new Blocks(),
    pair = interchanges[n % 3]
  for (const side of [-1, 1]) {
    const j = +(side > 0),
      id = pair[j],
      x = side * 4.02,
      u = j * 0.5,
      v = 1 - id / 3
    b.box(8.83 * side, 0, d, 0.35, 9, 0.48, 0x263344, 0x778698)
    b.box(x, 5.08, d, 7.88, 3.8, 0.22, 0x233349)
    b.box(x, 4.93, d - 0.12, 7.82, 0.13, 0.19, districtColors[id])
    faces.q(
      [x - 3.89, 5.1, -d + 0.14],
      [x + 3.89, 5.1, -d + 0.14],
      [x + 3.89, 8.85, -d + 0.14],
      [x - 3.89, 8.85, -d + 0.14],
      0xffffff,
      [u, v - 1 / 3, u + 0.5, v - 1 / 3, u + 0.5, v, u, v],
    )
    for (const k of [-2, 2]) b.box(x + k, 8.9, d - 0.25, 1.3, 0.09, 0.38, 0xc0eaff)
  }
  for (let y of [5, 8.7]) b.box(0, y, d + 0.28, 18, 0.21, 0.25, 0x435078)
  return [b.mesh(gfx.mat, true), faces.mesh(forkSigns, true)]
}
// A pair of crossed strips keeps trusses visible in oblique views and mirrors.

function makeFork(index, s, n) {
  const b = new Batch(),
    g = new Batch(),
    base = new Batch(),
    skyline = new Batch(),
    shine = new Batch()
  const pts = [],
    uv = [],
    deck = [],
    tri = [],
    pair = interchanges[n % 3],
    t = s - forkAt(n)
  const r = rng(33471 + index * 7129)
  for (const side of [-1, 1]) {
    const id = pair[+(side > 0)],
      paint = districtColors[id],
      outer = 8.64 * side,
      mid = side * 4.32
    const p0 = b.p.length,
      p1 = g.p.length,
      p2 = base.p.length
    const lit = (x, y, d, w, h, col) => g.face(x, y - h * 0.5, d - 0.11, w, h, col, 30)
    for (let k = 0; k <= 10; k++) {
      const d = s + 5 * k,
        off = branchOffset(d, side),
        v = pts.length / 3
      for (const x of side > 0 ? [0, 8.7] : [-8.7, 0]) {
        pts.push(center(d) + x + off, elev(d), -d)
        uv.push(x, d)
        deck.push(side + off)
      }
      if (k) tri.push(v - 2, v - 1, v, v, v - 1, v + 1)
    }
    for (let k = 0; k < 10; k++) {
      const d = s + 2.5 + 5 * k
      base.box(mid, -1.45, d, 8.9, 1.39, 5, 0x29354a, 0x253043, 0x202732)
      for (const x of [side * 0.07, outer]) {
        const inward = x === outer ? -side : side
        b.side(x, -0.1, d, 5, 1.04, 0x41485d, 9)
        b.side(x + inward * 0.024, 0.1, d, 5, 0.31, 0x151d2b)
        b.side(x + inward * 0.03, 0.73, d, 5, 0.079, paint)
        b.side(x + inward * 0.034, 0.45, d, 0.69, 0.14, 0xffdb9c)
        b.box(x, 0.94, d, 0.14, 0.07, 5, 0x8995bc)
        b.side(x, 1.2, d, 5, 0.075, 0x7d8fa1)
        b.box(x, 0.79, d, 0.09, 0.52, 0.085, 0x778597)
        if ((t < 150 || t >= 950) && x !== outer && k % 2 === 0) {
          b.box(x, 1, d, 0.19, 0.57, 0.12, 0xffb52c)
          lit(x, 1.42, d, 2.1, 2.1, 0xff501a)
        }
      }
    }
    base.box(mid, -17, s + 25, 2, 15.6, 2.4, 0x29314a, 0x4b6176)
    base.box(mid, -3, s + 25, 8.6, 1.6, 3, 0x223049, 0x49566e)
    for (let d = Math.ceil((s - 12) / 40) * 40 + 12; d < s + 50; d += 40) {
      b.box(outer, 0, d, 0.14, 7.2, 0.15, 0x546184)
      girder(b, outer, 6, d, side * 7.2, 7.2, d, 0.17, 0x899ab5)
      b.box(side * 6.96, 7.12, d, 3.35, 0.14, 0.31, 0x99a6ba)
      b.box(side * 6.16, 7.04, d, 1.66, 0.08, 0.28, id === 1 ? 0xffdda7 : 0xd9efff)
      lit(side * 6.2, 7, d, 10, 9, id === 1 ? 0xa76635 : 0x587ca3)
    }
    if (t > 0 && t < 1050) landmarks(id, side, t, s, b, g, skyline, shine, r)
    for (const [batch, start] of [
      [b, p0],
      [g, p1],
      [base, p2],
    ]) {
      for (let k = start; k < batch.p.length; k += 3) batch.p[k] += branchOffset(-batch.p[k + 2], side)
    }
  }
  if (t === 0 || t === 1050) {
    const d = t === 0 ? s + 0.15 : s + 49.85
    b.box(0, 0, d, 0.64, 1.14, 0.36, 0x613326)
    b.face(0, 0.01, d - 0.22, 0.68, 1.12, 0xffffff, 28)
    b.box(0, 1.12, d, 0.36, 0.25, 0.32, 0xffba24)
    g.face(0, -0.3, d - 0.31, 3, 3, 0xff5014, 30)
  }
  const road = new T.BufferGeometry()
  for (const [k, a, size] of [
    ['position', pts, 3],
    ['uv', uv, 2],
    ['deck', deck, 1],
  ])
    road.setAttribute(k, new T.Float32BufferAttribute(a, size))
  road.setIndex(tri)
  const list = [
    new T.Mesh(road, gfx.roadMat),
    b.mesh(gfx.mat, true),
    g.mesh(gfx.lightMat, true),
    district(index, true),
    base.mesh(gfx.mat, true),
  ]
  if (skyline.idx.length) list.push(skyline.mesh(gfx.mat))
  if (shine.idx.length) list.push(shine.mesh(gfx.lightMat))
  list[4].layers.set(1)
  for (let i = 1; i < list.length; i++) if (i !== 4) list[i].layers.enable(2)
  return list
}

export { junctionSigns, makeFork }
