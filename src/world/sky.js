import { PI, abs, clamp, floor, max, min, mix, rng, round } from '../core/math.js'
import { opts } from '../core/options.js'
import { isSprint } from '../game/session.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { lightClock } from '../vehicles/lighting.js'

const seaLevel = -13.6,
  bayCam = new T.PerspectiveCamera(),
  bayMap = new T.WebGLRenderTarget(512, 288)
const nightAir = `
 // Thin out distant silhouettes in the haze before the map unloads them.
 void fadeEdge(float d,float startAt,float endAt){
   if(d>startAt && smoothstep(startAt,endAt,d)>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 }
 vec3 night(vec3 ray){
   float h=clamp(ray.y,0.,1.);
   float glow=pow(1.-h,6.);
   float amber=.5+.5*sin(ray.x*5.-ray.z*3.);
   return mix(vec3(.0017,.0031,.011),vec3(.022,.035,.071)+vec3(.018,.004,.007)*amber,glow);
 }
`
function makeSky() {
  // A direction-only sky covers every view including mirrors and cube-map faces.
  const size = 256,
    buf = new Uint8Array(size * size),
    rand = rng(621)
  for (let n = 4; n <= 256; n *= 2) {
    const grid = Float32Array.from(
      {
        length: n * n,
      },
      () => rand() - 0.5,
    )
    const cell = (x, y) => grid[(x % n) + (y % n) * n],
      ease = (x) => x * x * (3 - 2 * x)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        let x = (i * n) / size,
          y = (j * n) / size,
          a = floor(x),
          b = floor(y),
          t = ease(x - a)
        let v = mix(
          mix(cell(a, b), cell(a + 1, b), t),
          mix(cell(a, b + 1), cell(a + 1, b + 1), t),
          ease(y - b),
        )
        let k = j * size + i
        buf[k] = clamp((n === 4 ? 127 : buf[k]) + v * 150 * (4 / n) ** 0.51, 0, 255)
      }
  }
  const noise = new T.DataTexture(buf, size, size, T.RedFormat)
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.generateMipmaps = true
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  gfx.sky = new T.Mesh(
    new T.SphereGeometry(1, 36, 22),
    new T.ShaderMaterial({
      uniforms: {
        noise: {
          value: noise,
        },
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
  void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 dir;uniform sampler2D noise;
  ${nightAir}
  void main(){
   vec3 ray=normalize(dir);float h=max(.0,ray.y);
   vec2 st=ray.xz/(h+.125)*vec2(.34,.48);
   float cloud=texture2D(noise,st).r*.74+texture2D(noise,st*3.1).r*.26;
   vec3 color=night(ray);
   color+=vec3(.036,.039,.061)*(cloud-.38)*smoothstep(.0,.24,h)*(1.-.86*h);
   gl_FragColor=vec4(max(vec3(.0015),color),1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  gfx.sky.frustumCulled = false
  gfx.sky.renderOrder = 8
  gfx.sky.layers.enable(2)
  gfx.scene.add(gfx.sky)
  // Under-deck surfaces are visible to the driver, but never block the mirrored road camera.
  gfx.cam.layers.enable(1)
  gfx.rear.layers.enable(1)
  bayCam.layers.set(2)
  gfx.waterSurface = new T.Mesh(
    new T.PlaneGeometry(1500, 1500),
    new T.ShaderMaterial({
      uniforms: {
        wave: {
          value: noise,
        },
        city: {
          value: bayMap.texture,
        },
        time: lightClock,
        screen: {
          value: new T.Vector2(),
        },
        useMap: {
          value: 0,
        },
      },
      vertexShader: `varying vec3 site;void main(){site=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);}`,
      fragmentShader: `varying vec3 site;uniform sampler2D wave,city;uniform vec2 screen;uniform float time,useMap;
  ${nightAir}
  void main(){
   vec3 delta=site-cameraPosition;float d=length(delta);vec3 ray=delta/d;
   vec2 coord=site.xz;
   vec2 uv=gl_FragCoord.xy/screen;
   vec2 drift=time*vec2(.014,-.027);
   float swell=texture2D(wave,coord*vec2(.053,.133)+drift).r-.5;
   float crest=texture2D(wave,coord*vec2(.118,.64)-drift*2.).r-.5;
   float chop=texture2D(wave,coord.yx*vec2(.21,1.03)+drift*3.).r-.5;
   float rip=swell*.29+crest*.97+chop*.55;
   vec2 refUV=vec2(uv.x,1.-uv.y)+vec2(.022*chop+.011*swell,rip*.106);
   vec2 span=vec2(.001,.012+abs(rip)*.08);
   vec3 refl=texture2D(city,refUV).rgb*.4;
   refl+=.22*(texture2D(city,refUV-span).rgb+texture2D(city,refUV+span).rgb);
   refl+=.08*(texture2D(city,refUV-span*2.7).rgb+texture2D(city,refUV+span*2.7).rgb);
   float fresnel=pow(1.-clamp(-ray.y,0.,1.),3.);
   vec3 color=vec3(.003,.011,.029)*(.96+rip*.66);
   color+=mix(night(ray)*.24,refl,useMap)*(.23+.61*fresnel)*(.92+crest*.75);
   color+=vec3(.085,.17,.23)*smoothstep(.31,.61,rip)*(.4+fresnel);
   gl_FragColor=vec4(mix(color,night(ray),smoothstep(185.,480.,d)),1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  gfx.waterSurface.rotation.x = -PI / 2
  gfx.waterSurface.layers.set(1)
  gfx.waterSurface.renderOrder = 4
  gfx.scene.add(gfx.waterSurface)
  gfx.lightMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float rangeFade;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n rangeFade=1.-smoothstep(125.,315.,distance(cameraPosition,position));',
      )
    shader.fragmentShader =
      'varying float rangeFade;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight*=rangeFade;\n#include <opaque_fragment>',
      )
  }
}
function reflectBay(p) {
  const u = gfx.waterSurface.material.uniforms
  gfx.waterSurface.position.set(0, seaLevel, -p.s)
  u.screen.value.set(gfx.W, gfx.H)
  u.useMap.value = 0
  const q = ((p.s % 2500) + 2500) % 2500
  const n = round((p.s - 2800) / 2500),
    j = n >= 0 && !isSprint() ? clamp((720 - abs(p.s - 2800 - n * 2500)) / 150) : 0
  if (!opts.reflections || (!j && (q < 1330 || q > 2270))) return
  bayMap.setSize(min(720, floor(gfx.W * 0.5)), min(405, floor(gfx.H * 0.5)))
  bayCam.copy(gfx.cam)
  bayCam.layers.set(2)
  bayCam.position.y = 2 * seaLevel - gfx.cam.position.y
  bayCam.rotation.set(-gfx.cam.rotation.x, gfx.cam.rotation.y, -gfx.cam.rotation.z, 'YXZ')
  gfx.gl.setRenderTarget(bayMap)
  gfx.gl.render(gfx.scene, bayCam)
  gfx.gl.setRenderTarget(null)
  u.useMap.value = max(j, clamp(min(q - 1330, 2270 - q) / 55))
}
// The skyline uses closed, fixed world-space buildings. Windows share one mipmapped tile.

export { makeSky, nightAir, reflectBay, seaLevel }
