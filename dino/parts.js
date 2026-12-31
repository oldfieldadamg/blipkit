// The parts of the little T. rex: wheels, gears, turbo, supercharger, pipes. Everything is made here from simple shapes.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,se,surface,mesh,fuse} from '../util.js';
import {paint} from '../duck/toy.js';

const once=f=>{const m={};return(k='')=>m[k]||(m[k]=f(k))};
export const ball=(x,y=x,z=x,n=2,s=20,r=14)=>surface(se(x,y,z,n),s,r),cyl=(a,b,h,s=24,open=false)=>new THREE.CylinderGeometry(a,b,h,s,1,open),tor=(R,r,s=36,q=12,arc=TAU)=>new THREE.TorusGeometry(R,r,q,s,arc);
const RX=[-1,-.62,0,0,.62,1];// a box with round edges
export const rb=(x,y,z,R=.04)=>{R=Math.min(R,x/2-1e-4,y/2-1e-4,z/2-1e-4);const h=[x/2-R,y/2-R,z/2-R],g=new THREE.BoxGeometry(5,5,5,5,5,5),p=g.attributes.position,N=g.attributes.normal,a=new V3(),d=new V3();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v+2.5));a.set(...k.map((q,j)=>(q<3?-1:1)*h[j]));d.set(...k.map(q=>RX[q])).normalize();p.setXYZ(i,a.x+d.x*R,a.y+d.y*R,a.z+d.z*R);N.setXYZ(i,d.x,d.y,d.z)}return g};
// ---------- surfaces: painted metal, chrome, rubber. Five special colours stand for the paint job, so a new coat of paint only changes numbers, and can run down from top to bottom
export const A='#010000',B='#020000',J='#030000',D='#040000',K='#050000',BELLY='#060000',TAIL='#070000',HEAD_='#080000';
export const looks=()=>({uOld:{value:Array.from({length:5},()=>new THREE.Color('#fff'))},uNew:{value:Array.from({length:5},()=>new THREE.Color('#fff'))},uWipe:{value:-9},uPat:{value:0},uPatO:{value:0},uMud:{value:0},uFoot:{value:0},uWet:{value:0}});
const HEAD=`varying vec3 vO,vW;uniform vec3 uOld[5],uNew[5];uniform float uWipe,uMud,uFoot,uWet;uniform int uPat,uPatO;
float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ed(float d){float w=fwidth(d)*.8+1e-5;return smoothstep(-w,w,d);}
vec3 coat(vec3 c,vec3 b,vec3 t,vec3 k,int m){vec3 p=vO;if(m==1)return mix(c,b,ed(.034-abs(abs(p.x)-.062))*ed(p.y+.02));
 if(m==2){vec3 q=p*6.5,i=floor(q);float d=9.;for(int a=0;a<8;a++){vec3 g=vec3(a&1,(a>>1)&1,(a>>2)&1)+floor(q-.5)-i,o=i+g;vec3 r=o+.5+.34*(vec3(h1(o),h1(o+7.),h1(o+13.))-.5)-q;d=min(d,length(r)-.2-.17*h1(o+3.));}return mix(c,t,ed(-d));}
 if(m==3){float e=.05+.17*abs(fract(p.y*5.5+.2)-.5)*2.+.05*sin(p.y*19.);float d=p.z+e-.1;return mix(mix(c,k,ed(d+.035)),mix(t,b,smoothstep(.02,.2,d)),ed(d));}
 if(m==4){float d=sin(p.z*27.+sin(p.x*8.)*.9)-.35;return mix(c,mix(c,k,.75),ed(d)*ed(p.y+.05));}
 if(m==5){float h=fract(p.z*1.5+p.y*.7+.1);vec3 r=clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);return mix(vec3(1.),r,.62)*vec3(1.,.93,.97);}
 return c;}
`,BODY=`{float k=floor(vColor.r/.00030353+.5);if(vColor.g+vColor.b<1e-5&&k>.5&&k<8.5){int i=k>5.5?0:int(k)-1;vec3 p=vO,o=uOld[i],n=uNew[i];if(i==0){n=coat(n,uNew[1],uNew[3],uNew[4],uPat);if(uWipe>-5.)o=coat(o,uOld[1],uOld[3],uOld[4],uPatO);
  float b=0.;if(k>7.5){float l=-.118+.085*(1.-smoothstep(-.1,.24,p.z))-.02*smoothstep(.3,.55,p.z);float q=1.-ed(p.y-l);n=mix(n,vec3(.27,.028,.06),q);o=mix(o,vec3(.27,.028,.06),q);}else if(k>6.5)b=1.-ed(p.y/length(p.xy)+.6);else if(k>5.5&&p.z>0.)b=1.-ed(length(vec2(p.x/.275,(p.y+.035)/.35))-1.);n=mix(n,uNew[1],b);o=mix(o,uOld[1],b);}
  float w=vW.y+.03*sin(vW.x*17.)+.02*sin(vW.z*23.+1.);diffuseColor.rgb=uWipe>-5.?mix(o,n,ed(w-uWipe)):n;if(k>5.5&&k<6.5&&p.z>0.&&p.z<.252&&length(p.xy)<.24)diffuseColor.rgb=vec3(.07,.042,.115);}}
 if(uMud>0.){float m=.62*n3(vO*8.)+.38*n3(vO*21.)+.42*(vW.y-uFoot)-.12;float a=smoothstep(0.,.035,uMud*.9-m);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.115,.055)*(.8+.5*n3(vO*30.)),a);}`;
const M0=(o,rim=.3,U)=>{const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.46,metalness:0,envMapIntensity:.85,clearcoat:.5,clearcoatRoughness:.28,...o});m.onBeforeCompile=s=>{if(U){Object.assign(s.uniforms,U);s.vertexShader='varying vec3 vO,vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vW=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=HEAD+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+BODY)}
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float r=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=(diffuseColor.rgb*.6+.22)*r*${rim.toFixed(2)};}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'dino'+rim+!!U;return m};
export const PAINT=M0({}),CHROME=M0({roughness:.2,metalness:1,envMapIntensity:1.25,clearcoat:0},.12),RUBBER=M0({roughness:.82,clearcoat:0,envMapIntensity:.5},.34);
export const mats=U=>({paint:M0({},.3,U),rubber:M0({roughness:.82,clearcoat:0,envMapIntensity:.5},.34,U),chrome:CHROME});const PLAIN={paint:PAINT,rubber:RUBBER,chrome:CHROME};
export const GLASS=new THREE.MeshPhysicalMaterial({color:'#dff7ff',transparent:true,opacity:.2,roughness:.05,envMapIntensity:1.7,depthWrite:false,clearcoat:1});
export const INK='#3a2a3f',TYRE='#443f52',STEEL='#dfe4ee',SUN='#ffc934',SEA='#27c3c2',CREAM='#fff0d6';
// a flat ring turned from a drawn outline: [[radius, sideways], ...]. It turns round the x axis, like an axle
export const lathe=(L,s=48)=>new THREE.LatheGeometry(L.map(([r,x])=>new THREE.Vector2(r,x)),s).rotateZ(-Math.PI/2);
const tyreG=(R,r,w,n=2.6,s=64,wave=0,teeth=0)=>{const m=(R+r)/2,h=(R-r)/2,L=[];for(let i=0;i<=26;i++){const a=i/26*TAU+Math.PI,c=Math.cos(a),q=Math.sin(a);L.push([m+Math.sign(c)*Math.abs(c)**(2/n)*h,-Math.sign(q)*Math.abs(q)**(2/n)*w/2])}return lathe(L.reverse(),s)};
const around=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*TAU,i)).flat(1);
const at=(g,c,x,R,a,s=1)=>[g,c,x,Math.cos(a)*R,Math.sin(a)*R,a,0,0,s];
// a hub: a bowl, a ring and five nuts, on both sides
const hub=(r,w,c=SEA,d=SUN)=>[[lathe([[0,w/2-.02],[r*.35,w/2-.018],[r*.55,w/2-.045],[r*.86,w/2-.04],[r,w/2+.004],[r+.012,w/2-.02],[r+.012,-w/2+.02],[r,-w/2-.004],[r*.86,-w/2+.04],[r*.55,-w/2+.045],[r*.35,-w/2+.018],[0,-w/2+.02]].reverse(),40),c],...[-1,1].flatMap(s=>[[ball(.02,r*.34,r*.34,2.4,10,18),d,s*(w/2-.008),0,0],...around(5,a=>[at(ball(.014,r*.12,r*.12,2.3,8,10),'#fff',s*(w/2-.034),r*.7,a)])])];
// ---------- the wheels. r: how big, b: how much it bounces, g: how it grips, v: how fast
export const WHEEL={
  road:{r:.27,w:.21,b:.25,v:1,make(){return[[fuse([[tyreG(.27,.15,.21),TYRE],...around(16,a=>[at(ball(.046,.022,.03,3.2,18,12),'#5a5468',-.05,.257,a),at(ball(.046,.022,.03,3.2,18,12),'#5a5468',.05,.257,a+.196)])]),'rubber'],[fuse(hub(.155,.2)),'paint']]}},
  monster:{r:.37,w:.27,b:.6,v:.85,make(){return[[fuse([[tyreG(.345,.17,.27,2.3),TYRE],...around(13,a=>[at(ball(.062,.045,.052,3.2,18,14),TYRE,-.072,.335,a),at(ball(.062,.045,.052,3.2,18,14),TYRE,.072,.335,a+.24),at(ball(.026,.05,.036,3,14,12),'#575166',-.135,.29,a+.24),at(ball(.026,.05,.036,3,14,12),'#575166',.135,.29,a)])]),'rubber'],[fuse(hub(.18,.25,SUN,'#ff5b4d')),'paint']]}},
  ball:{r:.31,w:.34,b:1.5,v:.95,make(){const K=['#ff5b6e','#fff6e2','#38b6ff','#fff6e2','#ffc934','#fff6e2'];return[[fuse([[ballG(.31,.17,K),''],...[-1,1].map(s=>[ball(.03,.06,.06,2.3,12,16),'#ffffff',s*.166,0,0])]),'paint']]}},
  donut:{r:.28,w:.21,b:.7,v:1,make(){let i=0;const K=['#ffd23f','#5cc8ff','#7ee081','#fff','#ff8a3d','#b28bff'];return[[donutG(),ICE],[fuse([...[-1,1].flatMap(s=>around(17,(a,j)=>[[ball(.012,.03,.012,2.2,6,8),K[i++%6],s*(.108-.016*Math.abs(j%3-1)),Math.cos(a)*(.185+.045*(j%3-1)),Math.sin(a)*(.185+.045*(j%3-1)),j*1.9,0,0]])),[lathe([[0,.05],[.085,.05],[.095,.03],[.095,-.03],[.085,-.05],[0,-.05]].reverse(),24),SUN]]),'paint']]}},
  cog:{r:.29,w:.17,b:.15,v:.9,make(){return[[fuse([[gearG(13,.255,.05,.16,.1).rotateY(Math.PI/2),SUN],...[-1,1].flatMap(s=>[[ball(.03,.075,.075,2.4,12,18),'#ff5b4d',s*.07,0,0],...around(6,a=>[at(ball(.012,.03,.03,2.2,8,10),CREAM,s*.082,.16,a)])])]),'paint']]}},
  paddle:{r:.32,w:.26,b:.4,v:.9,make(){return[[fuse([[tyreG(.235,.15,.12,2.4),'#3f8cff'],...around(8,a=>[at(ball(.13,.062,.024,3.4,22,14),'#ff9d3c',0,.262,a)]),...hub(.155,.15,'#fff6e2','#ff5b4d')]),'paint']]}},
  melon:{r:.29,w:.17,b:.5,v:1,make(){const h=.085;return[[fuse([[lathe([[0,h],[.215,h],[.235,h-.006],[.24,h-.02],[.24,-h+.02],[.235,-h+.006],[.215,-h],[0,-h]].reverse(),48),'#ff5668'],...[-1,1].map(s=>[tor(.247,.02,48,8).scale(1,1,.6).rotateY(Math.PI/2),'#f4ffe0',s*(h-.012),0,0]),[tyreG(.29,.232,.17,3.4),'#3fb866'],...around(12,a=>[at(ball(.082,.009,.02,3,12,8),'#2a9150',0,.285,a)]),...[-1,1].flatMap(s=>[...around(9,a=>[[ball(.01,.026,.013,2,8,8),INK,s*(h+.002),Math.cos(a)*.165,Math.sin(a)*.165,a,0,0]]),...around(5,a=>[[ball(.01,.026,.013,2,8,8),INK,s*(h+.002),Math.cos(a+.3)*.09,Math.sin(a+.3)*.09,a+.3,0,0]])])]),'paint']]}},
  flower:{r:.3,w:.18,b:.8,v:1,make(){return[[fuse([...around(8,(a,i)=>[at(ball(.09,.105,.085,2.4,18,14),i%2?'#ff9ed0':'#ffffff',0,.195,a)]),[cyl(.17,.17,.12,30).rotateZ(Math.PI/2),'#ff9ed0'],...[-1,1].flatMap(s=>[[ball(.04,.105,.105,2.2,14,20),SUN,s*.075,0,0],...around(7,a=>[[ball(.012,.014,.014,2,8,6),'#ff9d3c',s*.112,Math.cos(a)*.052,Math.sin(a)*.052]])])]),'paint']]}},
  disco:{r:.31,w:.32,b:.6,v:1.1,make(){const L=[],C=['#ffd6f2','#cfe9ff','#fff3c4','#d9ffe6','#e6dcff','#ffffff'];let i=0;for(let r=0;r<9;r++){const e=(r-4)/9*Math.PI*.94,q=Math.cos(e),n=Math.max(5,Math.round(q*22)),g=ball(.036,.009,q*.285*Math.PI/n*.9,5,6,6);for(let k=0;k<n;k++){const a=(k+r%2*.5)/n*TAU;L.push([g,C[(i++*7+r*3)%6],Math.sin(e)*.152,Math.cos(a)*q*.288,Math.sin(a)*q*.288,a,0,-e])}}return[[fuse(L),'chrome'],[fuse([[ball(.145,.283,.283,2.1,30,20),'#8f86b8'],...[-1,1].map(s=>[ball(.02,.05,.05,2.3,10,14),'#ff5fa8',s*.152,0,0])]),'paint']]}}};
// a beach ball: six stripes, each exactly ten faces wide
function ballG(R,h,K){const t=surface(se(R,h,R,2.3),60,26).rotateZ(-Math.PI/2).toNonIndexed(),q=new THREE.Color(),N=t.attributes.position,k=new Float32Array(N.count*3);for(let i=0;i<N.count;i+=3){let y=0,z=0;for(let j=0;j<3;j++){y+=N.getY(i+j);z+=N.getZ(i+j)}q.set(K[Math.floor((Math.atan2(z,y)/TAU+1)%1*6)%6]);for(let j=0;j<3;j++)q.toArray(k,(i+j)*3)}t.setAttribute('color',new THREE.BufferAttribute(k,3));return t}
const wav=a=>.034+.014*Math.sin(a*7)+.009*Math.sin(a*4+1),ICE=paint({color:'#e2a35e',roughness:.46},'float a=atan(p.y,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,cI,ed(abs(p.x)-.034-.014*sin(a*7.)-.009*sin(a*4.+1.)));',{cI:'#ff86b6'},.34);
function donutG(){const g=tyreG(.28,.09,.2,2.1,96),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),a=Math.atan2(p.getY(i),p.getZ(i));p.setX(i,x+Math.sign(x)*.009*smooth(-.004,.02,Math.abs(x)-wav(a)))}g.computeVertexNormals();return g}
const wheelM=once(k=>WHEEL[k].make());
export const wheel=(k,M=PLAIN)=>{const g=new THREE.Group();for(const[a,m]of wheelM(k))g.add(mesh(a,M[m]||m));return g};
// ---------- gears. n teeth, r: to the middle of the teeth, h: how tall a tooth is
export function gearG(n,r,h,d,hole=0){const s=new THREE.Shape(),st=TAU/n;for(let i=0;i<n;i++){const a=i*st;for(const[u,q]of[[-.29,-.5],[-.17,.5],[.17,.5],[.29,-.5]]){const R=r+q*h,x=Math.cos(a+u*st)*R,y=Math.sin(a+u*st)*R;i||u!==-.29?s.lineTo(x,y):s.moveTo(x,y)}}s.closePath();if(hole){const c=new THREE.Path();c.absarc(0,0,hole*.4,0,TAU,true);s.holes.push(c)}
  const b=Math.min(.014,h*.3);return new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:20}).translate(0,0,-d/2+b)}
export const TOOTH=.0185,GEAR={big:{n:12,c:'#ffc934',d:'#ff9d3c'},mid:{n:9,c:'#27c3c2',d:'#8ff0e4'},small:{n:7,c:'#ff7ab0',d:'#ffc3dc'}},pitch=k=>GEAR[k].n*TOOTH/2;
// five kinds. Each plays its own part of the engine's song: the big one the bass, the middle one the chords, the small one the tune
export const KIND=['cog','flower','star','heart','cookie'],HUES={cog:[['#ffc934','#ff9d3c'],['#27c3c2','#8ff0e4'],['#ff7ab0','#ffc3dc']],flower:[['#ff9ed0','#ffd23f'],['#b9a2ff','#ffd23f'],['#ffffff','#ffd23f']],star:[['#5f7dff','#ffe14a'],['#7a5cf0','#ffe14a'],['#3fb8ff','#ffe14a']],heart:[['#ff5b6e','#fff0f3'],['#ff8fab','#ffffff'],['#ffc2d0','#ff5b6e']],cookie:[['#d9984e','#6b3d26'],['#ecc07e','#ff86b6'],['#8a5232','#ffe9c9']]};
const heartG=r=>{const h=new THREE.Shape();h.moveTo(0,-r);h.bezierCurveTo(-r*1.75,.05*r,-r*1.05,1.4*r,0,.62*r);h.bezierCurveTo(r*1.05,1.4*r,r*1.75,.05*r,0,-r);return new THREE.ExtrudeGeometry(h,{depth:.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.006,bevelSegments:2,curveSegments:10})};
const starG=(r,q=.5)=>{const h=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*TAU+Math.PI/2,R=i%2?r*q:r;i?h.lineTo(Math.cos(a)*R,Math.sin(a)*R):h.moveTo(Math.cos(a)*R,Math.sin(a)*R)}h.closePath();return new THREE.ExtrudeGeometry(h,{depth:.008,bevelEnabled:true,bevelSize:.005,bevelThickness:.006,bevelSegments:2})};
const gearM=once(q=>{const[k,t]=q.split('.'),{n}=GEAR[k],[c,d]=HUES[t][['big','mid','small'].indexOf(k)],r=pitch(k),L=[[gearG(n,r,.034,.052),c]],ax=[ball(r*.22,r*.22,.022,2.4,16,10),STEEL,0,0,.028];
  if(t==='cog')L.push([tor(r*.62,.009,30,8),d,0,0,.026],[ball(r*.3,r*.3,.03,2.6,18,10),d,0,0,.02],...(n>7?around(n>10?6:4,a=>[[ball(r*.12,r*.12,.008,2.2,10,8),INK,Math.cos(a)*r*.46,Math.sin(a)*r*.46,.026]]):[]));
  if(t==='flower')L.push(...around(6,a=>[[ball(r*.24,r*.2,.013,2,14,8),'#ffffff',Math.cos(a)*r*.42,Math.sin(a)*r*.42,.026,0,0,a]]),[ball(r*.28,r*.28,.028,2.2,16,10),d,0,0,.024]);
  if(t==='star')L.push([starG(r*.74),d,0,0,.02],ax);if(t==='heart')L.push([heartG(r*.5),d,0,-r*.06,.02]);
  if(t==='cookie')L.push([ball(r*.74,r*.74,.012,2.4,22,8),k==='mid'?'#ffb3d1':c,0,0,.026],...around(n>7?7:5,(a,i)=>[[ball(.013,.013,.01,2.1,8,6),d,Math.cos(a)*r*(i%2?.56:.34),Math.sin(a)*r*(i%2?.56:.34),.034]]),[ball(.013,.013,.01,2.1,8,6),d,0,0,.036]);return fuse(L)});
export const gear=(k,t='cog')=>{const m=mesh(gearM(k+'.'+t),PAINT);m.userData.k=k;return m};
// ---------- pipes: a short chrome bend with a wide mouth
export const pipeG=once(k=>{const[r,h]=k.split(',').map(Number);return fuse([[lathe([[r*1.25,0],[r*1.25,.03],[r,.045],[r*.96,h*.72],[r*1.22,h],[r*1.1,h+.012],[r*.8,h-.02],[r*.74,h*.6]],26).rotateZ(Math.PI/2),STEEL],[cyl(r*.8,r*.8,.01,20),INK,0,h*.62,0]])});
// ---------- the turbo: a snail of metal with a fan in its mouth. userData.fan turns
const snail=once(()=>{const N=54,M=16,Pp=[],I=[];for(let i=0;i<=N;i++){const u=i/N,a=u*TAU*1.02-.2,R=.088+.035*u,r=.028+.042*u;for(let j=0;j<=M;j++){const b=j/M*TAU;Pp.push(Math.cos(a)*(R+Math.cos(b)*r),Math.sin(a)*(R+Math.cos(b)*r),Math.sin(b)*r*1.1)}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setIndex(I);g.computeVertexNormals();
  const e=TAU*1.02-.2,x=Math.cos(e)*.123,y=Math.sin(e)*.123;return fuse([[g,STEEL],[cyl(.074,.07,.12,24),STEEL,x-Math.sin(e)*.05,y+Math.cos(e)*.05,0,0,0,e],[tor(.078,.014,26,10),'#ffd766',x-Math.sin(e)*.11,y+Math.cos(e)*.11,0,Math.PI/2,0,0],[lathe([[.06,.0],[.066,.055],[.082,.085],[.094,.09],[.09,.075],[.075,.03]].map(([r,z])=>[r,z]),30).rotateY(-Math.PI/2),STEEL]])});
const fanG=once(()=>fuse([[ball(.02,.02,.026,2),SUN,0,0,.012],...around(7,a=>[[ball(.017,.034,.005,2.4,10,8),SEA,Math.cos(a)*.036,Math.sin(a)*.036,0,0,.55,a-Math.PI/2]])]));
export const turbo=()=>{const g=new THREE.Group(),f=mesh(fanG(),PAINT,0,0,.062);g.add(mesh(snail(),CHROME),mesh(cyl(.062,.062,.02,24).rotateX(Math.PI/2),HOLE,0,0,.03,false),f);g.userData.fan=f;return g};
export const HOLE=M0({vertexColors:false,color:'#4a3750',roughness:.9,clearcoat:0,envMapIntensity:.25},.1);
// ---------- the supercharger: a big scoop with three mouths on a blower. userData.flaps open when it roars, .belt turns
const lipG=once(()=>fuse([[tor(.05,.0095,26,8),SUN]]));
const blow=once(()=>fuse([[ball(.125,.052,.15,6,26,18),STEEL,0,.05,0],...[-.09,-.03,.03,.09].map(z=>[ball(.128,.058,.012,6,22,14),'#c4cad8',0,.052,z]),[ball(.1,.03,.12,6,20,12),'#c4cad8',0,.115,0]]));
const scoop=once(()=>fuse([[ball(.18,.075,.125,5,36,22),STEEL,0,.2,.0],[ball(.186,.012,.13,5,30,10),SUN,0,.137,0]]));
export const charger=()=>{const g=new THREE.Group();g.add(mesh(blow(),CHROME),mesh(scoop(),CHROME));const F=[-1,0,1].map(i=>{const h=mesh(ball(.05,.05,.02,2.3,20,12),HOLE,i*.108,.202,.114,false),f=mesh(ball(.042,.042,.007,2.2,18,10),PAINTED('#ff4f43'),i*.108,.202,.131);g.add(h,mesh(lipG(),PAINT,i*.108,.202,.128),f);return f});const w=mesh(fuse([[tor(.045,.016,24,10),TYRE],[ball(.036,.036,.015,2.3,16,8),SUN]]),PAINT,0,.055,.163);g.add(w);g.userData={flaps:F,belt:w};return g};
const one=once(c=>M0({vertexColors:false,color:c}));export function PAINTED(c){return one(c)}
// ---------- the spring in a leg
export const springG=once(()=>{class C extends THREE.Curve{getPoint(t,o=new V3()){const a=t*TAU*4.5;return o.set(Math.cos(a)*.052,t-.5,Math.sin(a)*.052)}}return fuse([[new THREE.TubeGeometry(new C(),90,.0125,7),D]])});

// ---------- a propeller for the head, a horn for the shoulder, rings that turn smoke into soap bubbles
export const prop=()=>{const g=new THREE.Group(),r=mesh(propG(),PAINT,0,.125,0);g.add(mesh(stemG(),PAINT),r);g.userData.spin=r;return g};
const stemG=once(()=>fuse([[ball(.075,.035,.075,2.3,20,10),SEA],[cyl(.014,.014,.13,12),STEEL,0,.06,0]])),propG=once(()=>fuse([...[0,1,2].map(i=>[ball(.125,.012,.04,2.4,20,10).translate(.135,0,0),['#ff5b6e','#ffd23f','#5cb8ff'][i],0,0,0,.24,i/3*TAU,0]),[ball(.035,.03,.035),'#fff6e2']]));
const hornM=once(()=>{const c=new THREE.CatmullRomCurve3([[0,-.06,-.1],[.03,-.02,-.02],[.02,.03,.05],[.03,.05,.16]].map(p=>new V3(...p)));return fuse([[new THREE.TubeGeometry(c,30,.022,12),SUN],[lathe([[.02,0],[.03,.03],[.05,.065],[.09,.09],[.1,.092],[.092,.083],[.05,.055],[.025,.02]],28).rotateY(-Math.PI/2),SUN,.03,.05,.15],[ball(.05,.05,.055,2.1,18,14),'#ff5b4d',0,-.07,-.14]])});export const horn=()=>mesh(hornM(),PAINT);
export const ringG=once(()=>fuse([[tor(.052,.012,26,10),'#ff7ab0'],[tor(.052,.006,26,8).translate(0,0,.012),'#ffffff']]));
// ---------- tools
export const wrenchG=once(()=>fuse([[cyl(.05,.05,.22,20).rotateX(Math.PI/2),'#ffc934',0,0,.02],[ball(.062,.062,.05,3,18,14),'#ff5b4d',0,0,.13],[cyl(.026,.032,.1,16).rotateX(Math.PI/2),STEEL,0,0,-.13],[ball(.032,.085,.04,3,14,14),'#4a3d5c',0,-.09,.09,.2,0,0],[ball(.012,.024,.018,2.4,8,8),'#ff5b4d',0,-.055,.045]]));
export const canG=once(()=>fuse([[ball(.1,.07,.1,3.2,24,16),'#ff6b57',0,.07,0],[lathe([[.1,0],[.075,.05],[.03,.085],[.0,.09]].reverse(),24).rotateZ(Math.PI/2),STEEL,0,.12,0],[cyl(.008,.016,.24,10),STEEL,.08,.27,0,0,0,-.75],[tor(.05,.012,20,8,Math.PI*1.1),INK,-.1,.09,0,0,0,1.4],[ball(.035,.035,.006,2,12,6),'#ffe14a',0,.07,.1]]));
export const pumpG=once(()=>fuse([[ball(.11,.02,.07,4,18,8),INK,0,.02,0],[cyl(.045,.045,.26,20),'#5cb8ff',0,.16,0],[tor(.046,.01,20,8).rotateX(Math.PI/2),'#fff',0,.28,0]])),pumpH=once(()=>fuse([[cyl(.014,.014,.24,10),STEEL,0,0,0],[ball(.1,.022,.022,3,16,8),'#ff5b4d',0,.12,0]]));
export const bottleG=once(c=>fuse([[ball(.075,.1,.075,3,22,16),c,0,.1,0],[ball(.03,.05,.03,2.6,14,10),c,0,.2,0],[cyl(.032,.032,.035,16),'#fff',0,.255,0],[ball(.05,.04,.012,2.4,14,8),'#fff',0,.1,.068],[ball(.018,.024,.008,2,10,8),c,0,.1,.08]]));
export const spongeG=once(()=>fuse([[ball(.13,.06,.085,4.5,20,14),'#ffd84a'],...Array.from({length:9},(_,i)=>[ball(.014,.006,.014,2,8,6),'#e8b02a',(i%3-1)*.07+.01*(i%2),.058,(Math.floor(i/3)-1)*.045])]));
