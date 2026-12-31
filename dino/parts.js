// The parts of the little T. rex: wheels, gears, turbo, supercharger, pipes. Everything is made here from simple shapes.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,se,surface,mesh,fuse} from '../util.js';
import {paint} from '../duck/toy.js';
const once=f=>{const m={};return(k='')=>m[k]||(m[k]=f(k))};
export const ball=(x,y=x,z=x,n=2,s=20,r=14)=>surface(se(x,y,z,n),s,r),cyl=(a,b,h,s=24,open=false)=>new THREE.CylinderGeometry(a,b,h,s,1,open),tor=(R,r,s=36,q=12,arc=TAU)=>new THREE.TorusGeometry(R,r,q,s,arc);
// ---------- three kinds of surface: painted metal, chrome, rubber
const P=(o,rim=.3)=>{const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.46,metalness:0,envMapIntensity:.85,clearcoat:.5,clearcoatRoughness:.28,...o});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float r=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=(diffuseColor.rgb*.6+.22)*r*${rim.toFixed(2)};}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'dino'+rim;return m};
export const PAINT=P({}),CHROME=P({roughness:.2,metalness:1,envMapIntensity:1.25,clearcoat:0},.12),RUBBER=P({roughness:.82,clearcoat:0,envMapIntensity:.5},.34);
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
  road:{r:.27,w:.21,b:.25,v:1,make(){return[[fuse([[tyreG(.27,.15,.21),TYRE],...around(16,a=>[at(ball(.046,.022,.03,3.2,18,12),'#5a5468',-.05,.257,a),at(ball(.046,.022,.03,3.2,18,12),'#5a5468',.05,.257,a+.196)])]),RUBBER],[fuse(hub(.155,.2)),PAINT]]}},
  monster:{r:.37,w:.27,b:.6,v:.85,make(){return[[fuse([[tyreG(.345,.17,.27,2.3),TYRE],...around(13,a=>[at(ball(.062,.045,.052,3.2,18,14),TYRE,-.072,.335,a),at(ball(.062,.045,.052,3.2,18,14),TYRE,.072,.335,a+.24),at(ball(.026,.05,.036,3,14,12),'#575166',-.135,.29,a+.24),at(ball(.026,.05,.036,3,14,12),'#575166',.135,.29,a)])]),RUBBER],[fuse(hub(.18,.25,SUN,'#ff5b4d')),PAINT]]}},
  ball:{r:.31,w:.34,b:1.5,v:.95,make(){const K=['#ff5b6e','#fff6e2','#38b6ff','#fff6e2','#ffc934','#fff6e2'];return[[fuse([[ballG(.31,.17,K),''],...[-1,1].map(s=>[ball(.03,.06,.06,2.3,12,16),'#ffffff',s*.166,0,0])]),PAINT]]}},
  donut:{r:.28,w:.21,b:.7,v:1,make(){let i=0;const K=['#ffd23f','#5cc8ff','#7ee081','#fff','#ff8a3d','#b28bff'];return[[donutG(),ICE],[fuse([...[-1,1].flatMap(s=>around(17,(a,j)=>[[ball(.012,.03,.012,2.2,6,8),K[i++%6],s*(.108-.016*Math.abs(j%3-1)),Math.cos(a)*(.185+.045*(j%3-1)),Math.sin(a)*(.185+.045*(j%3-1)),j*1.9,0,0]])),[lathe([[0,.05],[.085,.05],[.095,.03],[.095,-.03],[.085,-.05],[0,-.05]].reverse(),24),SUN]]),PAINT]]}},
  cog:{r:.29,w:.17,b:.15,v:.9,make(){return[[fuse([[gearG(13,.255,.05,.16,.1).rotateY(Math.PI/2),SUN],...[-1,1].flatMap(s=>[[ball(.03,.075,.075,2.4,12,18),'#ff5b4d',s*.07,0,0],...around(6,a=>[at(ball(.012,.03,.03,2.2,8,10),CREAM,s*.082,.16,a)])])]),PAINT]]}},
  paddle:{r:.32,w:.26,b:.4,v:.9,make(){return[[fuse([[tyreG(.235,.15,.12,2.4),'#3f8cff'],...around(8,a=>[at(ball(.13,.062,.024,3.4,22,14),'#ff9d3c',0,.262,a)]),...hub(.155,.15,'#fff6e2','#ff5b4d')]),PAINT]]}}};
// a beach ball: six stripes, each exactly ten faces wide
function ballG(R,h,K){const t=surface(se(R,h,R,2.3),60,26).rotateZ(-Math.PI/2).toNonIndexed(),q=new THREE.Color(),N=t.attributes.position,k=new Float32Array(N.count*3);for(let i=0;i<N.count;i+=3){let y=0,z=0;for(let j=0;j<3;j++){y+=N.getY(i+j);z+=N.getZ(i+j)}q.set(K[Math.floor((Math.atan2(z,y)/TAU+1)%1*6)%6]);for(let j=0;j<3;j++)q.toArray(k,(i+j)*3)}t.setAttribute('color',new THREE.BufferAttribute(k,3));return t}
const wav=a=>.034+.014*Math.sin(a*7)+.009*Math.sin(a*4+1),ICE=paint({color:'#e2a35e'},'float a=atan(p.y,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,cI,ed(abs(p.x)-.034-.014*sin(a*7.)-.009*sin(a*4.+1.)));',{cI:'#ff86b6'},.34);
function donutG(){const g=tyreG(.28,.09,.2,2.1,96),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),a=Math.atan2(p.getY(i),p.getZ(i));p.setX(i,x+Math.sign(x)*.009*smooth(-.004,.02,Math.abs(x)-wav(a)))}g.computeVertexNormals();return g}
const wheelM=once(k=>WHEEL[k].make());
export const wheel=k=>{const g=new THREE.Group();for(const[a,m]of wheelM(k))g.add(mesh(a,m));return g};
// ---------- gears. n teeth, r: to the middle of the teeth, h: how tall a tooth is
export function gearG(n,r,h,d,hole=0){const s=new THREE.Shape(),st=TAU/n;for(let i=0;i<n;i++){const a=i*st;for(const[u,q]of[[-.29,-.5],[-.17,.5],[.17,.5],[.29,-.5]]){const R=r+q*h,x=Math.cos(a+u*st)*R,y=Math.sin(a+u*st)*R;i||u!==-.29?s.lineTo(x,y):s.moveTo(x,y)}}s.closePath();if(hole){const c=new THREE.Path();c.absarc(0,0,hole*.4,0,TAU,true);s.holes.push(c)}
  const b=Math.min(.014,h*.3);return new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:20}).translate(0,0,-d/2+b)}
export const TOOTH=.0185,GEAR={big:{n:12,c:'#ffc934',d:'#ff9d3c'},mid:{n:9,c:'#27c3c2',d:'#8ff0e4'},small:{n:7,c:'#ff7ab0',d:'#ffc3dc'}},pitch=k=>GEAR[k].n*TOOTH/2;
const gearM=once(k=>{const{n,c,d}=GEAR[k],r=pitch(k);return fuse([[gearG(n,r,.034,.052),c],[tor(r*.62,.009,30,8),d,0,0,.026],[ball(r*.3,r*.3,.03,2.6,18,10),d,0,0,.02],...(n>7?around(n>10?6:4,a=>[[ball(r*.12,r*.12,.008,2.2,10,8),INK,Math.cos(a)*r*.46,Math.sin(a)*r*.46,.026]]):[])])});
export const gear=k=>{const m=mesh(gearM(k),PAINT);m.userData.k=k;return m};
// ---------- pipes: a short chrome bend with a wide mouth
export const pipeG=once(k=>{const[r,h]=k.split(',').map(Number);return fuse([[lathe([[r*1.25,0],[r*1.25,.03],[r,.045],[r*.96,h*.72],[r*1.22,h],[r*1.1,h+.012],[r*.8,h-.02],[r*.74,h*.6]],26).rotateZ(Math.PI/2),STEEL],[cyl(r*.8,r*.8,.01,20),INK,0,h*.62,0]])});
// ---------- the turbo: a snail of metal with a fan in its mouth. userData.fan turns
const snail=once(()=>{const N=54,M=16,Pp=[],I=[];for(let i=0;i<=N;i++){const u=i/N,a=u*TAU*1.02-.2,R=.088+.035*u,r=.028+.042*u;for(let j=0;j<=M;j++){const b=j/M*TAU;Pp.push(Math.cos(a)*(R+Math.cos(b)*r),Math.sin(a)*(R+Math.cos(b)*r),Math.sin(b)*r*1.1)}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setIndex(I);g.computeVertexNormals();
  const e=TAU*1.02-.2,x=Math.cos(e)*.123,y=Math.sin(e)*.123;return fuse([[g,STEEL],[cyl(.074,.07,.12,24),STEEL,x-Math.sin(e)*.05,y+Math.cos(e)*.05,0,0,0,e],[tor(.078,.014,26,10),'#ffd766',x-Math.sin(e)*.11,y+Math.cos(e)*.11,0,Math.PI/2,0,0],[lathe([[.06,.0],[.066,.055],[.082,.085],[.094,.09],[.09,.075],[.075,.03]].map(([r,z])=>[r,z]),30).rotateY(-Math.PI/2),STEEL]])});
const fanG=once(()=>fuse([[ball(.02,.02,.026,2),SUN,0,0,.012],...around(7,a=>[[ball(.017,.034,.005,2.4,10,8),SEA,Math.cos(a)*.036,Math.sin(a)*.036,0,0,.55,a-Math.PI/2]])]));
export const turbo=()=>{const g=new THREE.Group(),f=mesh(fanG(),PAINT,0,0,.062);g.add(mesh(snail(),CHROME),mesh(cyl(.062,.062,.02,24).rotateX(Math.PI/2),HOLE,0,0,.03,false),f);g.userData.fan=f;return g};
export const HOLE=P({vertexColors:false,color:'#4a3750',roughness:.9,clearcoat:0,envMapIntensity:.25},.1);
// ---------- the supercharger: a big scoop with three mouths on a blower. userData.flaps open when it roars, .belt turns
const lipG=once(()=>fuse([[tor(.05,.0095,26,8),SUN]]));
const blow=once(()=>fuse([[ball(.125,.052,.15,6,26,18),STEEL,0,.05,0],...[-.09,-.03,.03,.09].map(z=>[ball(.128,.058,.012,6,22,14),'#c4cad8',0,.052,z]),[ball(.1,.03,.12,6,20,12),'#c4cad8',0,.115,0]]));
const scoop=once(()=>fuse([[ball(.18,.075,.125,5,36,22),STEEL,0,.2,.0],[ball(.186,.012,.13,5,30,10),SUN,0,.137,0]]));
export const charger=()=>{const g=new THREE.Group();g.add(mesh(blow(),CHROME),mesh(scoop(),CHROME));const F=[-1,0,1].map(i=>{const h=mesh(ball(.05,.05,.02,2.3,20,12),HOLE,i*.108,.202,.114,false),f=mesh(ball(.042,.042,.007,2.2,18,10),PAINTED('#ff4f43'),i*.108,.202,.131);g.add(h,mesh(lipG(),PAINT,i*.108,.202,.128),f);return f});const w=mesh(fuse([[tor(.045,.016,24,10),TYRE],[ball(.036,.036,.015,2.3,16,8),SUN]]),PAINT,0,.055,.163);g.add(w);g.userData={flaps:F,belt:w};return g};
const one=once(c=>P({vertexColors:false,color:c}));export function PAINTED(c){return one(c)}
// ---------- the spring in a leg
export const springG=once(()=>{class C extends THREE.Curve{getPoint(t,o=new V3()){const a=t*TAU*4.5;return o.set(Math.cos(a)*.052,t-.5,Math.sin(a)*.052)}}return new THREE.TubeGeometry(new C(),90,.0125,7)});
