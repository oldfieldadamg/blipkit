// Inside the strawberry houses: one round room, open towards you like a doll's house, that takes on each house's look.
import * as THREE from 'three';
import {float,smoothstep,length,positionWorld,cameraPosition,dot,normalize,uniform,mix,vec3,texture,uv} from 'three/tsl';
import {floorMat} from './look.js';
import {TAU,V3,clamp,lerp,smooth,seeded,se,surface,mat,mesh,canvasTex} from './util.js';
import {berry,berryGeo,berryMat,blossom,seedy,fuse,leafGeo,leafMat} from './berry.js';
export const HIGH=3.3;

// ---------- patterns, drawn on a square that repeats without a seam
const heart=(x,a,b,r)=>{x.beginPath();x.moveTo(a,b+r*.95);x.bezierCurveTo(a-r*1.7,b-r*.1,a-r*.85,b-r*1.35,a,b-r*.5);x.bezierCurveTo(a+r*.85,b-r*1.35,a+r*1.7,b-r*.1,a,b+r*.95);x.fill()};
const flower=(x,a,b,r,c,m)=>{x.fillStyle=c;for(let i=0;i<5;i++){const q=i/5*TAU-Math.PI/2;x.beginPath();x.arc(a+Math.cos(q)*r*.6,b+Math.sin(q)*r*.6,r*.46,0,7);x.fill()}x.fillStyle=m;x.beginPath();x.arc(a,b,r*.32,0,7);x.fill()};
const jam=(x,a,b,r,c='#f0435d')=>{x.fillStyle=c;x.beginPath();x.moveTo(a,b+r*1.1);x.bezierCurveTo(a-r*1.35,b,a-r*.9,b-r*.95,a,b-r*.65);x.bezierCurveTo(a+r*.9,b-r*.95,a+r*1.35,b,a,b+r*1.1);x.fill();x.fillStyle='#ffd166';for(const[u,v]of[[-.4,-.15],[.35,-.2],[0,.2],[-.22,.55],[.28,.5]]){x.beginPath();x.ellipse(a+u*r,b+v*r,r*.07,r*.12,0,0,7);x.fill()}x.fillStyle='#5cba5a';x.beginPath();x.moveTo(a,b-r*.35);for(const[u,v]of[[-.8,-.7],[-.35,-.95],[0,-1.25],[.35,-.95],[.8,-.7]]){x.lineTo(a+u*r,b+v*r);x.lineTo(a+u*r*.35,b-r*.6)}x.fill()};
const star=(x,a,b,r)=>{x.beginPath();for(let i=0;i<10;i++){const q=i/10*TAU-Math.PI/2,k=i%2?r*.5:r;x.lineTo(a+Math.cos(q)*k,b+Math.sin(q)*k)}x.fill()};
const puff=(x,a,b,r)=>{x.beginPath();for(const[u,v,k]of[[-.8,.1,.5],[-.25,-.2,.65],[.4,-.05,.6],[.9,.15,.42],[0,.25,.6]]){x.moveTo(a+u*r+k*r,b+v*r);x.arc(a+u*r,b+v*r,k*r,0,7)}x.fill()};
const bg=(x,s,c)=>{x.fillStyle=c;x.fillRect(0,0,s,s)};
// repeat a drawing over the edges, so the tile joins up
const wrap=(s,a,b,r,f)=>{for(const i of[-1,0,1])for(const j of[-1,0,1]){const u=a+i*s,v=b+j*s;if(u>-r*2&&u<s+r*2&&v>-r*2&&v<s+r*2)f(u,v)}};
const many=(s,L,r,f)=>L.forEach(([a,b],i)=>wrap(s,a*s,b*s,r,(u,v)=>f(u,v,i)));
export const WALLS={
  berries:{name:'Berries',draw(x,s){bg(x,s,'#fff0e6');many(s,[[.25,.25],[.75,.75]],s*.13,(a,b)=>jam(x,a,b,s*.125));many(s,[[.75,.25],[.25,.75]],s*.08,(a,b)=>flower(x,a,b,s*.075,'#ffb9ca','#ffd166'))}},
  stripes:{name:'Candy stripe',draw(x,s){bg(x,s,'#fff3ee');x.fillStyle='#ffb7ca';for(let i=0;i<4;i++)x.fillRect(i*s/4,0,s/8,s);x.fillStyle='#ff8fae';for(let i=0;i<4;i++)x.fillRect(i*s/4+s/8+s*.05,0,s*.022,s)}},
  gingham:{name:'Picnic',draw(x,s){bg(x,s,'#fff4ee');x.fillStyle='rgba(240,82,108,.5)';for(let i=0;i<4;i++){x.fillRect(i*s/4,0,s/8,s);x.fillRect(0,i*s/4,s,s/8)}}},
  hearts:{name:'Hearts',draw(x,s){bg(x,s,'#ffc3d2');many(s,[[.25,.25],[.75,.75]],s*.12,(a,b)=>{x.fillStyle='#ffe6ec';heart(x,a,b,s*.11)});many(s,[[.75,.25],[.25,.75]],s*.07,(a,b)=>{x.fillStyle='#ff8fae';heart(x,a,b,s*.055)})}},
  blossom:{name:'Meadow',draw(x,s){bg(x,s,'#c9eed6');many(s,[[.2,.22],[.7,.12],[.45,.55],[.9,.62],[.15,.86],[.66,.88]],s*.09,(a,b,i)=>flower(x,a,b,s*(i%2?.07:.1),i%3?'#ffffff':'#ffd0dd','#ffcf4a'))}},
  clouds:{name:'Clouds',draw(x,s){bg(x,s,'#bfe3fb');x.fillStyle='#ffffff';many(s,[[.28,.26],[.78,.7]],s*.2,(a,b)=>puff(x,a,b,s*.15));many(s,[[.8,.2],[.22,.76]],s*.1,(a,b)=>puff(x,a,b,s*.08))}},
  stars:{name:'Bedtime',draw(x,s){bg(x,s,'#8d7fd0');many(s,[[.2,.2],[.62,.36],[.36,.7],[.86,.82],[.9,.12],[.1,.92]],s*.08,(a,b,i)=>{x.fillStyle=i%3?'#ffe9a8':'#ffffff';star(x,a,b,s*(i%2?.035:.065))})}},
  choc:{name:'Chocolate',draw(x,s){bg(x,s,'#8b5646');x.fillStyle='#a56b57';for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.beginPath();x.roundRect(i*s/4+s*.02,j*s/4+s*.02,s*.21,s*.21,s*.03);x.fill()}many(s,[[.125,.125],[.625,.625]],s*.06,(a,b)=>{x.fillStyle='#ffc3d2';heart(x,a,b,s*.05)})}},
  rainbow:{name:'Rainbow',draw(x,s){bg(x,s,'#dccffa');['#ffc2cf','#ffdcb8','#fff1b8','#cdf0cf','#c3e6fa','#dccffa'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,s);for(let k=0;k<=32;k++)x.lineTo(k/32*s,i*s/6+Math.sin(k/32*TAU)*s*.025);x.lineTo(s,s);x.fill()});x.fillStyle='#ffc2cf';x.beginPath();x.moveTo(0,s*1.1);for(let k=0;k<=32;k++)x.lineTo(k/32*s,s+Math.sin(k/32*TAU)*s*.025);x.lineTo(s,s*1.1);x.fill()}}};
export const FLOORS={
  wood:{name:'Honey wood',draw(x,s){bg(x,s,'#ecc08c');for(let i=0;i<4;i++){x.fillStyle=['#f1ca99','#e8b983','#efc592','#e4b27a'][i];x.fillRect(0,i*s/4,s,s/4-s*.008);x.fillStyle='rgba(150,90,50,.35)';x.fillRect((i*.37%1)*s,i*s/4,s*.01,s/4);x.strokeStyle='rgba(170,110,60,.16)';x.lineWidth=s*.006;for(let k=0;k<3;k++){const y=(i+.25+k*.24)*s/4;x.beginPath();x.moveTo(0,y);x.lineTo(s,y);x.stroke()}}}},
  check:{name:'Pink tiles',draw(x,s){bg(x,s,'#fff3ee');x.fillStyle='#ffb7ca';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)x.fillRect(i*s/4,j*s/4,s/4,s/4)}},
  slice:{name:'Berry slice',whole:true,draw(x,s){const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'#fff6f2');g.addColorStop(.2,'#ffe1e2');g.addColorStop(.5,'#ffa3b0');g.addColorStop(.86,'#ff8196');g.addColorStop(.88,'#ef4660');g.addColorStop(1,'#e23552');x.fillStyle=g;x.fillRect(0,0,s,s);x.strokeStyle='rgba(255,240,240,.55)';x.lineWidth=s*.006;for(let i=0;i<26;i++){const a=i/26*TAU;x.beginPath();x.moveTo(s/2+Math.cos(a)*s*.14,s/2+Math.sin(a)*s*.14);x.lineTo(s/2+Math.cos(a)*s*.4,s/2+Math.sin(a)*s*.4);x.stroke()}x.fillStyle='#ffd98a';for(let i=0;i<44;i++){const a=i/44*TAU;x.save();x.translate(s/2+Math.cos(a)*s*.468,s/2+Math.sin(a)*s*.468);x.rotate(a);x.beginPath();x.ellipse(0,0,s*.01,s*.005,0,0,7);x.fill();x.restore()}}},
  carpet:{name:'Fluffy pink',draw(x,s){bg(x,s,'#ffc6d4');const r=seeded(5);for(let i=0;i<900;i++){x.fillStyle=i%2?'rgba(255,255,255,.35)':'rgba(255,140,170,.28)';const a=r(s),b=r(s);wrap(s,a,b,4,(u,v)=>{x.beginPath();x.ellipse(u,v,s*.012,s*.005,r(3),0,7);x.fill()})}}},
  grass:{name:'Meadow',draw(x,s){bg(x,s,'#8fd27c');const r=seeded(9);for(let i=0;i<520;i++){x.strokeStyle=i%2?'#a5de8a':'#79c26e';x.lineWidth=s*.008;const a=r(s),b=r(s);wrap(s,a,b,9,(u,v)=>{x.beginPath();x.moveTo(u,v);x.lineTo(u+s*.008,v-s*.034);x.stroke()})}many(s,[[.2,.3],[.7,.18],[.5,.72],[.9,.85]],s*.05,(a,b)=>flower(x,a,b,s*.045,'#ffffff','#ffcf4a'))}},
  cookie:{name:'Biscuit',draw(x,s){bg(x,s,'#eec48f');const r=seeded(3);x.fillStyle='rgba(190,125,70,.25)';for(let i=0;i<150;i++){const a=r(s),b=r(s);wrap(s,a,b,5,(u,v)=>{x.beginPath();x.arc(u,v,s*.007,0,7);x.fill()})}many(s,[[.2,.18],[.62,.3],[.36,.58],[.85,.66],[.14,.86],[.64,.9]],s*.06,(a,b)=>{x.fillStyle='#7a4636';x.beginPath();x.arc(a,b,s*.045,0,7);x.fill();x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.arc(a-s*.012,b-s*.014,s*.012,0,7);x.fill()})}},
  cloud:{name:'Cloud nine',draw(x,s){bg(x,s,'#d9effc');x.fillStyle='#ffffff';many(s,[[.25,.3],[.75,.75],[.8,.2],[.2,.8]],s*.24,(a,b)=>puff(x,a,b,s*.19))}},
  choc:{name:'Chocolate',draw(x,s){bg(x,s,'#7d4a3b');for(let i=0;i<3;i++)for(let j=0;j<3;j++){x.fillStyle='#96604d';x.beginPath();x.roundRect(i*s/3+s*.018,j*s/3+s*.018,s*.297,s*.297,s*.04);x.fill();x.fillStyle='#a87260';x.beginPath();x.roundRect(i*s/3+s*.05,j*s/3+s*.05,s*.233,s*.233,s*.03);x.fill()}}}};
export const swatch=(set,k)=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.beginPath();x.roundRect(4,4,88,88,20);x.clip();set[k].draw(x,96);return c.toDataURL()};

// how each house looks before anybody has decorated it
const I=(k,x,z,r=0,c=0)=>({k,x,z,r,c}),W=(k,a,y,c=0)=>({k,a,y,c});
export const ROOMS={
  cottage:{r:4.3,wall:'berries',floor:'wood',items:()=>[I('rug',.1,.5),I('bed',1.5,-2.3,-.5),I('sofa',-1.65,-2.15,.6),I('lamp',3.35,-.8,-1),I('litter',2.75,1.55,-1.3,1),I('plant',-3.4,.2,0),I('bowl',-2.9,1.9,1.6)],walls:()=>[W('photo',3.02,1.75),W('bunting',3.02,2.75)]},
  nursery:{r:3.8,wall:'clouds',floor:'carpet',items:()=>[I('rugheart',0,.4,0,1),I('cradle',1.5,-1.9,-.5,1),I('cradle',-.2,-2.7,.1,0),I('chest',-2.2,-1.5,.95,2),I('lamp',2.9,-.5,-1,1)],walls:()=>[W('cloudy',3.0,2.3),W('fairy',2.95,2.85)]},
  tower:{r:3.6,wall:'stars',floor:'check',items:()=>[I('tower',.4,-2.2,-.1,1),I('telly',-1.9,-1.8,.8,0),I('pouf',1.9,.2,-1.2,4)],walls:()=>[W('clock',2.6,2.1),W('hearts',3.3,2.8,1)]},
  play:{r:4,wall:'rainbow',floor:'grass',items:()=>[I('pit',1.3,-1.9,-.4),I('piano',-.3,.5,.1),I('scratch',-2.6,-1.4,.9,1),I('chest',2.9,.6,-1.2,3)],walls:()=>[W('rainbow',3.15,2.2)]}};

// ---------- the shell
const facing=(m,r)=>{m.maskNode=dot(normalize(positionWorld.xz),cameraPosition.xz).lessThan(r);return m};
const day=()=>canvasTex(256,256,x=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#9fd4fb');g.addColorStop(.6,'#ffe4ea');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#fff';puff(x,80,70,26);puff(x,190,100,18);x.fillStyle='#a7dd86';x.beginPath();x.ellipse(70,250,150,70,0,0,7);x.fill();x.fillStyle='#86cc7b';x.beginPath();x.ellipse(210,265,130,80,0,0,7);x.fill();jam(x,176,176,24);x.fillStyle='#5a2338';x.beginPath();x.arc(176,186,7,0,7);x.fill()});
export class Room{
  constructor(scene){this.g=new THREE.Group();this.g.visible=false;scene.add(this.g);this.far=[]}
  // paint one surface. The wall and the floor each keep one canvas for good: throwing a painted texture away while
  // the renderer still holds it stops everything from drawing
  tex(set,k,r,h){const d=set[k]||Object.values(set)[0],t=(this.tx||(this.tx=new Map())).get(set)||canvasTex(1024,1024,()=>{}),x=t.userData.ctx;this.tx.set(set,t);x.save();x.clearRect(0,0,1024,1024);d.draw(x,1024);x.restore();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(h)t.repeat.set(Math.round(TAU*r/1.75),h/1.75);else if(d.whole)t.repeat.set(1,1);else t.repeat.set(r*2/2.1,r*2/2.1);return t}
  paint(kind,k){kind==='wall'?this.tex(WALLS,k,this.r,HIGH):this.tex(FLOORS,k,this.r)}
  rAt(y){const t=y/HIGH;return this.r*(1+.05*Math.sin(Math.min(1,t*1.15)*Math.PI*.8)-.06*t*t)}
  build({r,wall,floor,skin={},door=2.42,windows=[1.35,-1.25],high=HIGH}){this.g.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose()});this.g.clear();this.r=r;this.far=[];this.holes=[];const g=this.g;
    const prof=[];for(let i=0;i<=14;i++){const y=i/14*high;prof.push(new THREE.Vector2(this.rAt(y),y))}
    const wt=this.tex(WALLS,wall,r,high),ft=this.tex(FLOORS,floor,r);this.wallM||(this.wallM=new THREE.MeshStandardNodeMaterial({map:wt,side:THREE.BackSide,roughness:.9,envMapIntensity:.35}));const w=mesh(new THREE.LatheGeometry(prof,96),this.wallM,0,0,0,false);w.receiveShadow=true;g.add(w);this.wall=w;
    this.floorM||(this.floorM=floorMat(new THREE.MeshStandardNodeMaterial({map:ft,roughness:.6,envMapIntensity:.45}),mix(float(.55),float(1),smoothstep(0,.16,length(uv().sub(.5)).sub(.5).negate()))));const f=mesh(new THREE.CircleGeometry(r+.1,96).rotateX(-Math.PI/2),this.floorM,0,0,0,false);f.receiveShadow=true;f.userData.always=1;g.add(f);this.floor=f;
    // below the floor, the rest of the strawberry
    const by=2.5,bowl=mesh(seedy(surface(d=>{const p=se(1,1,1,2)(d);p.y=Math.min(0,p.y);const t=-p.y,k=(r+.2)*Math.cos(Math.asin(Math.min(1,t))**1.25);const a=Math.atan2(p.x,p.z);return new V3(Math.sin(a)*k,-.12-t*by,Math.cos(a)*k)},90,60,(p,n,c)=>c.set(skin.col||'#f0435d').lerp(new THREE.Color(skin.deep||'#c91f42'),smooth(0,-by,p.y)*.7)),r,by*1.6,p=>p.y<-.3?1:0,.32),berryMat(),0,0,0,false);const still=new THREE.Group();still.add(bowl);
    const lip=mesh(new THREE.TorusGeometry(r+.12,.13,12,110).rotateX(Math.PI/2),mat({color:'#fff1e4',roughness:.5},.3),0,-.1,0,false);still.add(lip);g.add(still);fuse(still);still.traverse(o=>o.castShadow=false);
    // skirting, a creamy top edge, and strawberry leaves tumbling over it. These hide themselves on the side nearest you
    const trim=new THREE.Group(),cream=mat({color:skin.trim||'#fff1e4'},.3);const sk=mesh(new THREE.TorusGeometry(r-.02,.07,8,110).rotateX(Math.PI/2),cream,0,.1,0);sk.scale.y=1.7;trim.add(sk);const rt=this.rAt(high);trim.add(mesh(new THREE.TorusGeometry(rt,.1,10,110).rotateX(Math.PI/2),cream,0,high,0));
    const n=Math.round(r*7);for(let i=0;i<n;i++){const a=i/n*TAU,big=i%2;for(const s of big?[-1,1]:[-1]){const l=mesh(leafGeo(big?.78:.6,.24,.7,.05),leafMat(i%3?'#5cba5a':'#74cb66'),Math.sin(a)*rt,high+.07,Math.cos(a)*rt);l.rotation.set(s<0?.62:.35,a+(s<0?Math.PI:0),0,'YXZ');trim.add(l)}}
    this.trimM=facing(mat({vertexColors:true,paint:berryMat().userData.paint,roughness:.45},.35),r*.99);fuse(trim,this.trimM);trim.traverse(o=>o.castShadow=false);g.add(trim);
    // round windows on to the garden
    this.glass=[];const view=this.view||(this.view=day());for(const a of windows){const o=new THREE.Group(),y=1.95,s=new THREE.Group();o.position.set(Math.sin(a)*(this.rAt(y)-.05),y,Math.cos(a)*(this.rAt(y)-.05));o.rotation.y=a+Math.PI;s.add(mesh(new THREE.TorusGeometry(.6,.095,12,40),cream,0,0,.02),mesh(new THREE.BoxGeometry(.06,1.15,.05),cream,0,0,.03),mesh(new THREE.BoxGeometry(1.15,.06,.05),cream,0,0,.03));
      const cl=mat({color:skin.cloth||'#ff8fae',roughness:.8},.4);s.add(mesh(new THREE.CylinderGeometry(.03,.03,1.9,10).rotateZ(Math.PI/2),mat({color:'#ffd166'},.3),0,.82,.16));for(const q of[-1,1]){const c=mesh(surface(d=>{const p=se(.25,.86,.06,3)(d);p.x*=1-.3*Math.exp(-(((p.y+.25)/.25)**2));p.z*=1+.6*Math.cos(p.x*34);return p},40,30),cl,q*.74,-.02,.15);s.add(c)}
      const box=mesh(surface(se(.68,.1,.13,4),24,10),cream,0,-.74,.12);s.add(box);for(let i=0;i<5;i++){const b=i%2?blossom(.075):berry(.07,.085,{seg:12,rings:9,k:2.4,leaves:5});b.position.set((i-2)*.25,-.58,.17);if(i%2)b.rotation.x=.9;s.add(b)}
      fuse(s).castShadow=false;const m=new THREE.MeshBasicMaterial({map:view});const gl=mesh(new THREE.CircleGeometry(.6,40),m,0,0,-.005,false);this.glass.push(m);o.add(s,gl);g.add(o);this.far.push({o,a});this.holes.push({a,y,w:.98,h:.95})}
    // the door home
    {const o=new THREE.Group(),a=door,s=new THREE.Group();o.position.set(Math.sin(a)*(r-.03),0,Math.cos(a)*(r-.03));o.rotation.y=a+Math.PI;const arch=k=>{const q=new THREE.Shape();q.moveTo(-.62*k,0);q.lineTo(-.62*k,1.25);q.absarc(0,1.25,.62*k,Math.PI,0,true);q.lineTo(.62*k,0);return q};
      s.add(mesh(new THREE.ExtrudeGeometry(arch(1.2),{depth:.05,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,curveSegments:24}),cream,0,0,0),mesh(new THREE.ExtrudeGeometry(arch(1),{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3,curveSegments:24}),mat({color:skin.door||'#ff7f9b'},.4),0,.02,.07));
      const b=mesh(berryGeo(.3,.34,{k:.75}),berryMat(),0,1.18,.17);b.scale.z=.3;s.add(b);for(let i=-1;i<=1;i++){const l=mesh(leafGeo(.24,.1,.2,.1),leafMat(),0,1.46,.2);l.rotation.set(-1.5,0,i*.8,'ZYX');s.add(l)}const k=mesh(new THREE.SphereGeometry(.075,16,12),mat({color:'#ffd166',roughness:.25},.4),.42,.72,.2);s.add(k);
      s.add(mesh(surface(se(.72,.035,.36,4),30,10),mat({color:'#ffd9df',roughness:.9},.3),0,.02,.55));for(let i=-3;i<=3;i++){const l=mesh(leafGeo(.4,.14,.35,.1),leafMat(),Math.sin(i*.36)*.72,1.27+Math.cos(i*.36)*.72,.12);l.rotation.set(.35,i*.36,0,'YXZ');s.add(l)}fuse(s);o.add(s);o.userData.door=true;g.add(o);this.far.push({o,a});this.door=o;this.holes.push({a,y:1,w:1.0,h:1.3})}
    return this}
  // things on the wall between you and the room step out of the way
  see(camera){const c=camera.position;for(const f of this.far)f.o.visible=c.x*Math.sin(f.a)+c.z*Math.cos(f.a)<this.r*.97}
  light(n){for(const m of this.glass||[])m.color.setRGB(lerp(1,.2,n),lerp(1,.22,n),lerp(1,.48,n))}
}
