import { finish3 } from './materials.js'
import { box, disc, group, mesh, ring } from './primitives.js'
import { canvas, circle, label, line, rect, tex } from '../core/canvas.js'
import { cos, sin } from '../core/math.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { selection } from '../vehicles/selection.js'

function makeDial(kit) {
  const { soft, hard, black, steel, plastic, redHot, lamp } = kit

  const crystal = finish3(0x0c1220, 0.94, 0.78, 0, 0, 0.095)
  // Each dial has a recessed printed scale, independent pointer, cap and stepped bezel.
  function dial(parent, x, y, z, r, style, total, minor, start, end, caption) {
    const d = group(parent, x, y, z),
      big = r > 0.06
    disc(d, hard, 0, 0, -0.005, r * 1.105, 0.018)
    disc(d, black, 0, 0, 0.003, r * 1.025, 0.009)
    ring(d, steel, 0, 0, 0.008, r * 1.029, r * 0.022)
    ring(d, plastic, 0, 0, 0.009, r * 0.995, r * 0.036)
    const face = canvas(512, 512),
      c = face.getContext('2d')
    let bg = c.createRadialGradient(256, 210, 0, 256, 256, 266)
    bg.addColorStop(0, '#1d2027')
    bg.addColorStop(0.82, '#10151c')
    bg.addColorStop(1, '#04050b')
    circle(c, 256, 256, 256, bg)
    c.shadowBlur = 3
    c.shadowColor = selection.rx ? '#529b52' : '#98e6ff'
    for (let i = 0; i <= total * minor; i++) {
      let f = i / (total * minor),
        a = start + (end - start) * f,
        X = cos(a),
        Y = sin(a),
        major = i % minor === 0
      let color =
        (style === 'tach' && f >= 0.79) || (style === 'temp' && f > 0.9) || (style === 'fuel' && f < 0.1)
          ? '#ff3e27'
          : selection.rx
            ? '#90e286'
            : '#e0f6ff'
      let t = major ? 199 : 220
      line(c, 256 + 239 * X, 256 + 239 * Y, 256 + t * X, 256 + t * Y, color, major ? 6 : 3)
      if (major) {
        let k = i / minor,
          val =
            style === 'speed'
              ? k * 20
              : style === 'torque'
                ? k * 25
                : style === 'oilT'
                  ? [70, 110, 150][k]
                  : style === 'tach'
                    ? k
                    : style === 'fuel'
                      ? ['E', '', 'F'][k]
                      : style === 'temp'
                        ? ['C', '', 'H'][k]
                        : style === 'boost'
                          ? ['−1', '0', '1'][k]
                          : style === 'oil'
                            ? ['0', '4', '8'][k]
                            : ['8', '12', '16'][k]
        label(
          c,
          '' + val,
          256 + 164 * X,
          256 + 164 * Y,
          (selection.rx ? 'italic bold ' : 'bold ') + (big ? 38 : 49) + 'px Arial',
          color,
        )
      }
    }
    c.shadowBlur = 0
    label(
      c,
      caption,
      256,
      big ? 194 : 334,
      'bold ' + (big ? 23 : 36) + 'px Arial',
      selection.rx ? '#98eb91' : '#c1d9e3',
    )
    if (style === 'speed' && selection.rx) {
      rect(c, 158, 307, 196, 45, 3, '#39130a')
      label(c, '  62814  ', 256, 330, 'bold 33px monospace', '#ff8748')
    } else if (style === 'speed') {
      rect(c, 159, 309, 194, 41, 4, '#020305')
      for (let j = 0; j < 6; j++) {
        rect(c, 163 + j * 31, 312, 29, 34, 2, '#191b20')
        label(c, '032684'[j], 178 + j * 31, 330, 'bold 28px monospace', '#e2e8de')
      }
    }
    if (style === 'tach') {
      if (!selection.rx) label(c, 'NISSAN', 256, 328, 'bold 21px Arial', '#9ca4a9')
      if (!selection.rx) label(c, '× 1000', 256, 356, 'bold 14px Arial', '#808994')
      circle(
        c,
        256,
        256,
        selection.rx ? 231 : 246,
        '',
        '#ff260d',
        selection.rx ? 20 : 9,
        start + (selection.rx ? 0.874 : 0.8) * (end - start),
        end,
      )
    }
    let m = new T.MeshBasicMaterial({
      map: tex(face),
      color: new T.Color().setScalar(1.09),
    })
    mesh(d, new T.CircleGeometry(r * 0.973, 80), m, 0, 0, 0.0082)
    const arrow = group(d, 0, 0, 0.01)
    box(arrow, redHot, r * 0.32, 0, 0, r * 1.09, r * 0.036, 0.0016, 0.0006)
    box(arrow, lamp, r * 0.46, 0.0005, 0.001, r * 0.71, 0.0005, 0.0006, 0)
    disc(d, hard, 0, 0, 0.012, r * 0.113, 0.004)
    disc(d, soft, 0, 0, 0.014, r * 0.086, 0.003)
    const lens = new T.CircleGeometry(r, 48)
    const points = lens.attributes.position
    points.setZ(0, 0.004)
    lens.computeVertexNormals()
    mesh(d, lens, crystal, 0, 0, 0.016)
    activeCar.needles.push({
      arrow,
      style,
      start,
      end,
    })
  }
  return dial
}

export { makeDial }
