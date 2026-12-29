import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,seeded,noise,se,surface,mat,mesh,canvasTex,bake} from './util.js';
import * as gfx from './gfx.js';
import {L,softShadow,floorMat} from './look.js';
import {berry,blossom,slice,cap,fuse,leafGeo,leafMat,berryMat} from './berry.js';
import {buildHomes,buildPatch,buildNest,NEST,PATCH,HOMES} from './home.js';
import {kiosk} from './shop.js';
import {WIDE} from './size.js';
import {attribute,float,vec2,sin,cos,exp,mix,smoothstep,length} from 'three/tsl';
export const R=9.2*WIDE;                                 // island radius
export const POND={x:4.5*WIDE,z:1.7*WIDE,r:1.75}, HOUSE={x:3.5*WIDE,z:-4.1*WIDE}, TREE={x:-4.5*WIDE,z:-3.7*WIDE}, BED={x:1.05*WIDE,z:-2.65*WIDE};
// small things that always stand in the same place: x, z and then whatever else
const out=L=>L.map(([x,z,...q])=>[x*WIDE,z*WIDE,...q]);
export const BUSH=[{x:-5.6*WIDE,z:3.9*WIDE,r:.7},{x:5.4*WIDE,z:4.7*WIDE,r:.65}];
// where we are: out in the garden, or inside a house, where everything happens in a round room in the middle
// an island is a room without walls: place.room.isle is set, and it brings its own hills
export const place={room:null},indoors=()=>!!place.room&&!place.room.isle;
// the cushion and its soft rim, so kitties step up onto the bed instead of wading through it
export const bedH=(x,z)=>{if(place.room)return 0;const d=Math.hypot(x-BED.x,z-BED.z);return d>1.42?0:d>1.14?.3*smooth(1.42,1.2,d):lerp(.19,.3,smooth(.92,1.1,d))};
const rim=a=>R*(1+.045*Math.sin(a*3+1)+.03*Math.sin(a*7+2));
export function height(x,z){if(place.room)return place.room.h?place.room.h(x,z):0;const r=Math.hypot(x,z),t=r/rim(Math.atan2(z,x));
  let h=.2*Math.sin(x*.4+1)*Math.cos(z*.36)+.55*Math.exp(-((x-TREE.x)**2+(z-TREE.z)**2)/5);
  h=lerp(h,.12,Math.exp(-((x-HOUSE.x)**2+(z-HOUSE.z)**2)/6));
  h=lerp(h,-.02,smooth(3,1.9,Math.hypot(x-POND.x,z-POND.z)));
  h-=.6*smooth(POND.r,POND.r-.8,Math.hypot(x-POND.x,z-POND.z));
  return h-.7*smooth(.9,1.03,t)**2}
export const inside=(x,z,m=0)=>Math.hypot(x,z)<(place.room?(place.room.rim?place.room.rim(Math.atan2(z,x)):place.room.r):rim(Math.atan2(z,x)))-m&&!(place.room?.z<z+m);
// nudge a point back on to the island, or back into the room
export function keepIn(p,m=0){const front=()=>{if(place.room?.z<p.z+m)p.z=place.room.z-m-.001/* a hair further, or rounding says she is still outside */};front();for(let i=0;i<60&&!inside(p.x,p.z,m);i++){p.x*=.98;p.z*=.98;front()}return p}
export const U=gfx.U;
// the same hills, written for the graphics chip
const groundT=(x,z)=>{const d2=(p)=>x.sub(p.x).mul(x.sub(p.x)).add(z.sub(p.z).mul(z.sub(p.z)));let h=sin(x.mul(.4).add(1)).mul(cos(z.mul(.36))).mul(.2).add(exp(d2(TREE).div(-5)).mul(.55));h=mix(h,float(.12),exp(d2(HOUSE).div(-6)));const pd=d2(POND).sqrt();h=mix(h,float(-.02),smoothstep(1.9,3,pd).oneMinus());return h.sub(smoothstep(POND.r-.8,POND.r,pd).oneMinus().mul(.04))};
const C=h=>new THREE.Color(h);

function pathAt(x,z){ // sandy path from the door to the middle
  let d=9;for(let i=0;i<=14;i++){const t=i/14,px=lerp(HOUSE.x-.35,-.6,t),pz=lerp(HOUSE.z+1.2,1.2,t)+Math.sin(t*3.2)*.55;d=Math.min(d,Math.hypot(x-px,z-pz)-lerp(.5,.62,t))}
  return d}

// spot: where the parlour stands
export const SHOP={x:-7*WIDE,z:-2.35*WIDE,yaw:1.12,r:1.2};
export function build(root,lite,blades){const scene=new THREE.Group(),deco=new THREE.Group();root.add(scene);scene.add(deco);
  const W={out:scene},rnd=seeded(77),tmp=new THREE.Object3D(),col=new THREE.Color();
  // ---- sky
  const skyM=gfx.skyMat();
  const sky=new THREE.Mesh(new THREE.SphereGeometry(90,32,24),skyM);sky.renderOrder=-1;root.add(sky);W.sky=sky;
  root.fog=new THREE.Fog(0xf3dcdc,26,85);
  const hemi=new THREE.HemisphereLight(0xd8eeff,0xd9cfa8,1.5),sun=new THREE.DirectionalLight(0xffe2b0,3.1);
  sun.position.set(-7,12,6);sun.castShadow=true;sun.shadow.mapSize.setScalar(2048);Object.assign(sun.shadow.camera,{left:-13.6,right:13.6,top:13.6,bottom:-13.6,near:1,far:32});sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;sun.shadow.radius=L.soft;sun.shadow.filterNode=softShadow;
  root.add(hemi,sun);
  const lamp=new THREE.PointLight(0xffb45c,0,7,1.6);lamp.position.set(HOUSE.x-1.75,1.75,HOUSE.z+1.45);root.add(lamp);

  // ---- island top
  const seg=148,rg=58,P=[],K=[],I=[];
  const g1=C('#9bd668'),g2=C('#62bf6c'),g3=C('#cfe37c'),sand=C('#ffe2c4'),C2=C('#a06a50'),bed=C('#f590ab');
  for(let j=0;j<=rg;j++)for(let i=0;i<=seg;i++){const a=i/seg*TAU,r=j/rg*rim(a),x=Math.cos(a)*r,z=Math.sin(a)*r;P.push(x,height(x,z),z);
    col.copy(g2).lerp(g1,smooth(.3,.7,noise(x*.5+9,0,z*.5)));col.lerp(g3,smooth(.6,.85,noise(x*.9,3,z*.9))*.6);
    col.lerp(sand,smooth(.12,-.1,pathAt(x,z)));const pd=Math.hypot(x-POND.x,z-POND.z);col.lerp(sand,smooth(POND.r+.35,POND.r+.05,pd));col.lerp(bed,smooth(POND.r-.2,POND.r-.8,pd));
    {const px=Math.abs(x-PATCH.x)-PATCH.w,pz=Math.abs(z-PATCH.z)-PATCH.d;col.lerp(C2,smooth(.12,-.05,Math.max(px,pz)))}
    K.push(col.r,col.g,col.b)}
  for(let j=0;j<rg;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;I.push(a,a+1,b,b,a+1,b+1)}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
  g.setAttribute('ao',new THREE.BufferAttribute(new Float32Array(P.length/3).fill(1),1));W.ground=g;const top=new THREE.Mesh(g,floorMat(new THREE.MeshLambertNodeMaterial({vertexColors:true}),attribute('ao','float')));top.receiveShadow=true;top.userData.always=1;scene.add(top);
  // ---- rocky underside, built for any island size
  function under(rad,depth,seedv,sg=44,pal=['#f3c27c','#fff3e2','#ee4c68','#4aa653']){const p=[],k=[],ix=[],rows=20,[a1,a2,a3,turf]=pal.map(C);
    for(let j=0;j<=rows;j++)for(let i=0;i<=sg;i++){const a=(i%sg)/sg*TAU,t=j/rows,n=noise(Math.cos(a)*2.3+seedv,t*3.2,Math.sin(a)*2.3),e=rad(a);
      const r=e*(j===0?1:j===1?1.015:Math.pow(1-t,.55)*(.9+n*.18)),y=(j===0?0:j===1?-.32:-t*depth*(.75+n*.5));
      p.push(Math.cos(a)*r,y,Math.sin(a)*r);{const q=((t*2.6+n*.05)%1);col.copy(q<.5?a1:q<.64?a3:a2)}if(j<2)col.copy(turf);k.push(col.r,col.g,col.b)}
    for(let j=0;j<rows;j++)for(let i=0;i<sg;i++){const a=j*(sg+1)+i,b=a+sg+1;ix.push(a,a+1,b,b,a+1,b+1)}
    let q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('color',new THREE.Float32BufferAttribute(k,3));q.setIndex(ix);q=q.toNonIndexed();q.computeVertexNormals();return q}
  const rock=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const base=new THREE.Mesh(under(rim,9,3,76),rock);base.position.y=-.72;scene.add(base);

  W.make={under,rock};
  // ---- grass
  const list=[],free=(x,z)=>inside(x,z,.12)&&Math.hypot(x-POND.x,z-POND.z)>POND.r+.22&&pathAt(x,z)>.04&&HOMES.every(h=>Math.hypot(x-h.x,z-h.z)>h.r*.8)&&Math.hypot(x-BED.x,z-BED.z)>1.4&&Math.hypot(x-NEST.x,z-NEST.z)>.3&&Math.hypot(x-SHOP.x,z-SHOP.z)>SHOP.r*.9&&!(Math.abs(x-PATCH.x)<PATCH.w&&Math.abs(z-PATCH.z)<PATCH.d);
  for(let n=0,tries=0;n<blades&&tries<blades*4;tries++){const a=rnd(TAU),r=Math.sqrt(rnd())*R*1.08,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z))continue;const q=noise(x*.5+9,0,z*.5);if(rnd()>.5+q*.7)continue;
    col.copy(g2).lerp(g1,smooth(.3,.7,q)).lerp(g3,smooth(.6,.85,noise(x*.9,3,z*.9))*.6).offsetHSL(rnd(-.018,.018),0,rnd(-.03,.04));list.push(x,height(x,z)-.02,z,rnd(TAU),col.r,col.g,col.b,rnd(.13,.3)*(.7+q*.75));n++}
  W.grass=gfx.grass(list);scene.add(W.grass.mesh);
  W.petals=gfx.petals(lite?3600:5000,TREE,groundT);scene.add(W.petals.mesh);W.motes=gfx.motes(lite?1800:2600);scene.add(W.motes);

  // ---- leafy blobs for the tree and bushes
  const leafG=new THREE.BufferGeometry();leafG.setAttribute('position',new THREE.Float32BufferAttribute([0,-.1,0,.075,.01,.02,0,.12,0,-.075,.01,.02],3));leafG.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));leafG.setIndex([0,1,2,0,2,3]);
  const leafM=gfx.swayMat({side:THREE.DoubleSide},.018),Z=new V3(0,0,1),dir=new V3(),qz=new THREE.Quaternion();
  function foliage(parent,blobs,per,pal,core){const tot=blobs.length*per,im=new THREE.InstancedMesh(leafG,leafM,tot);let k=0;
    for(const[bx,by,bz,br]of blobs){const c=mesh(new THREE.IcosahedronGeometry(br*.93,2),new THREE.MeshLambertMaterial({color:core}),bx,by,bz);parent.add(c);
      for(let i=0;i<per;i++){const y=1-2*(i+.5)/per,a=i*2.39996,s=Math.sqrt(1-y*y);dir.set(Math.cos(a)*s,y,Math.sin(a)*s);
        tmp.position.set(bx,by,bz).addScaledVector(dir,br*rnd(.94,1.07));dir.x+=rnd(-.18,.18);dir.y+=rnd(0,.4);dir.normalize();tmp.quaternion.setFromUnitVectors(Z,dir).multiply(qz.setFromAxisAngle(Z,rnd(TAU)));tmp.scale.setScalar(rnd(.75,1.2));tmp.updateMatrix();im.setMatrixAt(k,tmp.matrix);
        col.set(pal[Math.floor(rnd(pal.length))]).offsetHSL(rnd(-.01,.01),0,y*.05+rnd(-.03,.03));im.setColorAt(k++,col)}}
    parent.add(im);return im}
  W.make.foliage=foliage;
  const wood=mat({color:'#b5794e',roughness:.9},.15),dark=mat({color:'#8a5540',roughness:.9},.1),plum=mat({color:'#9a4a55',roughness:.6},.3),coral=mat({color:'#ff7a62',roughness:.55},.3),cream=mat({color:'#fff1d6',roughness:.75},.2),gold=mat({color:'#ffc13d',roughness:.4},.3);
  // squat chibi tree
  const tree=new THREE.Group();tree.position.set(TREE.x,height(TREE.x,TREE.z)-.05,TREE.z);
  tree.add(mesh(surface(d=>{const p=se(.42,1,.42,2.4)(d);const f=1+Math.max(0,-p.y-.25)**1.6*1.5;p.x*=f*(1+.12*Math.sin(Math.atan2(d.z,d.x)*5)*Math.max(0,-p.y));p.z*=f;return p},36,24),wood,0,.75,0));
  const crown=new THREE.Group();crown.position.y=1.4;tree.add(crown);
  foliage(crown,[[0,1.15,0,1.25],[-.95,.62,.3,.85],[.95,.6,.25,.9],[.1,.55,.85,.8],[-.1,.7,-.85,.85]],lite?700:900,['#ff9db0','#ffb7bd','#ffd0c4','#f88aa6'],'#f0859c');
  {const tb=new THREE.Group();for(let i=0;i<16;i++){const a=i*2.4,y=1.0-1.55*((i*.618)%1),r=1.38+.35*Math.cos(y);const q=berry(.2,.24,{seg:22,rings:16,k:1.1,leaves:6});q.position.set(Math.cos(a)*r,y+.62,Math.sin(a)*r);q.rotation.set(.1,a,.1);tb.add(q)}crown.add(tb);fuse(tb)}scene.add(tree);W.tree=tree;W.crown=crown;W.shake=0;
  // bushes
  for(const[x,z,s]of out([[-5.9,-5.2,.6],[7.6,.9,.6],[5.4,4.7,.7],[-5.6,3.9,.75],[2.6,-6.6,.6]])){for(let i=0;i<8;i++){const a=i*2.4,q=berry(.13,.155,{seg:18,rings:13,k:1.5,leaves:5});q.position.set(x+Math.cos(a)*.6*s,height(x,z)+(.3+.4*((i*.37)%1))*s,z+Math.sin(a)*.58*s);q.rotation.set(Math.sin(a)*.25,a,Math.cos(a)*.25);deco.add(q)}const b=new THREE.Group();b.position.set(x,height(x,z),z);b.scale.setScalar(s);foliage(b,[[0,.4,0,.6],[.52,.28,.12,.42],[-.5,.26,.05,.4]],lite?260:330,['#57bd72','#74cc6d','#3fa777'],'#318d62');gfx.veil(b);scene.add(b)}

  // ---- strawberry houses, the patch and the kitty nest
  W.winM=new THREE.MeshStandardMaterial({color:'#ffe9c4',emissive:'#ffb04a',emissiveIntensity:.12,roughness:.15});
  W.colliders=[{...TREE,r:.75},{...POND,r:POND.r+.1,tall:.1},{x:HOUSE.x-1.75,z:HOUSE.z+1.45,r:.22},{x:HOUSE.x+1.5,z:HOUSE.z+1.75,r:.4},...BUSH.map(b=>({...b})),{...NEST,r:.42},{x:SHOP.x,z:SHOP.z,r:1.3,tall:3},...out([[-5.9,-5.2,.5],[7.6,.9,.5],[2.6,-6.6,.5],[-3.6,-5.1,.45],[4.6,-6.9,.32],[2.5,-7.2,.56],[7.4,-1.3,.42],[-2.9,-7.6,.37],[8.1,-3.1,.33],[6.4,.4,.42],[6.1,2.9,.32],[3,3.3,.29],[2.75,2.75,.2]]).map(([x,z,r])=>({x,z,r}))];{const k=kiosk();k.position.set(SHOP.x,height(SHOP.x,SHOP.z)-.03,SHOP.z);k.rotation.y=SHOP.yaw;k.scale.setScalar(.92);deco.add(k);/* a second one, never drawn, only to feel for with a finger */const touch=k.clone();touch.updateMatrixWorld(true);W.shop={g:touch,x:SHOP.x+Math.sin(SHOP.yaw)*1.5,z:SHOP.z+Math.cos(SHOP.yaw)*1.5,yaw:SHOP.yaw}}
  buildHomes(scene,W,height);buildPatch(scene,W,height);buildNest(scene,W,height);
  // bed cushion
  const bedG=new THREE.Group();bedG.position.set(BED.x,height(BED.x,BED.z),BED.z);bedG.add(mesh(new THREE.TorusGeometry(1.17,.17,16,64).rotateX(Math.PI/2),mat({color:'#ff8fa8',roughness:.9},.4),0,.13,0),mesh(surface(se(1.14,.14,1.14,2.6),44,16),mat({color:'#fff4ea',roughness:.95},.35),0,.11,0));for(let i=0;i<11;i++){const a=i/11*TAU+.3,l=mesh(leafGeo(.34,.14,.2,.2),leafMat(),Math.sin(a)*1.22,.2,Math.cos(a)*1.22);l.rotation.y=a;deco.add(l);l.position.x+=BED.x;l.position.y+=height(BED.x,BED.z);l.position.z+=BED.z}scene.add(bedG);
  // lamp post
  const lp=new THREE.Group();lp.position.set(HOUSE.x-1.75,height(HOUSE.x-1.75,HOUSE.z+1.45),HOUSE.z+1.45);W.lampM=new THREE.MeshStandardMaterial({color:'#ff8c9f',emissive:'#ff7a5a',emissiveIntensity:.15});
  lp.add(mesh(new THREE.CylinderGeometry(.06,.1,1.25,12),plum,0,.62,0),mesh(surface(d=>{const p=se(.22,.26,.22,2.1)(d),t=(p.y+.26)/.52,f=.5+.5*Math.sin(Math.min(1,t*1.3+.1)*1.57);p.x*=f;p.z*=f;return p},24,18),W.lampM,0,1.42,0),cap(.26,7,1.62,.35));scene.add(lp);
  // name sign
  const sign=new THREE.Group();sign.position.set(HOUSE.x+1.5,height(HOUSE.x+1.5,HOUSE.z+1.75),HOUSE.z+1.75);sign.rotation.y=-.5;
  W.signT=canvasTex(512,256,()=>{});sign.add(mesh(new THREE.CylinderGeometry(.06,.07,.8,10),dark,0,.35,0),mesh(surface(se(.62,.3,.07,6),36,20),wood,0,.78,0),mesh(new THREE.PlaneGeometry(1.08,.5),new THREE.MeshLambertMaterial({map:W.signT,transparent:true}),0,.78,.082,false));scene.add(sign);
  W.setName=nm=>{const{ctx:x}=W.signT.userData;x.clearRect(0,0,512,256);x.fillStyle='#fff3d9';x.textAlign='center';x.textBaseline='middle';let s=130;do{x.font=`700 ${s}px Fredoka, "Arial Rounded MT Bold", sans-serif`;s-=6}while(x.measureText(nm).width>470&&s>30);x.fillText(nm,256,134);W.signT.needsUpdate=true};
  // stepping stones
  const loose=[],scatter=(o,n)=>{const im=new THREE.InstancedMesh(o.geometry,o.material,n);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im},lay=(im,k,r,flat)=>{tmp.updateMatrix();im.setMatrixAt(k,tmp.matrix);loose.push({im,k,m:tmp.matrix.clone(),x:tmp.position.x,z:tmp.position.z,r,flat})};
  const sg=scatter(slice(.32,.33,.055),10);for(let i=0;i<10;i++){const t=i/9,x=lerp(HOUSE.x-.35,-.5,t),z=lerp(HOUSE.z+1.45,1.2,t)+Math.sin(t*3.2)*.55;tmp.position.set(x+rnd(-.1,.1),height(x,z)+.012,z);tmp.rotation.set(-Math.PI/2,0,rnd(-.7,.7));tmp.scale.setScalar(rnd(.94,1.1));lay(sg,i,.3,1)}
  // rocks and mushrooms
  const rk=mat({color:'#b9b4c9',roughness:.95},.2);for(const[x,z,s]of out([[6.4,.4,.42],[6.1,2.9,.3],[3,3.3,.26],[2.75,2.75,.17]])){const m=mesh(surface(d=>se(1,.75,.9,2.6)(d).multiplyScalar(1+(noise(d.x*2+x,d.y*2,d.z*2)-.5)*.4),24,16),rk,x,height(x,z)+s*.25,z);m.scale.setScalar(s);m.rotation.y=x*9;scene.add(m)}
  for(const[x,z,k,r,c]of out([[-3.6,-5.1,.42,.3,'#f0435d'],[4.6,-6.9,.3,-.35,'#ff8db0'],[2.5,-7.2,.55,.25,'#f0435d'],[7.4,-1.3,.4,-.3,'#f0435d'],[-2.9,-7.6,.36,.2,'#f0435d'],[8.1,-3.1,.32,.3,'#ffece6']])){const b=berry(k,k*1.15,{col:c,deep:c==='#f0435d'?'#c91f42':c,top:c==='#f0435d'?'#ff7d86':c,k:.3/k*.8,seg:36,rings:26,leaves:7});b.position.set(x,height(x,z)+k*.92,z);b.rotation.set(r*.4,x,r);deco.add(b);for(let i=0;i<5;i++){const l=mesh(leafGeo(k*1.1,k*.36,.3,.1),leafMat(i%2?'#5cba5a':'#74cb66'),x,height(x,z)+.03,z);l.rotation.set(-.45,i*1.26,0,'YXZ');deco.add(l)}}
  // little strawberry plants dotted through the grass
  const sprig=new THREE.Group();for(let i=0;i<4;i++){const l=mesh(leafGeo(.22,.085,.35,.1),leafMat('#74cb66'),0,.08,0);l.rotation.set(-.5,i*1.57,0,'YXZ');sprig.add(l)}{const b=berry(.075,.09,{seg:14,rings:10,k:2.2,leaves:5});b.position.set(.1,.15,.06);b.rotation.set(.5,1,.4);const f=blossom(.06);f.position.set(-.08,.2,0);f.rotation.x=.5;sprig.add(b,f)}const si=scatter(fuse(sprig),36);
  for(let n=0;n<36;){const x=rnd(-R,R),z=rnd(-R,R);if(!free(x,z)||Math.hypot(x,z)<2.6||Math.hypot(x-NEST.x,z-NEST.z)<1.1||(Math.abs(x-PATCH.x)<1.7&&Math.abs(z-PATCH.z)<1.8))continue;tmp.position.set(x,height(x,z),z);tmp.rotation.set(0,x*3,0);tmp.scale.setScalar(rnd(.85,1.15));lay(si,n++,.2)}
  // flowers
  {const pg=[],pc=[],pn=[],ix=[];const pet=5;let v=0;for(let i=0;i<pet;i++){const a=i/pet*TAU,ca=Math.cos(a),sa=Math.sin(a),px=-sa,pz=ca;[[.02,0,0],[.1,.04,.05],[.17,.055,0],[.1,.04,-.05]].forEach(([r,y,w])=>{pg.push(ca*r+px*w,y,sa*r+pz*w);pn.push(0,1,0);pc.push(1,1,1)});ix.push(v,v+1,v+2,v,v+2,v+3);v+=4}
    for(let i=0;i<6;i++){const a=i/6*TAU;pg.push(Math.cos(a)*.05,.055,Math.sin(a)*.05);pn.push(0,1,0);pc.push(1.1,.8,.25)}for(let i=1;i<5;i++)ix.push(v,v+i,v+i+1);
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pg,3));fg.setAttribute('normal',new THREE.Float32BufferAttribute(pn,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));fg.setIndex(ix);
    const cnt=190,fl=new THREE.InstancedMesh(fg,gfx.swayMat({vertexColors:true,side:THREE.DoubleSide},.02),cnt);let k=0;const cs=['#ffffff','#ffffff','#ffc2d0','#ffffff','#ffe27a'];
    while(k<cnt){const cx=rnd(-R,R),cz=rnd(-R,R),c=cs[Math.floor(rnd(5))];for(let j=0;j<5&&k<cnt;j++){const x=cx+rnd(-.8,.8),z=cz+rnd(-.8,.8);if(!free(x,z)||Math.hypot(x,z)<2.4)continue;tmp.position.set(x,height(x,z)+rnd(.12,.2),z);tmp.rotation.set(rnd(0,.6),rnd(TAU),rnd(-.3,.3));tmp.scale.setScalar(rnd(.5,.85));tmp.updateMatrix();fl.setMatrixAt(k,tmp.matrix);loose.push({im:fl,k,m:tmp.matrix.clone(),x,z,r:.12});fl.setColorAt(k++,col.set(c))}}fl.receiveShadow=true;scene.add(fl)}
  // ---- pond
  const pd=gfx.pond(POND),water=pd.mesh;scene.add(water,pd.mirror.target);
  {const m=pd.mirror.reflector||pd.mirror._reflectorBaseNode;if(m){const get=m.getVirtualCamera.bind(m);m.getVirtualCamera=c=>{const v=get(c);v.layers.disable(gfx.LAYER);return v}}}
  const padM=mat({color:'#4fb866',side:THREE.DoubleSide},.2);W.pads=[[.7,.5,.34],[-.6,-.75,.27],[.95,-.35,.2]].map(([x,z,s],i)=>{const p=mesh(new THREE.CircleGeometry(s,22,.3,TAU-.6).rotateX(-Math.PI/2),padM,POND.x+x,-.105,POND.z+z);p.rotation.y=i*2;scene.add(p);if(i<2){const f=mesh(surface(d=>se(.1,.09,.1,2)(d).multiplyScalar(1+.25*Math.cos(Math.atan2(d.z,d.x)*6)),30,12),i?cream:coral,0,.08,0);p.add(f)}return p});
  // ---- clouds, far islands
  const cloudG=surface(d=>{const p=d.clone();p.y*=p.y<0?.45:.85;return p},20,14),cloudM=new THREE.MeshLambertMaterial({color:'#fff6f6',emissive:'#f0b9cb',emissiveIntensity:.35,fog:false});W.cloudM=cloudM;W.clouds=[];
  for(let i=0;i<13;i++){const c=new THREE.Group(),low=i<6;for(let j=0;j<5;j++){const m=new THREE.Mesh(cloudG,cloudM);m.position.set((j-2)*.9,rnd(.2),rnd(-.4,.4));m.scale.setScalar([.6,.95,1.25,.9,.55][j]*rnd(.85,1.15));c.add(m)}
    c.userData={a:i/13*TAU*2.3+rnd(1),r:low?rnd(14,26):rnd(32,48),y:low?rnd(-7,-3.5):rnd(2,15),s:rnd(.004,.012)};c.scale.setScalar(low?rnd(1.6,2.6):rnd(1.8,3.2));root.add(c);W.clouds.push(c)}
  W.isles=[];for(const[x,y,z,s]of[[-21,-3,-30,3.6],[19,-2,-38,4.4],[33,-4,-12,3],[-34,-3,-8,3.6],[2,-1,-50,4]]){const q=new THREE.Group();q.position.set(x,y,z);const e=a=>s*(1+.1*Math.sin(a*3+x));const cap=new THREE.Mesh(surface(d=>{const p=d.clone();const a=Math.atan2(d.z,d.x);p.x*=e(a);p.z*=e(a);p.y*=p.y>0?s*.2:.1;return p},30,12),new THREE.MeshLambertMaterial({color:'#ffeaf0'}));q.add(new THREE.Mesh(under(e,s*1.2,x,26),rock),cap);
    for(let j=0;j<3;j++){const t=new THREE.Mesh(new THREE.IcosahedronGeometry(s*.24,2),new THREE.MeshLambertMaterial({color:['#ff5f78','#ff9db0','#ff5f78'][j]}));t.position.set((j-1)*s*.42,s*.36,Math.sin(j*4)*s*.2);q.add(t)}root.add(q);W.isles.push(q)}
  // ---- butterflies
  const wing=new THREE.Shape();wing.moveTo(0,0);wing.bezierCurveTo(.05,.14,.2,.2,.2,.08);wing.bezierCurveTo(.2,0,.1,-.02,.13,-.09);wing.bezierCurveTo(.12,-.16,.02,-.12,0,0);const wg=new THREE.ShapeGeometry(wing,6).rotateX(-Math.PI/2);
  const bugG=new THREE.CapsuleGeometry(.021,.17,4,8).rotateX(Math.PI/2),bugM=new THREE.MeshLambertMaterial({color:'#7a3b4c'});
  W.flies=['#ffe27a','#ffb3c8','#ffffff'].map((c,i)=>{const f=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.25,side:THREE.DoubleSide}),a=new THREE.Mesh(wg,m),b=new THREE.Mesh(wg,m);b.scale.x=-1;const l=new THREE.Group(),r=new THREE.Group();l.add(b);r.add(a);const bug=new THREE.Mesh(bugG,bugM);bug.position.z=-.01;f.add(l,r,bug);f.scale.setScalar(.85);f.userData={l,r,a:i*2.1,p:new V3(i*2-2,1.4,2)};scene.add(f);return f});

  fuse(deco,berryMat('home'));
  bake(scene,new Set([top,base,crown,W.grass.mesh,W.petals.mesh,W.motes,water,...W.flies,...W.homes.map(h=>h.g),...W.plants.map(p=>p.o),W.nest.g]));for(const q of[...W.clouds,...W.isles])bake(q);
  // everything a new piece of furniture has to stay clear of, on top of the things kitties walk round
  W.fixed=[...out([[-5.9,-5.2,.72],[7.6,.9,.72],[2.6,-6.6,.72],[6.4,.4,.45],[6.1,2.9,.33],[3,3.3,.3],[2.75,2.75,.2],[-3.6,-5.1,.45],[4.6,-6.9,.35],[2.5,-7.2,.58],[7.4,-1.3,.45],[-2.9,-7.6,.4],[8.1,-3.1,.35]]).map(([x,z,r])=>({x,z,r})),{...BED,r:1.45},{...NEST,r:.95},...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>({x:PATCH.x+i*.85,z:PATCH.z+j*.95,r:.78})))];
  const none=new THREE.Matrix4().makeScale(0,0,0);let last=[];
  // the ground is a little darker right beside everything that stands on it
  W.rooted=()=>{if(!L.ao)return;const p=W.ground.attributes.position,a=W.ground.attributes.ao,O=[...W.colliders,...last.filter(c=>!c.flat)],dim=(x,z)=>{let k=1;for(const c of O){const d=Math.hypot(x-c.x,z-c.z);if(d<c.r+.7)k*=lerp(.5,1,smooth(c.r*.8,c.r+.7,d))}return k};for(let i=0;i<p.count;i++)a.setX(i,dim(p.getX(i),p.getZ(i)));a.needsUpdate=true;W.grass.dim(dim)};
  W.mow=list=>{last=list;W.grass.mow(list);W.rooted();for(const q of loose){const hid=list.some(c=>Math.hypot(c.x-q.x,c.z-q.z)<c.r+q.r*(q.flat?.9:.6));q.im.setMatrixAt(q.k,hid?none:q.m);q.im.instanceMatrix.needsUpdate=true}};
  W.relight=()=>{sun.position.set(...L.sun);sD.set(L.sunC);hD.set(L.sky);gD.set(L.gnd);fD.set(L.fog);sun.shadow.radius=L.soft};
  const sD=C('#ffe2b0'),sN=C('#8ea0ff'),hD=C('#d8eeff'),hN=C('#5a62c8'),gD=C('#f3d2c4'),gN=C('#3b3a7c'),fD=C('#f3dcdc'),fN=C('#3b3570');let nt=0;W.target=0;
  W.update=(dt,t)=>{U.t.value=t;nt+=(W.target-nt)*(1-Math.exp(-dt*1.6));U.night.value=nt;
    const inn=indoors(),isle=place.room?.isle;sun.color.lerpColors(sD,sN,nt);sun.intensity=inn?lerp(L.sunI[1],.7,nt):lerp(L.sunI[0],1.15,nt);hemi.color.lerpColors(hD,hN,nt);hemi.groundColor.lerpColors(gD,gN,nt);hemi.intensity=inn?lerp(L.hemI[1],.72,nt):lerp(L.hemI[0],1,nt);root.fog.color.lerpColors(fD,fN,nt);root.environmentIntensity=inn?lerp(L.env[1],.2,nt):lerp(L.env[0],.22,nt);
    if(isle){lamp.position.set(...isle.lamp);lamp.distance=11;lamp.intensity=nt*16}else{const q=place.room;lamp.position.set(q?0:HOUSE.x-1.75,q?.z?3.9:q?2.7:1.75,q?.z?1.7:q?.2:HOUSE.z+1.45);lamp.distance=q?11:7;lamp.intensity=q?1+nt*13:nt*14}W.lampM.emissiveIntensity=.15+nt*4;W.winM.emissiveIntensity=.12+nt*2.6;cloudM.color.setScalar(lerp(1,.42,nt));cloudM.emissiveIntensity=lerp(.35,.12,nt);
    for(const c of W.clouds){const u=c.userData,a=u.a+t*u.s;c.position.set(Math.cos(a)*u.r,u.y,Math.sin(a)*u.r);c.rotation.y=-a+Math.PI/2}
    {const s=isle?isle.span:indoors()?11:13.6,c=sun.shadow.camera;if(c.right!==s){c.left=c.bottom=-s;c.right=c.top=s;c.updateProjectionMatrix()}}W.isles.forEach((q,i)=>q.children.length&&(q.position.y+=Math.sin(t*.4+i*2)*.0015));W.homesUp(dt);W.patchUp(dt,t);W.nestUp(dt,t);
    if(place.room)return;W.shake=Math.max(0,W.shake-dt);crown.rotation.z=Math.sin(t*26)*.05*W.shake+Math.sin(t*.9)*.008;
    for(const f of W.flies){const u=f.userData;f.visible=nt<.6;u.a+=dt*.35;const x=Math.cos(u.a*1.3)*(4.3+Math.sin(u.a*2.1)*2.1),z=Math.sin(u.a)*4.8+Math.cos(u.a*2.7)*1.2,low=height(x,z)+1.1+Math.sin(t*2.2+u.a)*.3,up=W.over(x,z,low)-low;u.h=(u.h||0)+(up-(u.h||0))*(1-Math.exp(-dt*(up>(u.h||0)?9:2.5)));const y=low+u.h;f.rotation.y=Math.atan2(x-f.position.x,z-f.position.z);f.position.set(x,y,z);const w=.5+Math.sin(t*17+u.a)*.75;u.l.rotation.z=-w;u.r.rotation.z=w}};
  gfx.veil(tree);gfx.veil(deco);return W}
