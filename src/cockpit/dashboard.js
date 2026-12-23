import { box, disc, group, rod, skin } from './primitives.js'
import { PI } from '../core/math.js'
import { activeCar } from '../vehicles/active.js'
import { CatmullRomCurve3, Vector3 } from 'three'

// Sweep a padded cross section (height, depth) across the cabin. Each car has
// its own cowl, glovebox, lower return and transition into the door trim.
function mould(material, section, shape) {
  const curve = new CatmullRomCurve3(section.map(([y, z]) => new Vector3(0, y, z)))
  const rows = curve.getPoints(48)
  skin(activeCar.trim, material, 84, 48, (u, v) => {
    const { y, z } = rows[Math.round(48 * v)]
    const x = 1.57 * (u - 0.5)
    return shape(x, y, z)
  })
}

function skylineDash(kit) {
  const { vinyl, rubber, black, soft, plastic, hard, steel, seam } = kit
  const body = activeCar.trim
  mould(
    vinyl,
    [
      [0.917, -1.066],
      [0.969, -0.83],
      [0.977, -0.706],
      [0.975, -0.642],
      [0.962, -0.605],
      [0.942, -0.587],
      [0.861, -0.575],
      [0.841, -0.584],
      [0.824, -0.607],
      [0.806, -0.697],
      [0.559, -0.725],
      [0.45, -0.935],
    ],
    (x, y, z) => [
      x,
      y - 0.017 * x * x,
      z + 0.052 * x * x - 0.155 * Math.exp(-(((x - 0.33) / 0.235) ** 8)),
    ],
  )
  box(body, soft, 0.335, 0.681, -0.69, 0.742, 0.305, 0.222, 0.026)
  box(body, rubber, -0.448, 0.832, -0.579, 0.538, 0.014, 0.039, 0.004)
  box(body, steel, -0.448, 0.84, -0.558, 0.53, 0.003, 0.006, 0.001)
  box(body, vinyl, -0.445, 0.636, -0.677, 0.565, 0.308, 0.215, 0.033)
  for (const x of [-0.413, 0.394]) {
    const vent = group(body, x, 0.964, -0.85)
    vent.rotation.x = -0.13
    box(vent, rubber, 0, 0, 0, 0.423, 0.009, 0.056, 0.004)
    for (let i = -2; i <= 2; i++) box(vent, hard, 0, 0.006, i * 0.01, 0.409, 0.004, 0.004, 0)
  }
  box(activeCar.trim, rubber, -0.453, 0.717, -0.611, 0.519, 0.157, 0.108, 0.023)
  box(activeCar.trim, plastic, -0.454, 0.718, -0.598, 0.509, 0.144, 0.101, 0.019)
  box(activeCar.trim, black, -0.31, 0.752, -0.544, 0.113, 0.034, 0.013, 0.005)
  box(activeCar.trim, hard, -0.31, 0.752, -0.537, 0.103, 0.027, 0.014, 0.005)
  disc(activeCar.trim, steel, -0.31, 0.752, -0.528, 0.0085, 0.004)
  box(activeCar.trim, black, -0.31, 0.752, -0.525, 0.002, 0.011, 0.002, 0)
  for (let j = 0; j < 2; j++) {
    const path = Array.from(
      {
        length: 34,
      },
      (_, i) => [-0.691 + (0.476 * i) / 33, 0.824 - j * 0.004 + 0.002 * Math.sin(i * 0.11), -0.556],
    )
    rod(activeCar.trim, j ? rubber : seam, path, 0.0011, 34)
  }
}

function rotaryDash(kit) {
  const { vinyl, hard, soft, rubber, black, steel } = kit
  const body = activeCar.trim
  const sweep = (x, y, z) => {
    const centre = Math.exp(-(((x + 0.04) / 0.24) ** 2))
    const corner = Math.abs(x / 0.8) ** 4
    return [
      x,
      y + 0.054 * centre - 0.018 * corner,
      z + (0.046 * centre + 0.088 * corner) * Math.min(1, Math.max(0, (z + 1) * 2.5)),
    ]
  }
  mould(
    vinyl,
    [
      [0.906, -1.06],
      [0.935, -0.873],
      [0.953, -0.758],
      [0.948, -0.672],
      [0.927, -0.623],
      [0.882, -0.597],
      [0.841, -0.596],
      [0.806, -0.61],
      [0.792, -0.649],
      [0.774, -0.711],
      [0.569, -0.727],
      [0.456, -0.882],
    ],
    sweep,
  )
  mould(
    soft,
    [
      [0.79, -0.714],
      [0.794, -0.633],
      [0.782, -0.609],
      [0.736, -0.597],
      [0.627, -0.603],
      [0.559, -0.639],
      [0.52, -0.798],
    ],
    sweep,
  )
  // Passenger airbag seam and curved glove compartment.
  for (const [y, z, r] of [
    [0.805, -0.61, 0.004],
    [0.91, -0.606, 0.0016],
    [0.674, -0.598, 0.002],
  ]) {
    const path = Array.from({ length: 32 }, (_, i) => sweep(-0.702 + (0.51 * i) / 31, y, z + 0.003))
    rod(body, rubber, path, r, 32)
  }
  const latch = group(body, ...sweep(-0.338, 0.752, -0.59))
  disc(latch, black, 0, 0, 0, 0.022, 0.016).scale.x = 2.2
  box(latch, hard, 0, 0.005, 0.009, 0.068, 0.016, 0.013, 0.006)
  disc(latch, steel, 0, -0.007, 0.01, 0.006, 0.004)
  // Raised shoulder linking the curved instrument hood to the centre stack.
  skin(body, soft, 52, 26, (u, v) => {
    const x = -0.205 + 0.54 * u
    const h = 0.945 + 0.041 * Math.sin(PI * u) + 0.137 * u ** 3
    return [x, h - 0.109 * v * v, -0.519 - 0.346 * v - 0.095 * (1 - u) ** 3]
  })
  for (const side of [-1, 1]) {
    const vent = group(body, side * 0.456, 0.946, -0.847)
    vent.rotation.y = side * 0.122
    for (let j = 0; j < 3; j++)
      disc(vent, rubber, 0, 0.003 * j, 0.013 * j, 0.006, 0.003).rotateX(PI / 2).scale.x = 25 - j
  }
}

function buildFloor(kit) {
  const { leather, soft, black, hard, rubber } = kit
  box(activeCar.trim, black, 0, 0.372, -0.774, 1.579, 0.398, 0.358, 0.055)
  // Carpet, seat bolsters and rubber pedal pads.
  box(activeCar.trim, black, 0, 0.146, 0.038, 1.71, 0.196, 1.81, 0.033)
  for (let a of [-1, 1]) {
    box(activeCar.trim, soft, 0.771 * a, 0.302, 0, 0.173, 0.407, 1.686, 0.026)
    box(activeCar.trim, soft, 0.419 * a, 0.246, -0.304, 0.45, 0.023, 0.55, 0.009)
    box(activeCar.trim, leather, 0.397 * a, 0.341, 0.15, 0.462, 0.153, 0.544, 0.074)
    for (let j of [-1, 1])
      box(activeCar.trim, soft, 0.397 * a + j * 0.19, 0.39, 0.148, 0.111, 0.157, 0.533, 0.054)
  }
  for (let i = 0; i < 3; i++) {
    const pedal = group(activeCar.trim, 0.248 + i * 0.113, i === 2 ? 0.338 : 0.37, -0.456)
    pedal.rotation.x = -0.57
    const w = i === 2 ? 0.05 : 0.07
    rod(
      pedal,
      hard,
      [
        [0, 0, -0.027],
        [0.013, 0.09, -0.074],
        [0.034, 0.204, -0.051],
      ],
      0.011,
    )
    box(pedal, rubber, 0, 0, 0, w, i === 2 ? 0.132 : 0.068, 0.027, 0.009)
    for (let j = -2; j <= 2; j++)
      box(pedal, soft, w * j * 0.16, 0, 0.014, 0.004, i === 2 ? 0.114 : 0.054, 0.004, 0.001)
  }
}

export { buildFloor, skylineDash, rotaryDash }
