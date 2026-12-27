// Rapier does the real physics: tumbling, stacking, rolling and toppling.
import * as THREE from 'three';
import * as mod from 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.0/rapier.mjs';
import {V3,clamp,lerp,rand} from './util.js';
import {height,inside,POND,R as ISLE} from './world.js';
import {ripple} from './gfx.js';
import {sfx} from './audio.js';
const RP=mod.default?.init?mod.default:mod;let W,petBody;
const G_WORLD=1,G_TOY=2,G_BLOCK=4,G_DOM=8,G_PET=16,groups=(me,hits)=>(me<<16)|hits,ALL=G_WORLD|G_TOY|G_BLOCK|G_DOM;
let armed=true;
export async function init(ground,colliders){await RP.init();W=new RP.World({x:0,y:-14,z:0});
  W.createCollider(RP.ColliderDesc.trimesh(new Float32Array(ground.attributes.position.array),new Uint32Array(ground.index.array)).setFriction(.9).setCollisionGroups(groups(G_WORLD,65535)));
  for(const c of colliders)if(c.x!==POND.x)solid(c.x,c.z,c.r*.92,c.tall??3);
  petBody=W.createRigidBody(RP.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-20,0));petBody.col=W.createCollider(RP.ColliderDesc.capsule(.3,.46).setFriction(.4).setCollisionGroups(groups(G_PET,G_BLOCK|G_DOM)),petBody)}
export function solid(x,z,r,tall,rest=.2){const y=height(x,z);return W.createCollider(RP.ColliderDesc.cylinder(tall/2,r).setTranslation(x,y+tall/2,z).setRestitution(rest).setRestitutionCombineRule(RP.CoefficientCombineRule.Max).setCollisionGroups(groups(G_WORLD,65535)))}
// the pet can walk through dominoes until it means to knock them over
export function arm(v){if(v===armed)return;armed=v;petBody.col.setCollisionGroups(groups(G_PET,v?G_BLOCK|G_DOM:G_BLOCK))}
export function step(dt,pet){petBody.setNextKinematicTranslation(pet.hidden?{x:0,y:-20,z:0}:{x:pet.pos.x,y:pet.pos.y+pet.y+pet.P.y+.78,z:pet.pos.z});W.timestep=clamp(dt,1/144,1/30);W.step()}

const q=new THREE.Quaternion(),ID={x:0,y:0,z:0,w:1};
const SHAPE={ball:()=>RP.ColliderDesc.ball(.23).setRestitution(.72).setDensity(.35).setFriction(.8),fruit:()=>RP.ColliderDesc.ball(.17).setRestitution(.32).setDensity(.6).setFriction(1),disc:()=>RP.ColliderDesc.cylinder(.03,.28).setRestitution(.2).setDensity(.4),block:()=>RP.ColliderDesc.roundCuboid(.145,.145,.145,.025).setRestitution(.08).setDensity(.55).setFriction(.75),domino:()=>RP.ColliderDesc.cuboid(.14,.25,.035).setRestitution(.02).setDensity(.8).setFriction(.55)};
const MINE={ball:G_TOY,disc:G_TOY,fruit:G_TOY,block:G_BLOCK,domino:G_DOM};
export class Thing{
  constructor(G,cat,type,obj,r,pos,turn=0){Object.assign(this,{G,cat,type,o:obj,r,age:0,held:false,carried:false,rest:false,s:.01,live:true,thrown:false,fly:false,mode:'dyn',hush:0,wet:false});this.p=pos.clone();this.v=new V3();this.was=new V3();obj.quaternion.setFromAxisAngle(new V3(0,1,0),turn);
    const still=cat==='block'||cat==='domino',d=RP.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(obj.quaternion).setLinearDamping(still?.12:cat==='disc'?.3:.12).setAngularDamping(cat==='fruit'?2.6:cat==='ball'?.5:.35).setCcdEnabled(cat==='ball'||cat==='disc');
    this.b=W.createRigidBody(d);this.c=W.createCollider(SHAPE[cat]().setCollisionGroups(groups(MINE[cat],still?ALL|G_PET:ALL)),this.b);if(cat==='domino')this.b.sleep();G.scene.add(obj);G.things.push(this)}
  remove(){if(!this.live)return;this.live=false;W.removeRigidBody(this.b);this.G.scene.remove(this.o);this.G.things=this.G.things.filter(t=>t!==this)}
  dyn(){if(this.mode==='dyn')return;this.mode='dyn';this.b.setEnabled(true);this.b.setBodyType(RP.RigidBodyType.Dynamic,true);this.b.setTranslation(this.p,true);this.b.setRotation(this.o.quaternion,true)}
  launch(v,spin){this.held=this.carried=false;this.dyn();this.b.setLinvel({x:v.x,y:v.y,z:v.z},true);this.v.copy(v);this.was.copy(v);const s=spin||{x:rand(-5,5),y:rand(-3,3),z:rand(-5,5)};this.b.setAngvel(s,true);this.rest=false;this.age=0}
  toss(to,time=.7){this.launch(new V3((to.x-this.p.x)/time,(to.y-this.p.y)/time+7*time,(to.z-this.p.z)/time));this.thrown=true}
  kick(x,y,z,spin=0){this.dyn();const m=this.b.mass();this.b.applyImpulse({x:x*m,y:y*m,z:z*m},true);if(spin)this.b.setAngvel({x:rand(-spin,spin),y:rand(-spin,spin),z:rand(-spin,spin)},true)}
  tip(x,z,k=1){this.dyn();const m=this.b.mass()*1.5*k,p=this.b.translation();this.b.applyImpulseAtPoint({x:x*m,y:0,z:z*m},{x:p.x,y:p.y+.22,z:p.z},true)}
  put(x,y,z){this.p.set(x,y,z);this.b.setTranslation(this.p,true);this.b.setLinvel({x:0,y:0,z:0},true)}
  pre(dt){this.age+=dt;this.hush-=dt;if(this.carried){if(this.mode!=='off'){this.mode='off';this.b.setEnabled(false)}}
    else if(this.held){if(this.mode!=='held'){this.mode='held';this.b.setEnabled(true);this.b.setBodyType(RP.RigidBodyType.KinematicPositionBased,true);this.b.setTranslation(this.p,true)}this.b.setNextKinematicTranslation(this.p);this.b.setNextKinematicRotation(this.o.quaternion)}
    else{this.dyn();if(this.cat==='disc'&&this.fly){const v=this.b.linvel(),sp=Math.hypot(v.x,v.z);if(sp<1.3||this.age>4||(this.age>.3&&this.p.y<height(this.p.x,this.p.z)+.16))this.fly=false;else{this.b.applyImpulse({x:0,y:this.b.mass()*11.2*dt,z:0},true);this.b.setAngvel({x:0,y:15,z:0},true);this.b.setRotation(q.setFromAxisAngle(V3Y,this.age*15),true)}}}}
  post(dt){this.s=lerp(this.s,1,1-Math.exp(-dt*12));this.o.scale.setScalar(this.s);
    if(this.mode==='dyn'){const b=this.b,p=b.translation(),v=b.linvel();this.p.set(p.x,p.y,p.z);this.v.set(v.x,v.y,v.z);this.o.quaternion.copy(b.rotation());this.edges(dt);
      const hit=this.was.distanceTo(this.v);if(hit>1.3&&this.hush<0&&this.age>.1){this.hush=.09;const k=clamp(hit/8,.15,1);if(this.cat==='ball')sfx.bounce(k);else if(this.cat==='block'){if(Math.random()<.5)sfx.clack()}else if(this.cat!=='domino'&&hit>2.4)sfx.step()}
      if(this.cat==='domino'&&!this.lit&&this.age>.4&&V3U.set(0,1,0).applyQuaternion(this.o.quaternion).y<.78){this.lit=true;this.o.userData.lit();this.G.fell(this)}
      this.was.copy(this.v);this.rest=b.isSleeping()||this.v.lengthSq()<.02}
    this.o.position.copy(this.p)}
  // the pond, the rim of the island, and anything that falls off
  edges(dt){const p=this.p,v=this.v,b=this.b,pd=Math.hypot(p.x-POND.x,p.z-POND.z),line=-.1+this.r*.35;let set=false;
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
