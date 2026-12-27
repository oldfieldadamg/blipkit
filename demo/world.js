import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,seeded,noise,se,surface,mat,mesh,canvasTex,bake} from './util.js';
import * as gfx from './gfx.js';
import {float,vec2,sin,cos,exp,mix,smoothstep,length} from 'three/tsl';
export const R=9.2;                                   // island radius
export const POND={x:4.5,z:1.7,r:1.75}, HOUSE={x:3.5,z:-4.1}, TREE={x:-4.5,z:-3.7}, BED={x:1.15,z:-2.7};
const rim=a=>R*(1+.045*Math.sin(a*3+1)+.03*Math.sin(a*7+2));
export function height(x,z){const r=Math.hypot(x,z),t=r/rim(Math.atan2(z,x));
  let h=.2*Math.sin(x*.4+1)*Math.cos(z*.36)+.55*Math.exp(-((x-TREE.x)**2+(z-TREE.z)**2)/5);
  h=lerp(h,.12,Math.exp(-((x-HOUSE.x)**2+(z-HOUSE.z)**2)/6));
  h=lerp(h,-.02,smooth(3,1.9,Math.hypot(x-POND.x,z-POND.z)));
  h-=.6*smooth(POND.r,POND.r-.8,Math.hypot(x-POND.x,z-POND.z));
  return h-.7*smooth(.9,1.03,t)**2}
export const inside=(x,z,m=0)=>Math.hypot(x,z)<rim(Math.atan2(z,x))-m;
export const U=gfx.U;
// the same hills, written for the graphics chip
const groundT=(x,z)=>{const d2=(p)=>x.sub(p.x).mul(x.sub(p.x)).add(z.sub(p.z).mul(z.sub(p.z)));let h=sin(x.mul(.4).add(1)).mul(cos(z.mul(.36))).mul(.2).add(exp(d2(TREE).div(-5)).mul(.55));h=mix(h,float(.12),exp(d2(HOUSE).div(-6)));const pd=d2(POND).sqrt();h=mix(h,float(-.02),smoothstep(1.9,3,pd).oneMinus());return h.sub(smoothstep(POND.r-.8,POND.r,pd).oneMinus().mul(.04))};
const C=h=>new THREE.Color(h);

function pathAt(x,z){ // sandy path from the door to the middle
  let d=9;for(let i=0;i<=14;i++){const t=i/14,px=lerp(HOUSE.x-.35,-.6,t),pz=lerp(HOUSE.z+1.2,1.2,t)+Math.sin(t*3.2)*.55;d=Math.min(d,Math.hypot(x-px,z-pz)-lerp(.5,.62,t))}
  return d}

export function build(scene,lite,blades){
  const W={},rnd=seeded(77),tmp=new THREE.Object3D(),col=new THREE.Color();
  // ---- sky
  const skyM=gfx.skyMat();
  const sky=new THREE.Mesh(new THREE.SphereGeometry(90,32,24),skyM);sky.renderOrder=-1;scene.add(sky);W.sky=sky;
  scene.fog=new THREE.Fog(0xcfe6e4,26,85);
  const hemi=new THREE.HemisphereLight(0xd8eeff,0xd9cfa8,1.5),sun=new THREE.DirectionalLight(0xffe2b0,3.1);
  sun.position.set(-7,12,6);sun.castShadow=true;sun.shadow.mapSize.setScalar(lite?1024:2048);Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:32});sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;sun.shadow.radius=5;
  scene.add(hemi,sun);
  const lamp=new THREE.PointLight(0xffb45c,0,7,1.6);lamp.position.set(HOUSE.x-1.75,1.75,HOUSE.z+1.45);scene.add(lamp);

  // ---- island top
  const seg=120,rg=46,P=[],K=[],I=[];
  const g1=C('#8fd14b'),g2=C('#4fb35a'),g3=C('#c5dd5a'),sand=C('#f0d59a'),mud=C('#c9a66b'),bed=C('#3d8f9c');
  for(let j=0;j<=rg;j++)for(let i=0;i<=seg;i++){const a=i/seg*TAU,r=j/rg*rim(a),x=Math.cos(a)*r,z=Math.sin(a)*r;P.push(x,height(x,z),z);
    col.copy(g2).lerp(g1,smooth(.3,.7,noise(x*.5+9,0,z*.5)));col.lerp(g3,smooth(.6,.85,noise(x*.9,3,z*.9))*.6);
    col.lerp(sand,smooth(.12,-.1,pathAt(x,z)));const pd=Math.hypot(x-POND.x,z-POND.z);col.lerp(sand,smooth(POND.r+.35,POND.r+.05,pd));col.lerp(bed,smooth(POND.r-.2,POND.r-.8,pd));
    K.push(col.r,col.g,col.b)}
  for(let j=0;j<rg;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;I.push(a,a+1,b,b,a+1,b+1)}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
  W.ground=g;const top=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));top.receiveShadow=true;scene.add(top);
  // ---- rocky underside, built for any island size
  function under(rad,depth,seedv,sg=44){const p=[],k=[],ix=[],rows=9,a1=C('#a9764f'),a2=C('#d09a63'),a3=C('#7a5566'),turf=C('#4aa653');
    for(let j=0;j<=rows;j++)for(let i=0;i<=sg;i++){const a=(i%sg)/sg*TAU,t=j/rows,n=noise(Math.cos(a)*2.3+seedv,t*3.2,Math.sin(a)*2.3),e=rad(a);
      const r=e*(j===0?1:j===1?1.015:Math.pow(1-t,.62)*(.78+n*.42)),y=(j===0?0:j===1?-.32:-t*depth*(.75+n*.5));
      p.push(Math.cos(a)*r,y,Math.sin(a)*r);col.copy(a2).lerp(a1,smooth(.1,.45,t+n*.2)).lerp(a3,smooth(.45,1,t));if(j<2)col.copy(turf);k.push(col.r,col.g,col.b)}
    for(let j=0;j<rows;j++)for(let i=0;i<sg;i++){const a=j*(sg+1)+i,b=a+sg+1;ix.push(a,a+1,b,b,a+1,b+1)}
    let q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('color',new THREE.Float32BufferAttribute(k,3));q.setIndex(ix);q=q.toNonIndexed();q.computeVertexNormals();return q}
  const rock=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const base=new THREE.Mesh(under(rim,7.5,3,64),rock);base.position.y=-.72;scene.add(base);

  // ---- grass
  const list=[],free=(x,z)=>inside(x,z,.12)&&Math.hypot(x-POND.x,z-POND.z)>POND.r+.22&&pathAt(x,z)>.04&&Math.hypot(x-HOUSE.x,z-HOUSE.z)>1.35&&Math.hypot(x-BED.x,z-BED.z)>.78;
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
  const wood=mat({color:'#b5794e',roughness:.9},.15),dark=mat({color:'#8a5540',roughness:.9},.1),plum=mat({color:'#4b2f78',roughness:.5},.3),coral=mat({color:'#ff7a62',roughness:.55},.3),cream=mat({color:'#fff1d6',roughness:.75},.2),gold=mat({color:'#ffc13d',roughness:.4},.3);
  // squat chibi tree
  const tree=new THREE.Group();tree.position.set(TREE.x,height(TREE.x,TREE.z)-.05,TREE.z);
  tree.add(mesh(surface(d=>{const p=se(.42,1,.42,2.4)(d);const f=1+Math.max(0,-p.y-.25)**1.6*1.5;p.x*=f*(1+.12*Math.sin(Math.atan2(d.z,d.x)*5)*Math.max(0,-p.y));p.z*=f;return p},36,24),wood,0,.75,0));
  const crown=new THREE.Group();crown.position.y=1.4;tree.add(crown);
  foliage(crown,[[0,1.15,0,1.25],[-.95,.62,.3,.85],[.95,.6,.25,.9],[.1,.55,.85,.8],[-.1,.7,-.85,.85]],lite?700:900,['#ff9db0','#ffb7bd','#ffd0c4','#f88aa6'],'#f0859c');
  scene.add(tree);W.tree=tree;W.crown=crown;W.shake=0;
  // bushes
  for(const[x,z,s]of[[-6.6,-.6,.8],[-5.9,-5.2,.6],[6.3,-2.6,.85],[5.4,4.7,.7],[-5.6,3.9,.75],[0,-7.4,.9],[1.3,-7.6,.6]]){const b=new THREE.Group();b.position.set(x,height(x,z),z);b.scale.setScalar(s);foliage(b,[[0,.4,0,.6],[.52,.28,.12,.42],[-.5,.26,.05,.4]],lite?260:330,['#57bd72','#74cc6d','#3fa777'],'#318d62');scene.add(b)}

  // ---- house: a round hat-roofed hut
  const house=new THREE.Group();house.position.set(HOUSE.x,.1,HOUSE.z);house.rotation.y=-.42;
  house.add(mesh(surface(se(1.3,1.02,1.2,2.8),44,28),cream,0,.72,0));
  const prof=[[0,1.52],[.28,1.44],[.6,1.2],[.95,.82],[1.3,.45],[1.58,.16],[1.66,.02],[1.58,-.07],[1.3,-.03],[.8,.05]].map(p=>new THREE.Vector2(...p));
  const curve=new THREE.SplineCurve(prof),roof=mesh(new THREE.LatheGeometry(curve.getPoints(44),44),mat({color:'#2b8f9e',roughness:.5,side:THREE.DoubleSide},.35),0,1.42,0);house.add(roof);
  for(const[a,y,s]of[[.35,.62,.3],[1.05,.95,.2],[-.45,.98,.24],[-1.1,.55,.26],[1.6,.5,.27],[2.6,.7,.3],[-2,.8,.28],[.05,.34,.16]]){const u=.62-y*.42,q=curve.getPoint(u),n=curve.getTangent(u),h=new THREE.Group(),b=mesh(surface(se(s*.5,s*.5,.045,6),18,12),cream,0,1.42+q.y,q.x+.0);b.rotation.x=Math.atan2(-n.x,-n.y);h.rotation.y=a;h.add(b);house.add(h)}
  house.add(mesh(new THREE.CylinderGeometry(.5,.5,.1,32),mat({color:'#2b1a4a',roughness:.9},0),0,.52,1.2,false).rotateX(Math.PI/2),mesh(new THREE.TorusGeometry(.52,.09,12,36),plum,0,.52,1.24));
  W.winM=new THREE.MeshStandardMaterial({color:'#8fe9ff',emissive:'#ffc861',emissiveIntensity:0,roughness:.2});
  for(const s of[-1,1]){const w=new THREE.Group();w.rotation.y=s*.98;w.add(mesh(new THREE.CircleGeometry(.19,24),W.winM,0,.86,1.29,false),mesh(new THREE.TorusGeometry(.2,.05,10,26),plum,0,.86,1.28));house.add(w)}
  const knob=mesh(surface(se(.15,.15,.15,5),20,14),mat({color:'#5fe3e0',emissive:'#2bd6df',emissiveIntensity:1.6},.3),0,3.18,0);house.add(mesh(new THREE.CylinderGeometry(.045,.06,.3,10),plum,0,2.98,0),knob);W.knob=knob;scene.add(house);
  // bed cushion
  const bedG=new THREE.Group();bedG.position.set(BED.x,height(BED.x,BED.z),BED.z);bedG.add(mesh(new THREE.TorusGeometry(.62,.17,14,40).rotateX(Math.PI/2),mat({color:'#36b3b6',roughness:.9},.35),0,.14,0),mesh(surface(se(.6,.13,.6,2.2),32,12),mat({color:'#fff1d6',roughness:.95},.3),0,.1,0));scene.add(bedG);
  // lamp post
  const lp=new THREE.Group();lp.position.set(HOUSE.x-1.75,height(HOUSE.x-1.75,HOUSE.z+1.45),HOUSE.z+1.45);W.lampM=new THREE.MeshStandardMaterial({color:'#fff0c4',emissive:'#ffb347',emissiveIntensity:.15});
  lp.add(mesh(new THREE.CylinderGeometry(.06,.1,1.25,12),plum,0,.62,0),mesh(new THREE.SphereGeometry(.2,20,16),W.lampM,0,1.4,0),mesh(new THREE.ConeGeometry(.3,.2,20),coral,0,1.62,0));scene.add(lp);
  // name sign
  const sign=new THREE.Group();sign.position.set(HOUSE.x+1.5,height(HOUSE.x+1.5,HOUSE.z+1.75),HOUSE.z+1.75);sign.rotation.y=-.5;
  W.signT=canvasTex(512,256,()=>{});sign.add(mesh(new THREE.CylinderGeometry(.06,.07,.8,10),dark,0,.35,0),mesh(surface(se(.62,.3,.07,6),36,20),wood,0,.78,0),mesh(new THREE.PlaneGeometry(1.08,.5),new THREE.MeshLambertMaterial({map:W.signT,transparent:true}),0,.78,.082,false));scene.add(sign);
  W.setName=nm=>{const{ctx:x}=W.signT.userData;x.clearRect(0,0,512,256);x.fillStyle='#fff3d9';x.textAlign='center';x.textBaseline='middle';let s=130;do{x.font=`700 ${s}px Fredoka, "Arial Rounded MT Bold", sans-serif`;s-=6}while(x.measureText(nm).width>470&&s>30);x.fillText(nm,256,134);W.signT.needsUpdate=true};
  // stepping stones
  const stone=mat({color:'#fbeed2',roughness:.95},.1);for(let i=0;i<8;i++){const t=i/7,x=lerp(HOUSE.x-.35,-.5,t),z=lerp(HOUSE.z+1.45,1.2,t)+Math.sin(t*3.2)*.55;const s=mesh(surface(se(.27+rnd(.07),.06,.22+rnd(.06),2.6),24,10),stone,x+rnd(-.1,.1),height(x,z)+.015,z);s.rotation.y=rnd(3);scene.add(s)}
  // rocks and mushrooms
  const rk=mat({color:'#b9b4c9',roughness:.95},.2);for(const[x,z,s]of[[6.4,.4,.42],[6.1,2.9,.3],[3,3.3,.26],[2.75,2.75,.17],[-7.2,1.8,.4],[-3.1,-5.9,.36],[7.3,-1,.3]]){const m=mesh(surface(d=>se(1,.75,.9,2.6)(d).multiplyScalar(1+(noise(d.x*2+x,d.y*2,d.z*2)-.5)*.4),24,16),rk,x,height(x,z)+s*.25,z);m.scale.setScalar(s);m.rotation.y=x*9;scene.add(m)}
  const capG=surface(d=>{const p=se(1,.8,1,2)(d);if(p.y<0)p.y*=.25;return p},28,18);for(const[x,z,s,c]of[[-3.3,-4.8,.26,coral],[-3,-4.45,.17,gold],[-5.8,-2.4,.24,gold],[5.1,-5.2,.24,coral],[-6.7,2.6,.22,coral]]){const q=new THREE.Group();q.position.set(x,height(x,z),z);q.add(mesh(new THREE.CylinderGeometry(s*.36,s*.5,s*1.2,12),cream,0,s*.5,0));const cp=mesh(capG,c,0,s*1.05,0);cp.scale.setScalar(s);q.add(cp);for(let i=0;i<4;i++){const a=i*1.7,b=mesh(new THREE.BoxGeometry(.2,.06,.2),cream,Math.sin(a)*.62,.5,Math.cos(a)*.62);b.rotation.set(Math.cos(a)*.75,0,-Math.sin(a)*.75);cp.add(b)}scene.add(q)}
  // flowers
  {const pg=[],pc=[],pn=[],ix=[];const pet=6;let v=0;for(let i=0;i<pet;i++){const a=i/pet*TAU,ca=Math.cos(a),sa=Math.sin(a),px=-sa,pz=ca;[[.02,0,0],[.1,.04,.05],[.17,.055,0],[.1,.04,-.05]].forEach(([r,y,w])=>{pg.push(ca*r+px*w,y,sa*r+pz*w);pn.push(0,1,0);pc.push(1,1,1)});ix.push(v,v+1,v+2,v,v+2,v+3);v+=4}
    for(let i=0;i<6;i++){const a=i/6*TAU;pg.push(Math.cos(a)*.05,.055,Math.sin(a)*.05);pn.push(0,1,0);pc.push(1.1,.75,.2)}for(let i=1;i<5;i++)ix.push(v,v+i,v+i+1);
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pg,3));fg.setAttribute('normal',new THREE.Float32BufferAttribute(pn,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));fg.setIndex(ix);
    const cnt=130,fl=new THREE.InstancedMesh(fg,gfx.swayMat({vertexColors:true,side:THREE.DoubleSide},.02),cnt);let k=0;const cs=['#ffffff','#ffd84d','#ff8f7d','#b79bff','#ffffff'];
    while(k<cnt){const cx=rnd(-R,R),cz=rnd(-R,R),c=cs[Math.floor(rnd(5))];for(let j=0;j<5&&k<cnt;j++){const x=cx+rnd(-.8,.8),z=cz+rnd(-.8,.8);if(!free(x,z)||Math.hypot(x,z)<2.4)continue;tmp.position.set(x,height(x,z)+rnd(.12,.2),z);tmp.rotation.set(rnd(0,.6),rnd(TAU),rnd(-.3,.3));tmp.scale.setScalar(rnd(.5,.85));tmp.updateMatrix();fl.setMatrixAt(k,tmp.matrix);fl.setColorAt(k++,col.set(c))}}fl.receiveShadow=true;scene.add(fl)}
  // ---- pond
  const pd=gfx.pond(POND),water=pd.mesh;scene.add(water,pd.mirror.target);
  {const m=pd.mirror.reflector||pd.mirror._reflectorBaseNode;if(m){const get=m.getVirtualCamera.bind(m);m.getVirtualCamera=c=>{const v=get(c);v.layers.disable(gfx.LAYER);return v}}}
  const padM=mat({color:'#4fb866',side:THREE.DoubleSide},.2);W.pads=[[.7,.5,.34],[-.6,-.75,.27],[.95,-.35,.2]].map(([x,z,s],i)=>{const p=mesh(new THREE.CircleGeometry(s,22,.3,TAU-.6).rotateX(-Math.PI/2),padM,POND.x+x,-.105,POND.z+z);p.rotation.y=i*2;scene.add(p);if(i<2){const f=mesh(surface(d=>se(.1,.09,.1,2)(d).multiplyScalar(1+.25*Math.cos(Math.atan2(d.z,d.x)*6)),30,12),i?cream:coral,0,.08,0);p.add(f)}return p});
  // ---- clouds, far islands
  const cloudG=surface(d=>{const p=d.clone();p.y*=p.y<0?.45:.85;return p},20,14),cloudM=new THREE.MeshLambertMaterial({color:'#ffffff',emissive:'#9db7d8',emissiveIntensity:.35,fog:false});W.cloudM=cloudM;W.clouds=[];
  for(let i=0;i<13;i++){const c=new THREE.Group(),low=i<6;for(let j=0;j<5;j++){const m=new THREE.Mesh(cloudG,cloudM);m.position.set((j-2)*.9,rnd(.2),rnd(-.4,.4));m.scale.setScalar([.6,.95,1.25,.9,.55][j]*rnd(.85,1.15));c.add(m)}
    c.userData={a:i/13*TAU*2.3+rnd(1),r:low?rnd(14,26):rnd(32,48),y:low?rnd(-7,-3.5):rnd(2,15),s:rnd(.004,.012)};c.scale.setScalar(low?rnd(1.6,2.6):rnd(1.8,3.2));scene.add(c);W.clouds.push(c)}
  W.isles=[];for(const[x,y,z,s]of[[-21,-3,-30,3.6],[19,-2,-38,4.4],[33,-4,-12,3],[-34,-3,-8,3.6],[2,-1,-50,4]]){const q=new THREE.Group();q.position.set(x,y,z);const e=a=>s*(1+.1*Math.sin(a*3+x));const cap=new THREE.Mesh(surface(d=>{const p=d.clone();const a=Math.atan2(d.z,d.x);p.x*=e(a);p.z*=e(a);p.y*=p.y>0?s*.2:.1;return p},30,12),new THREE.MeshLambertMaterial({color:'#6cc25e'}));q.add(new THREE.Mesh(under(e,s*1.2,x,26),rock),cap);
    for(let j=0;j<3;j++){const t=new THREE.Mesh(new THREE.IcosahedronGeometry(s*.24,2),new THREE.MeshLambertMaterial({color:['#ff9db0','#3fa777','#57bd72'][j]}));t.position.set((j-1)*s*.42,s*.36,Math.sin(j*4)*s*.2);q.add(t)}scene.add(q);W.isles.push(q)}
  // ---- butterflies
  const wing=new THREE.Shape();wing.moveTo(0,0);wing.bezierCurveTo(.05,.14,.2,.2,.2,.08);wing.bezierCurveTo(.2,0,.1,-.02,.13,-.09);wing.bezierCurveTo(.12,-.16,.02,-.12,0,0);const wg=new THREE.ShapeGeometry(wing,6).rotateX(-Math.PI/2);
  W.flies=['#ffd84d','#b79bff','#7be0ef'].map((c,i)=>{const f=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.25,side:THREE.DoubleSide}),a=new THREE.Mesh(wg,m),b=new THREE.Mesh(wg,m);b.scale.x=-1;const l=new THREE.Group(),r=new THREE.Group();l.add(b);r.add(a);f.add(l,r);f.scale.setScalar(.85);f.userData={l,r,a:i*2.1,p:new V3(i*2-2,1.4,2)};scene.add(f);return f});

  W.colliders=[{...TREE,r:.75},{...HOUSE,r:1.62},{...POND,r:POND.r+.1},{x:HOUSE.x-1.75,z:HOUSE.z+1.45,r:.22},{x:HOUSE.x+1.5,z:HOUSE.z+1.75,r:.4},{x:-6.6,z:-.6,r:.75},{x:-5.6,z:3.9,r:.7},{x:5.4,z:4.7,r:.65},{x:-7.2,z:1.8,r:.4}];
  const sD=C('#ffe2b0'),sN=C('#8ea0ff'),hD=C('#d8eeff'),hN=C('#5a62c8'),gD=C('#d9cfa8'),gN=C('#3b3a7c'),fD=C('#cfe6e4'),fN=C('#3b3570');let nt=0;W.target=0;
  W.update=(dt,t)=>{U.t.value=t;nt+=(W.target-nt)*(1-Math.exp(-dt*1.6));U.night.value=nt;
    sun.color.lerpColors(sD,sN,nt);sun.intensity=lerp(3.1,1.15,nt);hemi.color.lerpColors(hD,hN,nt);hemi.groundColor.lerpColors(gD,gN,nt);hemi.intensity=lerp(1.5,1,nt);scene.fog.color.lerpColors(fD,fN,nt);scene.environmentIntensity=lerp(.8,.22,nt);
    lamp.intensity=nt*14;W.lampM.emissiveIntensity=.15+nt*4;W.winM.emissiveIntensity=nt*2.6;cloudM.color.setScalar(lerp(1,.42,nt));cloudM.emissiveIntensity=lerp(.35,.12,nt);
    for(const c of W.clouds){const u=c.userData,a=u.a+t*u.s;c.position.set(Math.cos(a)*u.r,u.y,Math.sin(a)*u.r);c.rotation.y=-a+Math.PI/2}
    W.isles.forEach((q,i)=>q.children.length&&(q.position.y+=Math.sin(t*.4+i*2)*.0015));W.knob.rotation.y=t*.8;
    W.shake=Math.max(0,W.shake-dt);crown.rotation.z=Math.sin(t*26)*.05*W.shake+Math.sin(t*.9)*.008;
    for(const f of W.flies){const u=f.userData;f.visible=nt<.6;u.a+=dt*.35;const x=Math.cos(u.a*1.3)*(3.6+Math.sin(u.a*2.1)*1.8),z=Math.sin(u.a)*4+Math.cos(u.a*2.7),y=height(x,z)+1.1+Math.sin(t*2.2+u.a)*.3;f.rotation.y=Math.atan2(x-f.position.x,z-f.position.z);f.position.set(x,y,z);const w=.5+Math.sin(t*17+u.a)*.75;u.l.rotation.z=-w;u.r.rotation.z=w}};
  return W}
