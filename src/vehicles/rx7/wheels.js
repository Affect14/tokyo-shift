import { PI, abs, cos, sin } from '../../core/math.js'
import * as T from 'three'
import { probeTarget, showLight } from '../lighting.js'

function fdWheel(sign) {
  const xyz = [],
    finish = [],
    index = []
  function strip(n, m, sample, metal) {
    let start = xyz.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        let [x, y, z, kind = metal] = sample(i / n, j / m, i, j)
        xyz.push(sign * x, y, z)
        finish.push(kind)
        let k = start + j * (n + 1) + i
        if (i && j) index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
  }
  function lathe(profile, kind, N = 72, cy = 0, cz = 0) {
    strip(
      N,
      profile.length - 1,
      (u, v, i, j) => {
        let [x, r, m = kind] = profile[j]
        return [x, cy + r * cos(2 * PI * u), cz + r * sin(2 * PI * u), m]
      },
      kind,
    )
  }
  lathe(
    [
      [-0.1, 0.204],
      [-0.114, 0.227],
      [-0.117, 0.261],
      [-0.113, 0.285],
      [-0.101, 0.306],
      [-0.089, 0.314],
      [-0.078, 0.316],
      [0.081, 0.316],
      [0.096, 0.311],
      [0.108, 0.301],
      [0.115, 0.285],
      [0.118, 0.26],
      [0.117, 0.238],
      [0.113, 0.22],
      [0.108, 0.206],
      [-0.1, 0.204],
    ],
    0,
  )
  lathe(
    [
      [-0.103, 0.21],
      [0.101, 0.215],
      [0.11, 0.217],
      [0.115, 0.214],
      [0.116, 0.21],
      [0.114, 0.206],
      [0.11, 0.205],
      [0.105, 0.203],
      [0.099, 0.196],
      [0.082, 0.193],
      [-0.087, 0.193, 3],
      [-0.103, 0.202, 3],
      [-0.103, 0.21],
    ],
    1,
  )
  lathe(
    [
      [0.012, 0.025],
      [0.012, 0.15],
      [0.022, 0.155],
      [0.041, 0.155],
      [0.044, 0.151],
      [0.044, 0.075],
      [0.052, 0.07],
      [0.052, 0.025],
    ],
    2,
  )
  lathe(
    [
      [0.043, 0.009],
      [0.045, 0.076],
      [0.092, 0.075],
      [0.097, 0.07],
      [0.098, 0.041],
      [0.103, 0.035],
      [0.103, 0.032, 3],
      [0.104, 0.031, 3],
      [0.106, 0.029],
      [0.106, 0],
    ],
    1,
  )
  for (let s = 0; s < 5; s++) {
    const a = (s * 2 * PI) / 5
    strip(
      18,
      18,
      (u, v) => {
        const r = 0.053 + u * 0.149,
          theta = 2 * PI * v
        const w = 0.018 + 0.024 * (1 - u) ** 3 + 0.019 * u ** 5
        const y = w * Math.sign(cos(theta)) * abs(cos(theta)) ** 0.45
        const x =
          0.069 +
          0.017 * sin(PI * u * 0.91) +
          0.009 * u +
          (0.022 - 0.007 * u) * Math.sign(sin(theta)) * abs(sin(theta)) ** 0.55
        return [x, r * cos(a) - y * sin(a), r * sin(a) + y * cos(a)]
      },
      1,
    )
    const cy = 0.057 * cos(a + PI / 5),
      cz = 0.057 * sin(a + PI / 5)
    lathe(
      [
        [0.096, 0.013],
        [0.1, 0.012],
        [0.1, 0.001],
      ],
      3,
      18,
      cy,
      cz,
    )
    lathe(
      [
        [0.097, 0.009],
        [0.107, 0.009],
        [0.109, 0.007],
        [0.109, 0],
      ],
      4,
      6,
      cy,
      cz,
    )
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('grade', new T.Float32BufferAttribute(finish, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
function fdWheelPaint() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      probeMap: {
        value: probeTarget.texture,
      },
      studio: showLight,
    },
    vertexShader: `attribute float grade;varying float id;varying vec3 p,n,local;
 void main(){
   id=grade;local=position;n=mat3(modelMatrix)*normal;
   vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`,
    fragmentShader: `varying vec3 p,n,local;varying float id;uniform samplerCube probeMap;uniform float studio;
 float sq(float x){return x*x;}
 void main(){
   float a=atan(local.z,local.y),radius=length(local.yz),x=abs(local.x);
   vec3 N=normalize(n),V=normalize(cameraPosition-p);
   if(dot(N,V)<0.)N=-N;
   vec3 R=reflect(-V,N);
   float f=pow(1.-clamp(dot(N,V),0.,1.),4.);
   float street=mod(-p.z+8.,40.)-20.;
   float lamp=.29+.58*studio+.73*exp(-sq(street/8.));
   vec3 env=textureCube(probeMap,R,1.05).rgb;
   float strip=exp(-sq((R.y-.47)/.172))+.24*exp(-sq((R.y+.28)/.074));
   float up=max(0.,N.y);
   vec3 tint=vec3(.69,.78,1.)+.32*vec3(1.,.79,.65)*lamp;
   vec3 c;
   if(id<.5){
     float land=smoothstep(.22,.235,radius)*(1.-smoothstep(.292,.311,radius));
     float rings=exp(-sq((radius-.274)/.0012))+exp(-sq((radius-.231)/.0014))+exp(-sq((radius-.289)/.001));
     float mark=step(.24,fract(a*20.))*(.5+.5*cos(a*138.))*exp(-sq((radius-.256)/.009));
     float tread=step(.17,fract(a*12.+x*3.))*step(.095,fract(x*23.+.39));
     c=tint*(.0038+(.009+.009*up)*lamp)*mix(.49+.51*tread,1.,land);
     c+=land*tint*(.009*rings+.004*mark)+(.027+.057*f)*env;
   }else if(id<1.5||id>3.5){
     float polished=step(.204,radius)+step(3.5,id);
     c=(.107+.35*up+.047*N.z)*tint*lamp+env*(.30+.54*f)+tint*strip*(.32+.34*polished);
     c+=tint*polished*.046;
     c*=.145+.55*smoothstep(.024,.104,x);
   }else if(id<2.5){
     c=tint*(.013+.022*lamp+.008*sin(radius*1690.))*(.68+.32*cos(2.*a))+env*.046;
     if(abs(fract(a*3.82)-.5)<.065&&abs(radius-.137)<.003)c*=.13;
   }else c=tint*.008;

   c*=.89;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
  })
}

export { fdWheel, fdWheelPaint }
