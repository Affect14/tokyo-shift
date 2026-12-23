import { box, decal, disc, group, rod, skin } from './primitives.js'
import { label, line } from '../core/canvas.js'
import { PI, abs, cos, sin } from '../core/math.js'
import { selection } from '../vehicles/selection.js'
import { activeCar } from '../vehicles/active.js'

function buildShifter(kit) {
  const { leather, soft, hard, rubber, seam, steel, plastic } = kit

  // Centre tunnel, stitched leather shift boot and five-speed knob.
  if (selection.rx) {
    // Tall, rounded transmission spine with a flared radio surround.
    skin(activeCar.trim, soft, 48, 36, (u, v) => {
      const t = (u - 0.5) * PI
      const w = 0.158 + 0.029 * (1 - v) ** 3
      const crown = Math.pow(Math.max(0, cos(t)), 0.53)
      return [-0.015 + w * sin(t), 0.265 + (0.236 + 0.11 * (1 - v) ** 6) * crown, -0.584 + v * 1.04]
    })
    disc(activeCar.trim, hard, -0.026, 0.509, -0.288, 0.115, 0.025).rotation.x = -PI / 2
    disc(activeCar.trim, rubber, -0.026, 0.524, -0.288, 0.107, 0.008).rotation.x = -PI / 2
  } else {
    box(activeCar.trim, soft, -0.011, 0.353, -0.084, 0.319, 0.161, 0.873, 0.049)
    box(activeCar.trim, plastic, -0.014, 0.448, -0.499, 0.303, 0.167, 0.206, 0.03, -0.546)
    box(activeCar.trim, hard, -0.023, 0.516, -0.447, 0.239, 0.023, 0.077, 0.009, -0.61)
    box(activeCar.trim, rubber, -0.023, 0.526, -0.433, 0.198, 0.013, 0.046, 0.006, -0.61)
    box(activeCar.trim, steel, -0.023, 0.539, -0.438, 0.101, 0.006, 0.008, 0.003, -0.61)
    box(activeCar.trim, rubber, -0.02, 0.443, -0.29, 0.218, 0.019, 0.24, 0.009)
    box(activeCar.trim, hard, -0.02, 0.451, -0.29, 0.201, 0.015, 0.227, 0.006)
  }
  const shift = group(activeCar.trim, -0.025, selection.rx ? 0.528 : 0.456, -0.29)
  if (selection.rx) shift.scale.y = 0.82
  const boot = (a, v) => {
    const w = 0.018 + 0.073 * (1 - v) ** 1.39 + 0.005 * sin(v * PI * 7 + sin(5 * a))
    const h = (x) => Math.sign(x) * abs(x) ** (0.49 + 0.51 * v)
    return [
      w * h(cos(a)),
      v * 0.111 + 0.007 * sin(a * 4 + v * 3) * sin(v * PI),
      w * h(sin(a)) * 1.12 + 0.021 * v,
    ]
  }
  skin(shift, leather, 76, 41, (u, v) => boot(u * 2 * PI, v))
  for (let a of [0.75, 2.4, 3.9, 5.55])
    rod(
      shift,
      seam,
      Array.from(
        {
          length: 22,
        },
        (_, i) => boot(a, i / 21),
      ),
      0.0009,
      21,
    )
  disc(shift, steel, 0, 0.117, 0.021, 0.017, 0.024).rotation.x = PI / 2
  const grip = group(shift, 0, 0.155, 0.026)
  grip.rotation.x = -0.36
  skin(grip, leather, 64, 32, (u, v) => {
    let a = PI * 2 * u,
      r = 0.019 + 0.014 * Math.sin(v * 2.7)
    return [r * cos(a), -0.032 + 0.064 * v, 0.9 * r * sin(a)]
  })
  disc(grip, hard, 0, 0.032, 0, 0.025, 0.004).rotation.x = -PI / 2
  decal(
    grip,
    0,
    0.0345,
    0,
    0.037,
    0.036,
    170,
    170,
    (c) => {
      for (let i = 0; i < 3; i++) {
        let x = 30 + i * 55
        line(c, x, 53, x, 115, '#dad9d7', 4)
        for (let j = 0; j < 2; j++)
          label(c, ['135', '24R'][j][i], x, 29 + j * 109, 'bold 38px Arial', '#dad9d7')
      }
      line(c, 30, 84, 140, 84, '#dad9d7', 4)
    },
    0.5,
  ).rotation.x = -PI / 2
  rod(
    activeCar.trim,
    leather,
    [
      [0.117, 0.429, 0.026],
      [0.113, 0.49, -0.008],
      [0.102, 0.536, -0.153],
      [0.098, 0.55, -0.218],
    ],
    0.018,
    20,
  )
  rod(
    activeCar.trim,
    steel,
    [
      [0.098, 0.55, -0.218],
      [0.098, 0.551, -0.223],
      [0.097, 0.552, -0.23],
    ],
    0.009,
    6,
  )
}

export { buildShifter }
