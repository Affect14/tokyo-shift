import { abs, clamp, cos, floor, max, min, mix, rng, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { session } from '../game/session.js'
import { gfx } from './context.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { shells, vehicleKind } from '../vehicles/catalog.js'
import { brakeLevel, driverLoc } from '../vehicles/lighting.js'
import { selection } from '../vehicles/selection.js'
import { axis, gradeX, heading } from '../world/routes.js'

// Wheel spray lives in road coordinates. Only new particles are uploaded each frame.
// Signed size selects airborne mist (-) or a short ballistic droplet (+).
function makeSpray() {
  const limit = 8192,
    stride = 12,
    data = new Float32Array(limit * stride)
  const stream = new T.InstancedInterleavedBuffer(data, stride, 1).setUsage(T.DynamicDrawUsage)
  const g = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(2, 2)
  g.setIndex(quad.index)
  g.setAttribute('position', quad.attributes.position)
  for (const [i, name] of ['source', 'launch', 'style'].entries())
    g.setAttribute(name, new T.InterleavedBufferAttribute(stream, 4, i * 4))
  const n = 128,
    noise = new Uint8Array(n * n),
    rand = rng(317)
  // Tileable turbulence at several scales, generated once.
  for (let k = 4; k <= n; k *= 2) {
    const grid = Float32Array.from(
      {
        length: k * k,
      },
      () => rand() - 0.5,
    )
    const value = (x, y) => grid[(x % k) + (y % k) * k],
      ease = (v) => v * v * (3 - 2 * v)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = (x * k) / n,
          b = (y * k) / n,
          i = floor(a),
          j = floor(b),
          f = ease(a - i)
        const z = mix(
          mix(value(i, j), value(i + 1, j), f),
          mix(value(i, j + 1), value(i + 1, j + 1), f),
          ease(b - j),
        )
        noise[y * n + x] = clamp((k === 4 ? 127 : noise[y * n + x]) + z * 160 * (4 / k) ** 0.42, 0, 255)
      }
  }
  const tex = new T.DataTexture(noise, n, n, T.RedFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  const uniforms = {
    now: {
      value: 0,
    },
    cleared: {
      value: -1,
    },
    grain: {
      value: tex,
    },
    brake: brakeLevel,
    carPos: driverLoc,
    motion: {
      value: new T.Vector3(),
    },
    chase: {
      value: 0,
    },
    pixel: {
      value: 1,
    },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
  uniform float now,cleared,chase,brake,pixel;
  uniform vec3 carPos,motion;
  attribute vec4 source,launch,style;
  varying vec2 uvDrop;
  varying vec4 color;
  varying vec3 local;
  void main(){
   float age=now-source.w,life=style.z;
   bool own=style.w>=1.,fog=style.x<0.;
   gl_Position=vec4(3.,3.,3.,1.);
   if(age<0.||age>=life||(own?chase<.5:source.w<=cleared))return;
   float t=age/life,seed=fract(style.w);
   float drag=launch.w,decay=exp(-drag*age),span=(1.-decay)/drag;
   vec3 p=vec3(source.x,0.,source.z)+launch.xyz*span;
   // Solve linear drag with gravity. Fine mist stays suspended in the wheel wake.
   float gravity=fog?2.45:9.81;
   float height=.017+seed*.028+p.y-gravity*(age-span)/drag;
   if(height<.002)return;
   p.y=height-3.2*sin(p.z/152.)-1.4*sin(p.z/77.);
   vec3 v=(viewMatrix*vec4(p,1.)).xyz;
   float depth=-v.z;
   if(depth<.72||depth>62.)return;
   float fade=smoothstep(.72,2.4,depth)*(1.-smoothstep(38.,60.,depth));
   float r=abs(style.x);
   vec2 axis;
   float opacity=style.y*fade*(1.-smoothstep(.24,1.,t));
   if(fog){
    r*=.35+1.56*sqrt(t);
    float phi=seed*6.283+(seed-.5)*t*2.;
    axis=vec2(cos(phi),sin(phi));
    opacity*=smoothstep(.0,.033,t)*(1.-.56*smoothstep(.15,.55,height));
   }else{
    vec3 speed=launch.xyz*decay-motion;
    speed.y-=gravity*span;
    vec3 dv=mat3(viewMatrix)*speed;
    vec2 dir=dv.xy+v.xy*(dv.z/depth);
    float mag=length(dir);
    axis=mag>.001?dir/mag:vec2(0.,1.);
    float size=max(r,depth*pixel);
    opacity*=r/size;
    r=size;
    v.xy+=axis*position.x*min(mag*.00165,r*5.2);
   }
   vec2 offset=axis*position.x+vec2(-axis.y,axis.x)*position.y;
   v.xy+=r*offset;
   gl_Position=projectionMatrix*vec4(v,1.);
   uvDrop=position.xy;local=vec3(seed,t,fog?1.:0.);
   float distanceToLamp=mod(-p.z+8.,40.)-20.;
   float street=exp(-.027*distanceToLamp*distanceToLamp);
   float glow=.5+.5*sin(p.z*.045+(smoothstep(-2.,2.,source.y)-.5)*3.14);
   vec3 cool=vec3(.078,.113,.175)+vec3(.17,.135,.087)*street+mix(vec3(.016,.052,.109),vec3(.105,.017,.053),glow);
   float lamp=own?(.22+.39*brake):.17;
   float rear=exp(-age*9.)*smoothstep(.02,.23,height)*(1.-smoothstep(1490.,1530.,mod(-p.z,2500.))*.3);
   vec3 light=cool+vec3(1.,.04,.018)*lamp*rear;
   if(!own)light+=vec3(.20,.24,.28)*(1.-smoothstep(7.,28.,length(p-carPos)));
   color=vec4(light*(fog?.56:.70+seed*.96),opacity);
  }`,
    fragmentShader: `
  uniform sampler2D grain;
  varying vec2 uvDrop;
  varying vec4 color;
  varying vec3 local;
  void main(){
   float d=dot(uvDrop,uvDrop);
   if(d>=1.)discard;
   float a=1.-d;
   if(local.z>.5){
     vec2 st=uvDrop*.47+vec2(local.x*7.7,local.x*2.7+local.y*.28);
     float n=texture2D(grain,st).r*.74+texture2D(grain,st*3.81).r*.26;
     a*=a*smoothstep(.08,.88,n);
   }else a*=1.-smoothstep(.08,1.,abs(uvDrop.x));
   gl_FragColor=vec4(color.rgb,color.a*a);
   #include <colorspace_fragment>
  }`,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 3
  gfx.scene.add(mesh)
  return {
    mesh,
    uniforms,
    stream,
    data,
    limit,
    stride,
    random: rng(5791),
    count: 0,
    cursor: 0,
    pending: 0,
    last: -10,
  }
}
function drawSpray(p) {
  const a = gfx.spray,
    u = a.uniforms
  a.mesh.visible = opts.rain && session.clock - a.last < 0.72 && a.count > 0
  if (!a.mesh.visible) return
  // Match the interpolated car pose between physics ticks, even at low frame rates.
  u.now.value = session.clock - (1 - timing.blend) / 120
  u.chase.value = +activeCar.hero.visible
  u.pixel.value = 1.54 / (gfx.H * gfx.cam.projectionMatrix.elements[5])
  u.motion.value.set(sin(p.yaw) * p.v + cos(p.yaw) * p.lat, 0, -cos(p.yaw) * p.v + sin(p.yaw) * p.lat)
  a.mesh.geometry.instanceCount = a.count
  if (!a.pending) return
  const n = min(a.pending, a.limit),
    first = (a.cursor - n + a.limit) % a.limit,
    part = min(n, a.limit - first)
  a.stream.clearUpdateRanges()
  a.stream.addUpdateRange(first * a.stride, part * a.stride)
  if (part < n) a.stream.addUpdateRange(0, (n - part) * a.stride)
  a.stream.needsUpdate = true
  a.pending = 0
}
function emitSpray(dt) {
  if (!opts.rain) return
  const p = session.player
  if (!opts.cockpit && !opts.hood) wheelWater(10, p.x, p.s, p.yaw, p.v, p.lat, p.yawRate, p.lock, dt, 1)
  for (const a of session.traffic) {
    const gap = abs(a.s - p.s)
    if (gap > 56) continue
    const yaw = heading(a.s, a.x) + a.angle,
      vx = a.slide + gradeX(a.s, a.x) * a.v
    const run = vx * sin(yaw) + a.v * cos(yaw),
      slide = vx * cos(yaw) - a.v * sin(yaw)
    wheelWater(a.model, a.x, a.s, yaw, run, slide, a.spin, 0, dt, clamp((56 - gap) / 32))
  }
}
// Match the wet patches in the asphalt shader, including wrap and bilinear filtering.
function surfaceWater(x, s) {
  const data = gfx.poolMap
  const u = x * 0.003 * 512 - 0.5,
    v = (1 - s * 0.0009) * 512 - 0.5,
    i = floor(u),
    j = floor(v)
  const sample = (a, b) => data[(a & 511) + (b & 511) * 512]
  const n = mix(
    mix(sample(i, j), sample(i + 1, j), u - i),
    mix(sample(i, j + 1), sample(i + 1, j + 1), u - i),
    v - j,
  )
  const k = clamp((n / 255 - 0.22) / 0.52)
  return k * k * (3 - 2 * k)
}
function wheelWater(model, x, s, yaw, speed, lat, turn, steer, dt, lod) {
  const speedAbs = Math.hypot(speed, lat)
  if (speedAbs < 2.2) return
  const S = shells[vehicleKind[model]],
    own = model === 10,
    w = gfx.spray,
    r = w.random
  const right = cos(yaw),
    forward = sin(yaw),
    cx = axis(s, x) + x
  const scale = S.len / (S.side[1] - S.side[0])
  for (let axle = 0; axle < 2; axle++) {
    const back = (S.axles[axle] - S.side[0]) * scale - S.len * 0.5
    const trailing = speed >= 0 ? axle === 1 : axle === 0
    for (let sign = -1; sign <= 1; sign += 2) {
      const offset = sign * (own && selection.rx ? 0.737 : S.w - 0.107)
      const zx = cx + offset * right - back * forward,
        zs = s - offset * forward - back * right
      const q = ((zs % 2500) + 2500) % 2500,
        wet = clamp(max(900 - q, q - 1300) / 8)
      if (!wet) continue
      const run = speed - turn * offset,
        slide = lat - turn * back
      const slip = slide - (axle ? 0 : run * sin(steer))
      const speedAt = Math.hypot(run, slide),
        strength = clamp((speedAt - 2.2) / 36)
      const fan = clamp((speedAt - 2) / 23),
        slipRate = clamp(abs(slip) * 0.12)
      const roadX = zx - axis(zs, x),
        pool = surfaceWater(roadX, zs)
      const rate =
        (0.83 + 0.28 * pool) *
        wet *
        lod *
        (own ? 1 : 0.56) *
        (trailing ? 1 : 0.66) *
        (0.65 + 0.35 * timing.quality)
      const vx = run * forward + slide * right,
        vs = run * right - slide * forward
      const density = clamp((speedAt - 2.2) / 11) * wet * (0.75 + 0.39 * pool)
      for (let layer = 0; layer < 2; layer++) {
        const fog = layer === 1
        const hz = fog
          ? 115 + 310 * strength
          : (own ? 510 + 1780 * strength : 150 + 490 * strength) * lod
        const n = floor(dt * hz * rate * (1 + 0.35 * slipRate) + r())
        for (let i = 0; i < n; i++) {
          const age = (dt * (i + r())) / n,
            edge = sign * (r() - 0.28) * 0.21
          const roll = Math.sign(run) * (0.034 + r() * 0.115)
          const px = zx - vx * age + right * edge - forward * roll
          const ps = zs - vs * age - forward * edge - right * roll
          // Air accelerated by the car carries fine spray. The coarser jets leave the tread outwards.
          const carry = fog ? 0.29 + r() * 0.39 : r() * 0.55 - 0.15
          const out =
            sign *
            ((fog ? -1.35 : -0.5) + r() ** 1.44 * (2.4 + 6.6 * fan) + slipRate * 1.35) *
            (0.89 + 0.23 * pool)
          const cross = out + slide * 0.22 + slip * 0.18
          const along = run * carry
          const up =
            (0.2 + fan * 0.8) *
            (0.86 + 0.24 * pool) *
            (fog ? 0.52 + 3.25 * r() : 0.28 + 4.65 * r() ** 1.55)
          const drag = fog ? 3.5 + 3.2 * r() : 1.25 + 3.3 * r()
          const radius = fog ? -(0.195 + r() * 0.261) * (0.37 + fan * 0.63) : 0.0022 + 0.0064 * r() ** 2
          const opacity = (fog ? 0.108 : 0.17 + 0.53 * r()) * density * (trailing ? 1 : 0.81)
          const life = fog ? 0.34 + r() * 0.34 : 0.13 + r() * 0.28
          const b = w.data,
            j = w.cursor * w.stride
          b[j] = px
          b[j + 1] = roadX
          b[j + 2] = -ps
          b[j + 3] = session.clock - age
          b[j + 4] = along * forward + cross * right
          b[j + 5] = up
          b[j + 6] = cross * forward - along * right
          b[j + 7] = drag
          b[j + 8] = radius
          b[j + 9] = opacity
          b[j + 10] = life
          b[j + 11] = r() + (own ? 1 : 0)
          w.cursor = (w.cursor + 1) % w.limit
          w.pending++
          w.count = min(w.limit, w.count + 1)
          w.last = session.clock
        }
      }
    }
  }
}

export { drawSpray, emitSpray, makeSpray }
