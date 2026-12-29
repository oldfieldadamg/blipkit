// Everything the graphics chip does by itself: grass, petals, fireflies, water, the pixel hop, and the final glow.
import * as THREE from 'three';
import {Fn,uniform,uniformArray,instancedArray,instanceIndex,positionLocal,positionGeometry,positionWorld,normalView,normalWorld,normalLocal,positionViewDirection,cameraPosition,output,vertexColor,transformNormalToView,hash,Loop,varying,reflector,pass,screenUV,screenCoordinate,mx_noise_float,vec2,vec3,vec4,float,int,color,mix,smoothstep,sin,cos,exp,min,max,abs,dot,length,normalize,cross,clamp,fract,floor,pow,step,atan,select,acos,materialReference} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {K,L,floorAO,tintAO,grade} from './look.js';
import {sharpener} from './sharp.js';

export const U={t:uniform(0),dt:uniform(.016),night:uniform(0),pet:uniform(new THREE.Vector3()),petV:uniform(new THREE.Vector3()),prism:uniform(0),freeze:uniform(0),sun:new THREE.Vector3(-.55,.42,-.72).normalize()};
const PUSH=12,push=uniformArray(Array.from({length:PUSH},()=>new THREE.Vector4(0,-99,0,0)),'vec4');
export const pushers=push.array;
export const LAYER=1;               // grass and particles: drawn normally, skipped in the pond's mirror
const H=n=>hash(instanceIndex.add(n*200003));

// ---- whatever stands between the camera and the cat it follows turns see-through, in a round window that always lies over her. Its shadow stays.
// at: who is looked at, k: 0 to 1, gap: how much room around her is left alone, r: her size. The window is wide near the camera and as wide as
// she is close to her. What lies flat on the ground (y: where her feet are) stays
export const SEE={at:uniform(new THREE.Vector3()),k:uniform(0),gap:uniform(.8),r:uniform(1),y:uniform(0)};
const VEIL=Fn(()=>{const to=SEE.at.sub(cameraPosition),L=length(to),n=to.div(L),q=positionWorld.sub(cameraPosition),d=dot(q,n),r=length(q.sub(n.mul(d))),e=L.sub(SEE.gap);
  const R=SEE.r.mul(mix(float(1.6),float(1.16),smoothstep(.55,.9,d.div(L)))),gone=smoothstep(R.mul(.72),R,r).oneMinus().mul(smoothstep(e.sub(.2),e,d).oneMinus()).mul(smoothstep(.1,.32,positionWorld.y.sub(SEE.y))).mul(SEE.k);return gone.lessThan(fract(float(52.9829).mul(fract(dot(screenCoordinate.xy,vec2(.06711056,.00583715))))))})();
// Hats, treats and toys are made of the same stuff as the furniture (shared). They must never fade, so the furniture gets its own copy of it
const twins=new Map(),twin=m=>{let t=twins.get(m);if(!t){t=m.clone();t.rimK=m.rimK;t.userData={...m.userData,shared:false};t.maskNode=VEIL;twins.set(m,t)}return t};
export function veil(g){g.traverse(o=>{if(!o.isMesh)return;const f=m=>m.userData.shared?twin(m):(m.maskNode=m.maskNode||VEIL,m);o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});return g}
// the same question for a finger: is this point one of those that cannot be seen?
const a0=new THREE.Vector3(),a1=new THREE.Vector3();export function veiled(p,cam){if(SEE.k.value<.5||p.y-SEE.y.value<.2)return false;a0.subVectors(SEE.at.value,cam);const L=a0.length();a0.divideScalar(L);a1.subVectors(p,cam);const d=a1.dot(a0),f=Math.min(1,Math.max(0,(d/L-.55)/.35));return d<L-SEE.gap.value-.1&&a1.addScaledVector(a0,-d).length()<SEE.r.value*.86*(1.6-.44*f*f*(3-2*f))}

// ---- soft vinyl material: standard shading plus a light rim; the pet's version can turn rainbow or frosty
// One recipe for everything: what differs from thing to thing (its colour, how strong the rim is) is looked up on the material itself. So the
// graphics chip learns the recipe once, instead of once more for every single thing it sees for the first time (each time a small hitch)
const recipes=new Map(),keyOf=new Map(),idOf=f=>{if(!f)return 0;if(!keyOf.has(f))keyOf.set(f,keyOf.size+1);return keyOf.get(f)},own=materialReference('color','color'),rimK=materialReference('rimK','float');
function recipe(vc,skin,paint){const k=[vc?1:0,skin?1:0,idOf(paint)].join();let r=recipes.get(k);if(r)return r;let c=vc?vertexColor().rgb:null;if(paint)c=paint(c);
  if(skin){c=c||own;const lum=dot(c,vec3(.3,.59,.11)),rb=cos(vec3(0,.33,.67).add(U.t.mul(.35)).add(positionWorld.y.mul(.9)).mul(6.283)).mul(.45).add(.55);c=mix(mix(c,rb.mul(lum.mul(.75).add(.45)),U.prism),vec3(.55,.85,1).mul(lum.mul(.7).add(.4)),U.freeze)}
  const base=c||own,q=pow(float(1).sub(clamp(dot(normalView,positionViewDirection),0,1)),3),day=U.night.mul(.75).oneMinus();
  r={c,out:vec4(output.rgb.add(base.mul(.6).add(mix(float(.06),float(.25),K.glow)).mul(q).mul(rimK).mul(mix(float(.55),float(1),K.glow))).add(K.rimC.mul(base.mul(.7).add(.3)).mul(q).mul(max(dot(normalWorld,K.back).mul(.6).add(.4),0)).mul(K.rim).mul(day).mul(.6)),output.a)};recipes.set(k,r);return r}
export function vinyl(o={},rim=.3,skin=false){const{vertexColors,paint,...p}=o,m=new THREE.MeshStandardNodeMaterial({roughness:.6,metalness:0,envMapIntensity:.6,...p}),r=recipe(vertexColors,skin,paint);m.rimK=rim;if(r.c)m.colorNode=r.c;m.outputNode=r.out;return m}

// ---- leaves and flowers: instanced shapes that sway, lit softly from above
export function swayMat(o,amt,up=.75){const m=new THREE.MeshLambertNodeMaterial(o),p=positionLocal,w=sin(U.t.mul(1.7).add(p.x.mul(.8)).add(p.z.mul(.6))).mul(.7).add(sin(U.t.mul(3.3).add(p.x.mul(2.1)).add(p.z)).mul(.3));
  m.positionNode=p.add(vec3(w,sin(U.t.mul(2).add(p.y.mul(3)).add(p.x.mul(5))).mul(.5),w.mul(.6)).mul(amt));m.normalNode=normalize(transformNormalToView(normalLocal).add(transformNormalToView(vec3(0,1,0)).mul(up)));return m}

// ---- sky
export function skyMat(){const m=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false}),v=normalize(positionGeometry),y=v.y,sun=vec3(U.sun.x,U.sun.y,U.sun.z);
  let day=mix(K.dome[0],K.dome[1],smoothstep(-.04,.26,y));day=mix(day,K.dome[2],smoothstep(.25,.95,y));day=mix(day,vec3(.98,.72,.8),smoothstep(.02,.5,y.negate()));
  const s=max(dot(v,sun),0);day=day.add(vec3(1,.78,.46).mul(pow(s,12).mul(.35).add(pow(s,90).mul(.8)).add(smoothstep(.9962,.9975,s).mul(6))));
  {const rb=acos(clamp(dot(v,normalize(vec3(.42,-.16,-.88))),-1,1)),k=rb.sub(.50).div(.085),hue=cos(vec3(0,.33,.67).add(k.mul(.8)).add(.02).mul(6.283)).mul(.5).add(.5);day=mix(day,day.mul(.55).add(hue.mul(.5)),smoothstep(0,.18,k).mul(smoothstep(1,.82,k)).mul(smoothstep(-.02,.12,y)).mul(.5))}
  let ni=mix(vec3(.36,.26,.55),vec3(.09,.1,.34),smoothstep(-.05,.35,y));ni=mix(ni,vec3(.03,.035,.16),smoothstep(.3,.95,y));ni=mix(ni,vec3(.1,.1,.3),smoothstep(0,.5,y.negate()));
  const c=floor(v.mul(70)),st=fract(sin(dot(c,vec3(12.9,78.2,37.7))).mul(43758.5)),f=length(fract(v.mul(70)).sub(.5));
  ni=ni.add(step(.978,st).mul(smoothstep(.05,.35,f).oneMinus()).mul(sin(U.t.mul(2).add(st.mul(900))).mul(.6).add(1.1)).mul(smoothstep(-.05,.2,y)));
  // drifting aurora
  const a=atan(v.x,v.z.negate()),curt=mx_noise_float(vec3(a.mul(5),U.t.mul(.05),0)).add(mx_noise_float(vec3(a.mul(18),U.t.mul(.16),3)).mul(.35)),band=exp(pow(y.sub(.4).sub(curt.mul(.13)).mul(6.5),2).negate());
  ni=ni.add(mix(vec3(.1,.95,.7),vec3(.65,.3,1),smoothstep(.3,.62,y)).mul(band).mul(curt.mul(.5).add(.55)).mul(.6));
  const mo=new THREE.Vector3(.42,.5,-.75).normalize(),md=dot(v,vec3(mo.x,mo.y,mo.z)),m2=normalize(vec3(mo.x+.045,mo.y+.03,mo.z));
  ni=ni.add(vec3(2.2,2.05,1.7).mul(smoothstep(.9955,.9965,md)).mul(smoothstep(.9958,.997,dot(v,m2)).mul(.95).oneMinus())).add(vec3(.3,.3,.5).mul(pow(max(md,0),40)).mul(.5));
  m.colorNode=mix(day,ni,U.night);return m}

// ---- grass: every blade has its own springy bend, stored and updated on the graphics chip
// (each field gets a number in its program: WebGL would otherwise give two fields the same buffers)
let fields=0;
export function grass(list){const my=fields++*1e-6,n=list.length/8,A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++){A.set(list.slice(i*8,i*8+4),i*4);B.set(list.slice(i*8+4,i*8+8),i*4)}
  const base=instancedArray(A,'vec4'),look=instancedArray(B,'vec4'),bend=instancedArray(n,'vec4');
  const step1=Fn(()=>{const b=base.element(instanceIndex),s=bend.element(instanceIndex),want=vec2(my,0).toVar(),hit=float(0).toVar();
    Loop(PUSH,({i})=>{const q=push.element(i),d=b.xz.sub(q.xz),l=length(d).add(.001),k=smoothstep(q.w,q.w.mul(.3),l).mul(smoothstep(.55,.1,abs(q.y.sub(b.y))));want.addAssign(d.div(l).mul(k).mul(1.25));hit.assign(max(hit,k))});
    // springs down fast, comes back slowly with a little wobble, so Blipkit leaves a trail
    const stiff=mix(float(16),float(190),hit),drag=mix(float(2.6),float(20),hit),v=s.zw.add(want.sub(s.xy).mul(stiff).sub(s.zw.mul(drag)).mul(U.dt)).toVar();
    s.assign(vec4(clamp(s.xy.add(v.mul(U.dt)),-1.35,1.35),v))})().compute(n);
  const SEG=4,P=[],I=[];for(let j=0;j<=SEG;j++){const t=j/SEG;P.push(-1,t,0,1,t,0);if(j<SEG){const a=j*2;I.push(a,a+1,a+2,a+2,a+1,a+3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));
  const m=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide}),b=base.element(instanceIndex),k=look.element(instanceIndex),s=bend.element(instanceIndex),t=positionGeometry.y;
  const gust=mx_noise_float(vec3(b.x.mul(.28).sub(U.t.mul(.75)),b.z.mul(.28).sub(U.t.mul(.4)),U.t.mul(.12))).mul(.5).add(.5),flut=sin(U.t.mul(4.2).add(b.w.mul(9)).add(b.x.mul(3))).mul(.07);
  const lean=s.xy.add(vec2(.62,.36).mul(gust.mul(gust).mul(.75).add(flut))).add(vec2(cos(b.w),sin(b.w)).mul(.2)),L=min(length(lean),1.4),h=k.w;
  const across=vec2(sin(b.w).negate(),cos(b.w)).mul(positionGeometry.x).mul(float(.021)).mul(float(1).sub(pow(t,2.2)).add(.04));
  m.positionNode=vec3(b.x.add(lean.x.mul(t).mul(t).mul(h).mul(.85)).add(across.x),b.y.add(h.mul(t).mul(float(1).sub(L.mul(L).mul(t).mul(.36)))),b.z.add(lean.y.mul(t).mul(t).mul(h).mul(.85)).add(across.y));
  const shine=varying(gust.mul(gust)),tt=varying(t),kc=varying(k.rgb),ao=varying(floorAO(b.xyz.add(vec3(0,.04,0))));
  m.colorNode=kc.mul(mix(vec3(.4,.5,.42),vec3(1.12,1.1,.92),tt)).add(vec3(.3,.34,.1).mul(shine).mul(tt).mul(tt).mul(.55)).mul(tintAO(ao));m.normalNode=transformNormalToView(vec3(0,1,0));
  const o=new THREE.Mesh(g,m);o.count=n;o.frustumCulled=false;o.receiveShadow=true;o.layers.set(LAYER);
  // cut the blades under furniture, and let them grow back when it moves
  const tall=new Float32Array(n);for(let i=0;i<n;i++)tall[i]=B[i*4+3];const L4=look.value.array;
  const rgb=B.slice();return{mesh:o,compute:step1,n,dim(f){for(let i=0;i<n;i++){const k=1-(1-f(A[i*4],A[i*4+2]))*.8;for(let j=0;j<3;j++)L4[i*4+j]=rgb[i*4+j]*k}look.value.needsUpdate=true},mow(list){for(let i=0;i<n;i++){const x=A[i*4],z=A[i*4+2];let h=tall[i];for(const c of list){const d=(x-c.x)**2+(z-c.z)**2;if(d<c.r*c.r){h=0;break}}L4[i*4+3]=h}look.value.needsUpdate=true}}}

// ---- petals: fall, tumble, settle, and get kicked up by a running fox-kit
export function petals(n,tree,ground){const pos=instancedArray(n,'vec4'),vel=instancedArray(n,'vec4');
  const spawn=()=>{const a=hash(instanceIndex.add(U.t.mul(60).toInt())).mul(6.283),r=hash(instanceIndex.add(77).add(U.t.mul(60).toInt())).sqrt().mul(1.9);return vec3(tree.x,3.1,tree.z).add(vec3(cos(a).mul(r),sin(a.mul(3)).mul(.7),sin(a).mul(r)))};
  const init=Fn(()=>{const a=H(1).mul(6.283),r=H(2).sqrt().mul(8.6),x=cos(a).mul(r),z=sin(a).mul(r);pos.element(instanceIndex).assign(vec4(x,mix(ground(x,z).add(.05),float(3.2),step(.86,H(3)).mul(H(4))),z,H(5).mul(30)));vel.element(instanceIndex).assign(vec4(0,0,0,H(6)))})().compute(n);
  const run=Fn(()=>{const p=pos.element(instanceIndex),v=vel.element(instanceIndex),w=mx_noise_float(vec3(p.x.mul(.3).sub(U.t.mul(.5)),p.y.mul(.4),p.z.mul(.3))).toVar(),g=ground(p.x,p.z).add(.045).toVar(),low=step(p.y,g.add(.02)).toVar();
    const a=vec3(w.mul(1.6).add(.55),-1.15,w.mul(-1.1).add(.35)).toVar();a.x.addAssign(sin(U.t.mul(2.2).add(p.w)).mul(.9));a.z.addAssign(cos(U.t.mul(1.9).add(p.w)).mul(.9));
    const d=p.xz.sub(U.pet.xz),l=length(d).add(.01),sp=length(U.petV),k=smoothstep(1,.2,l).mul(smoothstep(1.4,.2,abs(p.y.sub(U.pet.y)))).mul(clamp(sp.sub(.8),0,5)).toVar();
    a.addAssign(vec3(d.x.div(l).mul(6),9,d.y.div(l).mul(6)).add(U.petV.mul(1.5)).mul(k));
    const nv=v.xyz.add(a.mul(U.dt)).mul(exp(U.dt.mul(-1.25))).toVar();nv.assign(mix(nv,nv.mul(vec3(.86,0,.86)),low.mul(step(k,.02))));
    const np=p.xyz.add(nv.mul(U.dt)).toVar();const out=step(11.8,length(np.xz));np.y.assign(mix(max(np.y,g),np.y,out));
    const age=p.w.sub(U.dt).toVar(),dead=max(step(age,0),step(np.y,-3));
    p.assign(mix(vec4(np,age),vec4(spawn(),float(16).add(v.w.mul(22))),dead));v.assign(vec4(mix(nv,vec3(0),dead),v.w))})().compute(n);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.034,0,0,-.012,.021,0,.022,.02,0,.032,0,0,.022,-.02,0,-.012,-.021,0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],3));g.setIndex([0,1,5,1,2,5,2,4,5,2,3,4]);const m=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide}),p=pos.element(instanceIndex),v=vel.element(instanceIndex);
  const fly=smoothstep(.02,.4,length(v.xyz)),a=U.t.mul(2.4).add(H(8).mul(20)).mul(1),q=positionGeometry,cup=abs(q.x).mul(.5),ca=cos(a.mul(fly).add(H(9).mul(6))),sa=sin(a.mul(fly).add(H(9).mul(6))),tl=sin(a.mul(1.3)).mul(fly).mul(1.1).add(.12),x1=q.x.mul(ca).sub(q.y.mul(sa)),z1=q.x.mul(sa).add(q.y.mul(ca)),s=smoothstep(0,1.2,p.w).mul(smoothstep(1.2,3.2,length(cameraPosition.sub(p.xyz))));
  m.positionNode=p.xyz.add(vec3(x1,z1.mul(sin(tl)).add(cup),z1.mul(cos(tl))).mul(s));m.normalNode=transformNormalToView(vec3(0,1,0));m.colorNode=varying(mix(color('#ffffff'),color('#ffb3c4'),H(10)));
  const o=new THREE.Mesh(g,m);o.count=n;o.frustumCulled=false;o.layers.set(LAYER);return{mesh:o,init,compute:run}}

// ---- fireflies by night, floating pollen by day
export function motes(n){const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),a=H(1).mul(6.283),r=H(2).sqrt().mul(11.9),t=U.t.mul(H(3).mul(.5).add(.25));
  const c=vec3(cos(a).mul(r).add(sin(t.mul(1.3).add(H(4).mul(9))).mul(.8)),H(5).mul(H(5)).mul(3.4).add(.2).add(sin(t.mul(1.9).add(a)).mul(.3)),sin(a).mul(r).add(cos(t.mul(1.1).add(H(6).mul(9))).mul(.8)));
  const look=normalize(cameraPosition.sub(c)),rt=normalize(cross(vec3(0,1,0),look)),up=cross(look,rt),blink=pow(sin(U.t.mul(H(7).mul(1.6).add(.6)).add(H(8).mul(20))).mul(.5).add(.5),3),sz=mix(float(.018),float(.026),U.night).mul(H(9).add(.5)).mul(smoothstep(1,3.5,length(cameraPosition.sub(c))));
  m.positionNode=c.add(rt.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(sz));const d=length(positionGeometry.xy);
  const e=varying(blink),hue=varying(H(10));m.colorNode=mix(vec3(1,.93,.7).mul(.16),mix(vec3(1.7,1.4,.35),vec3(.4,1.8,1.2),step(.72,hue)).mul(e.mul(1.9)),U.night).mul(smoothstep(1,.15,d));
  const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);o.count=n;o.frustumCulled=false;o.layers.set(LAYER);return o}

// ---- the pond: a real mirror, bent by ripples
const RIP=14,rip=uniformArray(Array.from({length:RIP},()=>new THREE.Vector4(0,0,-99,0)),'vec4');let ripI=0;
export function ripple(x,z,amp=1){rip.array[ripI=(ripI+1)%RIP].set(x,z,U.t.value,amp)}
// The mirror is a picture of its own, drawn before the real one (see reflect), without grass, sparks and fur. Its looks are the same as in the real
// picture, down to the number of samples, so the chip learns them only once.
export function pond(P){const mir=reflector({resolutionScale:.5,samples:4}),R=mir.reflector||mir._reflectorBaseNode;mir.target.rotateX(-Math.PI/2);R.updateBeforeType='none';{const get=R.getVirtualCamera.bind(R);R.getVirtualCamera=c=>{const v=get(c);v.isMirror=true;v.layers.mask=1;return v}}
  const w=positionWorld.xz,slope=Fn(()=>{const s=vec2(0,0).toVar();
    s.addAssign(vec2(cos(w.x.mul(5).add(U.t.mul(1.2)).add(sin(w.y.mul(3)))),cos(w.y.mul(6).sub(U.t.mul(1)).add(w.x.mul(2)))).mul(.045));
    Loop(RIP,({i})=>{const q=rip.element(i),d=w.sub(q.xy),l=length(d).add(.001),age=U.t.sub(q.z),front=l.sub(age.mul(1.15)),env=exp(front.mul(front).mul(-9)).mul(exp(age.mul(-1.05))).mul(q.w).mul(step(age,6));s.addAssign(d.div(l).mul(cos(front.mul(17))).mul(env).mul(.42))});return s})().toVar();
  mir.uvNode=mir.uvNode.add(slope.mul(.16));
  const r=length(w.sub(vec2(P.x,P.z))).div(P.r),view=normalize(cameraPosition.sub(positionWorld)),n=normalize(vec3(slope.x.negate(),1,slope.y.negate())),fr=pow(float(1).sub(clamp(dot(view,n),0,1)),2.2).mul(.75).add(.22);
  const depth=mix(vec3(.95,.42,.56),vec3(1,.72,.78),smoothstep(.2,1,r)),body=mix(depth,depth.mul(vec3(.3,.24,.5)),U.night);
  const spark=pow(max(dot(normalize(vec3(-.45,.8,.4)),n),0),mix(float(500),float(260),U.night)).mul(1.6),foam=smoothstep(.93,.975,r.add(sin(atan(w.y.sub(P.z),w.x.sub(P.x)).mul(9).add(U.t.mul(1.4))).mul(.013)));
  const m=new THREE.MeshBasicNodeMaterial({transparent:true});m.colorNode=mix(mix(body,mir.rgb,clamp(fr.mul(.7),0,.7)),vec3(1),foam.mul(mix(float(.7),float(.25),U.night))).add(spark).add(length(slope).sub(.09).max(0).mul(.5));m.opacityNode=mix(float(.9),float(.97),foam);
  const o=new THREE.Mesh(new THREE.CircleGeometry(P.r+.12,56).rotateX(-Math.PI/2),m);o.position.set(P.x,-.12,P.z);o.userData.always=1;mir.target.position.copy(o.position);
  const ball=new THREE.Sphere(),fr3=new THREE.Frustum(),pm=new THREE.Matrix4();
  // only when the pond is really in the picture; all: also when it is not (while the looks are being learned)
  const reflect=(renderer,scene,camera,all,scale=1)=>{if(!o.layers.test(camera.layers))return false;for(let p=o;p;p=p.parent)if(!p.visible||!p.parent&&p!==scene)return false;camera.updateMatrixWorld();o.updateWorldMatrix(true,false);mir.target.updateWorldMatrix(true,false);
    if(!all&&!fr3.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem).intersectsSphere(ball.set(o.position,P.r+.2).applyMatrix4(o.parent.matrixWorld)))return false;
    R.resolutionScale=.5*scale;R.updateBefore({scene,camera,renderer,material:m});return true};
  return{mesh:o,mirror:mir,reflect}}

// ---- pixel hop: the pet breaks into thousands of cubes that swirl over the island and rebuild it
export function burst(n){const S=new Float32Array(n*4),K=new Float32Array(n*4),src=instancedArray(S,'vec4'),col=instancedArray(K,'vec4');
  const u={p:uniform(0),from:uniform(new THREE.Vector3()),to:uniform(new THREE.Vector3()),turn:uniform(0),size:uniform(.034)};
  const s=src.element(instanceIndex),k=col.element(instanceIndex),h1=H(1),h2=H(2),h3=H(3),late=s.w.mul(.34).add(h1.mul(.1)),e=clamp(u.p.sub(late).div(.56),0,1),es=e.mul(e).mul(float(3).sub(e.mul(2)));
  const rel=s.xyz.sub(u.from),c=cos(u.turn),sn=sin(u.turn),dst=vec3(rel.x.mul(c).add(rel.z.mul(sn)),rel.y,rel.z.mul(c).sub(rel.x.mul(sn))).add(u.to);
  const away=sin(e.mul(3.14159)),w=smoothstep(0,.75,away),mid=mix(u.from,u.to,es),an=h2.mul(6.283).add(es.mul(8.5)).add(h3.mul(1.2)),rad=mix(float(.5),float(3.1),away).mul(h3.mul(.5).add(.62));
  const orb=mid.add(vec3(cos(an).mul(rad),h1.mul(1.5).add(1.15).add(sin(an.mul(2).add(h2.mul(6))).mul(.45)).add(away.mul(.9)),sin(an).mul(rad)));
  const at=mix(mix(s.xyz,dst,es),orb,w),ra=an.mul(2.4).mul(w).add(h1.mul(9).mul(w)),rb=ra.mul(.7),q=positionGeometry,q1=vec3(q.x.mul(cos(ra)).sub(q.y.mul(sin(ra))),q.x.mul(sin(ra)).add(q.y.mul(cos(ra))),q.z),q2=vec3(q1.x.mul(cos(rb)).add(q1.z.mul(sin(rb))),q1.y,q1.z.mul(cos(rb)).sub(q1.x.mul(sin(rb))));
  const m=new THREE.MeshLambertNodeMaterial();m.positionNode=at.add(q2.mul(u.size).mul(h2.mul(.7).add(.75)));const cc=varying(k.rgb),gl=varying(w),hot=varying(step(.86,h3));m.colorNode=cc;m.emissiveNode=mix(cc,vec3(1,.85,.45),hot).mul(gl).mul(hot.mul(1.7).add(.55));
  const o=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m);o.count=n;o.frustumCulled=false;o.visible=false;o.castShadow=false;o.layers.set(LAYER);
  return{mesh:o,u,n,S,K,send(){src.value.needsUpdate=true;col.value.needsUpdate=true}}}

// ---- final picture: glow, sun shafts, gentle grade
export function finish(renderer,scene,camera){const post=new THREE.PostProcessing(renderer),sp=pass(scene,camera),tex=sp.getTextureNode(),glow=bloom(tex,.42,.35,1.2),sunUV=uniform(new THREE.Vector2(.5,.9)),shaft=uniform(0),dither=fract(sin(dot(screenCoordinate.xy,vec2(12.9898,78.233))).mul(43758.5453));
  const rays=Fn(()=>{const at=screenUV.toVar(),stepv=sunUV.sub(at).mul(.94/16),sum=vec3(0).toVar();at.addAssign(stepv.mul(dither));Loop(16,({i})=>{const c=tex.sample(clamp(at,.001,.999)).rgb;sum.addAssign(max(min(c,vec3(1.6).add(K.ray).sub(.8)).sub(K.ray),0).mul(float(1).sub(float(i).div(20))));at.addAssign(stepv)});return sum.div(16).mul(shaft)})();
  const full=()=>{const c=grade(tex.rgb.add(glow.rgb).add(rays)),v=smoothstep(1.25,.45,length(screenUV.sub(.5).mul(vec2(1,1.05)).mul(1.5)));return vec4(c.mul(mix(float(.8),float(1),v)),1)};
  const light=()=>vec4(grade(tex.rgb.add(glow.rgb)),1);const sharp=sharpener(renderer,sp);post.outputNode=sharp.look=full();const v=new THREE.Vector3();let dots=1,clear=false;
  // photo mode: no glow and no rays, and where nothing is the camera picture behind the canvas shows
  let was=true;const through=()=>vec4(grade(tex.rgb),tex.a);
  return{post,glow,sharp,set(q){was=q;post.outputNode=sharp.look=q?full():light();post.needsUpdate=true},glass(on){clear=on;sharp.scale=on?1:dots;post.outputNode=on?through():was?full():light();post.needsUpdate=true},
    // how many dots the garden is drawn with (1: all of them)
    get dots(){return dots},set dots(s){dots=s;if(!clear)sharp.scale=s},render(){dots<.99&&!clear?sharp.render():post.render()},track(night,k=1){v.copy(camera.position).addScaledVector(U.sun,60).project(camera);const front=v.z<1,far=Math.max(Math.abs(v.x),Math.abs(v.y));sunUV.value.set(v.x*.5+.5,.5-v.y*.5);shaft.value=front?Math.max(0,1-Math.max(0,far-1)/1.6)*(1-night)*L.shaft:0;glow.strength.value=(.2+night*.16)*k}}}

export function bubbleMat(){const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false}),f=float(1).sub(abs(dot(normalView,positionViewDirection))),c=cos(vec3(0,.33,.67).add(f.mul(1.4)).add(positionLocal.y.mul(.4)).add(U.t.mul(.12)).mul(6.283)).mul(.4).add(.65),h=smoothstep(.93,.97,dot(normalView,normalize(vec3(-.45,.6,.65))));m.colorNode=c.add(h.mul(1.6));m.opacityNode=clamp(pow(f,2.2).mul(.8).add(.08).add(h.mul(.9)),0,1);return m}
