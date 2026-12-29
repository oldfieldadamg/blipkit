// Squishiness and fuzz: fingers push real dents into a kitten, the flesh bulges round them, then slowly puffs back.
import * as THREE from 'three';
import {uniformArray,uniform,Fn,Loop,vec3,vec4,float,exp,dot,normalize,positionLocal,positionGeometry,normalLocal,modelWorldMatrix,modelWorldMatrixInverse,cameraViewMatrix,varying,clamp,min,max,instanceIndex,floor,fract,sin,length,smoothstep,vertexColor,attribute,mix,cos,positionWorld,normalView,normalWorld,positionViewDirection,pow} from 'three/tsl';
import {K} from './look.js';
import {U} from './gfx.js';
const N=4,spot=uniformArray(Array.from({length:N},()=>new THREE.Vector4(0,-99,0,.3)),'vec4'),dirs=uniformArray(Array.from({length:N},()=>new THREE.Vector4(0,-1,0,0)),'vec4');
const S=Array.from({length:N},()=>({on:false,a:0,v:0,want:0,local:new THREE.Vector3(),dir:new THREE.Vector3(),node:null,id:null,held:0,size:.3}));
const near=(r,s)=>min(dot(r,r).div(max(s.w.mul(s.w),.004)),40);
// how far each point of skin moves, in world space
// flat: small face parts all ride along together instead of each following its own surface
const shove=(p,n,flat)=>{const o=vec3(0).toVar();Loop(N,({i})=>{const s=spot.element(i),d=dirs.element(i),r=p.sub(s.xyz),q=near(r,s),face=flat?float(1):clamp(dot(n,d.xyz).mul(-1.6).add(.35),0,1);
  o.addAssign(d.xyz.mul(d.w).mul(exp(q.negate())).mul(face));o.addAssign((flat?d.xyz.negate():n).mul(d.w).mul(.34).mul(q).mul(exp(q.mul(-.62))))});return o};
const tilt=(p,n)=>{const o=vec3(0).toVar();Loop(N,({i})=>{const s=spot.element(i),d=dirs.element(i),r=p.sub(s.xyz),q=near(r,s),w=max(s.w,.06);o.subAssign(r.sub(d.xyz.mul(dot(r,d.xyz))).div(w).mul(d.w.div(w)).mul(2.1).mul(exp(q.negate())))});return o};
const world=()=>modelWorldMatrix.mul(vec4(positionLocal,1)).xyz,nrm=()=>normalize(modelWorldMatrix.mul(vec4(normalLocal,0)).xyz);
const bent=()=>varying(Fn(()=>{const w=world().toVar(),n=nrm().toVar();return n.add(tilt(w,n))})());
// (the recipe is the same for every cat, so it is written down once)
const give={};export function squishy(m,flat=false){const r=give[+flat]||(give[+flat]={p:Fn(()=>{const w=world().toVar(),n=nrm().toVar();return positionLocal.add(modelWorldMatrixInverse.mul(vec4(shove(w,n,flat),0)).xyz)})(),n:normalize(cameraViewMatrix.mul(vec4(normalize(bent()),0)).xyz)});
  m.positionNode=r.p;m.normalNode=r.n;return m}
// plush: the same skin drawn again in thin layers, each a little further out, keeping only the hair tips
export const fluff={wind:uniform(0)},TUFT=uniform(.42);
// (cats with the same cut share one recipe, whatever their colour)
const cuts=new Map(),NODES=['positionNode','normalNode','colorNode','emissiveNode','opacityNode'];
export function plush(paint,layers,long=.05,fine=62,flat=false,moving=false){const m=new THREE.MeshLambertNodeMaterial({transparent:true,depthWrite:false}),cut=[layers,long,fine,flat,moving].join(),had=cuts.get(cut);if(had?.paint===paint){for(const k of NODES)m[k]=had[k];m.alphaTest=.04;return m}const h=float(instanceIndex).add(1).div(layers);
  m.positionNode=Fn(()=>{const w=world().toVar(),n=nrm().toVar(),lean=vec3(sin(fluff.wind.mul(1.7).add(w.y.mul(3))).mul(.25),-.55,.1).mul(h).mul(h);return positionLocal.add(modelWorldMatrixInverse.mul(vec4(shove(w,n,flat),0)).xyz).add(normalize(normalLocal.add(modelWorldMatrixInverse.mul(vec4(lean,0)).xyz.mul(.5))).mul(h).mul(long))})();
  m.normalNode=normalize(cameraViewMatrix.mul(vec4(normalize(bent()),0)).xyz);
  // strands stand in a grid that is turned and bent, so no rows show, and lean together in little tufts towards the tips
  const g0=(moving?attribute('rest','vec3'):positionGeometry).mul(fine),g1=vec3(dot(g0,vec3(.36,.48,-.8)),dot(g0,vec3(-.8,.6,0)),dot(g0,vec3(.48,.64,.6))),g2=g1.add(sin(g1.yzx.mul(.31)).mul(.8)),tuft=g2.div(5.3),tc=floor(tuft).add(.5).add(fract(sin(vec3(dot(floor(tuft),vec3(127.1,311.7,74.7)),dot(floor(tuft),vec3(269.5,183.3,246.1)),dot(floor(tuft),vec3(113.5,271.9,124.6)))).mul(43758.5)).sub(.5).mul(.55)).mul(5.3);
  const p=g2.add(g2.sub(tc).mul(varying(pow(h,1.3)).mul(TUFT))),id=floor(p),rnd=k=>fract(sin(dot(id,vec3(12.99*k,78.23,37.72))).mul(43758.55)),f=fract(p).sub(.5).sub(vec3(rnd(1),rnd(2),rnd(3)).sub(.5).mul(.5)),tall=rnd(4).mul(.55).add(.45),hv=varying(h),thick=clamp(float(1).sub(hv.div(tall)),0,1);
  let base=paint(vertexColor().rgb);const lum=dot(base,vec3(.3,.59,.11)),rb=cos(vec3(0,.33,.67).add(U.t.mul(.35)).add(positionWorld.y.mul(.9)).mul(6.283)).mul(.45).add(.55);base=mix(mix(base,rb.mul(lum.mul(.75).add(.45)),U.prism),vec3(.55,.85,1).mul(lum.mul(.7).add(.4)),U.freeze);
  // hair glows a touch, standing in for the sky light that this cheaper shading leaves out
  m.colorNode=mix(base.mul(.96),mix(base,vec3(1,.97,.95),.22),hv);const nv=clamp(dot(normalView,positionViewDirection),0,1),edge=pow(float(1).sub(nv),2.2),behind=max(dot(normalWorld,K.back).mul(.6).add(.4),0);
  m.colorNode=m.colorNode.mul(mix(vec3(1),mix(vec3(1,.84,.84),vec3(1),hv).mul(mix(float(.78),float(1.04),pow(hv,.6))),K.root));
  m.emissiveNode=base.mul(mix(mix(vec3(.34),vec3(.5,.38,.38),K.root),vec3(.5),hv)).mul(K.glow).add(K.rimC.mul(base.mul(.75).add(.25)).mul(edge).mul(behind).mul(hv).mul(K.rim).mul(.9)).mul(U.night.mul(.62).oneMinus());m.opacityNode=smoothstep(float(.62).mul(thick).add(.02),float(.62).mul(thick).mul(.35),length(f)).mul(smoothstep(0,.12,thick)).mul(.92).mul(varying(smoothstep(60,50,attribute('seedA','vec4').y)));m.alphaTest=.04;cuts.set(cut,{paint,...Object.fromEntries(NODES.map(k=>[k,m[k]]))});return m}
const v=new THREE.Vector3(),q=new THREE.Quaternion();
// a finger lands: remember the spot on the body part it touched, so the dent moves with the kitten
export function press(id,node,point,dir,size=.3){let s=S.find(s=>s.id===id)||S.find(s=>!s.on&&Math.abs(s.a)<.02)||S.find(s=>!s.on)||S[0];if(s.id!==id){s.held=0;s.a*=.3}s.id=id;s.on=true;s.node=node;s.size=size;node.updateWorldMatrix(true,false);s.local.copy(point);node.worldToLocal(s.local);node.getWorldQuaternion(q).invert();s.dir.copy(dir).applyQuaternion(q);return s}
export function slide(id,point,dir){const s=S.find(s=>s.id===id&&s.on);if(!s)return;s.held=Math.min(s.held,.12);v.copy(point);s.node.worldToLocal(v);s.local.lerp(v,.5);s.node.getWorldQuaternion(q).invert();s.dir.lerp(v.copy(dir).applyQuaternion(q),.4).normalize()}
export function lift(id){const s=S.find(s=>s.id===id);if(!s)return 0;s.on=false;s.id=null;return s.a/s.size}
export const deep=()=>S.reduce((m,s)=>Math.max(m,s.on?s.a/s.size:0),0);
export function update(dt){fluff.wind.value+=dt;S.forEach((s,i)=>{s.held=s.on?s.held+dt:0;s.want=s.on?(.3+.55*Math.min(1,s.held/.8))*s.size:0;
    // firm and quick going in, slow and wobbly coming out
    const n=dt>.02?2:1,h=dt/n;for(let j=0;j<n;j++){const k=s.on?170:60,c=s.on?17:5;s.v+=((s.want-s.a)*k-s.v*c)*h;s.a+=s.v*h}if(!s.node)return;v.copy(s.local);s.node.localToWorld(v);spot.array[i].set(v.x,v.y,v.z,s.size);s.node.getWorldQuaternion(q);v.copy(s.dir).applyQuaternion(q);dirs.array[i].set(v.x,v.y,v.z,s.a)})}
