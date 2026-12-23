import { box, disc, group, rod, skin } from './primitives.js'
import { abs } from '../core/math.js'
import { activeCar } from '../vehicles/active.js'
import { selection } from '../vehicles/selection.js'

function buildHood(kit) {
  const { soft, hard, rubber, seam, steel, body } = kit

  // Pressed bonnet with subtle shoulders, creases, seam gaps, cowl vents and washer nozzles.
  function hood(x, d) {
    const k = abs(x),
      rise = 0.024 * Math.exp(-(((k - 0.626) / 0.082) ** 2))
    if (selection.rx)
      return [
        x,
        0.926 -
          0.17 * d -
          0.09 * d * d +
          0.055 * Math.exp(-(((k - 0.635) / 0.215) ** 2)) +
          0.016 * Math.exp(-((x / 0.29) ** 2)),
        -0.961 - 1.566 * d + 0.174 * x * x,
      ]
    return [
      x,
      0.947 -
        0.108 * d -
        0.027 * d * d -
        0.035 * x * x +
        rise +
        0.013 * (1 - Math.tanh((k - 0.44 + 0.093 * d) * 82)) * 0.5,
      -0.955 - 1.719 * d + 0.066 * x * x,
    ]
  }
  // Attach the painted lids to the actual FD fender profile at the rear hinge.
  function raisedLamp(side) {
    const point = (u, v, drop = 0) => {
      const x = side * (0.567 + (u - 0.5) * 0.296)
      const z = -2.045 - 0.366 * v + 0.009 * (2 * u - 1) ** 6 * v
      const surface = hood(x, (2.045 - 0.961 + 0.174 * x * x) / 1.566)[1]
      const top = surface + 0.005 + (0.894 - surface) * v + 0.004 * Math.sin(Math.PI * u)
      return [x, top - drop, z]
    }
    const panel = (material, fn) => skin(activeCar.bonnet, material, 28, 12, fn)
    panel(body, (u, v) => point(u, v))
    for (const edge of [0, 1]) {
      panel(body, (v, t) => point(edge, v, t * 0.014))
      panel(hard, (v, t) => point(edge * 0.976 + 0.012, v, 0.012 + t * 0.23))
      panel(hard, (u, t) => point(u, edge, t * 0.23))
    }
    rod(activeCar.bonnet, rubber, Array.from({length: 17}, (_, i) => point(i / 16, 0)), 0.003, 20)
  }
  skin(activeCar.bonnet, body, 108, 32, (u, v) => hood((u - 0.5) * (1.742 - 0.047 * v), v))
  if (selection.rx) {
    for (let a of [-1, 1])
      skin(activeCar.bonnet, body, 32, 12, (u, v) => {
        const p = hood(a * (0.871 - 0.0235 * u), u)
        return [p[0] - 0.028 * a * v, p[1] - 0.175 * v, p[2]]
      })
    skin(activeCar.bonnet, rubber, 48, 5, (u, v) => {
      const p = hood((u - 0.5) * 1.742, 0)
      return [p[0], p[1] - 0.13 * v, p[2] + 0.025 * v]
    })
  }
  for (let a of [-1, 1]) {
    let edge = Array.from(
      {
        length: 25,
      },
      (_, i) => hood(a * ((selection.rx ? 0.534 : 0.713) - (0.033 * i) / 24), (i / 24) * (selection.rx ? 0.719 : 1)),
    )
    rod(activeCar.bonnet, rubber, edge, 0.003, 26)
    if (selection.rx) raisedLamp(a)
    box(activeCar.bonnet, hard, a * 0.349, 0.941, -1.318, 0.038, 0.014, 0.025, 0.006)
  }
  box(activeCar.bonnet, rubber, 0, 0.922, -0.972, 1.68, 0.037, 0.103, 0.015)
  for (let i = 0; i < 45; i++)
    box(activeCar.bonnet, hard, (i - 22) * 0.032, 0.941, -0.966, 0.018, 0.005, 0.053, 0)
  for (let i = 0; i < 2; i++) {
    const w = group(activeCar.bonnet, 0.627 - i * 0.708, 0.951, -0.977)
    rod(
      w,
      soft,
      [
        [0, 0, 0],
        [-0.064, 0.002, -0.006],
        [-0.278, 0.002, -0.009],
        [-0.403, 0.008, -0.013],
      ],
      0.006,
      9,
    )
    rod(
      w,
      rubber,
      [
        [-0.067, 0.005, -0.016],
        [-0.414, 0.011, -0.014],
        [-0.691, 0.004, -0.009],
      ],
      0.009,
      15,
    )
    rod(
      w,
      steel,
      [
        [-0.194, 0.009, -0.016],
        [-0.414, 0.016, -0.014],
        [-0.563, 0.008, -0.011],
      ],
      0.0035,
      10,
    )
    disc(w, hard, 0, 0, 0, 0.017, 0.024)
    activeCar.wipers.push(w)
  }
}

export { buildHood }
