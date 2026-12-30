// A pet that a child has made: it is put together from a short recipe (its look), and it moves, breathes and pulls faces by itself.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,angDiff,rand,pick,Spring,mat,mesh} from '../util.js';
import {coat,piece,LAYERS,PATTERNS} from './coat.js';
import {HEAD,BODY,ARM,FOOT,EARS,TAILS,WINGS,NOSES,noseG,plain,COLORS,START} from './parts.js';
import {Face,EYES} from './face.js';
export {COLORS,PATTERNS,START,EARS,TAILS,WINGS,NOSES,EYES};
const keys={ears:EARS,tail:TAILS,wings:WINGS};
// whatever a saved recipe says, a pet comes out of it
export const tidyLook=o=>{o=o&&typeof o==='object'?o:{};const n=(v,m,d)=>Number.isInteger(v)&&v>=0&&v<m?v:d,L={a:n(o.a,COLORS.length,START.a),b:n(o.b,COLORS.length,START.b),pat:n(o.pat,PATTERNS.length,0),eyes:n(o.eyes,EYES.length,0),voice:n(o.voice,6,0),nose:NOSES.includes(o.nose)?o.nose:START.nose};for(const k in keys)L[k]=Object.hasOwn(keys[k],o[k])?o[k]:START[k];return L};
export const randomLook=(r=Math.random)=>{const p=a=>a[Math.floor(r()*a.length)],a=Math.floor(r()*(COLORS.length-2));let b=Math.floor(r()*COLORS.length);if(b===a||r()<.35)b=12;return{a,b,pat:p([0,0,1,2,3,4,5,6,7,8]),eyes:p([0,1,2,5,7,8,3]),nose:p(NOSES),ears:p(Object.keys(EARS)),tail:p(Object.keys(TAILS).slice(1)),wings:p(['none','none','none','butterfly','angel','dragon','fairy']),voice:Math.floor(r()*6)}};
const REST={hx:0,hy:0,hz:0,bx:0,by:0,bz:0,ax:0,az:.42,bx2:0,bz2:.42,lx:0,rx:0,ls:0,sit:0,up:0,tail:0,ears:0,wing:0};
export class Creature{
  constructor(scene,look,{hair=LAYERS}={}){this.scene=scene;const c=this.c=coat();c.lamp=mat({color:'#ffd84d',emissive:'#ffc21a',emissiveIntensity:.7,roughness:.35},.4);c.veil=new THREE.MeshStandardMaterial({color:'#fff',transparent:true,opacity:.62,roughness:.15,side:THREE.DoubleSide,emissive:'#fff',emissiveIntensity:.18,depthWrite:false});this.hair=hair;
    this.pos=new V3();this.yaw=0;this.y=0;this.vy=0;this.t=rand(0,20);this.age=1;this.size=1;this.act='idle';this.at=0;this.mood='open';this.moodT=0;this.mouth='smile';this.open=0;this.speed=0;this.phase=0;this.tickle=0;this.face=new Face();this.look=null;this.gaze=null;this.blinkT=2;this.roll=0;this.flipA=0;
    this.P={...REST};this.Q={...REST};this.sq=new Spring(190,11);this.sw=[new Spring(70,6),new Spring(70,6),new Spring(70,6)];this.ear=[new Spring(130,8),new Spring(130,8)];this.v=new V3();this.last=new V3();
    const root=this.root=new THREE.Group();root.rotation.order='YXZ';const flip=this.flip=new THREE.Group(),rig=this.rig=new THREE.Group();flip.position.y=.6;rig.position.y=-.6;root.add(flip);flip.add(rig);scene.add(root);
    const torso=this.torso=new THREE.Group();rig.add(torso);const body=this.body=new THREE.Group();torso.add(body);body.add(piece(c,BODY()));
    this.arms=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*.262,.135,.06);g.rotation.order='ZXY';g.add(piece(c,ARM()));body.add(g);return g});
    this.legs=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*.165,-.22,.02);const f=piece(c,FOOT());f.position.set(0,-.075,.02);f.rotation.y=s*.16;g.add(f);body.add(g);return g});
    this.neck=new THREE.Group();torso.add(this.neck);const head=this.head=new THREE.Group();this.neck.add(head);head.add(piece(c,HEAD()));head.add(this.face.mesh);
    this.nose=new THREE.Group();head.add(this.nose);this.hat=new THREE.Group();this.hat.position.set(0,.415,-.02);head.add(this.hat);this.earsG=new THREE.Group();head.add(this.earsG);this.tailG=new THREE.Group();this.tailG.position.set(0,-.13,-.27);body.add(this.tailG);this.wingG=new THREE.Group();body.add(this.wingG);this.front=new THREE.Group();this.front.position.set(0,-.2,.5);head.add(this.front);
    this.wear(look)}
  // a new look. Only what has changed is built again
  wear(look){const L=tidyLook(look),o=this.look||{},c=this.c;c.u.uA.value.set(COLORS[L.a]);c.u.uB.value.set(L.b===L.a?'#fffaf2':COLORS[L.b]);c.u.uPat.value=L.pat;const dark=L.a===13&&L.pat!==8||L.pat===9;this.face.light=dark?1:0;this.face.eyes=L.eyes;this.face.nose=L.nose;c.lamp.color.set(L.b===12?'#ffd84d':COLORS[L.b]);c.lamp.emissive.copy(c.lamp.color);c.veil.color.set(COLORS[L.b]).lerp(new THREE.Color('#fff'),.45);c.veil.emissive.copy(c.veil.color);c.u.uShade.value=1;
    const put=(g,m)=>{g.clear();for(const q of[].concat(m||[]))g.add(q)};
    if(L.ears!==o.ears){put(this.earsG,EARS[L.ears](c));this.hatFix()}
    if(L.tail!==o.tail){put(this.tailG,TAILS[L.tail](c));this.tail=this.tailG.children[0]||null}
    if(L.wings!==o.wings){put(this.wingG,WINGS[L.wings](c));this.wing=this.wingG.children[0]||null}
    if(L.nose!==o.nose){this.nose.clear();this.jaw=null;const m=(k,y,z)=>{const q=mesh(noseG(k),plain,0,y,z);this.nose.add(q);return q};if(L.nose==='beak'){m('up',-.125,.475);this.jaw=m('low',-.142,.47)}else if(L.nose==='pig')m('pig',-.13,.505);else if(L.nose==='bear')m('bear',-.095,.505);else if(L.nose==='fang'||L.nose==='dot')m('dot',-.105,.507);else m(L.nose,-.108,.507)}
    this.look=L;this.layers(this.hair);return this}
  layers(n){this.hair=n;this.c.u.uN.value=Math.max(1,n);this.root.traverse(o=>{if(o.userData.hair){o.count=n;o.visible=n>0}})}
  // what sits on top of the head makes way for a hat
  hatFix(){const on=this.hat.children.length>0;for(const g of this.earsG.children)if(Math.abs(g.position.x)<.02)g.visible=!on}
  setAge(a){this.age=clamp(a)}
  go(act,o={}){this.act=act;this.at=0;this.o=o;return this}
  feel(m,s=2){this.mood=m;this.moodT=s;return this}
  hop(v=2.6){if(this.y<.01){this.vy=v;this.sq.v-=3.2}return this}
  headPos(v=new V3()){return this.head.getWorldPosition(v)}
  mouthPos(v=new V3()){return this.head.localToWorld(v.set(0,-.17,.56))}
  height(){return(1.45+.0)*this.size*lerp(.66,1,this.age)}
  step(dt){this.t+=dt;this.at+=dt;const t=this.t,a=this.at,Q=Object.assign(this.Q,REST),P=this.P,F=this.face;let mood=this.mood,mouth=this.mouth,open=this.open,stiff=10;
    if(this.moodT>0){this.moodT-=dt;if(this.moodT<=0)this.mood='open'}
    // breathing, and a little life while nothing happens
    Q.by=Math.sin(t*2.1)*.008;Q.hz=Math.sin(t*.8)*.035;Q.hx=Math.sin(t*1.3)*.02;Q.az=.42+Math.sin(t*2.1)*.03;Q.bz2=Q.az;Q.tail=Math.sin(t*2.2)*.25;Q.wing=.16*Math.sin(t*2.4);
    const A=ACTS[this.act];if(A){const r=A(this,Q,a,dt,t)||{};if(r.mood&&this.moodT<=0)mood=r.mood;if(r.mouth)mouth=r.mouth;if(r.open!==undefined)open=r.open;if(r.stiff)stiff=r.stiff}
    // walking: a waddle with small hops
    const w=clamp(this.speed/1.1);if(w>.02){this.phase+=dt*(7+this.speed*3.2);const s=Math.sin(this.phase);Q.lx+=s*.75*w;Q.rx+=-s*.75*w;Q.bz+=s*.085*w;Q.hz-=s*.05*w;Q.by+=Math.abs(Math.cos(this.phase))*.055*w;Q.ax+=-s*.55*w;Q.bx2+=s*.55*w;Q.tail+=s*.3*w;Q.ears+=Math.abs(s)*.1*w}
    if(this.tickle>0){this.tickle-=dt;Q.bz+=Math.sin(t*26)*.05;Q.hz+=Math.sin(t*23+1)*.07;Q.ax=-.9+Math.sin(t*24)*.25;Q.bx2=-.9-Math.sin(t*24)*.25;Q.az=Q.bz2=.15;mood='happy';mouth='big';open=.75+.2*Math.sin(t*22)}
    // up in the air
    if(this.vy||this.y>0){this.vy-=9.5*dt*(this.wing&&this.vy<0?.55:1);this.y+=this.vy*dt;if(this.y<=0){this.y=0;if(this.vy<-1)this.sq.v-=Math.min(6,-this.vy*1.8);this.vy=0;this.onLand?.()}else{Q.az=Q.bz2=1.3;Q.ax=Q.bx2=-.3;Q.lx=.3;Q.rx=-.3;Q.wing=.7*Math.sin(t*26)}}
    for(const k in P)P[k]=damp(P[k],Q[k],k==='wing'?30:stiff,dt);
    const kb=lerp(.68,1,this.age),kh=lerp(.8,1,this.age),q=this.sq.step(0,dt),sx=1-q*.5,sy=1+q;
    this.root.position.set(this.pos.x,this.pos.y+this.y*1,this.pos.z);this.root.rotation.set(this.pitch||0,this.yaw,this.roll);this.root.scale.set(this.size*sx,this.size*sy,this.size*sx);this.flip.rotation.x=this.flipA;
    const sit=P.sit,base=.375*kb;this.torso.position.set(0,lerp(base,.265*kb,sit)+P.by+P.up,0);this.torso.rotation.set(P.bx,0,P.bz);this.body.scale.setScalar(kb);
    this.neck.position.set(0,.2*kb,.015);this.neck.rotation.set(P.hx-P.bx*.6,P.hy,P.hz-P.bz*.5);this.head.position.y=.375*kh;this.head.scale.setScalar(kh);
    this.arms[0].rotation.set(P.ax,0,-P.az);this.arms[1].rotation.set(P.bx2,0,P.bz2);for(const[i,u]of[[0,Math.max(P.az-.5,-P.ax-.6)],[1,Math.max(P.bz2-.5,-P.bx2-.6)]]){const k=clamp(u/.9),g=this.arms[i];g.scale.set(1+k*.12,1+k*.5,1+k*.12);g.position.z=.06+k*.05}const ls=lerp(0,-1.32,sit);this.legs[0].rotation.set(P.lx+ls,0,-sit*.28);this.legs[1].rotation.set(P.rx+ls,0,sit*.28);for(const l of this.legs)l.position.z=.02+sit*.1;
    // things that trail behind: ears, tail, fur
    const dx=(this.root.position.x-this.last.x)/Math.max(dt,.004),dy=(this.root.position.y-this.last.y)/Math.max(dt,.004),dz=(this.root.position.z-this.last.z)/Math.max(dt,.004);this.last.copy(this.root.position);const cy=Math.cos(this.yaw),sy2=Math.sin(this.yaw),vx=clamp(dx*cy-dz*sy2,-3,3),vz=clamp(dx*sy2+dz*cy,-3,3),vy=clamp(dy,-4,4);
    const a0=this.sw[0].step(-vx*.35,dt),a1=this.sw[1].step(-vy*.3,dt),a2=this.sw[2].step(-vz*.35,dt);this.c.u.uSway.value.set(clamp(a0,-1,1),clamp(a1,-1,1),clamp(a2,-1,1));this.c.u.uT.value=t;
    const e0=this.ear[0].step(-vy*.09-vz*.05+P.ears,dt),e1=this.ear[1].step(vx*.07+P.hz*.4,dt);for(const g of this.earsG.children){const i=g.userData.i,s=Math.sign(g.position.x);i.rotation.set(clamp(-e0*.7,-.5,.6),0,clamp(e1+s*e0*.5,-.4,.4));if(this.twitch>0&&s>0)i.rotation.z+=Math.sin(this.twitch*34)*.16}
    this.twitch=(this.twitch||0)-dt;if(this.twitch<-rand(3,9))this.twitch=.36;
    if(this.tail){const L=this.tail.userData.L,w=P.tail+a0*.25;if(L)L.forEach((j,i)=>{j.rotation.y=w*(.35+.25*i)*(i?.6:1)+(i?.1*Math.sin(t*2.2-i*.7):0)});else this.tail.rotation.y=w*.7;this.tailG.rotation.x=clamp(a1*.2,-.3,.3)+(sit>.5?.35:0)}
    if(this.wing?.userData.flap)for(const o of this.wing.userData.flap)o.rotation.set(0,o.userData.s*(o.userData.ry+P.wing*.85),0);
    // eyes
    this.blinkT-=dt;if(this.blinkT<-.16)this.blinkT=rand(1.4,4.6)*(Math.random()<.15?.1:1);F.blink=this.blinkT<0?Math.sin(clamp(-this.blinkT/.16)*Math.PI):0;let gx=Math.sin(t*.5)*.4,gy=Math.sin(t*.37)*.25;if(this.gaze){V.copy(this.gaze);this.head.worldToLocal(V);const l=V.length()||1;gx=clamp(V.x/l*1.8,-1,1);gy=clamp(V.y/l*1.6,-1,1)}F.lx=damp(F.lx,gx,12,dt);F.ly=damp(F.ly,gy,12,dt);
    F.mood=mood;F.mouth=mouth;F.open=damp(F.open,open,22,dt);if(this.jaw){this.jaw.rotation.x=F.open*.75;this.jaw.position.y=-.142-F.open*.02}F.draw(t)}
  // turns the head towards a place, as far as a head turns
  lookAt(p,Q){this.root.updateMatrixWorld();V.copy(p);this.root.worldToLocal(V);const a=Math.atan2(V.x,V.z),e=Math.atan2(V.y-.95*lerp(.7,1,this.age),Math.hypot(V.x,V.z));Q.hy=clamp(a,-.8,.8)*.75;Q.hx=clamp(-e,-.5,.5)*.6}
  remove(){this.scene.remove(this.root)}}
const V=new V3();
// ---------- what it can do. Q: where every joint wants to be. Gives back the face that goes with it
export const ACTS={
  idle(p,Q,a){if(p.gaze)p.lookAt(p.gaze,Q)},
  wave(p,Q,a,dt,t){Q.az=1.75+Math.sin(t*11)*.3;Q.ax=-.75;Q.hz=.14;Q.bz=-.06;return{mood:'happy',mouth:'smile',open:.55}},
  both(p,Q,a,dt,t){Q.az=Q.bz2=1.75+Math.sin(t*12)*.25;Q.ax=Q.bx2=-.7;Q.by+=Math.abs(Math.sin(t*6))*.05;return{mood:'happy',open:.8}},
  hug(p,Q,a,dt,t){Q.ax=Q.bx2=-1.25;Q.az=Q.bz2=-.12+Math.sin(t*3)*.05;Q.hz=Math.sin(t*2)*.12;Q.hx=.08;return{mood:'love'}},
  shy(p,Q,a){Q.ax=Q.bx2=-2.15;Q.az=Q.bz2=-.2;Q.hx=.12;return{mood:'happy'}},
  peek(p,Q,a){const c=a%2.2<1.25;Q.ax=Q.bx2=c?-2.5:-1.6;Q.az=Q.bz2=c?-.3:.9;return c?{mood:'closed'}:{mood:'wow',mouth:'big',open:.8}},
  eat(p,Q,a,dt,t){Q.ax=Q.bx2=-1.75;Q.az=Q.bz2=-.22;Q.hx=.06+Math.sin(t*15)*.03;return{mood:p.o?.love?'love':'yum',open:.5+.45*Math.sin(t*15)}},
  reach(p,Q){Q.ax=Q.bx2=-1.35;Q.az=Q.bz2=-.05;Q.hx=-.08;return{mood:'wow',mouth:'big',open:.85}},
  drink(p,Q,a,dt,t){Q.ax=Q.bx2=-1.7;Q.az=Q.bz2=-.25;Q.hx=-.22;return{mood:'closed',mouth:'o',open:.35+.15*Math.sin(t*12)}},
  chew(p,Q,a,dt,t){Q.hx=Math.sin(t*13)*.04;Q.az=Q.bz2=.2;return{mood:'happy',open:.18+.16*Math.sin(t*13)}},
  sit(p,Q,a){Q.sit=1;if(p.gaze)p.lookAt(p.gaze,Q)},
  sitwave(p,Q,a,dt,t){Q.sit=1;Q.az=1.75+Math.sin(t*11)*.3;Q.ax=-.75;return{mood:'happy',open:.5}},
  swing(p,Q,a,dt,t){Q.sit=1;Q.ax=Q.bx2=-.35;Q.az=Q.bz2=1.05;Q.lx=Q.rx=(p.kick||0)*.45;return{mood:Math.abs(p.kick||0)>.5?'happy':'open',mouth:'big',open:clamp(Math.abs(p.kick||0))*.8}},
  sleep(p,Q,a,dt,t){const b=Math.sin(t*1.5);Q.by=b*.012;Q.hx=.02+b*.015;Q.hz=.1;Q.tail=0;Q.wing=-.1;Q.az=Q.bz2=.3;return{mood:'closed',mouth:'o',open:.1+.08*b}},
  yawn(p,Q,a,dt,t){const k=smooth(0,.5,a)*(1-smooth(1.5,2.1,a));Q.ax=-2.1*k;Q.az=lerp(.42,-.1,k);Q.hx=-.3*k;return{mood:k>.3?'closed':'sleepy',mouth:'big',open:k}},
  dance(p,Q,a,dt,t){const b=t*7.4,s=Math.sin(b),d=Math.floor(a/2.6)%4;Q.by+=Math.abs(Math.sin(b))*.07;if(d===0){Q.bz=s*.16;Q.hz=-s*.2;Q.az=1.2+s*.9;Q.bz2=1.2-s*.9}else if(d===1){Q.ax=Q.bx2=-1.5;Q.az=.3+s*.4;Q.bz2=.3-s*.4;Q.hx=.1*s;Q.lx=Math.max(0,s)*.7;Q.rx=Math.max(0,-s)*.7}else if(d===2){Q.az=Q.bz2=2.4+s*.25;Q.hy=s*.35;Q.bz=s*.1}else{Q.az=2.2;Q.bz2=.1;Q.ax=s*.4;Q.bz=.14*s;Q.hz=.15*s}Q.tail=s*.9;return{mood:'happy',open:.5+.3*s,stiff:16}},
  cheer(p,Q,a,dt,t){Q.az=Q.bz2=1.8+Math.sin(t*16)*.2;Q.ax=Q.bx2=-.7;Q.by+=Math.abs(Math.sin(t*8))*.1;return{mood:'star',mouth:'big',open:.9}},
  shiver(p,Q,a,dt,t){Q.bz=Math.sin(t*40)*.03;Q.hz=Math.sin(t*37)*.05;Q.az=Q.bz2=-.05;Q.ax=Q.bx2=-.8;return{mood:'squeeze',mouth:'wavy'}},
  shake(p,Q,a,dt,t){Q.hz=Math.sin(t*34)*.3;Q.bz=Math.sin(t*34+1)*.2;Q.ears=.3;Q.az=Q.bz2=.8;return{mood:'squeeze',mouth:'wavy',stiff:40}},
  sad(p,Q,a){Q.hx=.2;Q.az=Q.bz2=.1;Q.ears=.4;return{mood:'sad',mouth:'frown'}},
  dizzy(p,Q,a,dt,t){Q.bz=Math.sin(t*3)*.13;Q.hz=Math.sin(t*3+1)*.2;return{mood:'dizzy',mouth:'wavy'}},
  sneeze(p,Q,a){const k=smooth(0,.9,a),b=a>1?1-smooth(1,1.35,a):0;Q.hx=a<1?-.35*k:.4*b;Q.ax=Q.bx2=a<1?-.5*k:-1;return{mood:'squeeze',mouth:a<1?'o':'big',open:a<1?k*.8:b,stiff:a<1?6:30}},
  tub(p,Q,a,dt,t){Q.sit=1;Q.az=Q.bz2=1.15+Math.sin(t*5)*.18;Q.ax=Q.bx2=-.5;Q.hz=Math.sin(t*2.5)*.08;return{mood:'happy',open:.35}},
  brush(p,Q,a,dt,t){Q.hx=-.1;Q.az=Q.bz2=.25;return{mood:p.o?.mood||'open',mouth:'big',open:1}},
  potty(p,Q,a,dt,t){Q.sit=1;Q.ax=Q.bx2=-.75;Q.az=Q.bz2=-.05;Q.hx=.05;return{mood:p.o?.push?'squeeze':'open',mouth:p.o?.push?'wavy':'smile'}},
  float(p,Q,a,dt,t){Q.az=Q.bz2=1.35+Math.sin(t*3)*.2;Q.lx=.25+Math.sin(t*2.6)*.2;Q.rx=.25-Math.sin(t*2.6)*.2;Q.hz=Math.sin(t*1.4)*.12;Q.wing=.5*Math.sin(t*18);return{mood:'wow',mouth:'big',open:.6}},
  hold(p,Q,a,dt,t){Q.ax=Q.bx2=-1.35;Q.az=Q.bz2=-.12;return{mood:'happy'}}};
