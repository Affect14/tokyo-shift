import { makeDial } from './gauges.js'
import { finish3 } from './materials.js'
import { box, decal, disc, group, legend, ring, skin } from './primitives.js'
import { line } from '../core/canvas.js'
import { PI, cos, mix, sin, sqrt } from '../core/math.js'
import { activeCar } from '../vehicles/active.js'

function buildRx7Panel(kit, pod) {
  const { soft, hard, black, steel, red, plastic } = kit
  const dial = makeDial(kit)
  // Continuous moulding above the instrument binnacle, recessed gauges.
  const arch = (t) => 0.149 - 0.074 * t * t - 0.121 * t ** 6
  skin(pod, soft, 88, 24, (u, v) => {
    let t = u * 2 - 1
    return [0.264 * t, arch(t) + 0.008 - 0.081 * v * v, 0.086 - 0.39 * v - 0.043 * t * t]
  })
  skin(pod, hard, 88, 8, (u, v) => {
    let t = u * 2 - 1
    return [
      0.265 * t,
      arch(t) - 0.012 + 0.019 * cos(PI * v),
      0.082 + 0.014 * sin(PI * v) - 0.043 * t * t,
    ]
  })
  skin(pod, plastic, 88, 16, (u, v) => {
    let t = u * 2 - 1
    return [0.261 * t, mix(-0.178, arch(t), v), -0.018 + 0.032 * t * t]
  })
  skin(pod, black, 88, 4, (u, v) => {
    let t = u * 2 - 1
    return [0.265 * t, arch(t) - 0.03 + 0.032 * v, 0.083 - 0.043 * t * t - 0.126 * v]
  })
  box(pod, black, 0, -0.116, -0.018, 0.492, 0.129, 0.072, 0.032)
  const m = group(pod, -0.003, 0.007, 0.015)
  dial(m, 0, 0.013, 0, 0.069, 'tach', 9, 5, 0.5 * PI, 2 * PI, '×1000 r/min')
  dial(m, 0.125, 0.002, 0.003, 0.05, 'speed', 9, 4, 0.79 * PI, 2.18 * PI, 'km/h')
  dial(m, -0.117, 0.03, 0.004, 0.032, 'boost', 2, 5, 0.772 * PI, 1.42 * PI, 'BOOST')
  dial(m, -0.11, -0.043, 0.005, 0.032, 'temp', 2, 3, 0.78 * PI, 1.44 * PI, 'TEMP')
  dial(m, -0.181, -0.012, 0.013, 0.031, 'fuel', 2, 3, 0.78 * PI, 1.4 * PI, 'FUEL')
  for (let a of [-1, 1])
    legend(m, a < 0 ? '◀' : '▶', a * 0.081, 0.064, 0.008, 0.017, 0.01, '#8effb4', 0.16)
  const console3 = group(activeCar.trim, -0.043, 0.822, -0.537)
  console3.rotation.set(-0.245, 0.302, 0)
  const fascia = finish3(0x393a3c, 0.45, 0.172, 0.81)
  box(console3, soft, 0, -0.076, -0.084, 0.326, 0.468, 0.179, 0.062)
  box(console3, fascia, 0.004, -0.114, -0.013, 0.296, 0.356, 0.084, 0.041)
  // Swept console trim continues from the instrument hood down to the tunnel.
  for (const a of [-1, 1]) {
    skin(console3, hard, 22, 38, (u, v) => {
      const t = PI * (u - 0.5)
      const w = 0.144 + 0.013 * Math.sin(v * PI) - 0.02 * v ** 4
      return [
        a * (w + 0.013 * Math.sin(t)),
        0.115 - 0.428 * v,
        0.014 + 0.021 * Math.cos(t) + 0.029 * v * v,
      ]
    })
  }
  box(console3, fascia, 0, 0.042, -0.014, 0.293, 0.171, 0.074, 0.036)
  // Oval duct with sliding adjusters, divider and horizontal vanes.
  function duct(parent, x, y, z, w, h, ang) {
    const vent = group(parent, x, y, z)
    vent.rotation.z = ang
    for (let i = 0; i < 3; i++) {
      let d = disc(vent, [soft, steel, black][i], 0, 0, i * 0.006, h * 0.5, 0.014)
      d.scale.set((w / h) * (1 - i * 0.061), 1 - i * 0.104, 1)
    }
    for (let i = -2; i <= 2; i++)
      box(
        vent,
        hard,
        0,
        i * h * 0.126,
        0.02,
        w * 0.852 * sqrt(1 - (i * 0.306) ** 2),
        0.004,
        0.012,
        0.001,
        -0.15,
      )
    box(vent, steel, 0, 0, 0.022, 0.012, h * 0.876, 0.018, 0.006)
    for (let a of [-1, 1]) box(vent, steel, a * 0.21 * w, 0, 0.029, 0.031, 0.007, 0.01, 0.003)
  }
  duct(console3, 0, 0.107, 0.023, 0.283, 0.086, 0.098)
  duct(activeCar.trim, -0.614, 0.885, -0.538, 0.139, 0.071, -0.1)
  const side = group(activeCar.trim, 0.611, 0.869, -0.507)
  side.rotation.y = -0.34
  disc(side, plastic, 0, 0, -0.038, 0.068, 0.085).scale.y = 1.36
  disc(side, black, 0, 0, 0.012, 0.058, 0.012).scale.y = 1.32
  for (let i = -5; i <= 5; i++)
    box(side, hard, 0, i * 0.014, 0.02, 0.109 * sqrt(1 - (i / 6) ** 2), 0.004, 0.012, 0.001)
  box(side, steel, 0, 0, 0.028, 0.04, 0.008, 0.007, 0.003)
  for (let a of [-1, 1]) {
    let x = 0.069 * a,
      y = 0.006 + 0.008 * a
    disc(console3, black, x, y, 0.033, 0.041, 0.011)
    decal(console3, x, y, 0.04, 0.081, 0.081, 256, 256, (c) => {
      for (let j = 0; j <= 18; j++) {
        let k = PI * (0.755 + (1.49 * j) / 18)
        line(
          c,
          128 + cos(k) * 97,
          128 + sin(k) * 97,
          128 + cos(k) * 118,
          128 + sin(k) * 118,
          a < 0 ? (j > 8 ? '#fb4537' : '#2783ff') : '#88dfac',
          j % 3 ? 3 : 7,
        )
      }
    })
    disc(console3, hard, x, y, 0.043, 0.027, 0.024)
    ring(console3, steel, x, y, 0.054, 0.025, 0.0017)
    box(console3, steel, x, y, 0.059, 0.011, 0.048, 0.014, 0.006).rotation.z = a * 0.426
    box(console3, steel, x, y, 0.059, 0.002, 0.045, 0.018, 0.001).rotation.z = a * 0.426
    disc(console3, hard, a * 0.021, 0.03, 0.035, 0.012, 0.013)
  }
  legend(console3, 'A/C', -0.021, 0.03, 0.042, 0.019, 0.01, '#b3ffb5')
  disc(console3, hard, 0, -0.017, 0.041, 0.019, 0.021)
  box(console3, steel, 0, -0.017, 0.052, 0.034, 0.011, 0.012, 0.004).rotation.z = 0.64
  disc(console3, red, -0.119, -0.022, 0.034, 0.013, 0.009)
  legend(console3, '△', -0.119, -0.022, 0.041, 0.012, 0.014, '#ffb991')
  box(console3, black, 0, -0.137, 0.034, 0.249, 0.157, 0.028, 0.008)
  for (let j = 0; j < 2; j++) {
    const y = -0.099 - 0.076 * j
    box(console3, hard, 0, y, 0.048, 0.24, 0.069, 0.014, 0.005)
    box(console3, black, 0, y + 0.016, 0.056, 0.17, 0.011, 0.003, 0.001)
    for (let a of [-1, 1]) disc(console3, steel, 0.101 * a, y + 0.012, 0.06, 0.012, 0.011)
    if (!j) legend(console3, 'FM  81.3     •     STEREO', 0, y - 0.012, 0.058, 0.127, 0.013, '#86dd97')
    else
      for (let j = 0; j < 7; j++)
        box(console3, plastic, (j - 3) * 0.031, y - 0.012, 0.061, 0.027, 0.014, 0.009, 0.002)
  }
}

export { buildRx7Panel }
