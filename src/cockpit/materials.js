import * as T from 'three'

const cabinUniforms = {
  studio: { value: 0 },
  skyCube: {
    value: null,
  },
  grainMap: {
    value: null,
  },
  orientation: {
    value: new T.Matrix3(),
  },
  bulbs: {
    value: Array.from(
      {
        length: 6,
      },
      () => new T.Vector3(),
    ),
  },
  tunnel: {
    value: 0,
  },
  leftHue: {
    value: new T.Vector3(),
  },
  rightHue: {
    value: new T.Vector3(),
  },
  wetness: {
    value: 1,
  },
  passPhase: {
    value: 0,
  },
}
function finish3(color, gloss, shine, grain = 0, paint = 0, opacity = 1) {
  return new T.ShaderMaterial({
    side: opacity < 1 ? T.FrontSide : T.DoubleSide,
    transparent: opacity < 1,
    depthWrite: opacity === 1,
    uniforms: {
      ...cabinUniforms,
      opacity: { value: opacity },
      tint: {
        value: new T.Color(color),
      },
      params: {
        value: new T.Vector4(gloss, shine, grain, paint),
      },
    },
    vertexShader: `
 varying vec3 at,vN;varying vec2 vUV;
 void main(){
  at=(modelMatrix*vec4(position,1.)).xyz;
  vN=mat3(modelMatrix)*(normal/vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz)));vUV=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
 }`,
    fragmentShader: `
 varying vec3 at,vN;varying vec2 vUV;
 uniform samplerCube skyCube;uniform sampler2D grainMap;
 uniform vec4 params;uniform vec3 tint,bulbs[6],leftHue,rightHue;
 uniform float tunnel,wetness,passPhase,studio,opacity;
 uniform mat3 orientation;
 float sq(float x){return x*x;}
 void main(){
 vec3 n=normalize(vN),v=normalize(cameraPosition-at);
 if(dot(v,n)<0.)n=-n;
 float polish=params.x,shine=params.y,grain=params.z,paint=params.w;
 vec3 noise=texture2D(grainMap,vUV*vec2(2.6,1.8)).rgb-.5;
 vec3 textureN=texture2D(grainMap,(at.xy+at.z*vec2(.55,.95))*3.4).rgb-.5;
 n=normalize(n+(noise*.033+textureN*.13)*grain);
 vec3 r=reflect(-v,n);
 float fr=pow(1.-clamp(dot(n,v),.0,1.),4.);
 float oc=mix(.12+.26*smoothstep(.25,.55,at.y)+.62*smoothstep(.61,1.045,at.y),1.,paint);float pocket=(1.-smoothstep(.185,.265,abs(at.x-.33)))*(1.-smoothstep(.032,.096,abs(at.z+.65)))*(1.-smoothstep(.96,1.055,at.y));oc*=1.-pocket*.57;
 float side=smoothstep(-.68,.74,at.x);
 vec3 ambient=mix(vec3(.28,.34,.51),vec3(.37,.23,.145),tunnel)*(.57+.5*max(n.y,0.));
 vec3 base=tint*(1.+grain*(noise.x*.19+textureN.z*.29));
 vec3 light=vec3(0.),spec=vec3(0.);
 vec3 warmth=mix(vec3(1.,.876,.719),vec3(1.,.49,.175),tunnel);
 for(int i=0;i<6;i++){
   vec3 path=bulbs[i]-at;
   float ll=dot(path,path);
   vec3 l=path*inversesqrt(max(.01,ll));
   float ndl=max(0.,dot(n,l));
   float focus=mix(.118,.003,polish);
   float att=mix(59.,23.,tunnel)/(ll+6.);
   float roof=mix(.035+.965*smoothstep(-.21,.38,-l.z+.31*abs(l.x)+at.x*l.x*.49),1.,paint);
   float band=dot(r,l);
   float streak=sq(focus/(focus+1.-min(band,1.)));
   light+=warmth*att*roof*(.115+ndl*.91);
   spec+=warmth*att*roof*(streak*(.32+polish*.95)+.025*ndl);
 }
 vec3 l=normalize(vec3(-1.,.52,-.35)-at*.22),b=normalize(vec3(1.,.36,-.24)-at*.22);
 vec3 wash=leftHue*(.12+max(.0,dot(n,l)))*(.99-side*.63)+rightHue*(.12+max(.0,dot(n,b)))*(.36+side*.77);
 spec+=leftHue*pow(max(0.,dot(r,l)),9.)*.23+rightHue*pow(max(0.,dot(r,b)),11.)*.23;
 vec3 env=textureCube(skyCube,orientation*r,4.35-4.1*polish).rgb;
 float dash=1.-smoothstep(1.04,1.37,at.y);float lightSide=at.x+.52*at.z+at.y*.18; float neon=.5+.5*cos(passPhase+lightSide*5.2);float swipe=.5+.5*sin(passPhase*.68-at.x*3.6+at.z*3.4);vec3 spill=(leftHue*sq(neon)*(.92-side*.74)+rightHue*sq(swipe)*(.21+side*.79))*(.25+.75*max(n.y*.89+abs(n.x)*.5,.0)); vec3 c=base*(ambient*.74+light*.77+wash*1.35)*oc;c+=spill*oc*(1.-paint)*(.087*grain+.012)*dash;
 c+=spec*shine*(.79+fr*1.02)*oc;c+=shine*oc*(1.-paint)*(.22+.78*dash)*(.6*wash+.47*spill)*(.035+.71*fr+max(.0,n.y)*.19);
 c+=env*(.015+shine*.21+fr*(.17+polish*.38))*oc*(.28+polish*.72);
 if(paint<.5){
   // Diffuse sky through the windscreen, rim light from the door glass.
   float upper=smoothstep(.55,1.02,at.y);
   float windshield=max(0.,dot(n,normalize(vec3(-.25,.84,-.43))));
   float broad=max(0.,dot(n,normalize(vec3(-.73,.65,.25))));
   float sideWindow=exp(-sq((abs(r.x)-.85)/.115))*smoothstep(-.3,.3,r.y);
   float key=exp(-sq((r.y-.58)/(.21-.13*polish)))*smoothstep(-.5,.4,-r.z);
   float exposure=(.38+.62*upper)*(1.-.6*tunnel);
   float cavities=(.44+.56*oc)*(.72+.28*smoothstep(-.5,.23,n.y));
   float pore=textureN.x*.28+textureN.y*.19+noise.y*.15;
   vec3 sky=vec3(.76,.87,1.);
   vec3 diffuse=base*(.09+.175*studio+exposure*(.31*windshield+.32*broad))*sky;
   vec3 glint=(sky*key+vec3(.97,.87,.79)*sideWindow)*shine*(.054+.37*fr+.125*polish);
   c=mix(c,vec3(dot(c,vec3(.26,.64,.1))),.36)*.76;
   // Grazing light picks up the rolled edges of leather and the top of the wheel.
   float sweep=exp(-sq((r.y-.79)/.16))*smoothstep(-.8,.24,r.z);
   c+=sky*shine*exposure*sweep*(.113+.33*fr)*smoothstep(.1,.77,n.y);
   c+=(diffuse+glint+sky*shine*.27*fr)*cavities*(1.+grain*pore*.61);
   c+=sky*exposure*grain*.005*smoothstep(.0,.8,n.y);
 }
 if(paint>.5){
   vec3 stripe=textureCube(skyCube,orientation*normalize(r+vec3(.0,-.055,.0)),1.6).rgb;
   c+=stripe*(.07+.15*fr);
   c+=wash*vec3(.02,.022,.031);
   vec2 st=at.xz*126.;
   vec2 cell=floor(st);float rnd=fract(sin(dot(cell,vec2(12.947,41.19)))*3395.12);
   vec2 dp=fract(st)-vec2(.21+rnd*.58,.2+.6*fract(rnd*41.42));
   float bead=1.-smoothstep(.085,.18,length(dp));
   c+=wetness*bead*step(.81,rnd)*(.017+stripe*.4+light*.059);
 }
 gl_FragColor=vec4(max(c,vec3(.001)),opacity);
 #include <colorspace_fragment>
 }`,
  })
}

export { cabinUniforms, finish3 }
