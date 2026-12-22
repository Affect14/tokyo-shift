import { canvas, label, rect, tex } from '../../core/canvas.js'
import { PI, abs, cos, max, sin } from '../../core/math.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { probeTarget } from '../lighting.js'

function fdDetails(group, piece, rubber, bits, blackBits) {
  const lit = (color) =>
    new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
    })
  const nickel = lit(0x8992a2),
    bright = lit(0xfff9dd),
    light = lit(0xefffff)
  const add = (g, m, x, y, z) => {
    let o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    group.add(o)
    return o
  }
  function mark(x, y, z, w, h, write, front = false) {
    const c = canvas(512, 192)
    write(c.getContext('2d'))
    const o = add(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: tex(c),
        transparent: true,
        alphaTest: 0.1,
      }),
      x,
      y,
      z,
    )
    if (front) o.rotation.y = PI
    return o
  }
  function logo(c) {
    c.strokeStyle = '#cdd5df'
    c.lineWidth = 14
    c.beginPath()
    c.ellipse(256, 96, 123, 76, 0, 0, PI * 2)
    c.stroke()
    c.beginPath()
    c.moveTo(143, 60)
    c.quadraticCurveTo(222, 69, 256, 134)
    c.quadraticCurveTo(290, 69, 369, 60)
    c.stroke()
  }
  // Sculpted parts share the body material but have their own smooth sections.
  function loft(N, M, fn, dark = false) {
    const pts = [],
      idx = [],
      uv = []
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        let k = j * (N + 1) + i
        pts.push(...fn(i / N, j / M))
        uv.push(i / N, j / M)
        if (j && i) idx.push(k - N - 2, k - N - 1, k, k - N - 2, k, k - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('surf', new T.Float32BufferAttribute(new Float32Array(pts.length), 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const normals = g.attributes.normal
    for (let j = 0; j <= M; j++) {
      let i = j * (N + 1),
        n = new T.Vector3()
          .fromBufferAttribute(normals, i)
          .add(new T.Vector3().fromBufferAttribute(normals, i + N))
          .normalize()
      normals.setXYZ(i, n.x, n.y, n.z)
      normals.setXYZ(i + N, n.x, n.y, n.z)
    }
    ;(dark ? blackBits : bits).push(g.toNonIndexed())
  }
  const pow = (x, q) => Math.sign(x) * abs(x) ** q
  const section = (array, a) => {
    const path = new T.CatmullRomCurve3(array.map(([x, y, z]) => new T.Vector3(a * x, y, z)))
    const scale = new T.CatmullRomCurve3(array.map(([, , , x, y], i) => new T.Vector3(x, y, i)))
    loft(32, 34, (u, v) => {
      const p = path.getPoint(v),
        r = scale.getPoint(v)
      return [p.x + a * r.x * pow(cos(2 * PI * u), 0.69), p.y, p.z + r.y * pow(sin(2 * PI * u), 0.74)]
    })
  }
  // The broad airfoil and its dark trailing edge.
  loft(
    32,
    48,
    (u, v) => {
      let t = 2 * v - 1,
        theta = 2 * PI * u
      return [
        t * 0.694,
        1.005 + 0.012 * t * t + 0.017 * sin(theta) + 0.009 * cos(theta),
        2.007 + 0.092 * cos(theta) - 0.03 * t * t,
      ]
    },
    true,
  )
  loft(20, 40, (u, v) => {
    let t = 2 * v - 1,
      b = 2 * PI * u
    return [0.687 * t, 1.018 + 0.012 * t * t + 0.007 * sin(b), 2.084 + 0.019 * cos(b) - 0.03 * t * t]
  })
  const pipeMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      env: {
        value: probeTarget.texture,
      },
    },
    vertexShader: `varying vec3 n,p;void main(){n=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform samplerCube env;varying vec3 n,p;
 void main(){vec3 v=normalize(cameraPosition-p),N=normalize(n),r=reflect(-v,N);float l=pow(abs(N.y),5.);vec3 c=vec3(.012,.014,.021)+vec3(.14,.16,.19)*l+textureCube(env,r,1.).rgb*.57;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  for (let a of [-1, 1]) {
    section(
      [
        [0.635, 0.794, 1.854, 0.082, 0.14],
        [0.638, 0.835, 1.867, 0.078, 0.135],
        [0.645, 0.886, 1.899, 0.061, 0.118],
        [0.662, 0.91, 1.94, 0.054, 0.123],
        [0.689, 0.941, 1.976, 0.037, 0.13],
        [0.697, 0.986, 1.988, 0.026, 0.13],
        [0.704, 1.034, 2.008, 0.021, 0.113],
        [0.706, 1.054, 2.022, 0.008, 0.088],
        [0.706, 1.057, 2.022, 0.001, 0.005],
      ],
      a,
    )
    // Streamlined mirror on a swept stem.
    piece(0.824 * a, 0.812, -0.448, 0.167, 0.041, 0.091, 0.02, -0.16, true, -0.32 * a)
    piece(0.869 * a, 0.84, -0.426, 0.073, 0.079, 0.081, 0.033, 0, true)
    loft(32, 22, (u, v) => {
      let theta = u * PI * 2,
        t = 2 * v - 1,
        r = Math.sqrt(max(0, 1 - t * t)),
        k = pow(cos(theta), 0.74) * r
      return [
        a * (0.917 + 0.112 * k),
        0.883 + 0.058 * pow(sin(theta), 0.72) * r + 0.01 * k,
        -0.421 + 0.087 * t + 0.025 * k,
      ]
    })
    piece(0.92 * a, 0.884, -0.341, 0.17, 0.079, 0.031, 0.015, 0.045, true, -0.216 * a)
    // Retractable headlamps, painted caps and rubber gaskets.
    piece(a * 0.567, 0.685, -1.701, 0.287, 0.178, 0.354, 0.047, 0.36, true)
    piece(a * 0.567, 0.786, -1.709, 0.296, 0.032, 0.394, 0.015, 0.379)
    piece(a * 0.567, 0.735, -1.874, 0.282, 0.177, 0.084, 0.034, 0.14, true)
    piece(a * 0.567, 0.733, -1.917, 0.236, 0.138, 0.032, 0.015, 0.14, true)
    add(
      new RoundedBoxGeometry(0.211, 0.114, 0.036, 5, 0.018),
      light,
      a * 0.567,
      0.73,
      -1.93,
    ).rotation.x = 0.14
    for (let j = -5; j <= 5; j++)
      add(
        new T.BoxGeometry(0.0017, 0.095, 0.003),
        nickel,
        a * 0.567 + 0.018 * j,
        0.73,
        -1.949,
      ).rotation.x = 0.14
    const spot = (r, m, d, offset) => {
      const o = add(
        new T.CylinderGeometry(r, r, d, 44),
        m,
        a * (0.551 + 0.36 * offset),
        0.294,
        -2.059 - 0.932 * offset,
      )
      o.rotation.set(PI / 2, -a * 0.37, 0, 'YXZ')
    }
    spot(0.067, rubber, 0.045, -0.012)
    spot(0.057, pipeMat, 0.016, 0.009)
    spot(0.046, bright, 0.011, 0.016)
    piece(0.77 * a, 0.158, -1.75, 0.081, 0.048, 0.383, 0.022, 0, true)
    piece(a * 0.76, 0.842, 0.846, 0.022, 0.03, 0.099, 0.01, 0, true)
    // Rolled metal exhaust tips, recessed carbon-dark bores.
    let x = 0.534 + a * 0.052
    add(new T.CylinderGeometry(0.047, 0.046, 0.202, 48, 1, true), pipeMat, x, 0.218, 2.012).rotation.x =
      PI / 2
    add(new T.TorusGeometry(0.045, 0.0031, 10, 48), pipeMat, x, 0.218, 2.113)
    add(
      new T.CylinderGeometry(0.042, 0.042, 0.09, 48),
      new T.MeshBasicMaterial({
        color: 0x040409,
        side: T.DoubleSide,
      }),
      x,
      0.218,
      2.064,
    ).rotation.x = PI / 2
  }
  // Continuous splitter follows the curvature of the nose.
  loft(
    20,
    84,
    (u, v) => {
      const t = v * 2 - 1,
        q = 2 * PI * u
      return [
        0.785 * t,
        0.149 + 0.014 * pow(sin(q), 0.58),
        -2.096 + 0.309 * (0.35 * t * t + 0.65 * t ** 8) + 0.059 * pow(cos(q), 0.61),
      ]
    },
    true,
  )
  piece(0, 0.372, 2.124, 0.421, 0.194, 0.063, 0.029, 0, true)
  piece(0, 0.417, -2.159, 0.381, 0.182, 0.06, 0.021, 0, true)
  for (let front of [true, false]) {
    mark(
      0,
      front ? 0.416 : 0.368,
      front ? -2.191 : 2.157,
      0.333,
      0.159,
      (c) => {
        rect(c, 0, 0, 512, 192, 12, '#bec9d2')
        label(c, '品 川   3 3 0', 256, 38, 'bold 39px JP', '#192f35')
        label(c, 'せ', 64, 124, 'bold 40px JP', '#192f35')
        label(c, '・・−７', 286, 124, 'bold 99px JP', '#192f35')
      },
      front,
    )
  }
  mark(0, 0.7, 2.088, 0.18, 0.067, logo)
  mark(0, 0.55, -2.144, 0.14, 0.054, logo, true).rotation.x = 0.54
  mark(-0.258, 0.699, 2.067, 0.169, 0.05, (c) =>
    label(c, 'RX-7', 256, 96, 'italic 900 126px Exo', '#ced8de'),
  ).rotation.y = -0.146
  mark(0.244, 0.701, 2.07, 0.154, 0.052, (c) =>
    label(c, 'mazda', 256, 96, '900 126px Exo', '#d4d7de'),
  ).rotation.y = 0.15
  piece(0, 0.974, 1.477, 0.014, 0.013, 0.55, 0.006, 0.299, true)
  piece(-0.013, 0.897, 1.71, 0.045, 0.02, 0.063, 0.01, 0.305, true)
}

export { fdDetails }
