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
          0.076 * Math.exp(-(((k - 0.66) / 0.159) ** 2)) +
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
      (_, i) => hood(a * ((selection.rx ? 0.534 : 0.713) - (0.033 * i) / 24), i / 24),
    )
    rod(activeCar.bonnet, rubber, edge, 0.003, 26)
    if (selection.rx) {
      box(activeCar.bonnet, hard, a * 0.57, 0.791, -2.226, 0.292, 0.191, 0.326, 0.047, 0.31)
      box(activeCar.bonnet, body, a * 0.57, 0.884, -2.255, 0.299, 0.034, 0.362, 0.016, 0.31)
      box(activeCar.bonnet, rubber, a * 0.57, 0.922, -2.417, 0.28, 0.014, 0.018, 0.006, 0.31)
    }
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
