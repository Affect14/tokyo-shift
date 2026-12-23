import { box, group, legend, mesh, rod, skin } from './primitives.js'
import { rearMap } from './rig.js'
import { floor, mix } from '../core/math.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { selection } from '../vehicles/selection.js'

function buildTrim(kit) {
  const { vinyl, leather, soft, hard, rubber, black, seam, steel, body, plastic } = kit

  // Roof, pillar trims, seals, door caps, window switches and mirror shells.
  box(activeCar.trim, soft, 0, 1.458, 0.19, 1.68, 0.083, 1.223, 0.04)
  box(activeCar.trim, vinyl, 0, 1.41, -0.347, 1.525, 0.064, 0.148, 0.029)
  box(activeCar.trim, rubber, 0, 1.385, -0.405, 1.431, 0.026, 0.046, 0.009)
  for (let a of [-1, 1]) {
    const rail = selection.rx
      ? [
          [a * 0.763, 0.789, -0.77],
          [a * 0.743, 0.955, -0.805],
          [a * 0.663, 1.183, -0.582],
          [a * 0.612, 1.366, -0.353],
          [a * 0.659, 1.397, 0.305],
        ]
      : [
          [a * 0.776, 0.792, -0.708],
          [a * 0.756, 0.973, -0.765],
          [a * 0.712, 1.185, -0.578],
          [a * 0.657, 1.383, -0.353],
          [a * 0.689, 1.395, 0.305],
        ]
    rod(activeCar.trim, soft, rail, 0.034, 42)
    rod(
      activeCar.trim,
      rubber,
      rail.map(([x, y, z]) => [x - 0.034 * a, y, z - 0.007]),
      0.0073,
      42,
    )
    rod(
      activeCar.trim,
      hard,
      rail.map(([x, y, z]) => [x + 0.032 * a, y, z + 0.004]),
      0.0095,
      42,
    )
    rod(
      activeCar.trim,
      vinyl,
      rail.map(([x, y, z]) => [x - 0.015 * a, y - 0.02, z + 0.014]),
      0.021,
      44,
    )
    // Door header, raised sill, weatherstripping, triangular mirror mounting panel.
    rod(
      activeCar.trim,
      rubber,
      rail.map(([x, y, z]) => [x + 0.038 * a, y, z + 0.01]),
      0.012,
      42,
    )
    box(activeCar.trim, soft, 0.771 * a, 0.603, 0, 0.145, 0.635, 1.61, 0.043)
    if (selection.rx) {
      // FD: the door roll rises towards the side vent and curls into the pull.
      skin(activeCar.trim, leather, 32, 54, (u, v) => {
        const t = Math.PI * u
        const rise = 0.02 * (1 - v) ** 5
        return [a * (0.756 - 0.081 * Math.sin(t)), 0.849 + rise + 0.092 * Math.cos(t), -0.704 + 1.4 * v]
      })
      for (const [m, y, r] of [
        [rubber, 0.939, 0.008],
        [hard, 0.791, 0.005],
      ]) {
        rod(
          activeCar.trim,
          m,
          [
            [a * 0.745, y + 0.02, -0.647],
            [a * 0.748, y + 0.012, -0.393],
            [a * 0.745, y, -0.146],
            [a * 0.747, y, 0.406],
          ],
          r,
          32,
        )
      }
    } else {
      box(activeCar.trim, leather, 0.751 * a, 0.875, -0.018, 0.116, 0.148, 1.51, 0.028)
      rod(
        activeCar.trim,
        rubber,
        [
          [0.775 * a, 0.966, -0.737],
          [0.783 * a, 0.956, -0.338],
          [0.784 * a, 0.944, 0.422],
        ],
        0.011,
        18,
      )
      rod(
        activeCar.trim,
        steel,
        [
          [0.767 * a, 0.955, -0.742],
          [0.775 * a, 0.949, -0.384],
          [0.775 * a, 0.938, 0.413],
        ],
        0.0033,
        18,
      )
      rod(
        activeCar.trim,
        seam,
        [
          [0.694 * a, 0.839, -0.703],
          [0.692 * a, 0.831, -0.245],
          [0.691 * a, 0.815, 0.24],
        ],
        0.0015,
        14,
      )
    }
    skin(activeCar.trim, hard, 8, 12, (u, v) => [
      a * (0.762 + 0.013 * u - 0.022 * v),
      0.938 + 0.147 * v,
      -0.753 + 0.122 * u * (1 - v) + v * 0.057,
    ])
    rod(
      activeCar.trim,
      soft,
      [
        [0.775 * a, 0.938, -0.631],
        [0.757 * a, 1.013, -0.664],
        [0.74 * a, 1.085, -0.696],
      ],
      0.007,
      18,
    )
    if (selection.rx) {
      const pull = group(activeCar.trim, 0.681 * a, 0.756, -0.305)
      pull.rotation.y = (-a * Math.PI) / 2
      pull.rotation.z = -a * 0.21
      box(pull, black, 0, 0, 0, 0.194, 0.076, 0.039, 0.019)
      box(pull, steel, 0, 0.009, 0.021, 0.119, 0.014, 0.017, 0.007)
      rod(
        activeCar.trim,
        soft,
        [
          [a * 0.71, 0.842, -0.54],
          [a * 0.677, 0.727, -0.416],
          [a * 0.638, 0.677, -0.256],
          [a * 0.63, 0.653, -0.126],
          [a * 0.676, 0.628, 0.29],
        ],
        0.041,
        32,
      )
      for (const z of [-0.237, -0.18])
        box(activeCar.trim, hard, a * 0.628, 0.711, z, 0.04, 0.021, 0.048, 0.007, 0.17)
    } else {
      box(activeCar.trim, vinyl, 0.712 * a, 0.768, -0.013, 0.051, 0.098, 1.18, 0.018)
      box(activeCar.trim, rubber, 0.683 * a, 0.765, -0.259, 0.034, 0.077, 0.198, 0.016)
      box(activeCar.trim, black, 0.662 * a, 0.764, -0.259, 0.018, 0.056, 0.165, 0.009)
      rod(
        activeCar.trim,
        steel,
        [
          [0.657 * a, 0.755, -0.331],
          [0.642 * a, 0.774, -0.316],
          [0.637 * a, 0.774, -0.22],
          [0.641 * a, 0.755, -0.204],
        ],
        0.009,
        12,
      )
      box(activeCar.trim, leather, 0.659 * a, 0.675, -0.069, 0.14, 0.071, 0.665, 0.021)
      for (let i = 0; i < 4; i++)
        box(
          activeCar.trim,
          hard,
          a * (0.625 + (i % 2) * 0.036),
          0.714,
          -0.324 + floor(i / 2) * 0.057,
          0.029,
          0.017,
          0.045,
          0.004,
        )
    }
    box(activeCar.trim, leather, a * 0.338, 1.424, -0.331, 0.49, 0.038, 0.161, 0.018)
  }
  activeCar.trim.add(activeCar.mirrorRig)
  function glass3(parent, w, h, s0, s1) {
    let sh = new T.Shape(),
      x = w / 2,
      y = h / 2,
      t = 0.009
    sh.moveTo(-x + t, -y)
    sh.lineTo(x - t, -y)
    sh.quadraticCurveTo(x, -y, x, -y + t)
    sh.lineTo(x, y - t)
    sh.quadraticCurveTo(x, y, x - t, y)
    sh.lineTo(-x + t, y)
    sh.quadraticCurveTo(-x, y, -x, y - t)
    sh.lineTo(-x, -y + t)
    sh.quadraticCurveTo(-x, -y, -x + t, -y)
    let geom = new T.ShapeGeometry(sh),
      uv = geom.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 1 - mix(s0, s1, uv.getX(i) / w + 0.5), uv.getY(i) / h + 0.5)
    let m = new T.MeshBasicMaterial({
      map: rearMap.texture,
      color: 0xbbc5d5,
    })
    activeCar.glassFaces.push(mesh(parent, geom, m, 0, 0, 0.005))
  }
  let mirror = group(activeCar.mirrorRig, 0.054, selection.rx ? 1.299 : 1.324, -0.611)
  if (selection.rx) mirror.scale.set(0.94, 1.08, 1)
  mirror.rotation.set(-0.102, 0.21, 0.01)
  box(mirror, hard, 0, 0, -0.017, 0.249, 0.071, 0.037, 0.014)
  box(mirror, rubber, 0, 0, -0.004, 0.241, 0.063, 0.016, 0.007)
  box(mirror, plastic, 0, -0.038, -0.009, 0.025, 0.01, 0.017, 0.003)
  glass3(mirror, 0.232, 0.053, 0.17, 0.83)
  rod(
    activeCar.mirrorRig,
    soft,
    [
      [0.054, selection.rx ? 1.316 : 1.341, -0.652],
      [0.061, 1.402, -0.589],
      [0.115, 1.42, -0.33],
    ],
    0.009,
    10,
  )
  for (let a of [-1, 1]) {
    let node = group(activeCar.mirrorRig, a * 0.913, 1.038, -0.695)
    node.rotation.y = -a * (a === 1 ? 0.39 : 0.67)
    box(node, body, 0, 0, -0.035, 0.184, 0.111, 0.078, 0.034)
    box(node, rubber, 0, 0, -0.01, 0.174, 0.097, 0.025, 0.011)
    glass3(node, 0.159, 0.082, a === 1 ? 0.68 : 0, a === 1 ? 1 : 0.32)
    if (a === 1)
      activeCar.blind3 = legend(node, '▲', -0.063, -0.024, 0.007, 0.029, 0.019, '#ffb416', 1.8)
    rod(
      activeCar.mirrorRig,
      hard,
      [
        [a * 0.756, 0.965, -0.679],
        [a * 0.806, 0.973, -0.716],
        [a * 0.864, 1.011, -0.768],
      ],
      0.015,
      12,
    )
  }
}

export { buildTrim }
