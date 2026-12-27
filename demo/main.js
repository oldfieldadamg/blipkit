import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,rand,pick,mat} from './util.js';
import {build,height,inside,POND,TREE,U} from './world.js';
import {Pet} from './pet.js';
import {Brain,TRICK} from './brain.js';
import {FRUIT,TOY,HAT,make,block,domino,trampoline,musicBox,FX,Bubble} from './items.js';
import * as phys from './physics.js';
import {pushers,finish,burst,ripple} from './gfx.js';
const {Thing}=phys;
import * as audio from './audio.js';
const {sfx}=audio,$=i=>document.getElementById(i),KEY='blipkit-demo-1',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- saved progress (this browser only)
const fresh=()=>({name:'Blipkit',xp:0,food:62,fun:58,rest:80,fav:pick(Object.keys(FRUIT)),foundFav:false,eaten:{},hat:'none',sound:true,at:Date.now(),met:false});
let S=fresh();try{const o=window.claude?.hot?.data?.S||JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object')S={...S,...o}}catch{}
{const h=clamp((Date.now()-S.at)/36e5,0,72);S.food=Math.max(18,S.food-h*9);S.fun=Math.max(18,S.fun-h*9);S.rest=Math.min(100,S.rest+h*14)}
const store=()=>{S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
try{window.claude?.hot?.snapshot?.(()=>({S}))}catch{}
setInterval(store,4000);addEventListener('pagehide',store);
const STEPS=[0,25,70,135,220,330,470,640,840,1080,1400],level=()=>{let l=1;while(l<STEPS.length&&S.xp>=STEPS[l])l++;return l};

// ---------- renderer, scene
const canvas=$('stage'),lite=matchMedia('(pointer:coarse)').matches||innerWidth<700;
const low=!!window.DEMO_LOW,renderer=new THREE.WebGPURenderer({canvas,antialias:true,powerPreference:'high-performance',forceWebGL:!!window.DEMO_GL});await renderer.init();const real=!!renderer.backend.isWebGPUBackend;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.02;
let ratio=Math.min(devicePixelRatio||1,2);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,200),world=build(scene,lite,low?9000:!real?26000:lite?90000:130000),pm=new THREE.PMREMGenerator(renderer);
camera.layers.enable(1);await phys.init(world.ground,world.colliders);
{const s=new THREE.Scene(),k=world.sky.clone();s.add(k);const box=new THREE.Mesh(new THREE.CircleGeometry(60,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#86bf63'}));box.position.y=-9;s.add(box);const soft=new THREE.Mesh(new THREE.PlaneGeometry(26,14),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.8,2.5),side:THREE.DoubleSide}));soft.position.set(-16,26,22);soft.lookAt(0,0,0);s.add(soft);scene.environment=pm.fromScene(s,.03).texture}
const pet=new Pet(scene),fx=new FX(scene),look=finish(renderer,scene,camera),cubes=burst(low?6000:real?36000:14000);scene.add(cubes.mesh);

// ---------- game state shared with the brain
const G={scene,camera,world,fx,things:[],bubs:[],save:S,held:null,tramp:null,music:null,t:0,focus:new V3(0,.8,.6),
  solids(){const c=[...world.colliders];if(this.tramp)c.push(this.tramp);if(this.music||musicObj)c.push({x:MUS.x,z:MUS.z,r:.45,tall:.9});return c},
  gain(xp,d={}){const l=level();S.xp+=xp;for(const k in d)S[k]=clamp(S[k]+d[k],0,100);const m=level();if(m>l){setTimeout(()=>{sfx.level();fx.emit('heart',pet.headPos(new V3()),16,{out:1.4,up:1.5});const u=[...Object.values(TRICK),...Object.values(HAT)].filter(x=>x.lv===m).map(x=>x.name);say(`Friendship level ${m}!`+(u.length?` New: ${u.join(' and ')}`:''),3600);tray()},900)}hud()},
  say:(t,ms)=>say(t,ms),puffBubble(p){new Bubble(G,p.clone(),new V3(rand(-.4,.4),rand(.2,.7),rand(.2,.6)))},playTune(v){audio.setBox(v||!!G.music)},fruitChanged:()=>tab==='fruit'&&tray()};
const MUS={x:-2.5,z:-1.3},TRP={x:-3.4,z:2.3,r:1.02,tall:.3,kick:0};let musicObj=null;
const brain=new Brain(G,pet);
function wear(h){S.hat=HAT[h]?h:'none';pet.hat.clear();const g=make(HAT,S.hat);pet.hat.add(g);pet.prop=g.userData.prop}

// ---------- icons, rendered from the real 3D things ahead of time
const icons=new Proxy({},{get:(_,k)=>`icons/${k}.png`});
async function snap(kind,type){const set={fruit:FRUIT,toy:TOY,hat:HAT}[kind],s=new THREE.Scene(),c=new THREE.PerspectiveCamera(24,1,.1,20),k=new THREE.DirectionalLight('#fff1d8',2.8);k.position.set(-2,3,3);s.add(k,new THREE.HemisphereLight('#ffffff','#d8b9ff',1.7));s.environment=scene.environment;s.environmentIntensity=.7;const g=make(set,type);s.add(g);const b=new THREE.Box3().setFromObject(g),m=b.getCenter(new V3()),r=b.getSize(new V3()).length()/2;c.position.set(m.x+r*.9,m.y+r*1.5,m.z+r*4.55);c.lookAt(m);renderer.setPixelRatio(1);renderer.setSize(192,192,false);renderer.setClearColor(0,0);renderer.render(s,c);const o=document.createElement('canvas');o.width=o.height=192;o.getContext('2d').drawImage(canvas,0,0);size();return o.toDataURL()}

// ---------- pixel hop: copy the pet's skin into a cloud of cubes
const hopS=[],hv=new V3(),hc=new THREE.Color();
G.hop={start(x,z,yaw){const list=[];pet.root.updateMatrixWorld(true);const add=o=>{if(!o.visible)return;if(o.isMesh&&o.geometry.attributes.position?.count)list.push(o);o.children.forEach(add)};add(pet.root);pet.tail.forEach(add);
    const {S,K,n,u}=cubes;let total=0;const tris=[];for(const o of list){let q=o.userData.q;if(!q||q.g!==o.geometry){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position.array,A=new Float32Array(p.length/9);let sum=0;const a=new V3(),b=new V3(),c=new V3();for(let i=0;i<A.length;i++){a.fromArray(p,i*9);b.fromArray(p,i*9+3).sub(a);c.fromArray(p,i*9+6).sub(a);sum+=b.cross(c).length()/2;A[i]=sum}q=o.userData.q={g:o.geometry,p,c:g.attributes.color?.array,A,sum}}total+=q.sum;tris.push([o,q])}
    const y0=pet.pos.y;let i=0;for(const[o,q]of tris){const last=o===tris.at(-1)[0],m=last?n-i:Math.min(n-i,Math.round(q.sum/total*n));const vis=o===pet.visor;hc.copy(o.material.color||hc.set('#fff'));const mr=hc.r,mg=hc.g,mb=hc.b;for(let k=0;k<m;k++,i++){const w=Math.random()*q.sum;let lo=0,hi=q.A.length-1;while(lo<hi){const j=lo+hi>>1;q.A[j]<w?lo=j+1:hi=j}let r1=Math.random(),r2=Math.random();if(r1+r2>1){r1=1-r1;r2=1-r2}const t=lo*9,p=q.p,e=1-r1-r2;hv.set(p[t]*e+p[t+3]*r1+p[t+6]*r2,p[t+1]*e+p[t+4]*r1+p[t+7]*r2,p[t+2]*e+p[t+5]*r1+p[t+8]*r2).applyMatrix4(o.matrixWorld);S[i*4]=hv.x;S[i*4+1]=hv.y;S[i*4+2]=hv.z;S[i*4+3]=clamp(1-(hv.y-y0)/1.9);
      if(q.c){K[i*4]=q.c[t];K[i*4+1]=q.c[t+1];K[i*4+2]=q.c[t+2]}else if(vis&&Math.random()<.3){K[i*4]=.2;K[i*4+1]=.95;K[i*4+2]=.9}else{K[i*4]=mr;K[i*4+1]=mg;K[i*4+2]=mb}}}
    u.from.value.copy(pet.root.position);u.to.value.set(x,height(x,z),z);u.turn.value=yaw-pet.yaw;u.p.value=0;cubes.send();cubes.mesh.visible=true;pet.show(false);sfx.swirl()},
  at(p){cubes.u.p.value=clamp(p)},end(){pet.show(true);cubes.mesh.visible=false}};

// ---------- interface
const art={spin:'M36 14A16 16 0 1 0 40 26M37 4v11H26',wave:'M13 40V24a4 4 0 0 1 8 0V12a4 4 0 0 1 8 0v12a4 4 0 0 1 8 0v6c0 8-5 11-12 11M6 8l4 4M40 6l-4 4',roll:'M6 38h34M14 30a10 10 0 1 1 18 0M34 8q8 6 6 16M40 24l5-5M40 24l-5-4',flip:'M8 40h30M12 30C6 6 38 2 38 24M38 24l-7-6M38 24l5-8',dance:'M16 36V12l22-4v24M16 36a5 5 0 1 1-10 0 5 5 0 0 1 10 0M38 32a5 5 0 1 1-10 0 5 5 0 0 1 10 0',pixel:'M6 28h12v12H6zM22 18h9v9h-9zM34 6h7v7h-7zM24 34h4v4h-4zM38 22h3v3h-3zM10 12h4v4h-4z'};
let tab='fruit',sayT=0;
function say(t,ms=2400){$('say').textContent=t;$('say').classList.add('on');sayT=performance.now()+ms}
function hud(){for(const k of['food','fun','rest']){const e=$('m'+k);e.style.width=Math.max(5,S[k])+'%';e.closest('label').classList.toggle('low',S[k]<22)}const l=level(),a=STEPS[l-1],b=STEPS[l]??a+1;$('lvn').textContent=l;$('hf').style.clipPath=`inset(${100-clamp((S.xp-a)/(b-a))*100}% 0 0 0)`;$('nm').textContent=S.name}
function tray(){for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.t===tab);const set={fruit:FRUIT,toy:TOY,trick:TRICK,hat:HAT}[tab],l=level();
  $('tray').innerHTML=Object.entries(set).map(([k,o])=>{const lock=(o.lv||1)>l,sel=(tab==='hat'&&S.hat===k)||(k==='music'&&G.music);return`<button class="it${sel?' sel':''}${tab==='fruit'&&S.foundFav&&S.fav===k?' fav':''}" data-k="${k}" aria-disabled="${lock}">${tab==='trick'?`<svg viewBox="0 0 48 46"><path d="${art[k]}"/></svg>`:k==='none'?'<svg viewBox="0 0 48 46"><circle cx="24" cy="23" r="17"/><path d="M12 35L36 11"/></svg>':`<img alt="" src="${icons[tab+k]}">`}<span>${lock?'Level '+o.lv:o.name}</span></button>`}).join('')}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;sfx.ui();tray();$('tray').scrollLeft=0}};
$('sound').onclick=()=>{S.sound=!S.sound;audio.setOn(S.sound);$('sound').setAttribute('aria-pressed',S.sound)};
$('night').onclick=()=>{world.target=world.target?0:1;$('night').classList.toggle('on',!!world.target);audio.setNight(world.target);brain.awake=world.target?6:0;say(world.target?'Night night time':'Good morning!');sfx.ui()};
$('call').onclick=()=>{sfx.whistle();brain.call()};
$('tag').onclick=()=>{$('blurb').textContent=`You and ${S.name} are at friendship level ${level()}.`;$('name').value=S.name;$('play').textContent='Done';$('start').classList.remove('gone');$('hud').inert=true};
$('start').onsubmit=e=>{e.preventDefault();audio.start();audio.setOn(S.sound);S.name=$('name').value.trim()||'Blipkit';world.setName(S.name);document.activeElement?.blur();$('start').classList.add('gone');$('hud').inert=false;intro=false;hud();store();sfx.yip();if(!S.met){S.met=true;setTimeout(()=>say('Stroke me! Or drag some fruit over'),1400,)}pet.jump(3);brain.awake=45;brain.go('giggle')};

// ---------- using things from the tray
const camDir=()=>{const f=new V3().subVectors(G.focus,camera.position);f.y=0;return f.normalize()},ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new V3(0,1,0)),v1=new V3(),v2=new V3();
const aim=(x,y)=>{const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(ndc,camera);return ray.ray};
function handPoint(x,y,o=new V3()){const r=aim(x,y),h=.85+pet.pos.y;plane.constant=-h;if(!r.intersectPlane(plane,o)||o.distanceTo(r.origin)>16)r.at(13,o);const k=Math.hypot(o.x,o.z);if(k>8.4){o.x*=8.4/k;o.z*=8.4/k}o.y=Math.max(o.y,height(o.x,o.z)+.3);return o}
const limit=(cat,n)=>{const a=G.things.filter(t=>t.cat===cat);while(a.length>=n)a.shift().remove()};
function spawn(kind,type,p){if(kind==='fruit'){limit('fruit',6);return new Thing(G,'fruit',type,make(FRUIT,type),.17,p)}limit(type,1);if(brain.d.item&&!brain.d.item.live)brain.go('idle');return new Thing(G,type,type,make(TOY,type),type==='ball'?.23:.06,p)}
const hand=()=>camera.position.clone().addScaledVector(camDir(),2.2).add(v1.set(0,-1.2,0));
function use(k){const lv=({trick:TRICK,hat:HAT}[tab]||{})[k]?.lv||1;if(lv>level()){sfx.aww();say(`Unlocks at friendship level ${lv}`);return}
  if(tab==='trick'){brain.trick(k);return}if(tab==='hat'){wear(k);sfx.pop();pet.sq.v+=4;fx.emit('spark',pet.headPos(v1),8,{out:1});tray();store();return}
  brain.awake=45;if(tab==='fruit'){const f=camDir().multiplyScalar(-1.5).add(pet.pos);if(!inside(f.x,f.z,1)||G.solids().some(c=>Math.hypot(c.x-f.x,c.z-f.z)<c.r+.3))f.set(pet.pos.x*.6,0,pet.pos.z*.6+.6);f.y=height(f.x,f.z)+.2;spawn('fruit',k,hand()).toss(f);sfx.whoosh();return}
  if(k==='ball'||k==='disc'){const t=spawn('toy',k,hand()),d=camDir(),f=new V3(clamp(G.focus.x*.4+d.x*3.4+rand(-1.6,1.6),-5,3),0,clamp(G.focus.z*.4+d.z*3+rand(-1,1),-2,5));f.y=height(f.x,f.z)+.3;if(k==='ball')t.toss(f,.95);else throwDisc(t,f.sub(t.p).setY(0).normalize().multiplyScalar(7.4));sfx.whoosh();return}
  if(k==='bubbles'){const d=camDir(),s=new V3(-d.z,0,d.x);for(let i=0;i<13&&G.bubs.length<26;i++)setTimeout(()=>{const p=G.focus.clone().addScaledVector(d,-1.7).addScaledVector(s,rand(-.9,.9));p.y=height(p.x,p.z)+rand(.8,1.4);new Bubble(G,p,d.clone().multiplyScalar(rand(-.4,3)).addScaledVector(s,rand(-4,4)).setY(rand(.6,2.4)))},i*85);sfx.fizz();brain.cool.bub=0;return}
  if(k==='blocks'){G.things.filter(t=>t.cat==='block').forEach(t=>t.remove());const d=camDir(),spots=[[1.9,-.2],[-1.9,-.2],[2.6,.6],[-2.6,.6],[0,1.9],[1.2,-1.4]];let bx=0,bz=0;for(const[q,w]of spots){bx=G.focus.x-d.z*q+d.x*w;bz=G.focus.z+d.x*q+d.z*w;if(inside(bx,bz,2)&&G.solids().every(c=>Math.hypot(c.x-bx,c.z-bz)>c.r+1.35))break}
    const yaw=Math.atan2(d.x,d.z),ux=Math.cos(yaw),uz=-Math.sin(yaw),rows=[7,6,5,4,3,2,1];let y0=-9;for(let i=-3;i<=3;i++)y0=Math.max(y0,height(bx+ux*i*.355,bz+uz*i*.355));let n=0;rows.forEach((c,r)=>{for(let i=0;i<c;i++){const q=(i-(c-1)/2)*.355,id=n++;setTimeout(()=>{new Thing(G,'block',id%6,block(id),.17,new V3(bx+ux*q,(r?y0:height(bx+ux*q,bz+uz*q))+.175+r*.345,bz+uz*q),yaw);if(id%2)sfx.clack()},id*38)}});brain.cool.block=G.t+3.4;say('Can you build it taller?');return}
  if(k==='dominoes'){G.things.filter(t=>t.cat==='domino').forEach(t=>t.remove());const C={x:-.2,z:1.35},a0=Math.atan2(camera.position.z-1.35,camera.position.x+.2)+1.75,turns=TAU*1.32,pts=[];for(let a=a0;a<a0+turns;){const r=lerp(2.2,.72,(a-a0)/turns);pts.push([C.x+Math.cos(a)*r,C.z+Math.sin(a)*r,-Math.sin(a),Math.cos(a)]);a+=.262/r}
    const[x,z,tx,tz]=pts[0],D=G.dom={list:[],down:0,when:0,ready:false,sx:x-tx*.95,sz:z-tz*.95,tx,tz};brain.d={};brain.go('domino');G.things.filter(t=>t.cat!=='domino'&&!t.held&&Math.hypot(t.p.x-C.x,t.p.z-C.z)<2.7).forEach(t=>t.remove());
    pts.forEach(([x,z,tx,tz],i)=>setTimeout(()=>{if(G.dom!==D)return;const t=new Thing(G,'domino',i,domino(i),.25,new V3(x,height(x,z)+.256,z),Math.atan2(tx,tz));D.list.push(t);if(i%2)sfx.clack();if(i===pts.length-1)setTimeout(()=>D.ready=true,350)},i*30+250));say('Dominoes! Watch this!');return}
  if(k==='tramp'){if(!G.tramp){G.tramp=TRP;TRP.o=trampoline();TRP.o.position.set(TRP.x,height(TRP.x,TRP.z)-.02,TRP.z);TRP.s=.01;scene.add(TRP.o);phys.solid(TRP.x,TRP.z,.95,.38,.98);sfx.boing();if(Math.hypot(pet.pos.x-TRP.x,pet.pos.z-TRP.z)<1.6)pet.pos.x+=1.8}brain.cool.tramp=0;if(!brain.busy())brain.go('toTramp');return}
  if(k==='music'){if(!musicObj){musicObj=musicBox();musicObj.position.set(MUS.x,height(MUS.x,MUS.z),MUS.z);musicObj.rotation.y=.5;scene.add(musicObj);phys.solid(MUS.x,MUS.z,.42,.85)}G.music=G.music?null:MUS;audio.setBox(!!G.music);brain.cool.dance=0;tray()}}
function throwDisc(t,v){t.launch(new V3(v.x,2.1,v.z),{x:0,y:15,z:0});t.fly=true;t.thrown=true}
let press=null;
$('tray').addEventListener('pointerdown',e=>{const b=e.target.closest('.it');if(b)press={k:b.dataset.k,x:e.clientX,y:e.clientY,id:e.pointerId,b}});
addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&!G.held&&press.y-e.clientY>14){const k=press.k,ok=tab==='fruit'||(tab==='toy'&&(k==='ball'||k==='disc'));if(ok){try{press.b.setPointerCapture(e.pointerId)}catch{}grab(spawn(tab,k,handPoint(e.clientX,e.clientY)),e)}press=null}if(G.held&&e.pointerId===drag.id)track(e)});
$('tray').addEventListener('click',e=>{const b=e.target.closest('.it');if(b&&!justDragged)use(b.dataset.k);justDragged=false});
let drag={},justDragged=false;
function grab(t,e){G.held=t;t.held=true;t.carried=false;t.thrown=false;t.fly=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:[[e.clientX,e.clientY,e.timeStamp]],to:handPoint(e.clientX,e.clientY),tray:!!press};brain.awake=45;sfx.pop()}
function track(e){drag.x=e.clientX;drag.y=e.clientY;drag.h.push([e.clientX,e.clientY,e.timeStamp]);if(drag.h.length>8)drag.h.shift()}
function release(e){const t=G.held;if(!t)return;G.held=null;t.held=false;t.age=0;if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,60)}
  const h=drag.h.filter(p=>e.timeStamp-p[2]<110),a=h[0]||[drag.x,drag.y,e.timeStamp],dt=Math.max(.016,(e.timeStamp-a[2])/1000),m=Math.min(innerWidth,innerHeight),vx=(e.clientX-a[0])/dt/m,vy=-(e.clientY-a[1])/dt/m,sp=Math.hypot(vx,vy),d=camDir(),s=new V3(-d.z,0,d.x);
  if(sp>.6){const k=Math.min(1,3.2/sp),v=d.clone().multiplyScalar(vy*2.7*k).addScaledVector(s,vx*2.7*k);if(t.cat==='disc')throwDisc(t,v.multiplyScalar(1.15));else{v.y=2.6+clamp(vy,0,3)*1.2;t.launch(v);t.thrown=t.cat!=='block'}sfx.whoosh()}
  else{t.launch({x:0,y:0,z:0},{x:0,y:0,z:0});if(t.cat==='ball'||t.cat==='disc')t.thrown=true}}
G.fell=t=>{const D=G.dom;if(!D||!D.list.includes(t))return;D.down++;D.when=G.t;sfx.note(D.down-1);fx.emit('spark',t.p,2,{size:.13,out:.7,up:1,life:.6,spread:.08})};
G.dragEnd=()=>{if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,400)}};

// ---------- touching the world
const ptr=new Map();let cam={yaw:.32,pitch:.33,zoom:1},stroke=null,pinch=0,intro=true;
function hit(x,y){const r=aim(x,y).clone(),best={d:1e9};const test=(p,rad,o)=>{const c=r.closestPointToPoint(p,v2);if(c.distanceTo(p)<rad){const d=c.distanceTo(r.origin);if(d<best.d)Object.assign(best,{d,...o})}};
  for(const b of G.bubs)test(b.p,b.r*1.35,{b});for(const t of G.things)if(!t.carried||t.cat!=='fruit')test(t.p,Math.max(t.r*1.5,.3),{t});test(pet.headPos(new V3()),.66,{pet:'head'});test(pet.bodyPos(new V3()),.56,{pet:'body'});
  test(new V3(TREE.x,3,TREE.z),1.5,{tree:1});if(G.tramp)test(new V3(TRP.x,.4,TRP.z),.95,{tramp:1});if(musicObj)test(new V3(MUS.x,.6,MUS.z),.55,{music:1});test(new V3(POND.x,-.1,POND.z),1.6,{pond:1});return best}
canvas.addEventListener('pointerdown',e=>{if(intro)return;try{canvas.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.timeStamp});if(ptr.size===2){stroke=null;pinch=0;return}if(ptr.size>2)return;
  const h=hit(e.clientX,e.clientY),p=ptr.get(e.pointerId);p.h=h;if(h.b){h.b.pop();G.gain(1,{fun:1});p.h={used:1}}else if(h.t?.cat==='domino'){const c=camDir();h.t.tip(c.x,c.z);sfx.clack();p.h={used:1}}else if(h.t){if(brain.d.item===h.t&&h.t.carried)brain.go('idle');grab(h.t,e)}else if(h.pet)stroke={n:0,sum:0}});
canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)cam.zoom=clamp(cam.zoom*pinch/d,.55,1.7);pinch=d;return}if(G.held)return;
  if(stroke){stroke.sum+=Math.hypot(dx,dy);stroke.n+=Math.hypot(dx,dy);if(stroke.sum>14){const h=hit(e.clientX,e.clientY);if(h.pet){brain.petted(true,{x:clamp(dx/8,-1,1)});if(stroke.n>70){stroke.n=0;sfx.purr();fx.emit('heart',pet.headPos(v1),1,{spread:.5});G.gain(.6,{fun:1.4})}}}return}
  if(!p.h?.used){cam.yaw-=dx*.0062;cam.pitch=clamp(cam.pitch+dy*.0045,.08,1.05)}});
const up=e=>{if(press?.id===e.pointerId)press=null;if(G.held&&drag.id===e.pointerId)release(e);const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);pinch=0;const tap=Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<12&&e.timeStamp-p.t<450,h=p.h||{};
  if(tap&&e.type==='pointerup'){if(h.pet)brain.boop(h.pet);else if(h.tree)shake();else if(h.tramp){brain.cool.tramp=0;if(!brain.busy())brain.go('toTramp')}else if(h.music){const o=tab;tab='toy';use('music');tab=o;tray()}else if(h.pond){const r=aim(e.clientX,e.clientY);plane.constant=.12;const q=r.intersectPlane(plane,new V3())||new V3(POND.x,0,POND.z);ripple(q.x,q.z,1.5);sfx.splash();fx.emit('drop',{x:q.x,y:0,z:q.z},12,{up:2.6,out:1.2,g:7,size:.14,life:.8})}}stroke=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*Math.exp(e.deltaY*.001),.55,1.7)},{passive:false});
let shakeAt=-9;function shake(){world.shake=1;sfx.whoosh();for(let i=0;i<8;i++)fx.emit('puff',{x:TREE.x+rand(-1,1),y:3,z:TREE.z+rand(-1,1)},1,{size:.2,up:-.6,life:1.4});if(G.t-shakeAt<2.5)return;shakeAt=G.t;const t=spawn('fruit',Math.random()<.5?'sunplum':pick(Object.keys(FRUIT)),new V3(TREE.x+.9,2.6,TREE.z+1.2));t.launch({x:1,y:0,z:1.4});say('A fruit fell out of the tree!')}

// ---------- wish bubble
let wishT=7,wish=null;const W=$('wish');
function wishes(dt){wishT-=dt;if(wishT<0){if(wish){wish=null;W.hidden=true;wishT=rand(14,24)}else{let k=null;if(!/sleep|toBed|eat|carry/i.test(brain.s)){if(S.food<45)k='fruit'+(Math.random()<.5?S.fav:pick(Object.keys(FRUIT)));else if(S.fun<50||Math.random()<.4)k='toy'+pick(Object.keys(TOY))}if(k){wish=k;W.firstElementChild.src=icons[k];W.hidden=false;sfx.ask();wishT=6}else wishT=8}}
  if(wish){pet.headPos(v1);v1.y+=.95;v1.project(camera);W.style.transform=`translate(${clamp((v1.x*.5+.5)*innerWidth+14,8,innerWidth-76)}px,${Math.max(110,(.5-v1.y*.5)*innerHeight-50)}px)`}}

// ---------- quality
const Q=[['Cool',1.15,.3],['Smooth',1.5,.6],['Full',2,1]];let ql=2;
function quality(i,tell){ql=i;const[n,r,g]=Q[i];ratio=Math.min(devicePixelRatio||1,r);world.grass.mesh.count=Math.floor(world.grass.n*g);world.petals.mesh.count=Math.floor(world.petals.mesh.count0*(g+.2>1?1:g+.2));look.set(i>0);size();if(tell)say(`${n} graphics${i===0?', to save battery':''}`)}
world.petals.mesh.count0=world.petals.mesh.count;
$('qual').onclick=()=>{sfx.ui();quality((ql+2)%3,true);slow=0};
function draw(){look.track(U.night.value);renderer.compute([world.grass.compute,world.petals.compute]);look.post.render()}

// ---------- frame loop
let vw=0,vh=0;function size(){vw=innerWidth;vh=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(vw,vh,false);camera.aspect=vw/vh}
addEventListener('resize',size);size();
const foc=G.focus,camP=new V3();let last=0;var slow=0;let frames=0,dist=9;
function step(dt){G.t+=dt;const t=G.t;pet.begin();if(!intro)brain.update(dt);else{pet.look=camera.position;pet.T.sit=1;pet.mood=Math.sin(t*.9)>.55?'happy':'open';pet.T.hz=Math.sin(t*.8)*.12;pet.yaw=damp(pet.yaw,cam.yaw+.15,3,dt)}
  const on=G.tramp&&/tramp/.test(brain.s)&&Math.hypot(pet.pos.x-TRP.x,pet.pos.z-TRP.z)<.85,bed=brain.s==='sleep'?.17:0;const land=pet.update(dt,t,on?height(TRP.x,TRP.z)+.37:height(pet.pos.x,pet.pos.z)+bed);
  if(land&&land<-2.5&&!on){sfx.bounce(.3);fx.emit('puff',{x:pet.pos.x,y:pet.pos.y+.06,z:pet.pos.z},5,{size:.26,out:1,up:.3,life:.5})}
  U.petV.value.set((pet.pos.x-(pet.ox??pet.pos.x))/dt,0,(pet.pos.z-(pet.oz??pet.pos.z))/dt).clampLength(0,6);pet.ox=pet.pos.x;pet.oz=pet.pos.z;U.dt.value=dt;const py=pet.pos.y+pet.y+pet.P.y+(pet.hidden?9:0);U.pet.value.set(pet.pos.x,py,pet.pos.z);
  pushers[0].set(pet.pos.x,py,pet.pos.z,.66);{const near=G.things.filter(o=>o.cat!=='domino'&&!o.carried).sort((a,b)=>b.v.lengthSq()-a.v.lengthSq());for(let i=1;i<pushers.length;i++){const o=near[i-1];o?pushers[i].set(o.p.x,o.p.y-o.r,o.p.z,o.r*1.9):pushers[i].set(0,-99,0,.1)}}
  phys.arm(brain.s!=='domino'&&!(G.dom&&!G.dom.down&&G.dom.list.some(o=>o.live)));if(pet.prop)pet.prop.rotation.y+=dt*(5+pet.speed*8+Math.abs(pet.vy)*5);
  if(G.held){const h=G.held;handPoint(drag.x,drag.y,drag.to);h.p.lerp(drag.to,1-Math.exp(-dt*20));if(h.cat==='block'){const e=new THREE.Quaternion();h.o.quaternion.slerp(e,1-Math.exp(-dt*10))}else h.o.rotation.y+=dt*1.5;for(const b of G.things)if(h.cat==='block'&&b!==h&&b.cat==='block'&&Math.hypot(b.p.x-h.p.x,b.p.z-h.p.z)<.3)h.p.y=Math.max(h.p.y,b.p.y+.55)}
  for(const o of G.things)o.pre(dt);phys.step(dt,pet);for(const o of[...G.things])o.post(dt);G.shake=Math.max(0,(G.shake||0)-dt*1.4);for(const b of[...G.bubs])b.update(dt);fx.update(dt);world.update(dt,t);
  if(TRP.o){TRP.s=damp(TRP.s,1,10,dt);TRP.o.scale.setScalar(TRP.s);TRP.kick=damp(TRP.kick,0,7,dt);TRP.o.userData.net.position.y=.35-TRP.kick*.14*Math.cos(t*30)}
  if(musicObj){const{b,cones}=musicObj.userData,k=G.music?Math.max(0,1-(performance.now()/1000-audio.beat.t)/.35):0;b.scale.set(1+k*.05,1+(G.music?k*.09-.04:0),1+k*.05);cones.forEach(c=>c.scale.set(1+k*.15,1+k*.15,.5+k*.3))}
  if(!intro){const z=brain.s==='sleep';S.food=clamp(S.food-dt*(z?.02:.055),0,100);S.fun=clamp(S.fun-dt*(z?0:.075),0,100);if(!z)S.rest=clamp(S.rest-dt*.04,0,100);wishes(dt)}
  // camera eases after the pet, sitting a little above the tray
  const tall=vw/vh,want=intro?(tall<1?6.4:6.8):(tall<1?9.4:7.6)*cam.zoom,fy=intro?.8:.75;foc.x=damp(foc.x,pet.pos.x*(intro?1:.8),intro?6:2.4,dt);foc.z=damp(foc.z,pet.pos.z*(intro?1:.8),intro?6:2.4,dt);foc.y=damp(foc.y,fy+pet.pos.y+(pet.y+pet.P.y)*.6,3,dt);dist=damp(dist,want,intro?9:2.2,dt);
  const pt=intro?.12:cam.pitch,yw=cam.yaw+(calm?0:Math.sin(t*.16)*.025);camP.set(foc.x+Math.sin(yw)*Math.cos(pt)*dist,foc.y+Math.sin(pt)*dist,foc.z+Math.cos(yw)*Math.cos(pt)*dist);camP.y=Math.max(camP.y,height(camP.x,camP.z)+.5);if(G.shake&&!calm){camP.x+=Math.sin(t*71)*.05*G.shake;camP.y+=Math.sin(t*83)*.05*G.shake}camera.position.copy(camP);camera.lookAt(foc);
  const dock=intro?(tall<1?.2:.25):.075;camera.setViewOffset(vw,vh,0,vh*dock,vw,vh)}
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(raw>.5)return;const dt=Math.min(.05,raw);step(dt);draw();
  if(sayT&&now>sayT){$('say').classList.remove('on');sayT=0}if(frames++%40===0&&!intro)hud();
  // step the quality down if the device struggles
  if(frames>150&&raw>.028&&!document.hidden)slow++;else slow=Math.max(0,slow-.4);if(slow>70&&ql>0){quality(ql-1);slow=0;frames=0}}
quality(real?2:0);
wear(S.hat);world.setName(S.name);document.fonts?.load('700 60px Fredoka').then(()=>world.setName(S.name)).catch(()=>{});hud();tray();$('name').value=S.name;$('sound').setAttribute('aria-pressed',S.sound);
if(S.met)$('blurb').textContent=`${S.name} has been waiting for you by the hut.`;
$('play').disabled=false;$('play').textContent=S.met?'Play':'Say hello';$('hud').inert=true;
renderer.compute(world.petals.init);
requestAnimationFrame(t=>{last=t;frame(t)});
window.blipkit={kinds:{fruit:Object.keys(FRUIT),toy:Object.keys(TOY),hat:Object.keys(HAT)},G,pet,brain,step,cam,look,renderer,world,snap,quality,real,render:()=>draw(),use:(t,k)=>{tab=t;tray();use(k)},level};
