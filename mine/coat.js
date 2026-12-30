// The coat of a pet that a child has put together: two colours, a pattern and real fur. All of it is one paint with dials, so nothing has to be prepared anew when a dial is turned.
import * as THREE from 'three';
export const PATTERNS=['plain','spots','stripes','patches','hearts','stars','drip','sprinkles','rainbow','galaxy'];
// aK, given with every shape: x how much of the second colour, y how much skin (inside of an ear, paw pads), z how long the fur is, w how light (belly, muzzle)
const HEAD=`
uniform vec3 uA,uB,uPink;uniform float uPat,uT,uWet,uShade,uMud;varying vec4 vK;varying vec3 vP;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h31(p),h31(p+17.3),h31(p+41.7));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 rain(float t){return .62+.38*cos(6.2832*(t+vec3(0.,.33,.67)));}
// round dots, each a little different: how deep inside the nearest one, and which one it is
float dots(vec3 p,float r,out vec3 id){vec3 c=floor(p);float b=-1.;id=c;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=c+vec3(x,y,z),q=h33(g);float d=r*(.55+.6*q.x)-length(g+.25+.5*q-p);if(d>b){b=d;id=g;}}return b;}
float heart(vec2 p){p*=1.15;p.y+=.12;float a=abs(p.x);return .42-length(vec2(p.x,p.y*1.15-.62*sqrt(a+.001)));}
float star(vec2 p){float a=atan(p.x,p.y),k=6.2832/5.;a=mod(a+k*.5,k)-k*.5;vec2 q=length(p)*vec2(cos(a),abs(sin(a)));return .46-(q.x*.80+q.y*.95);}
vec3 coat(out float glow){glow=0.;vec3 p=vP,a=uA;float aa=.02,on=0.;int k=int(uPat+.5);vec3 id;
  if(k==1){on=smoothstep(-aa,aa,dots(p*4.6,.42,id));}
  else if(k==2){float s=sin((p.y*1.+abs(p.x)*.28)*21.+n3(p*5.)*2.2);on=smoothstep(.15,.45,s)*smoothstep(.34,.1,p.z-.1);}
  else if(k==3){on=smoothstep(.53,.57,n3(p*2.9+4.2));}
  else if(k==4||k==5){float r=length(p.xz);vec2 q=vec2(atan(p.x,p.z)*.42,p.y)*5.4;q.x+=mod(floor(q.y),2.)*.5;vec2 c=floor(q),f=fract(q)-.5;vec3 w=h33(vec3(c,3.));f+=(w.xy-.5)*.2;float t=(w.z-.5)*1.1;f=mat2(cos(t),-sin(t),sin(t),cos(t))*f*(1.3+.5*w.x);on=smoothstep(-aa,aa,k==4?heart(f):star(f))*smoothstep(.1,.2,r);}
  else if(k==6){float t=atan(p.x,p.z);on=smoothstep(-.012,.012,p.y-.13-.07*sin(t*7.)-.045*sin(t*4.+1.3));}
  else if(k==7){vec3 q=p*8.5,c=floor(q),w=h33(c),d=normalize(w-.5),f=q-c-.5;float l=length(f-d*clamp(dot(f,d),-.26,.26));on=smoothstep(.17,.11,l)*step(.2,w.y);a=mix(uA,rain(w.x*3.+.1),on);on=0.;}
  else if(k==8){a=mix(rain(p.y*1.15+.08*sin(atan(p.x,p.z)*2.)+.1),vec3(1.),.18);}
  else if(k==9){float n=n3(p*3.2+vec3(0.,uT*.05,0.)),m=n3(p*6.+9.);a=mix(vec3(.10,.07,.32),mix(vec3(.42,.16,.62),vec3(.12,.42,.78),m),smoothstep(.35,.75,n));vec3 q=p*15.,c=floor(q),w=h33(c);float s=smoothstep(.2,.03,length(q-c-.3-.4*w))*step(.8,w.x);s*=.55+.45*sin(uT*2.5+w.y*30.);a+=s*1.3;glow=s+.12;}
  vec3 c=mix(a,uB,on);c=mix(c,k==9?mix(uB,vec3(.75,.55,1.),.35):uB,vK.x);c=mix(c,mix(uA,vec3(1.,.985,.95),k==9?.35:.8),vK.w);if(vK.x+vK.w>.5)glow*=.15;c=mix(c,uPink,vK.y);if(uMud>.01)c=mix(c,vec3(.36,.20,.11),smoothstep(.93-.38*uMud,.98-.38*uMud,n3(p*6.5+2.7))*.85);return c;}
`;
const VERT='attribute vec4 aK;varying vec4 vK;varying vec3 vP;uniform float uLen,uN,uWet;uniform vec3 uSway;varying float vL;\n';
// one set of dials for one pet: skin is what lies underneath, fur the layers of hair above it
export function coat(){const u={uA:{value:new THREE.Color('#ffb0c8')},uB:{value:new THREE.Color('#fff4e6')},uPink:{value:new THREE.Color('#ff9fb4')},uPat:{value:0},uT:{value:0},uWet:{value:0},uMud:{value:0},uShade:{value:1},uLen:{value:.06},uN:{value:14},uSway:{value:new THREE.Vector3()}};
  const make=fur=>{const m=new THREE.MeshStandardMaterial({roughness:.72,metalness:0,envMapIntensity:.6});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader=VERT+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vK=aK;vP=position;vL=0.;${fur?`vL=(float(gl_InstanceID)+1.)/uN;float ln=uLen*aK.z*(1.-uWet*.72);transformed+=normal*ln*vL+(uSway+vec3(0.,-.3-uWet*.5,0.))*ln*vL*vL;`:''}`);
      s.fragmentShader=HEAD+'varying float vL;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        ${fur?`if(vK.z<.06)discard;{vec3 q=vP*64.+sin(vP.yzx*31.+vP.zxy*17.)*1.3,c=floor(q);float h=h31(c+.5),tuft=.55+.45*n3(vP*19.);vec3 o=h33(c+7.)*.34+.33;float d=length(q-c-o);if(vL>(.45+.55*h)*tuft*1.12||d>mix(.74,.16,vL))discard;}`:''}
        float gl;diffuseColor.rgb=coat(gl);diffuseColor.rgb*=mix(1.,${fur?'mix(.80,1.10,vL)':'mix(1.,.86,step(.06,vK.z))'},uShade);diffuseColor.rgb*=1.-.32*uWet*(1.-vK.y);`).replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*gl*.9;{vec3 V=normalize(vViewPosition);float r=pow(1.-saturate(dot(normal,V)),3.);outgoingLight+=(diffuseColor.rgb*.65+.22)*r*${fur?'.42':'.34'};}
        #include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'coat'+(fur?'fur':'skin');return m};
  return{u,skin:make(false),fur:make(true)}}
// gives a shape its aK. f(p,n) -> [second colour, skin, fur, light]
export function dress(g,f){const p=g.attributes.position,n=g.attributes.normal,k=new Float32Array(p.count*4),a=new THREE.Vector3(),b=new THREE.Vector3();for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);b.fromBufferAttribute(n,i);const v=f(a,b);k[i*4]=v[0];k[i*4+1]=v[1];k[i*4+2]=v[2];k[i*4+3]=v[3]}g.setAttribute('aK',new THREE.BufferAttribute(k,4));return g}
export const LAYERS=14;const I=new THREE.Matrix4();
// a piece of the pet: the skin, and its hair
export function piece(c,g,hair=true){const o=new THREE.Mesh(g,c.skin);o.castShadow=o.receiveShadow=true;if(hair){const h=new THREE.InstancedMesh(g,c.fur,LAYERS);for(let i=0;i<LAYERS;i++)h.setMatrixAt(i,I);h.receiveShadow=true;h.castShadow=false;h.userData.hair=1;h.raycast=()=>{};o.add(h)}return o}
