import { box, disc, group, rod, skin } from './primitives.js'
import { PI } from '../core/math.js'
import { activeCar } from '../vehicles/active.js'

function buildDashboard(kit) {
  const { vinyl, leather, soft, hard, rubber, black, seam, steel, plastic } = kit

  // Dashboard cross sections, instrument hood and fascia.
  let dashTop = (x, t) => 0.974 - 0.05 * t - 0.042 * x * x + 0.014 * Math.sin(PI * t)
  skin(activeCar.trim, vinyl, 60, 30, (u, t) => {
    let x = (u - 0.5) * 1.62
    return [x, dashTop(x, t), -0.723 - 0.322 * t + 0.049 * x * x]
  })
  box(activeCar.trim, vinyl, 0, 0.762, -0.824, 1.56, 0.363, 0.253, 0.055)
  box(activeCar.trim, soft, 0.334, 0.682, -0.665, 0.558, 0.256, 0.17, 0.039)
  box(activeCar.trim, vinyl, 0.658, 0.837, -0.668, 0.219, 0.292, 0.197, 0.042)
  box(activeCar.trim, soft, 0, 0.485, -0.765, 1.589, 0.378, 0.405, 0.071)
  box(activeCar.trim, black, 0, 0.256, -0.738, 1.655, 0.417, 0.33, 0.06)
  box(activeCar.trim, vinyl, -0.299, 0.879, -0.68, 0.856, 0.212, 0.21, 0.044)
  box(activeCar.trim, vinyl, -0.455, 0.829, -0.661, 0.532, 0.127, 0.208, 0.032)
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
  for (let a of [-1, 1]) {
    const vent = group(activeCar.trim, 0.441 * a, 0.963, -0.846)
    vent.rotation.x = 0.174
    box(vent, hard, 0, -0.021, 0, 0.42, 0.009, 0.069, 0.004)
    for (let i = 0; i < 5; i++) box(vent, black, 0, -0.016, -0.023 + 0.011 * i, 0.397, 0.002, 0.006, 0)
  }
}

export { buildDashboard }
