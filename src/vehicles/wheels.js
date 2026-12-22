import { PI, cos, sin } from '../core/math.js'
import * as T from 'three'
import { bodyMaps, driverLoc, lamps } from './lighting.js'

function wheelGeometry(S, sign, N) {
  let [cx, , r] = S.axles,
    cy = S.side[2] - r
  let pos = [],
    uv = [],
    ind = []
  // tread, rounded shoulders, rubber sidewall, machined lip, inset face and hub
  let path = [
    [-0.125, 0.055, 0.15],
    [-0.125, 0.292, 0.92],
    [-0.108, 0.322, 0.948],
    [-0.087, 0.33, 0.978],
    [0.092, 0.33, 0.982],
    [0.113, 0.32, 0.978],
    [0.124, 0.303, 0.919],
    [0.127, 0.266, 0.8],
    [0.129, 0.25, 0.755],
    [0.124, 0.242, 0.728],
    [0.112, 0.23, 0.68],
    [0.103, 0.196, 0.575],
    [0.109, 0.115, 0.34],
    [0.115, 0.067, 0.2],
    [0.105, 0, 0],
  ]
  for (let j = 0; j < path.length; j++)
    for (let k = 0; k < N; k++) {
      let [x, t, u] = path[j],
        a = (k * 2 * PI) / N,
        b = j * N + k,
        d = j * N + ((k + 1) % N)
      pos.push(sign * x, t * cos(a), t * sin(a))
      uv.push((cx + r * u * sin(a)) / 1536, 1 - (cy - r * u * cos(a)) / 1024)
      if (j) ind.push(b - N, b, d, d, d - N, b - N)
    }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ind)
  g.computeVertexNormals()
  return g
}
function wheelFinish(kind, S, own) {
  const pivot = new T.Vector2(S.axles[0], 1024 - S.side[2] + S.axles[2])
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      sheet: {
        value: bodyMaps[+(kind > 0)],
      },
      driver: driverLoc,
      head: lamps,
      pivot: {
        value: pivot,
      },
      trafficRim: {
        value: own ? 0 : 1,
      },
    },
    vertexShader: `varying vec2 v;varying vec3 p,n;uniform vec2 pivot;uniform float trafficRim;void main(){float a=trafficRim*modelMatrix[3].z/.33;vec2 size=vec2(1536.,1024.);v=(mat2(cos(a),sin(a),-sin(a),cos(a))*(uv*size-pivot)+pivot)/size;n=mat3(modelMatrix)*normal;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 p,n;uniform sampler2D sheet;uniform vec3 driver;uniform vec4 head;
 void main(){
 vec3 raw=texture2D(sheet,v).rgb;
 float k=mod(-p.z,2500.),t=step(900.,k)*(1.-step(1300.,k)),z=mod(-p.z+8.,40.)-20.;
 float glow=1./(1.+z*z*.017);
 float beam=1.-smoothstep(2.,17.,length(driver-p));
 vec3 c=raw*raw*(vec3(.143,.17,.223)+mix(vec3(.48,.44,.41)*glow,vec3(.55,.28,.086),t)+beam*.26);
 c+=vec3(.005,.007,.012);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
}

export { wheelFinish, wheelGeometry }
