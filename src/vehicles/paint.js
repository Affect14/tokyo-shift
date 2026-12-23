import * as T from 'three'
import { finishes, carShell, vehicleKind } from './catalog.js'
import { bodyMaps, brakeLevel, driverLoc, lamps, probeTarget, showLight } from './lighting.js'

function paintShader(i, part = 0) {
  let kind = vehicleKind[i],
    S = carShell(i),
    [x0, x1, y0, yt] = S.side
  let z = (x) => ((x - (x1 + x0) * 0.5) * S.len) / (x1 - x0)
  let sh = new T.ShaderMaterial({
    side: kind === 4 && part === 0 ? T.FrontSide : T.DoubleSide,
    uniforms: {
      sheet: {
        value: bodyMaps[+(kind > 0)],
      },
      probeMap: {
        value: probeTarget.texture,
      },
      paint: {
        value: new T.Color(finishes[i]),
      },
      wells: {
        value: new T.Vector4(z(S.axles[0]), z(S.axles[1]), 0.332, 0.368),
      },
      studio: showLight,
      style: {
        value: kind,
      },
      part: {
        value: part,
      },
      hero: {
        value: i === 10 ? 1 : 0,
      },
      brake: brakeLevel,
      driver: driverLoc,
      head: lamps,
    },
    vertexShader: `
 varying vec3 pos,world,norm,surface; varying vec2 uv0;attribute vec3 surf;
 void main(){
  uv0=uv;surface=surf;pos=position;norm=mat3(modelMatrix)*normal;
  vec4 v=modelMatrix*vec4(position,1.);world=v.xyz;
  gl_Position=projectionMatrix*viewMatrix*v;
 }
 `,
    fragmentShader: `
 varying vec3 pos,world,norm,surface;varying vec2 uv0;
 uniform vec4 wells,head;uniform vec3 paint,driver; uniform sampler2D sheet;uniform samplerCube probeMap;
 uniform float studio,part,style,hero,brake;
 float sq(float x){return x*x;}
 float lobe(vec3 direction,vec3 vector,float spread){
  float nd=clamp(dot(direction,normalize(vector)),0.,1.);return sq(spread/(spread+1.-nd));}
 void main(){
 vec3 n=normalize(norm),view=normalize(cameraPosition-world);
 if(dot(n,view)<0.)n=-n;
 float x=abs(pos.x),y=pos.y,z=pos.z;
 float wheelDist=min(abs(z-wells.x),abs(z-wells.y)),arch=length(vec2(wheelDist,max(0.,y-wells.z)));
 if(style<3.5&&part<.5&&x>.605&&arch<wells.w)discard;
 float end=abs(surface.z),rim=1.-smoothstep(.372,.386,arch);
 vec3 al=texture2D(sheet,uv0).rgb;
 float luma=dot(al,vec3(.29,.57,.14)),peak=max(max(al.r,al.b),al.g);
 float roof=surface.y,glass=surface.x*(1.-smoothstep(.61,.85,luma));
 float rear=step(.51,surface.z),front=step(.51,-surface.z);
 float red=smoothstep(.22,.46,al.r-al.g)*smoothstep(.16,.3,al.r-al.b)*smoothstep(.24,.62,al.r);
 float tail=red*step(.16,z);
 float raw=clamp(luma*(style<.5?1.66:1.26),.0,1.6);
 float coat=smoothstep(.16,.40,raw)*(1.-glass)*(1.-red);
 vec2 pixel=uv0*vec2(1536.,-1024.)+vec2(0.,1024.);vec2 plate=style<.5?vec2(374.,836.):style<1.5?vec2(1007.,166.):style<2.5?vec2(1007.,480.):vec2(999.,823.);vec2 dim=style<.5?vec2(65.,34.):vec2(33.,17.);float number=(1.-smoothstep(.96,1.04,max(abs(pixel.x-plate.x)/dim.x,abs(pixel.y-plate.y)/dim.y)))*rear;
 vec3 base=mix(al*al*.51,paint*raw*raw,coat);
 base=mix(base,vec3(.48,.49,.5)*luma,number);
 base=mix(base,paint*.92,roof);
 if(style>3.5&&part<.5){
   float black=0.,gap=0.,shine=1.;
   coat=1.;tail=0.;number=0.;roof=0.;glass=0.;front=0.;
   if(surface.x>.5){
     float t=abs(uv0.x*2.-1.);
     float screen=min(z+.813-.28*t*t,.016-z+.059*t*t);
     float hatch=min(z-.79+.09*t*t,1.81-z-.35*t*t);
     float wd=min(min(screen,.803-t),.996-t);
     float back=min(hatch,.789-t-.08*max(0.,1.14-z));
     float bar=min(z+.545-(y-.81)*1.73,1.019-z-.79*(y-.82));
     float window=min(min(bar,t-.848),min(y-.811-.024*z,1.147-y-.34*sq(z-.367)));
     float pane=max(max(wd,back),window);
     glass=smoothstep(.002,.012,pane);
     black=smoothstep(-.012,-.006,pane);
     gap=max(gap,1.-smoothstep(.001,.006,abs(t-.804)));
     gap=max(gap,1.-smoothstep(.001,.005,abs(pane+.015)));
     if(abs(pane+.005)<.006){black=1.;glass=.035;}
     if(window>0.){
       float edge=abs(z-.759+.024*(y-.84));
       if(edge<.017||z>.765&&y<.856)glass=0.;
     }
     roof=(1.-black)*.62;
   }else if(z>1.63){
     float kink=.636+.151*(1.-smoothstep(.279,.392,x));
     float strip=min(min(y-kink,.824-y-.047*x*x),z-1.77-.055*sq((y-.71)/.09));
     if(strip>0.){black=1.;glass=.64;}
     if(y>.645&&y<.785&&z>1.74){
       float d=min(length(vec2((x-.431)*.94,y-.71)),length(vec2((x-.605)*1.02,y-.71)));
       float lens=1.-smoothstep(.066,.073,d);
       float facet=.73+.16*cos(x*427.)+.10*sin(y*451.);
       tail=lens*facet*(.19+.78*exp(-sq((d-.045)/.014))+.42*exp(-sq(d/.017)));
       if(length(vec2((x-.741)*1.19,y-.71))<.061){black=1.;tail=.013;glass=.30;}
       glass*=1.-lens*.84;
     }
     gap=max(gap,(1.-smoothstep(.001,.004,abs(y-.591+.024*x*x)))*smoothstep(1.63,1.77,z));
     gap=max(gap,(1.-smoothstep(.001,.005,abs(x-.703+.095*(z-1.96))))*smoothstep(.79,.83,y));
     black=max(black,(1.-smoothstep(.175,.191,y-.048*(1.-smoothstep(.53,.71,x))))*smoothstep(1.67,1.94,z));
     if(y>.382&&y<.471&&x>.413&&x<.717&&z>1.932){
       float f=pow(abs(x-.566)/.153,4.)+sq((y-.425+.019*(x-.536))/.036);
       if(f<1.){black=1.;tail=.045+.028*cos(x*626.)*sin(y*356.);if(x<.491&&x>.435&&f<.76){tail=0.;black=.64;shine=.05;}}
     }
   }else if(z< -1.60){
     float t=pow(abs(x-.618)/.153,3.)+sq((y-.465-.135*(x-.58))/.059);
     if(t<1.&&z< -1.85){black=1.;glass=.59;if(t<.87){shine=.14;black=.81;}}
     if(z< -1.842&&y<.399){
       float inlet=min(pow(x/.427,4.)+pow(abs(y-.292)/.08,4.),pow(abs(x-.612)/.151,3.)+pow(abs(y-.295)/.088,3.));
       black=max(black,1.-smoothstep(.84,1.,inlet));
       if(y<.18)black=1.;
     }
     gap=max(gap,1.-smoothstep(.001,.006,abs(y-.574-.042*x*x)));
   }
   if(x>.711&&y<.816&&z> -1.68&&z<1.63){
     float door=min(z+.59-.138*sq(y-.49),.969-z-1.78*sq(y-.66));
     float shut=min(door,y-.244-.089*pow(max(z,0.),3.));
     gap=max(gap,1.-smoothstep(.001,.005,abs(shut)));
     if(z<-.645&&z>-.962&&y>.27&&y<.53){
       float vent=min(min(.485-y,y-.302),min(z+.928-.43*(.47-y),-z-.792+.38*(.47-y)));
       float recess=exp(-sq((y-.391)/.107)-sq((z+.755)/.106));
       shine-=recess*.47;
       black=max(black,.9*smoothstep(-.008,.014,vent));
     }
     if(sq((z+.811)/.058)+sq((y-.566)/.019)<1.){tail=0.;black=.76;}
     if(pos.x<0.&&z>1.27)gap=max(gap,1.-smoothstep(.001,.004,abs(length(vec2(z-1.531,y-.604))-.092)));
   }
   if(z<-.81&&z> -1.60&&y>.56)gap=max(gap,1.-smoothstep(.001,.005,abs(x-.568+.041*(z+1.6))));
   base=mix(paint*shine,vec3(.006,.009,.014),black)*(1.-gap*.88);
   coat=(1.-black*.84)*(1.-gap*.84);
   al=vec3(1.,.04,.02);if(z>1.91&&pow(abs(x-.463)/.029,4.)+sq((y-.425)/.019)<1.){number=.65;al=vec3(.72,.79,.83)*(.9+.1*sin(x*902.));}
 }
 if(style<.5&&hero>.5&&part<.5){
   // BNR32 glass is bounded by the pillars, independent of atlas luminance.
   if(y>.898){
     float sidePane=min(min(y-.92-.014*z,1.278-y-.053*sq(z-.313)),
       min(z+.632-1.64*(y-.92),1.121-z-1.03*(y-.92)));
     float screen=min(min(y-.958,1.296-y),.714-x-.23*(y-.95));
     float hatch=min(min(y-.962,1.297-y),.698-x-.27*(y-.95));
     float pane=front>.5?screen:(rear>.5?hatch:sidePane);
     float seal=smoothstep(-.018,-.012,pane);
     glass=smoothstep(.001,.008,pane);
     if(end<.5&&abs(z-.568+.295*(y-.92))<.021)glass=0.;
     coat=1.-seal;roof=coat*.56;
     base=mix(paint*.57,vec3(.005,.007,.01),seal);
     tail=0.;number=0.;
   }
   if(end<.5&&y>.26&&y<.927&&abs(z)<.9){
     float seam=min(min(z+.723-.23*sq(y-.595),.614-z-1.63*sq(max(.47-y,0.))),y-.283);
     base*=.26+.74*smoothstep(.001,.006,abs(seam));
   }
   if(front>.5&&y>.725&&y<.91)base*=.36+.64*smoothstep(.001,.006,abs(x-.68+.41*(y-.725)));
 }
 float ao=smoothstep(.06,.68,y)*.73+.27;
 if(part<.5){
 base=mix(base,vec3(.008,.013,.022),glass*.9);
 if(hero<.5&&style<.5&&rear>.5&&y>.926&&y<1.265){base=vec3(.014,.019,.032);glass=.98;coat=.0;}
 if(glass>.5&&rear>.5&&(style<3.5||y>.84)){float defog=abs(fract(y*34.)-.5);base+=vec3(.014,.011,.008)*(1.-smoothstep(.015,.11,defog));}
 }else{
 base=paint*(style>3.5?.97:.71);glass=0.;tail=0.;front=0.;rear=0.;number=0.;roof=1.;coat=1.;ao=.86;
 if(part>1.5)base=vec3(.011,.013,.017);
 }
 if(glass>.4&&rear>.5)n=normalize(n+vec3(n.z,0.,-n.x)*pos.x*.28);vec3 rv=reflect(-view,n);
 float fres=pow(1.-clamp(dot(n,view),0.,1.),4.);
 vec3 env=textureCube(probeMap,rv,.38).rgb;env=min(env,vec3(1.4));
 vec3 local=world-driver;float along=dot(local.xz,head.xy),side=dot(local.xz,vec2(head.y,-head.x));
 float headlight=smoothstep(.8,3.8,along)*(1.-smoothstep(8.,48.,along))*exp(-sq(side/(1.9+max(along,0.)*.13)))*(.15+.85*(1.-smoothstep(.52,1.16,local.y)));
 float S=-world.z,region=mod(S,2500.),tunnel=step(900.,region)*(1.-step(1300.,region));
 float roadX=42.*sin((S-75.)/169.)+20.*sin(S/97.)+37.*sin(S/310.);
 float tangent=.24852*cos((S-75.)/169.)+.20619*cos(S/97.)+.11935*cos(S/310.);
 if(head.z>.5&&S>=2250.){
  float t=mod(S-2250.,2500.);
  if(t<1100.){
   float sideRoad=sign(world.x-roadX);
   float leg=mod(floor((S-2250.)/2500.),3.);
   float radius=(sideRoad<0.?35.:30.)+(leg-1.)*3.;
   float wave=sin((t-250.)*.005235988);
   roadX+=sideRoad*smoothstep(0.,300.,min(t,1100.-t))*(radius+6.*wave*wave);
  }
 }
 float dz=mix(mod(S+8.,40.)-20.,mod(S+5.,10.)-5.,tunnel);
 vec3 lampTint=mix(vec3(1.,.884,.71),vec3(1.,.52,.194),tunnel);
 float illum=0.,hot=0.;
 for(int j=0;j<2;j++){
 float dx=roadX-world.x-tangent*dz+(j==0?-1.:1.)*mix(6.34,5.1,tunnel);
 vec3 L=vec3(dx,6.-y,dz);
 float atten=42./(21.+dot(L,L));
 illum+=max(dot(n,normalize(L)),.0)*atten;
 hot+=atten*(lobe(rv,L,.006)*2.65+lobe(rv,L,.08)*.16);
 }
 float halo=pow(max(.0,n.y),2.);
 vec3 amb=vec3(.094,.119,.182)+halo*vec3(.068,.086,.117);
 vec3 color=base*ao*(amb+lampTint*illum*.72+vec3(.68,.785,.99)*headlight*1.35);
 vec3 clear=env*(.13+glass*.312+fres*.46+roof*.11);
 if(glass>.4&&rear>.5){float window=smoothstep(.949,1.05,y)*(1.-smoothstep(1.208,1.256,y))*(1.-smoothstep(.485,.62,x));float silhouette=smoothstep(.96,1.05,pow(abs(x-.341)/.134,4.)+pow(abs(y-1.026)/.111,4.));color+=window*silhouette*vec3(.006,.009,.014)*(1.-.56*tunnel);}color+=clear*ao*(.21+.79*max(glass,max(coat,roof)));
 color+=lampTint*hot*max(.15,coat+glass*.82)*.57;
 color+=vec3(.55,.71,1.)*headlight*lobe(rv,-local,.014)*.19;
 color=mix(color,al*al*vec3(.56,.59,.63)*(.74+headlight*.5),number);
 if(style>3.5){
   // Lacquer reflects the passing light strips; diffuse pigment stays in shadow below the belt.
   float upper=smoothstep(.15,.83,y);
   float paintMask=part>1.5?0.:coat*(1.-glass);
   float upwards=smoothstep(-.23,.72,n.y);

   vec3 tint=mix(vec3(.92,.84,.80),vec3(.63,.78,1.),smoothstep(-.6,.7,n.x));
   float area=exp(-sq((rv.y-.57)/.075))*.36+exp(-sq((rv.y-.21)/.021))*.59;
   float horizon=exp(-sq((rv.y+.102)/.039));
   vec3 city=textureCube(probeMap,rv,.07).rgb;
   float occ=.49+.51*upper;
   float bloom=smoothstep(.12,.79,dot(city,vec3(.22,.62,.16)));

   float backPanel=smoothstep(1.7,2.1,z);
   float lacquer=.48+.50*upwards+.23*upper;
   color*=mix(.64,lacquer*.72,paintMask);
   color+=base*(.162+.248*upwards+.073*n.z)*studio*occ;
   color+=base*(.019+.077*upwards)*occ;
   color+=city*(.099+.221*fres+.129*bloom)*(.26+.74*paintMask)*occ;
   color+=tint*(area*(.093+.171*studio)+horizon*.045)*(.14+.86*paintMask)*occ;
   color+=vec3(.15,.26,.38)*pow(max(0.,1.-abs(n.y)),6.)*fres*.28*coat;
   if(surface.x>.5&&glass>.1){
     float border=min(min(abs(uv0.x-.081),abs(uv0.x-.919)),min(abs(uv0.x-.102),abs(uv0.x-.898)));
     color*=.42+.58*smoothstep(.002,.011,border);
     float seat=1.-smoothstep(.88,1.04,pow(abs(x-.355)/.122,4.)+pow(abs(y-.994)/.101,4.));
     color*=1.-seat*.47*(1.-smoothstep(.493,.621,x));
     float seal=smoothstep(.005,.026,1.-abs(uv0.x*2.-1.));
     color*=mix(1.,.72,glass)*seal;
     color+=vec3(.003,.007,.012)*glass;
     color+=vec3(.019,.026,.037)*exp(-sq((uv0.x-.5)/.15))*smoothstep(-.86,-.18,z)*(1.-smoothstep(.24,.76,z));
   }
   if(part<.5){
     // Hood, waist seam, inlets, arch shading and local occlusion under the wing.
     color*=1.-.5*backPanel*exp(-sq((y-.849)/.063))*smoothstep(.41,.70,x);
     color*=1.-.42*exp(-sq((x-.564)/.16)-sq((z+1.692)/.26))*smoothstep(.59,.72,y);
     if(z< -1.852&&y<.397&&coat<.19){
       float bars=smoothstep(.4,.47,abs(fract(y*79.)-.5));
       float ribs=smoothstep(.436,.494,abs(fract(x*38.)-.5));
       color=color*.18+vec3(.024,.029,.041)*(bars+ribs*.55);
     }
     if(z< -1.85&&y>.392&&y<.545){
       float yy=y-.465-.135*(x-.58);
       float lens=pow(abs(x-.618)/.153,3.)+sq(yy/.059);
       float filaments=.86+.14*cos(831.*x)*sin(533.*y);
       if(lens<1.){
          float parking=length(vec2(x-.543,yy)*vec2(.88,1.));
          float turn=length(vec2(x-.66,yy)*vec2(1.05,1.));
          vec3 bulb=vec3(1.,.945,.84)*(.082+1.23*exp(-sq(parking/.02))+.21*exp(-sq((parking-.031)/.004)));
          bulb+=vec3(.96,.27,.021)*(.9*exp(-sq(turn/.027))+.25*exp(-sq((turn-.032)/.007)));
          color=.48*color+city*.32+bulb*filaments*(1.-smoothstep(.76,.985,lens));
          color+=vec3(.11,.166,.22)*exp(-sq((yy-.02)/.006));
       }
     }
     if(sq((z+.811)/.058)+sq((y-.566)/.019)<1.&&x>.71)color=vec3(.66,.145,.007)*(.7+.24*sin(z*489.))+city*.13;
     if(z>1.736&&y>.631&&y<.812&&x>.346){
       float d=min(length(vec2((x-.431)*.94,y-.71)),length(vec2((x-.605)*1.02,y-.71)));
       color+=vec3(.055,.0004,.001)*exp(-sq((d-.051)/.026));
       color*=1.-.66*exp(-sq((d-.072)/.004));
     }
   }
 }
 else if(hero>.5){
   float key=max(0.,dot(n,normalize(vec3(-.6,.85,.4))));
   float edgeLight=exp(-sq((rv.y-.41)/.064));
   color+=studio*(base*(vec3(.26,.26,.29)+key*.41)+vec3(.65,.82,1.)*edgeLight*.26*(.23+coat+glass));
   color+=vec3(.55,.67,.95)*(.018+.072*studio)*exp(-sq((rv.y-.035)/.025))*(glass+coat);
 }
 color+=vec3(1.,.012,.003)*tail*(.034+1.84*pow(al.r,4.)+hero*brake*1.1);
 if(front>.5&&x>.374&&x<.822&&abs(y-${S.frontGlow[1].toFixed(3)})<.074){
 float beam=exp(-sq((x-.59)/.145)-sq((y-${S.frontGlow[1].toFixed(3)})/.039));
 if(style<.5&&hero>.5){
   float d=length(vec2(x-.556,y-.664));
   float bulb=length(vec2(x-.425,y-.658));
   color+=vec3(.78,.89,1.)*(.44*beam+2.6*exp(-sq(d/.026))+.54*exp(-sq((d-.047)/.004))+.64*exp(-sq(bulb/.036)));
   if(x>.714&&y<.706)color+=vec3(.48,.116,.004)*(.8+.2*sin(x*904.));
 }else color+=vec3(.75,.85,1.)*beam*3.9;}
 if(part<.5&&x>.7)color*=1.-rim*(style>3.5?.24:.66);
 if(style<.5&&hero<.5&&rear>.5&&x<.827&&x>.352&&y>.62&&y<.85){
 float d=min(length(vec2(x-.454,y-.731)),length(vec2(x-.718,y-.731)));
 if(d<.087){float ring=exp(-sq((d-.058)/.021));float facets=.85+.15*sin(y*860.)*sin(x*592.);color=mix(vec3(.006,.001,.001),vec3(.138,.002,.003)+vec3(1.92,.025,.004)*facets*ring*(1.+brake*hero*1.7),1.-smoothstep(.076,.085,d));}
 }
 if(style<.5&&hero>.5&&rear>.5&&part<.5){
   float d=min(length(vec2(x-.454,y-.731)),length(vec2(x-.718,y-.731)));
   if(d<.09){
     float ribs=.85+.15*sin(y*860.)*sin(x*592.);
     float glow=.065+.95*exp(-sq((d-.058)/.016))+.45*exp(-sq((d-.039)/.004));
     color=vec3(1.,.013,.002)*glow*ribs*(1.02+brake*1.65)+env*.094;
     color*=1.-.83*smoothstep(.076,.085,d);
   }
 }
 float fog=1.-exp(-.000064*dot(cameraPosition-world,cameraPosition-world));
 color=mix(color,vec3(.009,.018,.036),fog);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  })
  return sh
}

export { paintShader }
