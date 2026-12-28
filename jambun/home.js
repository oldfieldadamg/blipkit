// Strawberry houses, the berry patch, and the leafy nest where kitties come from.
import * as THREE from 'three';
import {veil} from './gfx.js';
import {TAU,V3,clamp,lerp,damp,smooth,rand,Spring,se,surface,mat,mesh,bake} from './util.js';
import {WIDE} from './size.js';
import {berry,berryGeo,berryMat,blossom,cap,slice,fuse,leafGeo,leafMat} from './berry.js';
export const NEST={x:-1.7*WIDE,z:-3.1*WIDE},PATCH={x:-6.15*WIDE,z:1.15*WIDE,w:1.35,d:1.55};
// each step adds a building and beds for two more kitties
export const HOMES=[
  {id:'cottage',name:'Cottage',x:3.5,z:-4.1,yaw:-.42,r:1.55,tall:3,cost:0,paint:0},
  {id:'nursery',name:'Nursery',x:.75,z:-5.7,yaw:-.05,r:1.05,tall:2,cost:8,paint:1},
  {id:'tower',name:'Berry tower',x:6.35,z:-3.55,yaw:-.75,r:1,tall:4,cost:15,paint:0},
  {id:'play',name:'Playhouse',x:-1.9,z:-6.5,yaw:.12,r:.95,tall:2.4,cost:25,paint:0}].map(h=>({...h,x:h.x*WIDE,z:h.z*WIDE}));
export const beds=n=>n*2;
// colours to paint a house: body, shade, top
export const PAINT=[{name:'Strawberry',a:'#f0435d',b:'#c91f42',t:'#ff7d86',door:'#ff7f9b'},{name:'Pink',a:'#ff8db0',b:'#f0668f',t:'#ffc0d2',door:'#f0668f'},{name:'Cream',a:'#ffece6',b:'#ffd3d0',t:'#fffaf6',door:'#ff9dbb'},{name:'Honey',a:'#ffd568',b:'#f0a93c',t:'#ffeeb4',door:'#ffb347'},{name:'Mint',a:'#97e2bb',b:'#5fc496',t:'#cdf6df',door:'#6fd0a4'},{name:'Sky',a:'#93cff7',b:'#5fa9e6',t:'#cfeafd',door:'#74b9f0'},{name:'Lavender',a:'#c3a8f5',b:'#9a7ae0',t:'#e6dafd',door:'#b190ef'},{name:'Chocolate',a:'#8f5747',b:'#643528',t:'#ad7765',door:'#c98a6d'}];
const cm={},M=(c,o={})=>cm[c]||(cm[c]=mat({color:c,roughness:.7,...o},.3));
function door(r,z,y){const g=new THREE.Group(),t=mesh(new THREE.CylinderGeometry(r,r*1.04,.5,30).rotateX(Math.PI/2),M('#fff1e4'),0,y,z);g.add(t,mesh(new THREE.TorusGeometry(r,r*.17,12,36),M('#ffd9df'),0,y,z+.25),mesh(new THREE.CylinderGeometry(r*.88,r*.88,.02,30).rotateX(Math.PI/2),M('#5a2338'),0,y,z+.252));
  for(let i=-2;i<=2;i++){const l=mesh(leafGeo(r*.95,r*.3,.35,.1),leafMat(),Math.sin(i*.5)*r*.95,y+Math.cos(i*.5)*r*1.05,z+.1);l.rotation.set(.35,i*.42,0,'YXZ');g.add(l)}return g}
function pane(g,W,a,y,rad,r){const h=new THREE.Group();h.rotation.y=a;h.add(mesh(new THREE.CylinderGeometry(r,r,.12,24).rotateX(Math.PI/2),W.winM,0,y,rad,false),mesh(new THREE.TorusGeometry(r,r*.25,10,26),M('#fff1e4'),0,y,rad+.05),mesh(new THREE.BoxGeometry(r*.13,r*1.9,.03),M('#fff1e4'),0,y,rad+.07),mesh(new THREE.BoxGeometry(r*1.9,r*.13,.03),M('#fff1e4'),0,y,rad+.07));g.add(h)}
const make={
  cottage(W,g,C=PAINT[0]){const b=berry(1.62,1.62,{col:C.a,deep:C.b,top:C.t,seg:72,rings:54,k:.2,tip:.66,cap:.95,leaves:9});b.position.y=1.12;g.add(b,door(.56,1.3,.55));pane(g,W,.82,1.35,1.5,.26);pane(g,W,-.82,1.35,1.5,.26);const f=blossom(.2);f.position.set(.62,1.12,1.52);f.rotation.x=1.3;g.add(f);
    // a letterbox and a welcome mat
    const m=mesh(surface(se(.6,.03,.32,4),24,8),M('#ffd9df'),0,.05,1.95);g.add(m)},
  nursery(W,g,C=PAINT[1]){const b=berry(1.08,1.1,{seg:56,rings:42,k:.27,tip:.68,col:C.a,deep:C.b,top:C.t,cap:.95,leaves:8});b.position.y=.78;g.add(b,door(.42,.86,.42));pane(g,W,.9,.95,.98,.18);pane(g,W,-.9,.95,.98,.18);
    // a mobile of tiny berries over the door
    for(const s of[-1,1]){const q=berry(.09,.11,{seg:14,rings:10});q.position.set(s*.62,1.12,.98);g.add(q)}},
  tower(W,g,C=PAINT[0]){const pale=C===PAINT[2]?PAINT[1]:PAINT[2];for(const[w,h,y,c,d]of[[1,.98,.72,C.a,C.b],[.8,.78,2.02,pale.a,pale.b],[.6,.62,3.08,C===PAINT[0]?PAINT[1].a:C.t,C===PAINT[0]?PAINT[1].b:C.a]]){const b=berry(w,h,{seg:48,rings:34,k:.29,tip:.72,col:c,deep:d,top:c,cap:y>3?.95:.01,leaves:7});b.position.y=y;g.add(b);if(y<3)g.add(mesh(new THREE.CylinderGeometry(w*.98,w*.98,.09,32),M('#fff6ea'),0,y+h*.88,0),mesh(new THREE.TorusGeometry(w*.98,.055,10,36).rotateX(Math.PI/2),M('#ffd9df'),0,y+h*.9,0))}
    g.add(door(.4,.78,.4));pane(g,W,0,2.08,.74,.2);pane(g,W,0,3.12,.56,.15);pane(g,W,1.1,2.08,.74,.16);for(const s of[-1,1])g.add(mesh(new THREE.CylinderGeometry(.035,.035,2.0,8),M('#fff1e4'),1.02+s*.14,.98,.25));for(let i=0;i<7;i++)g.add(mesh(new THREE.CylinderGeometry(.026,.026,.28,8).rotateZ(Math.PI/2),M('#ffd9df'),1.02,.18+i*.27,.25))},
  play(W,g,C=PAINT[0]){const post=(x,z,h)=>{for(let i=0;i<Math.round(h/.14);i++)g.add(mesh(new THREE.TorusGeometry(.085,.05,8,16).rotateX(Math.PI/2),M(i%2?'#fff1e4':'#ffb3c6'),x,.07+i*.14,z))};post(-.75,.3,1.1);post(.55,-.35,1.75);post(-.35,-.45,.7);
    const deck=(x,y,z,r)=>{const s=slice(r,r,.07);s.rotation.x=-Math.PI/2;s.position.set(x,y,z);g.add(s)};deck(-.75,1.15,.3,.52);deck(-.35,.72,-.45,.5);deck(.55,1.8,-.35,.66);const b=berry(.52,.52,{seg:40,rings:28,k:.42,tip:.74,col:C.a,deep:C.b,top:C.t,cap:.95});b.position.set(.55,2.32,-.4);g.add(b,mesh(new THREE.CylinderGeometry(.27,.27,.1,24).rotateX(Math.PI/2),M('#5a2338'),.55,2.28,.07));g.add(mesh(new THREE.TorusGeometry(.27,.05,10,26),M('#fff1e4'),.55,2.28,.11));
    // slide
    const N=30,Q=10,P=[],I=[];for(let j=0;j<=N;j++)for(let i=0;i<=Q;i++){const t=j/N,u=i/Q*2-1,e=t*t*(3-2*t);P.push(.55+u*.3,lerp(1.86,.12,e)+u**4*.16,.1+t*2.1);if(i<Q&&j<N){const a=j*(Q+1)+i,c=a+Q+1;I.push(a,c,a+1,c,c+1,a+1)}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();const sm=mat({color:C.door,roughness:.2,side:THREE.DoubleSide},.45);const s=mesh(q,sm);g.userData.keep=[s];g.add(s);
    // dangly berry to bat
    const d=berry(.1,.12,{seg:16,rings:12});d.position.set(-.75,.62,.72);g.add(d,mesh(new THREE.CylinderGeometry(.008,.008,.4,5),M('#fff1e4'),-.75,.95,.72))}};
export function buildHomes(scene,W,height){const raise=(g,h,c)=>{g.userData.keep=null;make[h.id](W,g,PAINT[c]);const keep=new Set(g.userData.keep||[]);g.traverse(m=>{if(m.material===W.winM)keep.add(m)});fuse(g,berryMat('home'),keep);bake(g);veil(g)};
  W.homes=HOMES.map((h,i)=>{const g=new THREE.Group();raise(g,h,h.paint);g.position.set(h.x,height(h.x,h.z)-.03,h.z);g.rotation.y=h.yaw;g.visible=false;scene.add(g);return{g,h,c:h.paint,pop:new Spring(120,9,0),on:false,door:{x:h.x+Math.sin(h.yaw)*(h.r+.35),z:h.z+Math.cos(h.yaw)*(h.r+.35),yaw:h.yaw}}});
  W.setHomes=(n,now)=>W.homes.forEach((q,i)=>{const on=i<n;if(on&&!q.on){q.on=true;q.g.visible=true;if(now)q.pop.x=1;W.colliders.push({x:q.h.x,z:q.h.z,r:q.h.r});/* the slide of the playhouse */if(on&&!q.sl&&q.h.id==='play'){q.sl=1;const s=Math.sin(q.h.yaw),c=Math.cos(q.h.yaw);for(const z of[1.05,1.5,1.95])W.colliders.push({x:q.h.x+.55*c+z*s,z:q.h.z-.55*s+z*c,r:.3})}}})
  // a fresh coat of paint
  W.paint=(i,c)=>{const q=W.homes[i];if(q.c===c)return;q.c=c;q.g.traverse(m=>{if(m.isMesh)m.geometry.dispose()});q.g.clear();const s=q.g.scale.clone(),r=q.g.rotation.y,p=q.g.position.clone();q.g.scale.setScalar(1);q.g.rotation.y=0;q.g.position.set(0,0,0);raise(q.g,q.h,c);q.g.scale.copy(s);q.g.rotation.y=r;q.g.position.copy(p);q.pop.x=.9;q.pop.v=2};
  W.homesUp=dt=>{for(const q of W.homes)if(q.on){const s=Math.max(.01,q.pop.step(1,dt));q.g.scale.set(1+(1-s)*.25*(s<.98||s>1.02?1:0),s,1+(1-s)*.25*(s<.98||s>1.02?1:0)).multiplyScalar(Math.min(1,s*1.5))}}}
export function homeIcon(i,g){const W={winM:M('#ffe9a8')};make[HOMES[i].id](W,g)}

// ---------- the patch: nine plants that ripen again after picking
export function buildPatch(scene,W,height){const st=new THREE.Group();W.plants=[];const cg=berryGeo(.2,.24,{seg:26,rings:20});
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=PATCH.x+(i-1)*.86+(j%2)*.12,z=PATCH.z+(j-1)*.98,y=height(x,z);for(let k=0;k<7;k++){const l=mesh(leafGeo(.42,.15,.35,.1),leafMat(k%2?'#5cba5a':'#74cb66'),x,y+.1,z);l.rotation.set(-.75,k/7*TAU+i,0,'YXZ');st.add(l)}const f=blossom(.09);f.position.set(x-.2,y+.42,z-.1);f.rotation.set(.5,i,.2);st.add(f);
      const b=new THREE.Group();b.position.set(x+.1,y+.36,z+.14);b.rotation.set(.35,i*1.3+j,-.2);b.add(mesh(cg,berryMat()),cap(.19,6,.22,.42));fuse(b);scene.add(b);W.plants.push({o:b,p:b.position.clone(),r:.3,ripe:true,t:0,s:new Spring(130,7,1)})}
  for(const s of[-1,1])for(let i=0;i<6;i++){const x=PATCH.x+s*1.42,z=PATCH.z-1.45+i*.58,f=mesh(surface(se(.07,.24,.05,3),12,10),M('#fff1e4'),x,height(x,z)+.16,z);st.add(f)}
  fuse(st);scene.add(st);
  W.patchUp=(dt,t)=>{for(const q of W.plants){if(!q.ripe){q.t-=dt;if(q.t<0){q.ripe=true}}const s=Math.max(.01,q.s.step(q.ripe?1:0,dt));q.o.scale.setScalar(s);q.o.visible=s>.03;q.o.rotation.z=-.2+Math.sin(t*1.6+q.p.x*3)*.05}}}

// ---------- the nest: a flower opens, a green berry swells and blushes red, little ears poke out, then it wiggles until it is tapped
export function buildNest(scene,W,height){const y=height(NEST.x,NEST.z),g=new THREE.Group();g.position.set(NEST.x,y,NEST.z);const base=new THREE.Group();for(let k=0;k<11;k++){const l=mesh(leafGeo(.85,.26,.3,.16),leafMat(k%2?'#5cba5a':'#74cb66'),0,.06,0);l.rotation.set(-.32-(k%2)*.22,k/11*TAU,0,'YXZ');base.add(l)}for(const[x,z]of[[.62,.4],[-.6,.5],[.2,-.7]]){const b=blossom(.11);b.position.set(x,.3,z);b.rotation.set(.4,x,.2);base.add(b)}fuse(base);
  const make=o=>{const b=new THREE.Group();b.add(berry(.46,.54,{seg:52,rings:38,k:.36,cap:.95,leaves:8,...o}));fuse(b);return b},body=q=>{let m=null;q.traverse(o=>{if(o.isMesh)m=m||o});return m.geometry.attributes.color},b=make(),skin=body(b),red=skin.array.slice(),green=body(make({col:'#c3dd8c',deep:'#9cc765',top:'#eef3c4'})).array;b.position.y=.62;const spin=new THREE.Group();spin.add(b);g.add(base,spin);scene.add(g);
  // the two ears of whoever is inside, and the flower it all begins with
  const ears=[-1,1].map(s=>{const e=new THREE.Group(),q=(w,h,d,c,z)=>mesh(surface(u=>{const p=se(w,h,d,2)(u),t=clamp((p.y+h)/(2*h));p.x*=1.15-.95*t;p.y+=h*.8;return p},18,14),c,0,0,z);e.add(q(.15,.17,.07,leafMat('#ef4660'),0),q(.09,.11,.035,leafMat('#ffb3c2'),.052));e.position.set(s*.25,.36,.1);e.rotation.set(.12,s*.25,-s*.42);b.add(e);return e});
  const bud=new THREE.Group(),bl=blossom(.27);bl.rotation.x=.55;bl.position.y=.34;bud.add(mesh(new THREE.CylinderGeometry(.022,.03,.34,10),leafMat(),0,.17,0),bl);bud.position.y=.12;g.add(bud);let shown=-1;const N=W.nest={g,b:spin,p:new V3(NEST.x,y+.65,NEST.z),grow:0,on:false,sp:new Spring(110,7,0),nudge:0,beat:0,ears:new Spring(140,8,0),bud:new Spring(120,9,0)};
  W.nestUp=(dt,t)=>{N.nudge=Math.max(0,N.nudge-dt*1.6);if(N.on&&N.grow<1&&!N.wait)N.grow=Math.min(1,N.grow+dt/20);const G=N.grow,s=Math.max(.01,N.sp.step(N.on&&G>.16?.2+.8*smooth(.1,1,G):0,dt));spin.scale.setScalar(s);spin.visible=s>.02;
    const f=Math.max(.01,N.bud.step(N.on&&G<.19?.5+3.4*G:0,dt));bud.scale.setScalar(f);bud.visible=f>.03;bud.rotation.z=Math.sin(t*2)*.08;
    // every step of the way is worth a little cheer
    const beat=N.on?[.16,.33,.5,.68,.82,1].filter(q=>G>=q).length:0;if(beat>N.beat){N.sp.v+=2.2;N.nudge=Math.max(N.nudge,.7);N.onBeat?.(beat)}N.beat=beat;
    const e=N.ears.step(N.on&&G>=.82?1:0,dt);ears.forEach((q,i)=>{q.visible=e>.02;q.scale.setScalar(Math.max(.01,e));q.rotation.z=(i?-1:1)*(.42+.12*Math.max(0,Math.sin(t*(i?5.1:4.3)))**6)});
    const k=Math.round(smooth(.36,.86,G)*40);if(N.on&&k!==shown){shown=k;const a=skin.array,m=k/40;for(let i=0;i<a.length;i++)a[i]=green[i]+(red[i]-green[i])*m;skin.needsUpdate=true}const w=N.grow>=1?(.5+.5*Math.sin(t*1.7)>.45?1:.25):0;spin.rotation.z=Math.sin(t*22)*(.07*w+.14*N.nudge);spin.position.y=Math.abs(Math.sin(t*11))*.05*w}}
