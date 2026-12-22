import { cockpit, eye } from '../cockpit/rig.js'
import { floor, max } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { gfx } from './context.js'
import * as T from 'three'
import { driverLoc, lamps } from '../vehicles/lighting.js'
import { nightAir } from '../world/sky.js'

function drawDrive() {
  gfx.gl.render(gfx.scene, gfx.cam)
  if (!opts.cockpit && !opts.hood) return
  gfx.gl.autoClear = false
  gfx.gl.clearDepth()
  gfx.gl.render(cockpit, eye)
  gfx.gl.autoClear = true
}
let colorFrame, haloA, haloB, quad, filterPass, finishPass, postCam
function initFilm() {
  let isFloat =
    gfx.gl.extensions.has('EXT_color_buffer_float') && gfx.gl.extensions.has('OES_texture_float_linear')
  let target = {
    type: isFloat ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: false,
  }
  colorFrame = new T.WebGLRenderTarget(1, 1, {
    ...target,
    depthBuffer: true,
    samples: gfx.gl.capabilities.maxSamples >= 4 ? 4 : 0,
  })
  haloA = new T.WebGLRenderTarget(1, 1, target)
  haloB = new T.WebGLRenderTarget(1, 1, target)
  postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  postCam.position.z = 1
  const vert = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
  filterPass = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      pic: {
        value: null,
      },
      stepUV: {
        value: new T.Vector2(),
      },
      threshold: {
        value: 0,
      },
    },
    vertexShader: vert,
    fragmentShader: `
 varying vec2 v;uniform vec2 stepUV;uniform sampler2D pic;uniform float threshold;
 vec3 pick(vec2 p){
 vec3 px=texture2D(pic,p).rgb;
 float l=max(max(px.r,px.g),px.b);
 return min(px,vec3(3.2))*mix(1.,smoothstep(.17,.925,l),threshold);
 }
 void main(){
 vec2 a=stepUV,b=vec2(-a.x,a.y);
 vec3 c=pick(v)*.2;
 c+=.125*(pick(v+a)+pick(v-a)+pick(v+b)+pick(v-b));
 c+=.075*(pick(v+2.*a)+pick(v-2.*a)+pick(v+2.*b)+pick(v-2.*b));
 gl_FragColor=vec4(c,1.);
 }`,
  })
  finishPass = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      pic: {
        value: colorFrame.texture,
      },
      bloom: {
        value: haloA.texture,
      },
      wide: {
        value: haloB.texture,
      },
      blur: {
        value: new T.Vector2(),
      },
      optics: {
        value: 1,
      },
      time: {
        value: 0,
      },
    },
    vertexShader: vert,
    fragmentShader: `
 varying vec2 v;uniform sampler2D pic,bloom,wide;uniform vec2 blur;uniform float optics,time;
 vec3 film(vec3 x){
 // Neutral photographic curve with a smooth shoulder and a soft black toe.
 x=max(vec3(.0),x-.0025)*1.12;
 vec3 top=max(x-.345,0.);
 x=min(x,vec3(.345))+.655*top/(top+.655);
 float peak=max(x.r,max(x.g,x.b));
 return mix(x,vec3(peak),.195*smoothstep(.72,1.,peak));
 }
 void main(){
 vec2 t=v*2.-1.;
 vec3 image=texture2D(pic,v).rgb;
 vec3 h=texture2D(bloom,v).rgb,g=texture2D(wide,v).rgb;
 vec2 a=blur,b=vec2(-a.x,a.y);
 h=.43*h+.1425*(texture2D(bloom,v+a).rgb+texture2D(bloom,v-a).rgb+texture2D(bloom,v+b).rgb+texture2D(bloom,v-b).rgb);
 vec3 light=image+(h*.225+g*.305)*optics;
 light=film(light*vec3(1.,.992,1.016));
 float lum=dot(light,vec3(.2126,.7152,.0722));
 light=mix(vec3(lum),light,1.05);
 light+=vec3(.002,.003,.006)*exp(-lum*19.);
 float noise=fract(52.982*fract(dot(vec3(gl_FragCoord.xy,fract(time)*5.),vec3(.06711056,.00583715,.007))))-.5;
 light+=noise*(.001+min(lum,.31)*.025)*optics;
 gl_FragColor=vec4(max(light,0.),1.);
 #include <colorspace_fragment>
 }`,
  })
  quad = new T.Mesh(new T.PlaneGeometry(2, 2), filterPass)
  quad.frustumCulled = false
  gfx.mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 site;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n site=position;')
    shader.fragmentShader =
      nightAir +
      'varying vec3 site; uniform vec3 beamOrigin;uniform vec4 beamAxis;\n' +
      shader.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
 float S=-site.z,sector=mod(S,2500.);
 float roadX=42.*sin((S-75.)/169.)+20.*sin(S/97.)+37.*sin(S/310.);
 float x=abs(site.x-roadX),y=site.y-(3.2*sin(S/152.)+1.4*sin(S/77.));
 float d=distance(cameraPosition,site);
 float tunnel=step(900.,sector)*(1.-step(1300.,sector));
 vec3 dif=site-beamOrigin;
 float along=dot(dif.xz,beamAxis.xy);
 float side=dot(dif.xz,vec2(beamAxis.y,-beamAxis.x));
 float lit=smoothstep(.23,1.,max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b));
 vec3 cityLight=outgoingLight*(.79+lit*.96);
 if(x<14.&&y<16.){
 float offset=mod(S+8.,40.)-20.;
 float pool=1./(1.+offset*offset*.032);
 float key=exp(-pow(abs(side)/(1.+max(0.,along)*.32),2.))*smoothstep(.0,4.,along)*(1.-smoothstep(18.,54.,along))*(1.-smoothstep(.75,2.,y));
 float tube=.68+.32*cos((S-5.)*.6283);
 vec3 ambient=mix(vec3(.22,.29,.45)+vec3(1.13,.97,.86)*pool,vec3(.44,.33,.23)+tube*vec3(.88,.52,.33),tunnel);
 outgoingLight*=mix(ambient+vec3(2.36,2.77,3.8)*key,vec3(1.25),lit);
 if(x>4.7&&x<8.6)outgoingLight+=vec3(1.65,1.37,.96)*smoothstep(.74,.98,lit)*smoothstep(4.2,4.7,y)*(1.-smoothstep(7.23,7.46,y));
 outgoingLight=mix(outgoingLight,cityLight,max(smoothstep(9.2,13.8,x),smoothstep(8.7,15.9,y)));
 }else{
 outgoingLight=cityLight;
 }
 fadeEdge(d,358.,428.);
 float haze=max(1.-exp(-.000019*d*d),smoothstep(265.,425.,d));
 outgoingLight=mix(outgoingLight,night(normalize(site-cameraPosition)),haze);
 #include <opaque_fragment>
 `,
        )
        .replace('#include <fog_fragment>', '')
    shader.uniforms.beamOrigin = driverLoc
    shader.uniforms.beamAxis = lamps
  }
}
function finalView() {
  if (!opts.optics) {
    drawDrive()
    return
  }
  let u = filterPass.uniforms
  let w = max(1, floor(gfx.W / 4)),
    h = max(1, floor(gfx.H / 4))
  colorFrame.setSize(gfx.W, gfx.H)
  haloA.setSize(w, h)
  haloB.setSize(max(1, w >> 2), max(1, h >> 2))
  gfx.gl.setRenderTarget(colorFrame)
  drawDrive()
  quad.material = filterPass
  u.pic.value = colorFrame.texture
  u.threshold.value = 1
  u.stepUV.value.set(1.2 / gfx.W, 1.2 / gfx.H)
  gfx.gl.setRenderTarget(haloA)
  gfx.gl.render(quad, postCam)
  u.pic.value = haloA.texture
  u.threshold.value = 0
  u.stepUV.value.set(1.6 / w, 1.6 / h)
  gfx.gl.setRenderTarget(haloB)
  gfx.gl.render(quad, postCam)
  quad.material = finishPass
  finishPass.uniforms.blur.value.set(0.82 / w, 0.82 / h)
  finishPass.uniforms.time.value = timing.uiTime
  gfx.gl.setRenderTarget(null)
  gfx.gl.render(quad, postCam)
}

export { finalView, initFilm }
