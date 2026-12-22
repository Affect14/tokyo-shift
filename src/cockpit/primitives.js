import { canvas, tex } from '../core/canvas.js'
import { PI, min } from '../core/math.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const mesh = (parent, geo, m, x = 0, y = 0, z = 0) => {
  let o = new T.Mesh(geo, m)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
const group = (parent, x = 0, y = 0, z = 0) => {
  let o = new T.Group()
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
function box(parent, m, x, y, z, w, h, d, r = 0.001, angle = 0) {
  let o = mesh(
    parent,
    r
      ? new RoundedBoxGeometry(w, h, d, 2, min(r, w * 0.49, h * 0.49, d * 0.49))
      : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  )
  o.rotation.x = angle
  return o
}
function rod(parent, m, pts, r, n = 16, closed = false) {
  let path = new T.CatmullRomCurve3(
    pts.map((a) => new T.Vector3(...a)),
    closed,
  )
  return mesh(parent, new T.TubeGeometry(path, n, r, 7, closed), m)
}
function disc(parent, m, x, y, z, r, d) {
  let geo = new T.CylinderGeometry(r, r, d, 64)
  geo.rotateX(PI / 2)
  return mesh(parent, geo, m, x, y, z)
}
function ring(parent, m, x, y, z, r, t) {
  return mesh(parent, new T.TorusGeometry(r, t, 9, 80), m, x, y, z)
}
function skin(parent, m, n, k, fn) {
  let p = [],
    uv = [],
    ids = []
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      let u = i / n,
        v = j / k,
        a = j * (n + 1) + i
      p.push(...fn(u, v))
      uv.push(u, v)
      if (i && j) ids.push(a - n - 2, a - n - 1, a, a - n - 2, a, a - 1)
    }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  return mesh(parent, geo, m)
}
function decal(parent, x, y, z, w, h, W, H, fn, strength = 1) {
  let a = canvas(W, H)
  fn(a.getContext('2d'), W, H)
  let m = new T.MeshBasicMaterial({
    map: tex(a),
    transparent: true,
    alphaTest: 0.02,
    color: new T.Color().setScalar(strength),
  })
  return mesh(parent, new T.PlaneGeometry(w, h), m, x, y, z)
}
function legend(parent, text, x, y, z, w, h, color = '#ccdded', strength = 0.72) {
  return decal(
    parent,
    x,
    y,
    z,
    w,
    h,
    384,
    72,
    (c) => {
      c.font = 'bold 54px Arial'
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 192, 37, 372)
    },
    strength,
  )
}

export { box, decal, disc, group, legend, mesh, ring, rod, skin }
