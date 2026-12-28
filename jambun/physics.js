// Rapier does the real physics: tumbling, stacking, rolling and toppling.
import * as THREE from 'three';
import * as mod from './lib/rapier.js';
import {V3,clamp,lerp,rand} from './util.js';
import {height,inside,place,POND as POND0,R as R0} from './world.js';
const FAR={x:1e4,z:1e4,r:1};
import {ripple} from './gfx.js';
import {sfx} from './audio.js';
import {putBack} from './items.js';
const RP=mod.default?.init?mod.default:mod;let W,petBody;
const G_WORLD=1,G_TOY=2,G_BLOCK=4,G_DOM=8,G_PET=16,groups=(me,hits)=>(me<<16)|hits,ALL=G_WORLD|G_TOY|G_BLOCK|G_DOM;
let armed=true;const OUT=new Set(),IN=new Set();let mine=OUT;
export async function init(ground,colliders){await RP.init();W=new RP.World({x:0,y:-14,z:0});
  const land=W.createCollider(RP.ColliderDesc.trimesh(new Float32Array(ground.attributes.position.array),new Uint32Array(ground.index.array)).setFriction(.9).setCollisionGroups(groups(G_WORLD,65535)));OUT.add(land);
  for(const c of colliders)if(c.x!==POND0.x)solid(c.x,c.z,c.r*.92,c.tall??3);
  petBody=W.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-20,0));petBody.col=W.createCollider(RP.ColliderDesc.capsule(.2,.45).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}).setTranslation(0,-.3,-.05).setFriction(.4).setCollisionGroups(groups(G_PET,G_BLOCK|G_DOM)),petBody);petBody.top=W.createCollider(RP.ColliderDesc.ball(.62).setTranslation(0,.42,.42).setFriction(.4).setCollisionGroups(groups(G_PET,G_BLOCK|G_DOM)),petBody)}
export function solid(x,z,r,tall,rest=.2){const y=height(x,z),c=W.createCollider(RP.ColliderDesc.cylinder(tall/2,r).setTranslation(x,y+tall/2,z).setRestitution(rest).setRestitutionCombineRule(RP.CoefficientCombineRule.Max).setCollisionGroups(groups(G_WORLD,65535)));mine.add(c);return c}
// inside a house the whole garden steps out of the way, and there is just a floor
export function room(r,land){if(r){mine=IN;for(const c of OUT)c.setEnabled(false);IN.add(land?W.createCollider(RP.ColliderDesc.trimesh(new Float32Array(land.attributes.position.array),new Uint32Array(land.index.array)).setFriction(.9).setCollisionGroups(groups(G_WORLD,65535))):W.createCollider(RP.ColliderDesc.cylinder(.5,r+1).setTranslation(0,-.5,0).setFriction(.9).setCollisionGroups(groups(G_WORLD,65535))))}else{mine=OUT;for(const c of IN)W.removeCollider(c,true);IN.clear();for(const c of OUT)c.setEnabled(true)}}
// every little kitty nudges blocks and berries too
const tots=new Map();export function tot(p){const b=W.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-20,0));W.createCollider(RP.ColliderDesc.ball(.27).setCollisionGroups(groups(G_PET,G_BLOCK)),b);tots.set(p,b)}
export function gone(c){if(OUT.delete(c)|IN.delete(c))W.removeCollider(c,true)}
// the pet can walk through dominoes until it means to knock them over
export function arm(v){if(v===armed)return;armed=v;for(const c of[petBody.col,petBody.top])c.setCollisionGroups(groups(G_PET,v?G_BLOCK|G_DOM:G_BLOCK))}
export function step(dt,pet){{const a=pet.yaw+pet.spin;petBody.setNextKinematicRotation({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)})}petBody.setNextKinematicTranslation(pet.hidden?{x:0,y:-20,z:0}:{x:pet.pos.x,y:pet.pos.y+pet.y+pet.P.y+.78,z:pet.pos.z});for(const[p,b]of tots)b.setNextKinematicTranslation({x:p.pos.x,y:p.pos.y+p.y+.3,z:p.pos.z});W.timestep=clamp(dt,1/144,1/30);W.step()}

const q=new THREE.Quaternion(),ID={x:0,y:0,z:0,w:1};
const SHAPE={ball:()=>RP.ColliderDesc.ball(.23).setRestitution(.72).setDensity(.35).setFriction(.8),fruit:()=>RP.ColliderDesc.ball(.17).setRestitution(.32).setDensity(.6).setFriction(1),disc:()=>RP.ColliderDesc.cylinder(.03,.28).setRestitution(.2).setDensity(.4),block:()=>RP.ColliderDesc.roundCuboid(.145,.145,.145,.025).setRestitution(.08).setDensity(.55).setFriction(.75),berry:()=>RP.ColliderDesc.ball(.135).setRestitution(.55).setDensity(.4).setFriction(.7),wand:()=>RP.ColliderDesc.ball(.12).setRestitution(.2).setDensity(.3).setFriction(1)};
const MINE={ball:G_TOY,disc:G_TOY,fruit:G_TOY,block:G_BLOCK,berry:G_BLOCK,wand:G_TOY};
export class Thing{
  constructor(G,cat,type,obj,r,pos,turn=0){Object.assign(this,{G,cat,type,o:obj,r,age:0,held:false,carried:false,rest:false,s:.01,live:true,thrown:false,fly:false,mode:'dyn',hush:0,wet:false});this.p=pos.clone();this.v=new V3();this.was=new V3();obj.quaternion.setFromAxisAngle(new V3(0,1,0),turn);
    const still=cat==='block',d=RP.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(obj.quaternion).setLinearDamping(cat==='fruit'?1.1:.12).setAngularDamping(cat==='fruit'?7:cat==='ball'||cat==='berry'?.6:.35).setCcdEnabled(cat==='ball'||cat==='disc');
    this.b=W.createRigidBody(d);this.c=W.createCollider(SHAPE[cat]().setCollisionGroups(groups(MINE[cat],MINE[cat]===G_BLOCK?ALL|G_PET:ALL)),this.b);G.scene.add(obj);G.things.push(this)}
  // (a thing that is gone must not be moved any more, not even by the hand that still holds it: the physics would never recover)
  remove(){if(!this.live)return;this.live=this.held=this.carried=false;if(this.G.held===this)this.G.held=null;W.removeRigidBody(this.b);this.G.scene.remove(this.o);putBack(this.o);this.G.things=this.G.things.filter(t=>t!==this)}
  dyn(){if(!this.live||this.mode==='dyn')return;this.mode='dyn';this.b.setEnabled(true);this.b.setBodyType(RP.RigidBodyType.Dynamic,true);this.b.setTranslation(this.p,true);this.b.setRotation(this.o.quaternion,true)}
  launch(v,spin){this.held=this.carried=false;if(!this.live)return;this.dyn();this.b.setLinvel({x:v.x,y:v.y,z:v.z},true);this.v.copy(v);this.was.copy(v);const s=spin||{x:rand(-5,5),y:rand(-3,3),z:rand(-5,5)};this.b.setAngvel(s,true);this.rest=false;this.age=0}
  toss(to,time=.7){this.launch(new V3((to.x-this.p.x)/time,(to.y-this.p.y)/time+7*time,(to.z-this.p.z)/time));this.thrown=true}
  kick(x,y,z,spin=0){if(!this.live)return;this.dyn();const m=this.b.mass();this.b.applyImpulse({x:x*m,y:y*m,z:z*m},true);if(spin)this.b.setAngvel({x:rand(-spin,spin),y:rand(-spin,spin),z:rand(-spin,spin)},true)}
  put(x,y,z){if(!this.live)return;this.p.set(x,y,z);this.b.setTranslation(this.p,true);this.b.setLinvel({x:0,y:0,z:0},true)}
  pre(dt){if(!this.live)return;this.age+=dt;this.hush-=dt;if(this.carried){if(this.mode!=='off'){this.mode='off';this.b.setEnabled(false)}}
    else if(this.held){if(this.mode!=='held'){this.mode='held';this.b.setEnabled(true);this.b.setBodyType(RP.RigidBodyType.KinematicPositionBased,true);this.b.setTranslation(this.p,true)}this.b.setNextKinematicTranslation(this.p);this.b.setNextKinematicRotation(this.o.quaternion)}
    else{this.dyn();if(this.cat==='disc'&&this.fly){const v=this.b.linvel(),sp=Math.hypot(v.x,v.z);if(sp<1.3||this.age>4||(this.age>.3&&this.p.y<height(this.p.x,this.p.z)+.16))this.fly=false;else{this.b.applyImpulse({x:0,y:this.b.mass()*11.2*dt,z:0},true);this.b.setAngvel({x:0,y:15,z:0},true);this.b.setRotation(q.setFromAxisAngle(V3Y,this.age*15),true)}}}}
  post(dt){if(!this.live)return;this.s=lerp(this.s,1,1-Math.exp(-dt*12));if(this.cat==='block'||this.cat==='wand')this.o.scale.setScalar(this.s);else{const j=this.j||(this.j={x:0,v:0});j.v+=(-j.x*420-j.v*13)*dt;j.x+=j.v*dt;this.o.scale.set(this.s*(1-j.x*.5),this.s*(1+j.x),this.s*(1-j.x*.5))}
    if(this.mode==='dyn'){const b=this.b,p=b.translation(),v=b.linvel();this.p.set(p.x,p.y,p.z);this.v.set(v.x,v.y,v.z);this.o.quaternion.copy(b.rotation());this.edges(dt);
      const hit=this.was.distanceTo(this.v);if(hit>1.2&&this.j)this.j.v-=Math.min(9,hit*1.5);if(hit>1.3&&this.hush<0&&this.age>.1){this.hush=.09;const k=clamp(hit/8,.15,1);if(this.cat==='ball')sfx.bounce(k);else if(this.cat==='block'){if(Math.random()<.5)sfx.clack()}else if(this.cat==='berry'){if(Math.random()<.3)sfx.plip()}else if(hit>2.4)sfx.step()}
      // a snack stays where it landed instead of creeping down the hillside
      if(this.cat==='fruit'&&place.room?.isle&&this.age>.9&&!this.wet&&!b.isSleeping()&&this.v.lengthSq()<.5&&this.p.y-height(this.p.x,this.p.z)<this.r+.12)b.sleep();
      this.was.copy(this.v);this.rest=b.isSleeping()||this.v.lengthSq()<.02}
    this.o.position.copy(this.p)}
  // put away while everybody is indoors
  stash(v){if(!this.live)return;this.b.setEnabled(!v);this.o.visible=!v;if(!v)this.mode=''}
  walls(){const p=this.p,v=this.v,q=Math.hypot(p.x,p.z)||.01,r=place.room.r-this.r-.08;if(q<r&&p.y>-.05){this.inn=true;return}if(!this.inn&&this.age<1.6&&p.y>-.05)return;const nx=p.x/q,nz=p.z/q,vn=v.x*nx+v.z*nz,k=Math.min(1,r/q);this.put(p.x*k,Math.max(p.y,this.r+.03),p.z*k);this.b.setLinvel({x:v.x-(vn>0?nx*vn*1.5:0),y:Math.max(v.y,p.y<0?0:v.y),z:v.z-(vn>0?nz*vn*1.5:0)},true)}
  // the pond, the rim of the island, and anything that falls off
  edges(dt){const I=place.room?.isle;if(place.room&&!I)return this.walls();const POND=I?I.pond||FAR:POND0,ISLE=I?place.room.r:R0,p=this.p,v=this.v,b=this.b,pd=Math.hypot(p.x-POND.x,p.z-POND.z),line=(I?.pond?I.pond.y:-.12)+.02+this.r*.35;let set=false;
    if(pd<POND.r&&p.y<line+.12){if(!this.wet){this.wet=true;ripple(p.x,p.z,clamp(Math.abs(v.y)*.35,.5,1.6));sfx.splash();this.G.fx.emit('drop',p,12,{up:2.4,out:1.3,g:7,size:.13,life:.7})}
      else if(Math.random()<dt*1.6)ripple(p.x,p.z,.3);
      v.y+=((line-p.y)*46-v.y*5+14)*dt;v.x+=((p.x-POND.x)/(pd+.05)*1.7-v.x*1.4)*dt;v.z+=((p.z-POND.z)/(pd+.05)*1.7-v.z*1.4)*dt;set=true}
    else if(pd>POND.r+.15)this.wet=false;
    const rr=Math.hypot(p.x,p.z);if(rr>ISLE-1.2&&!inside(p.x,p.z,.6)&&inside(p.x,p.z)&&p.y-height(p.x,p.z)<1.4){const nx=p.x/rr,nz=p.z/rr,vn=v.x*nx+v.z*nz;if(vn>-.5){v.x-=nx*(vn*1.4+.4);v.z-=nz*(vn*1.4+.4);set=true}}
    if(inside(p.x,p.z,.1)&&p.y<height(p.x,p.z)-.3&&pd>POND.r)this.put(p.x,height(p.x,p.z)+this.r+.1,p.z);
    if(p.y<-9){this.G.fx.emit('puff',{x:0,y:3,z:.5},8,{size:.5});this.put(rand(-1,1),3.4,rand(0,1.6));this.s=.01;sfx.pop();return}
    if(set)b.setLinvel({x:v.x,y:v.y,z:v.z},true)}}
const V3Y=new V3(0,1,0),V3U=new V3();
export const speedStats=()=>({bodies:W.bodies.len()});
