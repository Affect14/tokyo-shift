import { finish3 } from './materials.js'
import { box, decal, disc, group, legend, mesh, ring, rod, skin } from './primitives.js'
import { label, rect } from '../core/canvas.js'
import { PI, abs, cos, sin } from '../core/math.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { selection } from '../vehicles/selection.js'

function buildWheel(kit) {
  const { leather, soft, hard, rubber, seam, chrome, steel, plastic } = kit

  // A raked steering column, sculpted rim and padded three-spoke hub.
  const column = group(activeCar.trim, 0.33, selection.rx ? 0.893 : 0.906, selection.rx ? -0.432 : -0.47)
  column.rotation.x = selection.rx ? -0.285 : -0.341
  column.add(activeCar.wheel3)
  box(column, plastic, 0, -0.052, -0.066, 0.118, 0.074, 0.145, 0.033)
  disc(column, hard, 0, 0, -0.043, 0.036, 0.081)
  for (let a of [-1, 1]) {
    rod(
      column,
      hard,
      [
        [0.048 * a, 0, -0.067],
        [a * 0.116, 0.006, -0.07],
        [a * 0.21, 0.019, -0.082],
      ],
      0.009,
      10,
    )
    let stalk = group(column, 0.196 * a, 0.018, -0.079)
    stalk.rotation.y = a * 0.145
    let grip = disc(stalk, plastic, 0, 0, 0, 0.017, 0.065)
    grip.rotation.y = PI / 2
    for (let t of [-1, 1]) ring(stalk, hard, t * 0.018, 0, 0, 0.017, 0.0018).rotation.y = PI / 2
    legend(stalk, a < 0 ? 'INT  ▷' : '◀  ▷', 0, 0.003, 0.0176, 0.038, 0.009, '#d7dcde', 0.52)
  }
  skin(activeCar.wheel3, leather, 192, 24, (u, v) => {
    let a = u * 2 * PI,
      b = v * PI * 2,
      palm = Math.exp(-(((sin(a) - 0.29) / 0.182) ** 2))
    let R =
      (selection.rx ? 0.17 : 0.172) -
      0.002 * palm +
      ((selection.rx ? 0.016 : 0.014) + 0.004 * palm) * cos(b)
    return [R * cos(a), R * sin(a), 0.0177 * sin(b) + 0.003 * palm]
  })
  ring(activeCar.wheel3, soft, 0, 0, 0.008, selection.rx ? 0.155 : 0.159, 0.0013)
  for (let i = 0; i < 122; i++) {
    const a = (i / 122) * PI * 2
    const p = (j, r, z) => [
      cos(a + j) * (r - (selection.rx ? 0.003 : 0)),
      sin(a + j) * (r - (selection.rx ? 0.003 : 0)),
      z,
    ]
    rod(
      activeCar.wheel3,
      seam,
      [p(0, 0.159, 0.0095), p(0.011, 0.16, 0.0107), p(0.025, 0.161, 0.0121)],
      0.00084,
      3,
    )
  }
  const wheelHide = finish3(selection.rx ? 0x292a2c : 0x343539, 0.41, 0.155, 0.84)
  const spoke = (a, half, rootWidth, zLift) => {
    skin(activeCar.wheel3, wheelHide, 33, 28, (u, v) => {
      const dist = 0.023 + 0.143 * u,
        spread = half + rootWidth * (1 - u) ** 3 + 0.009 * u ** 6
      const width = spread * Math.sign(cos(v * 2 * PI)) * Math.pow(abs(cos(v * 2 * PI)), 0.72)
      const depth = 0.0145 + 0.008 * (1 - u) ** 2
      const centre = 0.024 * (1 - u) ** 2 + zLift * u * u - 0.001
      return [
        cos(a) * dist - sin(a) * width,
        sin(a) * dist + cos(a) * width,
        centre + depth * sin(2 * PI * v),
      ]
    })
  }
  if (selection.rx) {
    spoke(-0.042, 0.032, 0.009, 0)
    spoke(PI + 0.042, 0.032, 0.009, 0)
    spoke(-PI / 2, 0.033, 0.013, 0.001)
    const outline = new T.CatmullRomCurve3(
      [
        [0, 0.062],
        [0.073, 0.046],
        [0.098, 0.026],
        [0.105, -0.018],
        [0.069, -0.041],
        [0.043, -0.072],
        [0.032, -0.096],
        [0, -0.099],
        [-0.032, -0.096],
        [-0.043, -0.072],
        [-0.069, -0.041],
        [-0.105, -0.018],
        [-0.098, 0.026],
        [-0.073, 0.046],
      ].map(([x, y]) => new T.Vector3(x, y, 0)),
      true,
    )
    skin(activeCar.wheel3, wheelHide, 150, 44, (u, v) => {
      let p = outline.getPoint(u),
        r = 0.003 + 0.997 * sin(PI * v * 0.5)
      return [p.x * r * 1.07, p.y * r * 1.015, 0.048 - 0.044 * v ** 3]
    })
    rod(
      activeCar.wheel3,
      rubber,
      outline
        .getPoints(72)
        .slice(0, -1)
        .map((p) => [p.x * 1.04, p.y * 0.987, 0.022]),
      0.0016,
      80,
      true,
    )
    disc(activeCar.wheel3, plastic, 0, 0.006, 0.048, 0.036, 0.005)
    ring(activeCar.wheel3, leather, 0, 0.006, 0.05, 0.035, 0.0023)
    disc(activeCar.wheel3, soft, 0, 0.006, 0.051, 0.019, 0.004)
    box(activeCar.wheel3, chrome, 0, 0.006, 0.054, 0.017, 0.024, 0.002, 0.001)
    decal(
      activeCar.wheel3,
      0,
      0.006,
      0.0554,
      0.015,
      0.022,
      144,
      210,
      (c) => {
        rect(c, 0, 0, 144, 210, 8, '#0c0d12')
        rect(c, 11, 45, 122, 116, 5, '#446088')
        label(c, 'N A R D I', 72, 24, 'bold 24px Arial')
        label(c, 'ND', 72, 107, 'bold 74px Georgia')
        label(c, 'TORINO', 72, 186, 'bold 25px Arial')
      },
      0.83,
    )
    legend(activeCar.wheel3, 'SRS AIRBAG', 0, -0.061, 0.044, 0.044, 0.008, '#3b3d42', 0.37)
  } else {
    spoke(-0.026, 0.021, 0.021, 0.001)
    spoke(PI + 0.026, 0.021, 0.021, 0.001)
    spoke(-PI / 2, 0.016, 0.028, 0)
    for (const a of [-1, 1]) {
      box(activeCar.wheel3, rubber, 0.102 * a, -0.002, 0.017, 0.049, 0.026, 0.006, 0.003)
      box(activeCar.wheel3, hard, 0.102 * a, -0.002, 0.021, 0.043, 0.021, 0.005, 0.002)
      for (let j = -2; j <= 2; j++)
        box(activeCar.wheel3, steel, (0.103 + j * 0.005) * a, -0.002, 0.024, 0.001, 0.01, 0.001, 0)
    }
    skin(activeCar.wheel3, wheelHide, 100, 24, (u, v) => {
      let a = u * 2 * PI,
        k = 0.071 + 0.008 * Math.cos(3 * a - PI * 0.5)
      let r = 0.029 + v * (k - 0.029)
      return [cos(a) * r, sin(a) * r * 0.85 - 0.003, 0.042 - 0.059 * v * v]
    })
    disc(activeCar.wheel3, soft, 0, 0, 0.014, 0.033, 0.055)
    ring(activeCar.wheel3, rubber, 0, 0, 0.042, 0.0345, 0.0029)
    ring(activeCar.wheel3, steel, 0, 0, 0.044, 0.0323, 0.0012)
    disc(activeCar.wheel3, wheelHide, 0, 0, 0.042, 0.0318, 0.006)
    const badge = finish3(0x818284, 0.58, 0.36, 0.15)
    // Embossed, monochrome lettering on the circular horn pad.
    function stamp(outline, hole) {
      const shape = new T.Shape()
      shape.moveTo(...outline[0])
      outline.slice(1).forEach((p) => shape.lineTo(...p))
      shape.closePath()
      if (hole) {
        let path = new T.Path()
        path.moveTo(...hole[0])
        hole.slice(1).forEach((p) => path.lineTo(...p))
        path.closePath()
        shape.holes.push(path)
      }
      const geom = new T.ExtrudeGeometry(shape, {
        depth: 0.42,
        bevelSegments: 2,
        bevelThickness: 0.14,
        bevelSize: 0.13,
      })
      geom.scale(0.001, 0.001, 0.001)
      geom.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0.13, 0, 0, 0))
      mesh(activeCar.wheel3, geom, badge, 0, 0, 0.045)
    }
    stamp([
      [-1, 13],
      [-17, 13],
      [-20, 10],
      [-20, 3],
      [-17, 1],
      [-1, 1],
      [-1, 8],
      [-11, 8],
      [-11, 6],
      [-5, 6],
      [-5, 4],
      [-14, 4],
      [-15, 5],
      [-15, 9],
      [-14, 10],
      [-1, 10],
    ])
    stamp([
      [0, 13],
      [20, 13],
      [20, 10],
      [12, 10],
      [12, 1],
      [7, 1],
      [7, 10],
      [0, 10],
    ])
    stamp(
      [
        [-13, -1],
        [9, -1],
        [12, -3],
        [12, -7],
        [8, -9],
        [15, -16],
        [6, -16],
        [0, -10],
        [-5, -10],
        [-5, -16],
        [-11, -16],
        [-11, -4],
        [-13, -3],
      ],
      [
        [-5, -4],
        [5, -4],
        [6, -5],
        [5, -7],
        [-5, -7],
      ],
    )
  }
}

export { buildWheel }
