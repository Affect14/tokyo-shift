import { canvas, tex } from '../core/canvas.js'
import { abs, floor, pick, rng } from '../core/math.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { Blocks } from './batch.js'
import { center } from './routes.js'
import { nightAir, seaLevel } from './sky.js'

function makeDistrictMaterial() {
  const tile = canvas(1024, 1024),
    c = tile.getContext('2d'),
    r = rng(881)
  c.fillStyle = '#11192a'
  c.fillRect(0, 0, 1024, 1024)
  const warm = ['#ffe2a6', '#f9c582', '#ffdfbe'],
    cool = ['#caf0ff', '#edf7ff', '#b1d5ff', '#92bcfd']
  for (let j = 0; j < 64; j++) {
    const y = j * 16,
      lit = r() > 0.19,
      streak = r(),
      colors = r() < 0.28 ? warm : cool
    let office = false,
      col
    for (let i = 0; i < 128; i++) {
      const x = i * 8
      if (!i || r() < 0.32) {
        office = lit && r() < 0.19 + streak * 0.42
        col = pick(colors, r)
      }
      c.fillStyle = office && r() > 0.13 ? col : pick(['#243450', '#162037', '#253145', '#1a263c'], r)
      c.globalAlpha = office ? 0.34 + 0.66 * r() : 0.83
      c.fillRect(x, y + 2, 7, 10)
      c.globalAlpha = 1
      c.fillStyle = '#10192b66'
      c.fillRect(x, y + 5, 7, 1)
      c.fillRect(x, y + 9, 7, 3)
      c.fillStyle = '#040914aa'
      c.fillRect(x, y + 13, 8, 2)
      if (r() < 0.48) c.fillRect(x + floor(3 * r()), y + 6, 3, 6)
    }
  }
  const windows = tex(tile)
  windows.wrapS = windows.wrapT = T.RepeatWrapping
  gfx.districtMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      windows: {
        value: windows,
      },
    },
    vertexShader: `varying vec3 site,tint;varying vec2 tile;
  void main(){site=position;tint=color;tile=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 site,tint;varying vec2 tile;uniform sampler2D windows;
  ${nightAir}
  void main(){
   vec3 delta=site-cameraPosition;float d=length(delta);
   vec3 image=texture2D(windows,tile).rgb;
   vec3 c=tile.x<0.?tint:(vec3(.003,.005,.014)+tint*image*2.85);
   float haze=1.-exp(-.0000058*d*d);
   haze=max(haze,smoothstep(340.,525.,d));
   fadeEdge(d,441.,510.);
   vec3 air=night(delta/d);
   gl_FragColor=vec4(mix(c,air,haze),1.);
   #include <colorspace_fragment>
  }`,
  })
}
// Additional waterfront and skyline geometry.
function district(index, bay) {
  const city = new Blocks(),
    r = rng(9731 + index * 337),
    s = index * 50,
    d = s + 25,
    q = ((s % 2500) + 2500) % 2500
  for (let side of [-1, 1]) {
    const coast = side * 188
    // Shoreline and lower quays. These coordinates stay fixed as the road bends.
    if (bay) {
      city.box(coast + side * 141, -15, d, 282, 5, 50, 0x1c2b45, 0x1c2b45, 0x263746)
      city.box(coast, -10.65, d, 0.38, 0.28, 50, 0xcaa988)
      const terminal = 3.5 + r() * 9
      city.box(coast + side * 7, -10, d, 11, terminal, 42, 0x253447, 0x242f42, 0x293d54)
      const light = r() > 0.5 ? 0x96bad1 : 0xefad72
      for (let z = 0; z < 15; z++) {
        const span = d + z * 2.7 - 18.9
        city.side(
          coast + side * 1.35,
          -10 + terminal * 0.64,
          span,
          2.1,
          1.16,
          r() > 0.28 ? light : 0x394659,
        )
        if (terminal > 8)
          city.side(coast + side * 1.35, -8.25, span, 2.1, 1.23, r() > 0.5 ? 0x65819a : 0x3c465d)
      }
      city.side(coast + side * 1.33, -10 + terminal - 0.2, d, 42, 0.22, 0x597293)
      if (index % 2 === 0) {
        const y = terminal - 10
        for (let k = 0; k < 4; k++) city.box(coast + side * 7, y, d + 8 * k - 12, 7, 1.9, 5, 0x334768)
      }
      for (let j = 0; j < 5; j++) {
        const t = s + 5 + j * 10
        city.side(coast - side * 0.22, -10.19, t, 3 + r() * 4, 0.36, j % 3 ? 0xffbc74 : 0x9deaff)
        city.box(coast + side * 0.4, -10, t, 0.15, 4.7, 0.15, 0x617288)
        city.box(coast + side * 0.4, -5.3, t, 0.33, 0.32, 0.7, new T.Color(0xffcb96).multiplyScalar(2.9))
        if (j === 0 || j === 3)
          city.side(
            coast - 0.13 * side,
            -5.64,
            t,
            0.59,
            0.63,
            new T.Color(0xffcb96).multiplyScalar(2.15),
          )
      }
      if (index % 3 === 0) {
        const x = side * (111 + r() * 47)
        city.box(x, seaLevel, d, 4, 1.35, 18, 0x1c283b, 0x343d51, 0x263348)
        city.box(x, seaLevel + 1.35, d, 3.8, 1.32, 8, 0x586884)
        for (let k = -2; k <= 2; k++)
          city.box(x, seaLevel + 2.67, d + k * 1.42, 3.6, 0.58, 1.07, 0xffb978)
        city.box(x, seaLevel + 3.35, d, 0.14, 4, 0.17, 0x7286a4)
        city.box(x, seaLevel + 7.3, d, 0.32, 0.4, 0.32, 0xff4758)
      }
    }
    for (let row = 0; row < 5; row++) {
      const x = side * (207 + row * 44 + 11 * r())
      const top = 15 + (row === 0 ? 51 : 112) * r() ** 1.58 + (row === 3 ? 12 : 0)
      city.tower(x, d - 5 + r() * 10, 20 + r() * 17, 24 + r() * 14, top, r)
    }
    if (!bay) {
      for (let i = 0; i < 3; i++) {
        let x = side * (89 + 43 * i + r() * 7) + center(d) * (1 - i * 0.46)
        if (abs(x) < abs(center(d)) + 56) x = center(d) + side * (65 + i * 24)
        city.tower(x, d + 6 * r() - 3, 19 + 14 * r(), 29 + r() * 12, 13 + 88 * r() ** 1.83, r)
      }
    }
  }
  // Orange-lit lattice landmark on the approach to the bay.
  if (q === 2100) {
    const cx = center(d) - 112
    const leg = (y) => 1.35 + 15 * (1 - y / 110) ** 2
    for (let j = 0; j < 11; j++) {
      let y = j * 10,
        u = leg(y),
        v = leg(y + 10)
      for (let a of [-1, 1]) {
        for (let e of [-1, 1]) {
          const rail = (x, z, X, Z, w, col) => {
            let A = [cx + x, y, z - d],
              B = [cx + X, y + 10, Z - d]
            city.q(A, [A[0] + w, y, z - d], [B[0] + w, y + 10, Z - d], B, col)
            city.q(A, [cx + x, y, z - d + w], [cx + X, y + 10, Z - d + w], B, col)
          }
          rail(a * u, e * u, a * v, e * v, 0.89, new T.Color(0xff6419).multiplyScalar(1.24))
          rail(a * u, e * u, -a * v, e * v, 0.41, 0xffa342)
          rail(a * u, e * u, a * v, -e * v, 0.41, 0xffa342)
        }
      }
      city.box(cx, y, d, u * 2 + 0.6, 0.35, u * 2 + 0.6, 0xf4742c)
      if (j === 7) city.box(cx, y, d, u * 2 + 0.7, 0.97, u * 2 + 0.7, 0xff904d)
    }
    city.box(cx, -14, d, 43, 14, 43, 0x35405c)
    city.box(cx, 50, d, 17, 4.5, 17, 0xcc5727)
    city.box(cx, 51, d, 17.2, 1.35, 17.2, 0xffcf8a)
    city.box(cx, 86, d, 7, 3, 7, 0xff8a30)
    city.tower(cx - 29, d - 9, 15, 16, 12, r)
    city.tower(cx + 27, d - 9, 15, 19, 15, r)
    city.box(cx, 109, d, 2, 29, 2, 0xff7d27)
    city.box(cx, 137, d, 1.4, 2, 1.4, 0xfff0cc)
  }
  const obj = city.mesh(gfx.districtMat)
  obj.layers.enable(2)
  return obj
}
// Continuous deck, retaining walls and the street below the expressway.

export { district, makeDistrictMaterial }
