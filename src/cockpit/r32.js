import { makeDial } from './gauges.js'
import { box, disc, group, legend, mesh, ring, rod, skin } from './primitives.js'
import { PI, cos, sin } from '../core/math.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'

function buildR32Panel(kit, pod) {
  const { vinyl, soft, hard, rubber, black, steel, red, plastic, white } = kit
  const dial = makeDial(kit)
  let housing
  // The GT-R's instrument nacelle wraps around the dials; satellite controls
  // and their knobs follow its shoulders rather than the column.
  const arch = (a, w = 0.232, h = 0.162) => [w * sin(a), -0.041 + h * cos(a) * (1 + 0.29 * sin(a) ** 2)]
  housing = new T.Shape()
  housing.moveTo(-0.235, -0.092)
  for (let i = 0; i <= 80; i++) housing.lineTo(...arch((i / 80 - 0.5) * PI, 0.233, 0.164))
  housing.lineTo(0.235, -0.092)
  housing.closePath()
  mesh(
    pod,
    new T.ExtrudeGeometry(housing, {
      depth: 0.087,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.009,
      bevelThickness: 0.006,
    }),
    soft,
    0,
    0,
    -0.099,
  )
  mesh(pod, new T.ShapeGeometry(housing, 48), black, 0, 0, 0.001)
  skin(pod, vinyl, 106, 38, (u, v) => {
    let a = (u - 0.5) * PI * 1.12,
      [x, y] = arch(a, 0.246 + 0.005 * v, 0.131 + 0.033 * Math.sin(v * 1.87))
    return [x, y + 0.01 * sin(v * PI), -0.157 + 0.235 * v + 0.027 * sin(a) ** 2 * v]
  })
  const lip = (k) =>
    Array.from(
      {
        length: 85,
      },
      (_, i) => {
        let t = (i / 84 - 0.5) * PI * 1.13,
          [x, y] = arch(t, 0.235 + k, 0.157 + k)
        return [x, y, 0.073 + 0.026 * sin(t) ** 2]
      },
    )
  rod(pod, vinyl, lip(0.005), 0.014, 92)
  rod(pod, rubber, lip(-0.007), 0.004, 92)
  skin(pod, soft, 100, 10, (u, v) => {
    let a = (u - 0.5) * PI * 1.125,
      [x, y] = arch(a, 0.231 + 0.002 * v, 0.156 - 0.002 * v)
    return [x, y, 0.001 + v * (0.075 + 0.024 * sin(a) ** 2)]
  })
  for (let a of [-1, 1]) {
    const block = group(pod, 0.222 * a, -0.007, 0.085)
    block.rotation.z = -a * 0.45
    block.rotation.y = -a * 0.37
    box(block, soft, 0, 0, 0, 0.065, 0.158, 0.067, 0.024)
    box(block, hard, 0, 0, 0.031, 0.051, 0.131, 0.015, 0.007)
    for (let i = 0; i < 3; i++) {
      let yy = 0.044 - i * 0.029
      box(block, plastic, 0, yy, 0.041, 0.046, 0.026, 0.008, 0.003)
      box(block, steel, 0, yy - 0.009, 0.045, 0.031, 0.0014, 0.001, 0)
      legend(
        block,
        (a < 0 ? ['INT', '▰', '▤'] : ['△', '≡D', '◉'])[i],
        0,
        yy + 0.001,
        0.0455,
        0.033,
        0.011,
        '#e1e2dc',
        0.68,
      )
    }
    const knob = group(block, 0.006 * a, -0.048, 0.053)
    disc(knob, rubber, 0, 0, -0.004, 0.026, 0.035)
    disc(knob, hard, 0, 0, 0.014, 0.024, 0.021)
    ring(knob, steel, 0, 0, 0.023, 0.022, 0.0011)
    for (let i = 0; i < 26; i++) {
      let b = (i * PI) / 13
      box(knob, soft, 0.024 * cos(b), 0.024 * sin(b), 0.012, 0.003, 0.003, 0.019, 0.0008)
    }
    disc(knob, soft, 0, 0, 0.023, 0.02, 0.006)
    box(knob, white, 0, 0.017, 0.027, 0.002, 0.006, 0.001, 0)
    legend(knob, a < 0 ? 'WIPER' : 'OFF', 0, 0, 0.0265, 0.035, 0.01, '#e1e1dc', 0.59)
  }
  box(pod, plastic, 0, -0.098, 0.041, 0.484, 0.033, 0.119, 0.015)
  rod(
    pod,
    steel,
    [
      [-0.215, -0.086, 0.092],
      [0, -0.088, 0.096],
      [0.215, -0.086, 0.092],
    ],
    0.0012,
    29,
  )
  const meters = group(pod, 0.004, 0.007, 0)
  meters.scale.set(0.953, 0.953, 1)
  dial(meters, -0.074, 0.003, 0.003, 0.066, 'speed', 9, 4, 0.78 * PI, 2.22 * PI, 'km/h')
  dial(meters, 0.074, 0.003, 0.003, 0.066, 'tach', 10, 5, 0.78 * PI, 2.22 * PI, 'r/min')
  dial(meters, -0.16, 0.022, 0.003, 0.028, 'torque', 2, 5, 1.04 * PI, 1.96 * PI, 'FRONT')
  dial(meters, -0.178, -0.042, 0.003, 0.028, 'fuel', 2, 3, 1.04 * PI, 1.96 * PI, 'FUEL')
  dial(meters, 0.16, 0.022, 0.003, 0.028, 'oil', 2, 4, 1.04 * PI, 1.96 * PI, 'OIL')
  dial(meters, 0.178, -0.042, 0.003, 0.028, 'temp', 2, 3, 1.04 * PI, 1.96 * PI, 'TEMP')
  for (let a of [-1, 1]) {
    box(meters, hard, 0.114 * a, -0.068, 0.015, 0.069, 0.014, 0.005, 0.002)
    legend(
      meters,
      a === -1 ? 'ABS   4WD' : 'HICAS   ◇',
      0.114 * a,
      -0.068,
      0.018,
      0.062,
      0.01,
      '#ffb762',
      0.24,
    )
    box(meters, hard, 0.036 * a, 0.085, 0.014, 0.036, 0.014, 0.006, 0.003)
    legend(meters, a === -1 ? '◀' : '▶', 0.036 * a, 0.085, 0.018, 0.029, 0.012, '#8effb4', 0.16)
  }
  mesh(
    pod,
    new T.ShapeGeometry(housing, 40),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.047,
      depthWrite: false,
      color: 0x546c82,
    }),
    0,
    0,
    0.026,
  )
  // HVAC, radio, and centre-stack boost/oil/voltage instruments.
  function air(parent, x, y, z, w, h) {
    box(parent, soft, x, y, z, w + 0.007, h + 0.007, 0.058, 0.013)
    box(parent, hard, x, y, z + 0.018, w, h, 0.031, 0.011)
    box(parent, black, x, y, z + 0.028, w - 0.011, h - 0.012, 0.015, 0.007)
    for (let i = -2; i <= 2; i++)
      box(parent, hard, x + i * w * 0.151, y, z + 0.036, 0.002, h - 0.018, 0.006, 0)
    for (let i = -3; i <= 3; i++)
      box(
        parent,
        plastic,
        x,
        y + (i * (h - 0.025)) / 7,
        z + 0.036,
        w - 0.02,
        0.0038,
        0.009,
        0.001,
        -0.38,
      )
    box(parent, plastic, x - 0.007, y + 0.005, z + 0.043, 0.036, 0.012, 0.008, 0.003)
    for (let i = 0; i < 5; i++)
      box(parent, steel, x - 0.018 + i * 0.005, y + 0.005, z + 0.048, 0.002, 0.008, 0.002, 0)
  }
  let stack = group(activeCar.trim, -0.043, 0.83, -0.568)
  stack.rotation.set(-0.155, 0.152, 0)
  box(stack, soft, 0, -0.131, -0.059, 0.282, 0.352, 0.14, 0.025)
  box(stack, hard, 0, -0.122, 0.004, 0.247, 0.348, 0.026, 0.011)
  const vents = group(activeCar.trim, -0.058, 0.909, -0.592)
  vents.rotation.x = -0.19
  box(vents, rubber, 0, 0, 0.016, 0.243, 0.087, 0.025, 0.01)
  air(vents, -0.058, 0, 0, 0.115, 0.078)
  air(vents, 0.058, 0, 0, 0.115, 0.078)
  box(stack, steel, 0, -0.116, 0.019, 0.254, 0.311, 0.018, 0.008)
  box(stack, black, 0, -0.116, 0.024, 0.244, 0.301, 0.016, 0.006)
  for (let i = -1; i <= 1; i++)
    dial(
      stack,
      i * 0.074,
      -0.009,
      0.034,
      0.032,
      ['boost', 'oilT', 'volts'][i + 1],
      2,
      5,
      0.91 * PI,
      2.09 * PI,
      ['BOOST', 'OIL °C', 'VOLT'][i + 1],
    )
  box(stack, plastic, 0, -0.101, 0.022, 0.249, 0.093, 0.025, 0.009)
  box(stack, black, -0.076, -0.086, 0.034, 0.093, 0.032, 0.009, 0.003)
  legend(stack, ' 22.0°', -0.079, -0.086, 0.04, 0.078, 0.024, '#8effc5', 1.33)
  for (let i = 0; i < 5; i++) {
    let x = -0.007 + i * 0.031
    box(stack, i === 4 ? red : hard, x, -0.084, 0.038, 0.028, 0.024, 0.016, 0.004)
    legend(stack, ['A/C', '◀', '▶', 'AUTO', '△'][i], x, -0.084, 0.047, 0.022, 0.011)
  }
  for (let i = 0; i < 8; i++) {
    let x = -0.111 + 0.032 * i
    box(stack, hard, x, -0.123, 0.039, 0.03, 0.021, 0.014, 0.003)
    legend(
      stack,
      ['OFF', 'ECON', 'FR', 'DEF', 'MODE', 'LO', 'HI', '▲'][i],
      x,
      -0.123,
      0.048,
      0.025,
      0.009,
    )
  }
  box(stack, black, 0, -0.211, 0.022, 0.251, 0.116, 0.026, 0.005)
  box(stack, steel, 0, -0.174, 0.037, 0.199, 0.014, 0.007, 0.002)
  box(stack, black, 0, -0.174, 0.042, 0.193, 0.008, 0.004, 0.002)
  legend(stack, 'FM    81.3     TOKYO', 0, -0.209, 0.039, 0.154, 0.018, '#7ae8fd', 1.3)
  for (let i of [-1, 1]) {
    disc(stack, hard, 0.112 * i, -0.209, 0.04, 0.021, 0.019)
    ring(stack, steel, 0.112 * i, -0.209, 0.05, 0.019, 0.002)
  }
  for (let i = 0; i < 6; i++)
    box(stack, plastic, -0.077 + i * 0.031, -0.244, 0.042, 0.027, 0.015, 0.011, 0.002)
  const outboard = group(activeCar.trim, 0.614, 0.81, -0.558)
  outboard.rotation.y = -0.19
  box(outboard, vinyl, 0, 0, -0.045, 0.153, 0.144, 0.129, 0.033)
  disc(outboard, hard, 0, 0, 0.018, 0.056, 0.019)
  ring(outboard, steel, 0, 0, 0.027, 0.052, 0.003)
  disc(outboard, black, 0, 0, 0.028, 0.049, 0.004)
  for (let j = -3; j <= 3; j++) {
    const w = 2 * Math.sqrt(0.048 ** 2 - (j * 0.012) ** 2)
    box(outboard, plastic, 0, j * 0.012, 0.036, w, 0.004, 0.014, 0.001, -0.23)
  }
  box(outboard, steel, 0, 0, 0.044, 0.028, 0.007, 0.01, 0.003)
  air(activeCar.trim, -0.623, 0.915, -0.588, 0.132, 0.079)
  box(stack, rubber, 0, -0.045, 0.034, 0.239, 0.006, 0.007, 0.002)
  box(stack, rubber, 0, 0.033, 0.034, 0.239, 0.007, 0.007, 0.002)
  for (const a of [-1, 1]) {
    box(stack, soft, 0.131 * a, -0.12, 0.014, 0.013, 0.35, 0.033, 0.005)
    box(stack, steel, 0.125 * a, -0.12, 0.031, 0.002, 0.342, 0.003, 0.001)
  }
  legend(activeCar.trim, 'S K Y L I N E', -0.301, 0.868, -0.564, 0.105, 0.015, '#9b9d9f', 0.42)
}

export { buildR32Panel }
