import { canvas } from '../core/canvas.js'
import { cos, floor, rng, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { gfx } from './context.js'
import * as T from 'three'
import { activeCar } from '../vehicles/active.js'
import { chunks } from '../world/chunks.js'
import { elev, heading } from '../world/routes.js'
import { nightAir } from '../world/sky.js'

let refCam = new T.PerspectiveCamera(),
  refTarget = new T.WebGLRenderTarget(640, 360, {
    depthBuffer: true,
  })
function reflectScene(p, height, yaw, pitch, roll) {
  let u = gfx.roadMat.uniforms
  u.screen.value.set(gfx.W, gfx.H)
  u.p.value.z = activeCar.hero.visible ? (p.brake ? 1.0 : 0.32) : 0
  u.lights.value.set(sin(p.yaw), cos(p.yaw), sin(heading(p.s, p.x)), cos(heading(p.s, p.x)))
  u.reflectivity.value = opts.reflections ? 1 : 0
  if (!opts.reflections) return
  let grade = (elev(p.s + 1) - elev(p.s - 1)) * 0.5
  let scale = gfx.W > 1440 ? 0.52 : gfx.W > 1000 ? 0.61 : 0.69
  refTarget.setSize(floor(gfx.W * scale), floor(gfx.H * scale))
  refCam.copy(gfx.cam)
  refCam.layers.set(0)
  refCam.position.y -= height * 2
  refCam.position.z -= height * grade * 2
  refCam.rotation.set(-pitch + grade * 2 * cos(yaw), -yaw, -roll + grade * 2 * sin(yaw), 'YXZ')
  for (let parts of chunks.values()) parts[0].layers.disable(0)
  gfx.gl.setRenderTarget(refTarget)
  gfx.gl.render(gfx.scene, refCam)
  gfx.gl.setRenderTarget(null)
  for (let parts of chunks.values()) parts[0].layers.enable(0)
}
function makeRoad() {
  const n = 512,
    a = canvas(n, n),
    c = a.getContext('2d'),
    im = c.createImageData(n, n),
    r = rng(89)
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = r() * 255
    im.data[i + 1] = r() * 255
    im.data[i + 2] = r() * 255
    im.data[i + 3] = 255
  }
  c.putImageData(im, 0, 0)
  let t = new T.CanvasTexture(a)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  gfx.poolMap = new Uint8Array(n * n)
  for (let i = 0; i < n * n; i++) gfx.poolMap[i] = im.data[i * 4]
  gfx.roadMat = new T.ShaderMaterial({
    uniforms: {
      reflected: {
        value: refTarget.texture,
      },
      screen: {
        value: new T.Vector2(),
      },
      lights: {
        value: new T.Vector4(),
      },
      reflectivity: {
        value: 1,
      },
      noiseMap: {
        value: t,
      },
      p: {
        value: new T.Vector3(),
      },
      cars: {
        value: Array.from(
          {
            length: 6,
          },
          () => new T.Vector3(),
        ),
      },
    },
    vertexShader: `
 attribute float deck;varying float branch;varying vec2 v;varying vec3 site;void main(){branch=deck;v=uv;site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 ${nightAir}
 varying float branch; varying vec3 site;varying vec2 v; uniform sampler2D noiseMap,reflected;uniform vec2 screen;uniform vec4 lights;uniform float reflectivity;uniform vec3 p,cars[6];
 float spot(float x){return 1./(1.+x*x);}
 void main(){
 float x=v.x,s=v.y,d=abs(s-p.y),shift=sign(branch)*max(0.,abs(branch)-1.),u=x+shift-p.x;
 vec3 n=texture2D(noiseMap,v*vec2(.052,.126)).rgb;
 vec3 fine=texture2D(noiseMap,v*.207).rgb;
 float k=texture2D(noiseMap,v*vec2(.013,.42)).g;
 float rough=(n.g-.5)*.8+(k-.5)*.6+(fine.b-.5)*.5;
 float lx=abs(x), w=mod(x+2.,4.)-2.;
 float stripe=step(lx,4.2)*(1.-smoothstep(.067,.093+min(.21,d*.001),abs(w)))*step(4.5,mod(s+2.,11.));
 stripe+=1.-smoothstep(.065,.09+d*.0006,abs(lx-7.98));
 if(abs(branch)>.5&&lx<1.){
   stripe=1.-smoothstep(.067,.093+d*.0006,abs(lx-.64));
 }
 if(abs(branch)<.1&&lx<1.05&&s>2100.&&mod(s+250.,2500.)>2420.){
   float m=mod(s+250.,2500.)-2420.;
   stripe=mix(stripe,step(lx,.009*m)*step(2.4,mod(s+lx*2.,4.)),smoothstep(8.,18.,m));
 }
 float wet=1.+rough*.94;
 vec3 col=vec3(.023,.031,.053)+vec3(.021,.029,.045)*wet;
 col+=vec3(.042,.065,.11)*spot(w*1.6)*wet;
 float lamp=spot((mod(s+28.+rough*2.,40.)-20.)*.155);
 vec3 lit=mix(vec3(.045,.15,.34),vec3(.34,.046,.16),.5+.5*sin(s*.045+sign(x)*1.57));
 if(mod(s,2500.)>900.&&mod(s,2500.)<1300.)lit=vec3(.35,.16,.039);
 col+=(lit*spot((lx-6.8+rough)*.65)+vec3(.38,.3,.22)*spot((lx-6.25+rough)*1.36)*lamp)*wet;
 col+=vec3(.18,.16,.23)*lamp*wet*.32;float region=mod(s,2500.); float streak=spot((lx-4.92+rough*.94)*2.65)*wet; if(region>900.&&region<1300.){col+=vec3(.55,.28,.05)*streak+vec3(.18,.07,.0)*wet*spot(lx-3.5);}else if(region>1500.&&region<2100.){col+=vec3(.024,.23,.49)*streak;}else{col+=lit*streak*.64;}
 if(abs(branch)>.5){
   float glow=spot((lx-1.6+rough)*1.6)+spot((lx-7.4+rough)*1.5);
   float route=mod(floor((s-2250.)/2500.)+(branch>0.?1.:0.)*2.,3.);
   vec3 tint=route<.5?vec3(.01,.21,.38):route<1.5?vec3(.36,.03,.24):vec3(.39,.14,.01);
   col+=tint*(glow*.84+streak*.67)*wet;
 }
 vec2 diff=vec2(u+(s-p.y)*lights.z/max(.01,lights.w),s-p.y); float ahead=dot(diff,lights.xy);float side=dot(diff,vec2(lights.y,-lights.x));float beam=smoothstep(0.,6.,ahead)*(1.-smoothstep(19.,60.,ahead))*spot(side/(3.1+max(0.,ahead)*.11));
 col+=vec3(.095,.115,.134)*beam*wet;
 for(int i=0;i<6;i++){
 vec3 car=cars[i];float f=car.y-s;
 float refl=spot((abs(x+shift-car.x+rough*.52)-.66)*2.95)*spot(f*.15)*step(-1.,f);
 col+=vec3(.63,.013,.024)*refl*wet*car.z;}
vec2 uv=gl_FragCoord.xy/screen;
 float ripple=(n.g-.5)*.59+(k-.5)*.87+(fine.b-.5)*.61;
 float pool=smoothstep(.22,.74,texture2D(noiseMap,v*vec2(.003,.0009)).r);
 vec2 stretch=vec2(0.,(.008+.017*pool)*clamp(17./(d+6.),.29,1.));
 vec2 reflUV=vec2(uv.x,1.-uv.y)+vec2(rough*.004,ripple*stretch.y*2.);
 vec3 ref=texture2D(reflected,reflUV).rgb*.32;
 ref+=.19*(texture2D(reflected,reflUV+stretch).rgb+texture2D(reflected,reflUV-stretch).rgb);
 ref+=.15*(texture2D(reflected,reflUV+stretch*2.7).rgb+texture2D(reflected,reflUV-stretch*2.7).rgb);
 ref=pow(max(ref,vec3(0.)),vec3(.62));
 float fresnel=clamp(.45+d*.022,.43,.83);
 col=mix(col,col*.44+ref*(.53+wet*.36)*fresnel*(1.12-.29*pool),reflectivity);
 col+=vec3(.63,.67,.68)*stripe*(.46+lamp*.24+beam*.48+rough*.25);
 col+=vec3(.093,.105,.134)*beam*wet;float back=spot((abs(side+rough*.36)-.62)*3.12)*spot((ahead+2.55)*.76)*(1.-smoothstep(-2.31,-1.64,ahead));col+=vec3(.70,.018,.021)*back*p.z*wet;
 col+=step(8.35,lx)*vec3(.72,.31,.06)*step(.82,fract(s*.4));
 col*=.83+.34*fine.r+.2*(n.r-.5);
 fadeEdge(d,300.,390.);
 vec3 rgb=pow(max(col,vec3(.0)),vec3(2.13));
 gl_FragColor=vec4(mix(rgb,night(normalize(site-cameraPosition)),smoothstep(75.,285.,d)),1.);
 #include <colorspace_fragment>
 }
 `,
  })
}

export { makeRoad, reflectScene }
