import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,rand,pick,mat} from './util.js';
import {build,height,inside,keepIn,place,POND,TREE,U,bedH} from './world.js';
import {Pet,COAT} from './pet.js';
import * as squish from './squish.js';
import {STYLE,SLOTS,TALL,dress} from './style.js';
import {HOMES,NEST,PATCH,PAINT,beds,homeIcon} from './home.js';
import {Room,ROOMS,WALLS,FLOORS,HIGH,swatch} from './rooms.js';
import {Deco,DECO,PAL,GARDEN} from './deco.js';
import {Kit,NAMES} from './kits.js';
import {PERS,FEEL,ANTIC} from './antics.js';
import {berry} from './berry.js';
import {Brain,TRICK} from './brain.js';
import {FRUIT,TOY,make,block,trampoline,musicBox,crate,smallBerry,FX,Bubble} from './items.js';
import * as phys from './physics.js';
import {pushers,finish,burst,ripple} from './gfx.js';
const {Thing}=phys;
import * as audio from './audio.js';
const {sfx}=audio,$=i=>document.getElementById(i),KEY='jambun-1',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- saved progress (this browser only)
const fresh=()=>({name:'Jambun',pers:'cuddle',berries:5,home:1,nest:.3,kits:[],out:{},xp:0,food:62,fun:58,rest:80,fav:pick(Object.keys(FRUIT)),foundFav:false,eaten:{},star:0,garden:GARDEN(),rooms:{},paint:[],sound:true,at:Date.now(),met:false});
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
{const s=new THREE.Scene(),k=world.sky.clone();s.add(k);const box=new THREE.Mesh(new THREE.CircleGeometry(60,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffd9d6'}));box.position.y=-9;s.add(box);const soft=new THREE.Mesh(new THREE.PlaneGeometry(26,14),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.8,2.5),side:THREE.DoubleSide}));soft.position.set(-16,26,22);soft.lookAt(0,0,0);s.add(soft);scene.environment=pm.fromScene(s,.03).texture}
const pet=new Pet(scene),fx=new FX(scene),look=finish(renderer,scene,camera),cubes=burst(low?6000:real?36000:14000);scene.add(cubes.mesh);

// ---------- game state shared with the brain
const G={scene,camera,world,fx,things:[],bubs:[],save:S,held:null,tramp:null,music:null,t:0,focus:new V3(0,.8,.6),
  solids(){if(place.room)return deco.solids();const c=[...world.colliders,...deco.solids()];if(this.tramp)c.push(this.tramp);if(this.music||musicObj)c.push({x:MUS.x,z:MUS.z,r:.45,tall:.9});return c},
  // room to put furniture: keep clear of all this
  still:()=>[...world.colliders,...world.fixed,TRP,{...MUS,r:.5},{x:BOX.x,z:BOX.z,r:1.12},...world.homes.filter(h=>h.on).map(h=>({x:h.door.x,z:h.door.z,r:.5}))],
  toss(k,from,to){const t=spawn('toy',k,from);t.toss(to,.9)},earn(n,p){S.berries+=n;fx.emit('berry',p,n,{up:2.2,out:.4,size:.32,life:.9,spread:.05});hud()},
  kits:[],get brain(){return brain},get star(){return star},near:()=>here().filter(o=>o!==star),
  // what a cat is standing on
  floor(o){const p=o.pet.pos;if(o.seatY!=null)return o.seatY;if(this.tramp&&/tramp/.test(o.s)&&Math.hypot(p.x-TRP.x,p.z-TRP.z)<.85)return height(TRP.x,TRP.z)+.37;return height(p.x,p.z)+bedH(p.x,p.z)+this.deco.step(p.x,p.z)},
  perch:()=>!brain.away&&!TALL.test(S.out?.hat)&&/idle|antic|sleep/.test(brain.s)&&!G.kits.some(k=>k.s==='ride'),gain(xp,d={}){const l=level();S.xp+=xp;for(const k in d)S[k]=clamp(S[k]+d[k],0,100);const m=level();if(m>l){setTimeout(()=>{sfx.level();S.berries+=3;fx.emit('heart',star.pet.headPos(new V3()),16,{out:1.4,up:1.5});fx.emit('berry',star.pet.headPos(new V3()),3,{out:1.2,up:1.6});say(`Friendship level ${m}! Here are 3 strawberries.`,3600);hud()},900)}hud()},
  pickBerry(q,n){q.ripe=false;q.t=rand(14,24);S.berries+=n;fx.emit('berry',q.p,n,{up:2.4,out:.3,size:.36,life:.9,spread:.05});fx.emit('spark',q.p,5,{size:.16,out:.8});sfx.pick();hud();if(tab==='home')tray();$('ber').classList.remove('pop');void $('ber').offsetWidth;$('ber').classList.add('pop')},
  say:(t,ms)=>say(t,ms),puffBubble(p){new Bubble(G,p.clone(),new V3(rand(-.4,.4),rand(.2,.7),rand(.2,.6))).own=true},playTune(v){audio.setBox(v||!!G.music)},fruitChanged:()=>tab==='fruit'&&tray(),granted:k=>grant(k)};
const room=new Room(scene),deco=G.deco=new Deco(G,scene,world.out,room);
const MUS={x:-2.5,z:-1.3},TRP={x:-3.2,z:2.9,r:1.02,tall:.3,kick:0},BOX={x:2.2,z:-.3,r:1.12};let musicObj=null;
const brain=new Brain(G,pet);let star=brain;
// ---------- the family: who lives here, and what everyone is wearing
pet.root.userData.owner=brain;const family=()=>[brain,...G.kits],here=()=>family().filter(o=>!o.away);
// butterflies rise up and over any cat in their way
world.over=(x,z,y)=>{for(const f of family()){if(f.pet.hidden||!f.pet._bl)continue;f.pet._bl.forEach((b,i)=>{const r=b.r+.62,d=Math.hypot(x-b.p.x,z-b.p.z)/r;if(d<1){const top=b.p.y+(b.h+(i?.2:.5*f.pet.z))*Math.min(1,1.35*Math.sqrt(1-d*d));y=Math.max(y,top)}})}return y};
// the star is whoever you are playing with: treats, toys, cuddles and clothes are all for her
function setStar(o,quiet){const old=star;star=o;if(o.away)comeIn(o);S.star=family().indexOf(o);wish=null;W.hidden=true;wishT=rand(6,12);if(old!==o&&!old.busy()&&!/ride|hop|house|born|sleep|toBed/.test(old.s))old.calm();if(!quiet){sfx.mew(o.pet.pitch);o.awake=world.target?20:45;if(/^(idle|antic|wander|zoom|follow|butterfly)$/.test(o.s)){o.go('idle');o.idleKind='sit';o.pet.jump(o.pet.baby?2.2:2.6)}else if(o.s==='sleep')o.boop('head');G.glance=null;fx.emit('heart',o.pet.headPos(new V3()),6,{spread:.3,out:.8});say(`Playing with ${o.me.name} now!`)}hud();faces();tray();store()}
const outfit=o=>o===brain?(S.out||(S.out={})):(o.data.out||(o.data.out={}));
function wear(o,k){const f=outfit(o),i=STYLE[k];if(!i)for(const s of SLOTS)f[s]=null;else if(i.slot==='coat'){if(o!==brain)return false;f.coat=i.coat}else f[i.slot]=f[i.slot]===k?null:k;dress(o.pet,f);return true}
function addKit(data,at,born){const k=new Kit(G,data,at);G.kits.push(k);k.pet.quality(furN);if(born){k.pet.pop.x=.05;k.pet.pop.v=7;k.pet.jump(4.4);k.go('born')}k.data.fav=k.data.fav||pick(Object.keys(FRUIT));return k}
// look at something for a moment, from whichever side nobody is standing in the way
const look3=(o,t=3,zoom=.8,more={})=>{const g=G.glance={x:o.x,z:o.z,t,zoom,...more},len=6.9*zoom,base=more.home?Math.atan2(-o.x,-o.z):cam.yaw,block=[...here().filter(f=>f!==more.who).map(f=>({x:f.pet.pos.x,z:f.pet.pos.z,r:.75*f.pet.z+.25})),...(place.room?deco.solids().filter(c=>c.u.def.tall>1).map(c=>({x:c.x,z:c.z,r:c.r})):[...world.homes.filter(h=>h.on&&h.h!==more.home).map(h=>({x:h.h.x,z:h.h.z,r:h.h.r+.2})),{x:TREE.x,z:TREE.z,r:.9}])];let best=1e9;
  for(const off of[0,.35,-.35,.7,-.7,1.1,-1.1,1.5,-1.5]){const y=base+off,sx=Math.sin(y),sz=Math.cos(y);let c=Math.abs(off)*.6;for(const b of block){const dx=b.x-o.x,dz=b.z-o.z,k=dx*sx+dz*sz,q=Math.abs(dx*sz-dz*sx);if(k>.2&&k<len+.5&&q<b.r+(more.home?.5:.35))c+=2+b.r+.35-q}if(c<best){best=c;g.yaw=y}}return g};
function plant(){const room=beds(S.home);if(world.nest.on){look3(NEST);say('One is already growing in the leafy nest!');sfx.ui();return}if(S.kits.length>=room){sfx.aww();say(S.home<HOMES.length?`All ${room} beds are full! Build the ${HOMES[S.home].name.toLowerCase()} next.`:'Every single bed is full of kitties!',3400);return}
  if(!spend(3))return;world.nest.on=true;world.nest.grow=0;S.nest=0;look3(NEST,4);sfx.hatch();fx.emit('spark2',world.nest.p,14,{out:1.2,up:1});say('A kitty berry! Pat it to help it grow.',3600);store();tray()}
function spend(n){if(S.berries>=n){S.berries-=n;hud();return true}sfx.aww();say(`You need ${n} strawberries. Pick some in the berry patch!`,3600);look3(PATCH,3.6);return false}
function hatch(){const N=world.nest;N.on=false;N.grow=0;S.nest=null;const used=S.kits.map(k=>k.coat),cs=Object.keys(COAT),free=cs.filter(c=>!used.includes(c)),names=NAMES.filter(n=>!S.kits.some(k=>k.name===n)),d={name:pick(names)||'Berry',coat:pick(free.length?free:cs),pitch:rand(1.65,2.25),pers:pick(Object.keys(PERS)),out:{}};if(!S.kits.length)d.coat='berry';S.kits.push(d);
  sfx.hatch();G.shake=.35;for(const t of['star','spark2','heart','spark'])fx.emit(t,N.p,9,{out:2,up:1.9,spread:.3,size:.28});for(let i=0;i<6;i++)fx.emit('crumb',N.p,3,{out:2,up:2,g:6,size:.14,life:.8});const k=addKit(d,new V3(NEST.x+.35,0,NEST.z+.75),true);faces();const gl=look3(k.pet.pos,4.4,.55,{who:k}),rx=Math.cos(gl.yaw),rz=-Math.sin(gl.yaw),sd=(pet.pos.x-k.pet.pos.x)*rx+(pet.pos.z-k.pet.pos.z)*rz<0?-1:1;if(!brain.busy())brain.go('meet',{kit:k,x:k.pet.pos.x+rx*sd*1.5-Math.sin(gl.yaw)*.35,z:k.pet.pos.z+rz*sd*1.5-Math.cos(gl.yaw)*.35});G.gain(8,{fun:20});store();setTimeout(()=>askName(k),3300);tray()}
function build2(){if(S.home>=HOMES.length)return;const h=HOMES[S.home];if(!spend(h.cost))return;S.home++;world.setHomes(S.home);solidHomes();look3(h,4.6,1.15,{home:h,y:1.5,pitch:.24});sfx.build();const c={x:h.x,y:1.2,z:h.z};for(let i=0;i<4;i++)setTimeout(()=>{fx.emit('puff',c,9,{size:.8,out:2.2,up:.8,spread:1});fx.emit(i%2?'star':'spark2',c,9,{out:2.2,up:2,spread:1,size:.34})},i*170);say(`The ${h.name.toLowerCase()} is open! Room for ${beds(S.home)} kitties now.`,4000);G.gain(10,{fun:15});brain.awake=45;if(!brain.busy())brain.antic('bounce');G.kits.forEach(k=>{if(/idle|antic|wander/.test(k.s))k.antic('bounce')});store();tray()}
let solidN=0;function solidHomes(){for(;solidN<S.home;solidN++){const h=HOMES[solidN];phys.solid(h.x,h.z,h.r*.95,h.tall)}}

// ---------- through the door: every house has a room inside
let where=null,stash=[],wiping=false,sel=null;const DOOR=2.42;
const paintOf=i=>PAINT[S.paint[i]??HOMES[i].paint],roomData=id=>{const R=ROOMS[id];return S.rooms[id]||(S.rooms[id]={wall:R.wall,floor:R.floor,items:R.items(),walls:R.walls()})};
// who is in: whoever you are playing with, mum, and the kitties whose beds are here
function crew(id){const i=HOMES.findIndex(h=>h.id===id),c=new Set([brain,star,...G.kits.slice(i*2,i*2+2)]);for(const k of G.kits)if(c.size<4)c.add(k);return c}
function comeIn(o){o.away=false;o.pet.pos.set(Math.sin(DOOR)*(room.r-1),0,Math.cos(DOOR)*(room.r-1));o.pet.yaw=DOOR+Math.PI;o.reset();o.pet.pop.x=.05;o.pet.pop.v=6;fx.emit('spark2',o.pet.headPos(new V3()),8,{out:1,size:.2})}
function go(id){const from=where;if(from===id)return;
  if(G.held){G.held.held=false;G.held=null;G.dragEnd()}for(const k of ptr.keys())squish.lift(k);ptr.clear();hug=null;press=null;choose(null);G.glance=null;for(const b of[...G.bubs]){scene.remove(b.o);}G.bubs.length=0;
  for(const o of family())o.reset();for(const t of[...G.things])if(from||t.held||t.carried||t.auto)t.remove();if(!from){stash=G.things;for(const t of stash)t.stash(true);G.things=[]}
  if(G.music){G.music=null;audio.setBox(false)}deco.open(null);if(from)phys.room(0);where=id;
  if(id){const i=HOMES.findIndex(h=>h.id===id),R=ROOMS[id],D=roomData(id),P=paintOf(i),who=crew(id);place.room={id,r:R.r};phys.room(R.r);room.build({r:R.r,wall:D.wall,floor:D.floor,skin:{col:P.a,deep:P.b,door:P.door,cloth:P.door},door:DOOR});deco.open(D);let n=0;
    for(const o of family()){o.away=!who.has(o);if(o.away){o.pet.show(false);o.pet.pos.set(0,0,0);continue}const a=o===star?.35:.35+(n++%2?1:-1)*(.8+.5*(n>>1)),q=o===star?.5:1.75;const p=free(Math.sin(a)*q,Math.cos(a)*q,o.pet.baby?.3:.6,o.pet);o.pet.pos.set(p.x,0,p.z);o.pet.yaw=.3}cam.yaw=.3;cam.pitch=.42;cam.zoom=1}
  else{place.room=null;for(const t of stash)t.stash(false);G.things=stash;stash=[];const h=world.homes.find(q=>q.h.id===from),d=h?h.door:{x:0,z:1,yaw:.3};let n=0;for(const o of family()){o.away=false;const a=d.yaw+(o===star?0:(n++%2?1:-1)*(.7+.35*(n>>1))),q=o===star?1.3:1.7,p=free(d.x+Math.sin(a)*q,d.z+Math.cos(a)*q,o.pet.baby?.3:.6,o.pet);o.pet.pos.set(p.x,0,p.z);o.pet.yaw=d.yaw}cam.yaw=d.yaw+.35;cam.pitch=.33;cam.zoom=1}
  world.out.visible=!id;room.g.visible=!!id;for(const o of here()){const p=o.pet;p.ox=p.pos.x;p.oz=p.pos.z;o.awake=30;p.chain?.forEach((c,i)=>c.set(p.pos.x-Math.sin(p.yaw)*.1*i,.4,p.pos.z-Math.cos(p.yaw)*.1*i))}
  gyaw=gpit=0;foc.set(star.pet.pos.x*.6,.7,star.pet.pos.z*.6);dist=(vw/vh<1?14:10);hud();faces();tray();store()}
// the nearest clear bit of floor
function free(x,z,r,me){const L=G.solids(),F=here().filter(o=>o.pet!==me&&!o.pet.hidden);for(let i=0;i<200;i++){const a=i*2.39996,q=.16*Math.sqrt(i)*(i?1:0),px=x+Math.sin(a)*q,pz=z+Math.cos(a)*q;if(inside(px,pz,r+.35)&&L.every(c=>Math.hypot(c.x-px,c.z-pz)>c.r+r)&&F.every(o=>Math.hypot(o.pet.pos.x-px,o.pet.pos.z-pz)>r+(o.pet.baby?.35:.8)))return{x:px,z:pz}}return{x,z}}
// a strawberry closes over the screen, and opens somewhere else
function visit(id,then){if(wiping||where===id||intro)return;wiping=true;sfx.door();const w=$('wipe');w.classList.add('on');setTimeout(()=>{go(id);then?.();setTimeout(()=>{w.classList.remove('on');wiping=false;if(id){const n=HOMES.find(h=>h.id===id).name;say(S.seen?`Inside the ${n.toLowerCase()}!`:'Tap Home to decorate. Drag anything to move it!',S.seen?2200:4200);S.seen=1}},170)},calm?60:420)}

// ---------- decorating: pick a piece up, turn it, change its colour, put it away
const editing=()=>tab==='home'&&(where?true:subs.home==='garden');
function choose(u){sel=u;deco.pick(u);$('edit').hidden=!u;if(u)$('eturn').hidden=u.wall}
$('edit').onclick=e=>{const b=e.target.closest('button');if(!b||!sel)return;const u=sel;if(b.id==='eturn'){deco.turn(u);u.w.v+=3;sfx.whoosh()}else if(b.id==='ecol'){const n=deco.recolour(u);n.w.x=0;n.w.v=4;choose(n);sfx.pop();fx.emit('spark2',n.at(0,.5,0),6,{out:1,size:.16})}else if(b.id==='eaway'){const c=u.def.cost;choose(null);const p=u.at(0,.4,0);deco.remove(u);fx.emit('puff',p,8,{size:.5,out:1.2});sfx.pop();if(c)G.earn(c,p);say(`${u.def.name} put away.`)}else{choose(null);sfx.star()}store()};
function buy(k){const f=DECO[k];if(deco.list.length>=(where?24:22)){sfx.aww();say(where?'This room is full! Put something away first.':'The garden is full! Put something away first.',3200);return}if(S.berries<f.cost){spend(f.cost);return}const p=star.pet.pos,u=deco.place(k,where?{x:0,z:0}:{x:p.x*.7,z:p.z*.7});if(!u){sfx.aww();say(f.wall?'There is no space left on the wall!':'There is no space for that. Move something first!',3200);return}if(f.cost)spend(f.cost);sfx.build();const q=u.at(0,.5,f.wall?.2:0);fx.emit('puff',q,7,{size:.5,out:1.3});fx.emit('star',q,7,{out:1.4,up:1.2,size:.24});G.gain(3,{fun:4});choose(u);say(`${f.name}! Drag it where you like.`,2600);store()}
// outside decorating, furniture is for using
function touchPiece(u){if(u.tap&&u.tap()!==false){store();return}const U=u.def.use,o=star;if(!U){u.w.v+=4;sfx.boop?.();return}if(u.busy){u.busy===o?o.boop('head'):say(`${u.busy.me.name} is sitting there!`);return}let c=o;if(U.baby&&!o.pet.baby){c=G.near().find(k=>k.pet.baby&&!/house|ride|hop|use/.test(k.s));if(!c){say('That one is baby sized!');u.w.v+=4;return}}if(c.useNow(u)){sfx.ui();u.w.v+=3}else{u.w.v+=3}}

// ---------- icons, rendered from the real 3D things ahead of time
const icons=new Proxy({},{get:(_,k)=>`icons/${k}.png`});
const HOMEI={kitty:g=>{const b=berry(.24,.28,{k:.9});g.add(b);const m=new THREE.MeshStandardMaterial({color:'#4a1d33',roughness:.2}),w=new THREE.MeshBasicMaterial({color:'#fff'});for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.042,16,12),m);e.scale.set(.85,1.1,.4);e.position.set(s*.1,-.0,.222);const h=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),w);h.position.set(s*.1-.012,.018,.243);const r=new THREE.Mesh(new THREE.ConeGeometry(.075,.13,20),new THREE.MeshStandardMaterial({color:'#e0344f',roughness:.4}));r.position.set(s*.17,.24,0);r.rotation.z=-s*.45;g.add(e,h,r)}},cottage:g=>homeIcon(0,g),nursery:g=>homeIcon(1,g),tower:g=>homeIcon(2,g),play:g=>homeIcon(3,g)};
async function snap(kind,type){const set={fruit:FRUIT,toy:TOY,hat:STYLE}[kind],s=new THREE.Scene(),c=new THREE.PerspectiveCamera(24,1,.1,60),k=new THREE.DirectionalLight('#fff1d8',2.6);k.position.set(-2,3,3);s.add(k,new THREE.HemisphereLight('#ffffff','#ffd0dc',1.6));s.environment=scene.environment;s.environmentIntensity=.7;let g;if(kind==='toy'&&type==='wand'){g=new THREE.Group();g.userData.icon=true;TOY.wand.make(g)}else if(kind==='home'){g=new THREE.Group();HOMEI[type](g)}else if(kind==='deco'){const h=new THREE.Group(),u={D:{G,icon:1},data:{mess:0},w:{v:0},at:()=>new V3(),i:h};DECO[type].make(h,PAL[0],u);g=new THREE.Group();g.add(h);if(DECO[type].flat)h.rotation.x=.75}else g=make(set,type);if(kind==='hat'&&STYLE[type].slot==='back')g.rotation.y=type==='wings'?.3:Math.PI-.4;if(/flowers|tiara|pearls/.test(type))g.rotation.x=.75;s.add(g);const b=new THREE.Box3().setFromObject(g),m=b.getCenter(new V3()),r=b.getSize(new V3()).length()/2*(kind==='home'&&type!=='kitty'||kind==='deco'?.86:1);c.position.set(m.x+r*.9,m.y+r*(kind==='home'?.9:1.5),m.z+r*4.55);c.lookAt(m);renderer.setPixelRatio(1);renderer.setSize(192,192,false);renderer.setClearColor(0,0);renderer.render(s,c);renderer.render(s,c);const o=document.createElement('canvas');o.width=o.height=192;o.getContext('2d').drawImage(canvas,0,0);size();return o.toDataURL()}

// ---------- pixel hop: copy the pet's skin into a cloud of cubes
const hv=new V3(),hc=new THREE.Color();let hopper=pet;
G.hop={start(pet,x,z,yaw){hopper=pet;const list=[];pet.root.updateMatrixWorld(true);const add=o=>{if(!o.visible||pet.fuzz.includes(o)||o===pet.visor)return;if(o.isMesh&&o.geometry.attributes.position?.count)list.push(o);o.children.forEach(add)};add(pet.root);pet.tail.forEach(add);
    const {S,K,n,u}=cubes;let total=0;const tris=[];for(const o of list){let q=o.userData.q;if(!q||q.g!==o.geometry){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position.array,A=new Float32Array(p.length/9);let sum=0;const a=new V3(),b=new V3(),c=new V3();for(let i=0;i<A.length;i++){a.fromArray(p,i*9);b.fromArray(p,i*9+3).sub(a);c.fromArray(p,i*9+6).sub(a);sum+=b.cross(c).length()/2;A[i]=sum}q=o.userData.q={g:o.geometry,p,c:g.attributes.color?.array,A,sum}}total+=q.sum;tris.push([o,q])}
    const y0=pet.pos.y;let i=0;for(const[o,q]of tris){const last=o===tris.at(-1)[0],m=last?n-i:Math.min(n-i,Math.round(q.sum/total*n));hc.copy(o.material.color||hc.set('#fff'));const mr=hc.r,mg=hc.g,mb=hc.b;for(let k=0;k<m;k++,i++){const w=Math.random()*q.sum;let lo=0,hi=q.A.length-1;while(lo<hi){const j=lo+hi>>1;q.A[j]<w?lo=j+1:hi=j}let r1=Math.random(),r2=Math.random();if(r1+r2>1){r1=1-r1;r2=1-r2}const t=lo*9,p=q.p,e=1-r1-r2;hv.set(p[t]*e+p[t+3]*r1+p[t+6]*r2,p[t+1]*e+p[t+4]*r1+p[t+7]*r2,p[t+2]*e+p[t+5]*r1+p[t+8]*r2).applyMatrix4(o.matrixWorld);S[i*4]=hv.x;S[i*4+1]=hv.y;S[i*4+2]=hv.z;S[i*4+3]=clamp(1-(hv.y-y0)/(1.9*pet.z));
      if(q.c){const gold=q.c[t]>.6&&q.c[t+1]<.12&&Math.random()<.16;K[i*4]=gold?1:q.c[t]*mr;K[i*4+1]=gold?.62:q.c[t+1]*mg;K[i*4+2]=gold?.13:q.c[t+2]*mb}else{K[i*4]=mr;K[i*4+1]=mg;K[i*4+2]=mb}}}
    u.from.value.copy(pet.root.position);u.to.value.set(x,height(x,z),z);u.turn.value=yaw-pet.yaw;u.p.value=0;u.size.value=pet.baby?.02:.034;cubes.send();cubes.mesh.visible=true;pet.show(false);sfx.swirl()},
  at(p){cubes.u.p.value=clamp(p)},end(){hopper.show(true);cubes.mesh.visible=false}};

// ---------- interface
const art={hug:'M24 40C2 24 8 6 24 15 40 6 46 24 24 40Z',belly:'M24 38c-9 0-12-4-9-10 3-5 5-6 9-6s6 1 9 6c3 6 0 10-9 10zM12 20v-3M20 13v-4M28 13v-4M36 20v-3',knead:'M24 8a16 15 0 1 0 .1 0M18 19h.1M29 17h.1M25 27h.1M17 30h.1M32 27h.1',jelly:'M12 37c-3-18 4-26 12-26s15 8 12 26zM5 18q-3 6 0 12M43 18q3 6 0 12',loaf:'M7 37V25c0-8 8-12 17-12s17 4 17 12v12zM14 14l-2-8 8 6M34 14l2-8-8 6',pose:'M24 5l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z',who:'M8 40c0-10 7-14 16-14s16 4 16 14M15 16a9 9 0 1 0 18 0V6l-6 4h-6l-6-4z',spin:'M36 14A16 16 0 1 0 40 26M37 4v11H26',wave:'M13 40V24a4 4 0 0 1 8 0V12a4 4 0 0 1 8 0v12a4 4 0 0 1 8 0v6c0 8-5 11-12 11M6 8l4 4M40 6l-4 4',roll:'M6 38h34M14 30a10 10 0 1 1 18 0M34 8q8 6 6 16M40 24l5-5M40 24l-5-4',flip:'M8 40h30M12 30C6 6 38 2 38 24M38 24l-7-6M38 24l5-8',dance:'M16 36V12l22-4v24M16 36a5 5 0 1 1-10 0 5 5 0 0 1 10 0M38 32a5 5 0 1 1-10 0 5 5 0 0 1 10 0',pixel:'M6 28h12v12H6zM22 18h9v9h-9zM34 6h7v7h-7zM24 34h4v4h-4zM38 22h3v3h-3zM10 12h4v4h-4z'};
let tab='trick',sayT=0;const subs={home:'village',room:'comfy',hat:'hat'};
const CHIP={home:{village:'Village',garden:'Garden',paint:'Paint'},room:{comfy:'Beds',home:'Cosy',play:'Play',wall:'Wall',paper:'Wallpaper',floor:'Floor'}};
const chips=()=>tab==='home'?(where?['room',CHIP.room]:['home',CHIP.home]):null,sw={},swat=(s,k)=>sw[k+(s===WALLS)]||(sw[k+(s===WALLS)]=swatch(s,k));let paintI=0;
function say(t,ms=2400){$('say').textContent=t;$('say').classList.add('on');sayT=performance.now()+ms}
function hud(){for(const k of['food','fun','rest']){const e=$('m'+k);e.style.width=Math.max(5,S[k])+'%';e.closest('label').classList.toggle('low',S[k]<22)}const l=level(),a=STEPS[l-1],b=STEPS[l]??a+1;$('lvn').textContent=l;$('hf').style.clipPath=`inset(${100-clamp((S.xp-a)/(b-a))*100}% 0 0 0)`;$('nm').textContent=star.me.name;$('bern').textContent=S.berries}
const cell=(k,name,pic,o={})=>`<button class="it${o.sel?' sel':''}${o.fav?' fav':''}${o.done?' done':''}${o.into?' into':''}" data-k="${k}">${pic}<span>${name}</span>${o.cost?`<em><svg viewBox="0 0 48 48"><use href="#sb"/></svg>${o.cost}</em>`:''}</button>`,img=k=>`<img alt="" src="${icons[k]}">`,ico=k=>`<svg viewBox="0 0 48 46"><path d="${art[k]}"/></svg>`;
function tray(){for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.t===tab);let h='';const cs=chips();$('sub').hidden=!cs;document.body.classList.toggle('subs',!!cs);if(cs)$('sub').innerHTML=Object.entries(cs[1]).map(([k,n])=>`<button data-c="${k}" aria-pressed="${subs[cs[0]]===k}">${n}</button>`).join('');if(!editing())choose(null);
  const pieces=f=>Object.entries(DECO).filter(([k,o])=>f(o)).map(([k,o])=>cell('d:'+k,o.name,img('deco'+k),{cost:o.cost})).join('');
  if(tab==='trick')h=Object.entries(TRICK).map(([k,o])=>cell(k,o.name,ico(k))).join('');
  else if(tab==='fruit')h=Object.entries(FRUIT).map(([k,o])=>cell(k,o.name,img('fruit'+k),{fav:star.me.foundFav&&star.me.fav===k})).join('');
  else if(tab==='toy')h=Object.entries(TOY).filter(([k])=>!where||!/^(tramp|box)$/.test(k)).map(([k,o])=>cell(k,o.name,img('toy'+k),{sel:(k==='music'&&G.music)||(k==='box'&&G.box)})).join('');
  else if(tab==='home'&&where){const t=subs.room,D=S.rooms[where];h=t==='wall'?pieces(o=>o.wall):t==='paper'?Object.entries(WALLS).map(([k,o])=>cell('w:'+k,o.name,`<img alt="" src="${swat(WALLS,k)}">`,{sel:D.wall===k})).join(''):t==='floor'?Object.entries(FLOORS).map(([k,o])=>cell('f:'+k,o.name,`<img alt="" src="${swat(FLOORS,k)}">`,{sel:D.floor===k})).join(''):pieces(o=>o.tab===t)}
  else if(tab==='home'&&subs.home==='garden')h=pieces(o=>o.tab==='garden')+pieces(o=>o.tab&&o.tab!=='garden');
  else if(tab==='home'&&subs.home==='paint'){paintI=Math.min(paintI,S.home-1);h=HOMES.slice(0,S.home).map((q,i)=>cell('p:'+i,q.name,img('home'+q.id),{sel:i===paintI})).join('')+'<i class="bar"></i>'+PAINT.map((c,i)=>cell('c:'+i,c.name,`<svg viewBox="0 0 48 48" class="dab" style="--a:${c.a};--b:${c.b}"><use href="#dab"/></svg>`,{sel:(S.paint[paintI]??HOMES[paintI].paint)===i})).join('')}
  else if(tab==='home')h=`<p class="note">${S.kits.length} of ${beds(S.home)} beds full</p>`+cell('kitty','New kitty',img('homekitty'),{cost:3})+HOMES.map((q,i)=>cell('h'+i,q.name,img('home'+q.id),S.home>i?{into:true}:{cost:q.cost})).join('');
  else{const f=outfit(star);h=Object.entries(STYLE).filter(([k,o])=>o.slot!=='coat'||star===brain).map(([k,o])=>cell(k,o.name,img('hat'+k),{sel:o.slot==='coat'?(f.coat||'berry')===o.coat:f[o.slot]===k})).join('')+cell('off','Take off','<svg viewBox="0 0 48 46"><circle cx="24" cy="23" r="17"/><path d="M12 35L36 11"/></svg>')}
  const x=$('tray').scrollLeft;$('tray').innerHTML=h;$('tray').scrollLeft=x}
// everyone's face, to tap when you want to play with somebody else
const FACE=c=>{const o=COAT[c]||COAT.berry;return`<svg viewBox="0 0 48 48"><path fill="${o.a}" d="M7 25C4 14 6 6 9 5c3 0 8 4 11 8h8c3-4 8-8 11-8 3 1 5 9 2 20Z"/><ellipse cx="24" cy="28" rx="19" ry="15" fill="${o.cream}"/><path fill="${o.a}" d="M5 27C5 15 14 12 24 12s19 3 19 15c-3-6-9-7-14-6-2 0-4 4-5 5-1-1-3-5-5-5-5-1-11 0-14 6Z"/><path fill="#5cba5a" d="m24 15-7-2 4-3-2-5 5 3 5-3-2 5 4 3Z"/><g fill="#4a1d33"><ellipse cx="15.5" cy="29" rx="2.8" ry="3.7"/><ellipse cx="32.5" cy="29" rx="2.8" ry="3.7"/></g><circle cx="16.5" cy="27.5" r="1.1" fill="#fff"/><circle cx="33.5" cy="27.5" r="1.1" fill="#fff"/><path fill="#ff4f74" d="M22 32h4l-2 2.400z"/><path d="M20 36q2 2 4-.500 2 2.500 4 .500" fill="none" stroke="#4a1d33" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="10.5" cy="34" rx="2.8" ry="1.7" fill="#ff9db0" opacity=".8"/><ellipse cx="37.5" cy="34" rx="2.8" ry="1.7" fill="#ff9db0" opacity=".8"/></svg>`};
function faces(){const f=family();$('fam').hidden=f.length<2&&!where;$('fam').innerHTML=(where?'<button id="out" data-i="-1" aria-label="Go outside"><svg viewBox="0 0 48 48"><path d="M10 44V20a14 14 0 0 1 28 0v24z"/><circle cx="31" cy="29" r="2.6"/></svg>Garden</button>':'')+f.map((o,i)=>`<button data-i="${i}" aria-label="Play with ${o.me.name.replace(/[<>"&]/g,'')}" aria-pressed="${o===star}">${FACE(o===brain?S.out?.coat||'berry':o.data.coat)}</button>`).join('')}
$('fam').onclick=e=>{const b=e.target.closest('button');if(b){if(b.id==='out'){visit(null);return}const o=family()[+b.dataset.i];o===star?star.call():setStar(o)}};
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;sfx.ui();tray();$('tray').scrollLeft=0}};
$('sub').onclick=e=>{const c=e.target.dataset.c;if(c){subs[chips()[0]]=c;sfx.ui();tray();$('tray').scrollLeft=0}};
$('sound').onclick=()=>{S.sound=!S.sound;audio.setOn(S.sound);$('sound').setAttribute('aria-pressed',S.sound)};
$('night').onclick=()=>{world.target=world.target?0:1;$('night').classList.toggle('on',!!world.target);audio.setNight(world.target);for(const o of family())o.awake=world.target?6:0;say(world.target?'Night night time':'Good morning!');sfx.ui()};
$('call').onclick=()=>{sfx.whistle();star.call()};
// the name card: at the start, when renaming, and for every new kitty
let naming=brain,persK=S.pers;
$('pers').innerHTML=Object.entries(PERS).map(([k,o])=>`<label><input type="radio" name="p" value="${k}"${k===S.pers?' checked':''}><span>${o.name}</span></label>`).join('');
const persNote=()=>$('pnote').textContent=PERS[persK].note+'.';$('pers').onchange=e=>{persK=e.target.value;persNote();sfx.ui()};
function card(o,title,blurb,go){naming=o;$('h').textContent=title;$('blurb').textContent=blurb;$('name').value=o.me.name;$('play').textContent=go;$('start').classList.toggle('kit',o!==brain);$('start').classList.remove('gone');$('hud').inert=true;persNote()}
function askName(k){if(!G.kits.includes(k)||!$('start').classList.contains('gone'))return;card(k,'A new kitty!',`This little one is a ${PERS[k.me.pers].name}. ${PERS[k.me.pers].note}. What is her name?`,'Welcome home')}
$('tag').onclick=()=>card(star,star.me.name,`You and ${star.me.name} are at friendship level ${level()}.`,'Done');
$('start').onsubmit=e=>{e.preventDefault();audio.start();audio.setOn(S.sound);const n=$('name').value.trim();document.activeElement?.blur();$('start').classList.add('gone');$('hud').inert=false;
  if(naming!==brain){const old=naming.data.name,newcomer=!naming.data.named;naming.data.named=1;naming.data.name=n||old;sfx.mew(naming.pet.pitch);fx.emit('heart',naming.pet.headPos(new V3()),6,{spread:.3});say(newcomer?`Welcome home, ${naming.data.name}!`:`Hello, ${naming.data.name}!`,3000);store();hud();faces();tray();return}
  S.name=n||'Jambun';const change=S.pers!==persK;S.pers=persK;world.setName(S.name);const first=intro;intro=false;hud();faces();store();tray();sfx.mew();if(first){if(!S.met){S.met=true;setTimeout(()=>say('Stroke her, or press and hold to squish!',3600),1400);setTimeout(()=>{if(world.nest.on){look3(NEST,3.4);say('Something is growing in the nest…',3400)}},16000)}pet.jump(3);brain.awake=45;brain.go('giggle')}else if(change&&!brain.busy())brain.antic(PERS[persK].fav[0])};

// ---------- using things from the tray
const camDir=()=>{const f=new V3().subVectors(G.focus,camera.position);f.y=0;return f.normalize()},ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new V3(0,1,0)),v1=new V3(),v2=new V3();
const aim=(x,y)=>{const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(ndc,camera);return ray.ray};
function handPoint(x,y,o=new V3()){const r=aim(x,y),h=(G.held?.cat==='wand'?.45:star.pet.baby?.5:.85)+star.pet.pos.y;plane.constant=-h;if(!r.intersectPlane(plane,o)||o.distanceTo(r.origin)>16)r.at(13,o);const k=Math.hypot(o.x,o.z),m=place.room?place.room.r-.45:8.4;if(k>m){o.x*=m/k;o.z*=m/k}o.y=Math.max(o.y,height(o.x,o.z)+.3);return o}
const limit=(cat,n)=>{const a=G.things.filter(t=>t.cat===cat);while(a.length>=n)a.shift().remove()};
function spawn(kind,type,p){if(kind==='fruit'){limit('fruit',6);return new Thing(G,'fruit',type,make(FRUIT,type),.17,p)}limit(type,1);if(star.d.item&&!star.d.item.live)star.go('idle');return new Thing(G,type,type,make(TOY,type),type==='ball'?.23:.1,p)}
const hand=()=>camera.position.clone().addScaledVector(camDir(),2.2).add(v1.set(0,-1.2,0));
function use(k){const pet=star.pet;
  if(tab==='trick'){grant('pet');star.trick(k);return}
  if(tab==='home'){const v=k.slice(2);if(k[1]===':'){if(k[0]==='d')buy(v);else if(k[0]==='w'||k[0]==='f'){const w=k[0]==='w';S.rooms[where][w?'wall':'floor']=v;room.paint(w?'wall':'floor',v);sfx.swish?.();sfx.pop();for(let i=0;i<4;i++)fx.emit('spark2',{x:rand(-2,2),y:w?1.6:.2,z:rand(-2,1)},3,{out:1,size:.2});tray();store()}else if(k[0]==='p'){paintI=+v;const h=HOMES[paintI];look3(h,3.4,1.15,{home:h,y:1.5,pitch:.24});sfx.ui();tray()}else{const h=HOMES[paintI];S.paint[paintI]=+v;world.paint(paintI,+v);look3(h,3.4,1.15,{home:h,y:1.5,pitch:.24});sfx.build();fx.emit('puff',{x:h.x,y:1.2,z:h.z},9,{size:.7,out:2,up:.7,spread:1});fx.emit('spark2',{x:h.x,y:1.6,z:h.z},9,{out:2.2,up:1.8,spread:1,size:.3});tray();store()}return}
    if(k==='kitty')plant();else{const i=+k[1];if(i<S.home)visit(HOMES[i].id);else if(i>S.home){sfx.aww();say(`Build the ${HOMES[S.home].name.toLowerCase()} first.`)}else build2()}return}
  if(tab==='hat'){wear(star,k);sfx.pop();pet.sq.v+=4;look3(pet.pos,2.2,pet.baby?.8:.72,{who:star});fx.emit('spark2',pet.headPos(v1),7,{out:.8,spread:.4*pet.z+.1,size:.13});tray();store();if(!star.busy()&&STYLE[k]&&Math.random()<.6)star.antic('pose');return}
  star.awake=45;if(tab==='toy')grant('toy'+k);if(tab==='fruit'){const f=camDir().multiplyScalar(pet.baby?-1.1:-1.5).add(pet.pos);if(!inside(f.x,f.z,1)||G.solids().some(c=>Math.hypot(c.x-f.x,c.z-f.z)<c.r+.3))f.set(pet.pos.x*.6,0,pet.pos.z*.6+.6);f.y=height(f.x,f.z)+.2;spawn('fruit',k,hand()).toss(f);sfx.whoosh();return}
  if(k==='wand'){const t=spawn('toy','wand',hand());t.auto=11;t.held=true;t.hub={x:pet.pos.x+Math.sin(cam.yaw)*1.1,z:pet.pos.z+Math.cos(cam.yaw)*1.1};for(let i=0;i<60&&!inside(t.hub.x,t.hub.z,2.6);i++){t.hub.x*=.98;t.hub.z*=.98}sfx.whoosh();say('Swish! Drag it to wave it yourself.',2600);return}
  if(k==='shower'){const l=G.things.filter(t=>t.cat==='berry');l.slice(0,Math.max(0,l.length-8)).forEach(t=>t.remove());for(let i=0;i<24;i++)setTimeout(()=>{const p=new V3(pet.pos.x+rand(-2.1,2.1),rand(4,6.4),pet.pos.z+rand(-1.5,2));if(!inside(p.x,p.z,.6))p.multiplyScalar(.7).setY(5);const t=new Thing(G,'berry','berry',smallBerry(),.14,p,rand(TAU));t.b.setAngvel({x:rand(-6,6),y:rand(-4,4),z:rand(-6,6)},true)},i*70);sfx.fizz();say('It is raining strawberries!');setTimeout(()=>{if(!star.busy()&&!FEEL.test(star.s))star.go('zoom',{n:1});G.near().forEach(q=>/idle|antic|wander/.test(q.s)&&q.go('zoom'))},1700);return}
  if(k==='box'){if(G.box){fx.emit('puff',{x:BOX.x,y:.5,z:BOX.z},8,{size:.6,out:1.4});scene.remove(BOX.o);phys.gone(BOX.c);G.box=null;if(star.s==='boxin')star.go('giggle');sfx.pop();tray();return}BOX.o=BOX.o||crate();BOX.o.position.set(BOX.x,height(BOX.x,BOX.z),BOX.z);BOX.o.rotation.y=.2;scene.add(BOX.o);BOX.c=phys.solid(BOX.x,BOX.z,1.12,.75);G.box=BOX;BOX.s=.01;if(Math.hypot(pet.pos.x-BOX.x,pet.pos.z-BOX.z)<1.5)pet.pos.x-=1.7;sfx.clack();star.cool.box=0;if(!star.busy())star.go('boxin');tray();return}
  if(k==='ball'){const t=spawn('toy',k,hand()),d=camDir(),f=new V3(clamp(G.focus.x*.4+d.x*3.4+rand(-1.6,1.6),-5,3),0,clamp(G.focus.z*.4+d.z*3+rand(-1,1),-2,5));f.y=height(f.x,f.z)+.3;t.toss(f,.95);sfx.whoosh();return}
  if(k==='bubbles'){const d=camDir(),s=new V3(-d.z,0,d.x);for(let i=0;i<13&&G.bubs.length<26;i++)setTimeout(()=>{const p=G.focus.clone().addScaledVector(d,-1.7).addScaledVector(s,rand(-.9,.9));p.y=height(p.x,p.z)+rand(.8,1.4);new Bubble(G,p,d.clone().multiplyScalar(rand(-.4,3)).addScaledVector(s,rand(-4,4)).setY(rand(.6,2.4)))},i*85);sfx.fizz();star.cool.bub=0;grant('toybubbles');return}
  if(k==='blocks'){G.things.filter(t=>t.cat==='block').forEach(t=>t.remove());const d=camDir(),spots=[[1.9,-.2],[-1.9,-.2],[2.6,.6],[-2.6,.6],[0,1.9],[1.2,-1.4]];let bx=0,bz=0,ok=false;if(where)for(let i=0;i<120&&!ok;i++){const a=i*2.4,q=.2*Math.sqrt(i);bx=.6+Math.sin(a)*q;bz=.6+Math.cos(a)*q;ok=inside(bx,bz,1.1)&&G.solids().every(c=>Math.hypot(c.x-bx,c.z-bz)>c.r+.95)&&here().every(o=>Math.hypot(o.pet.pos.x-bx,o.pet.pos.z-bz)>1.4)}if(where&&!ok){sfx.aww();say('Make some space on the floor first!');return}if(!where)for(const[q,w]of spots){bx=G.focus.x-d.z*q+d.x*w;bz=G.focus.z+d.x*q+d.z*w;if(inside(bx,bz,2)&&G.solids().every(c=>Math.hypot(c.x-bx,c.z-bz)>c.r+1.35))break}
    const yaw=Math.atan2(d.x,d.z),ux=Math.cos(yaw),uz=-Math.sin(yaw),rows=where?[4,3,2,1]:[7,6,5,4,3,2,1];let y0=-9;for(let i=-3;i<=3;i++)y0=Math.max(y0,height(bx+ux*i*.355,bz+uz*i*.355));let n=0;rows.forEach((c,r)=>{for(let i=0;i<c;i++){const q=(i-(c-1)/2)*.355,id=n++;setTimeout(()=>{new Thing(G,'block',id%6,block(id),.17,new V3(bx+ux*q,(r?y0:height(bx+ux*q,bz+uz*q))+.175+r*.345,bz+uz*q),yaw);if(id%2)sfx.clack()},id*38)}});star.cool.block=G.t+3.4;say('Can you build it taller?');return}
  if(k==='tramp'){if(!G.tramp){G.tramp=TRP;TRP.o=trampoline();TRP.o.position.set(TRP.x,height(TRP.x,TRP.z)-.02,TRP.z);TRP.s=.01;scene.add(TRP.o);phys.solid(TRP.x,TRP.z,.95,.38,.98);sfx.boing();if(Math.hypot(pet.pos.x-TRP.x,pet.pos.z-TRP.z)<1.6)pet.pos.x+=1.8}star.cool.tramp=0;if(!star.busy())star.go('toTramp');return}
  if(k==='music'){if(!musicObj&&!where){musicObj=musicBox();musicObj.position.set(MUS.x,height(MUS.x,MUS.z),MUS.z);musicObj.rotation.y=.5;scene.add(musicObj);phys.solid(MUS.x,MUS.z,.42,.85)}G.music=G.music?null:MUS;audio.setBox(!!G.music);star.cool.dance=0;tray()}}
let press=null;
$('tray').addEventListener('pointerdown',e=>{const b=e.target.closest('.it');if(b)press={k:b.dataset.k,x:e.clientX,y:e.clientY,id:e.pointerId,b}});
addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&!G.held&&press.y-e.clientY>14){const k=press.k,ok=tab==='fruit'||(tab==='toy'&&(k==='ball'||k==='wand'));if(ok){try{press.b.setPointerCapture(e.pointerId)}catch{}grab(spawn(tab,k,handPoint(e.clientX,e.clientY)),e)}press=null}if(G.held&&e.pointerId===drag.id)track(e)});
$('tray').addEventListener('click',e=>{const b=e.target.closest('.it');if(b&&!justDragged)use(b.dataset.k);justDragged=false});
let drag={},justDragged=false;
function grab(t,e){G.held=t;t.held=true;t.carried=false;t.thrown=false;t.fly=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:[[e.clientX,e.clientY,e.timeStamp]],to:handPoint(e.clientX,e.clientY),tray:!!press};star.awake=45;sfx.pop()}
function track(e){drag.x=e.clientX;drag.y=e.clientY;drag.h.push([e.clientX,e.clientY,e.timeStamp]);if(drag.h.length>8)drag.h.shift()}
function release(e){const t=G.held;if(!t)return;G.held=null;t.held=false;t.age=0;if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,60)}
  const h=drag.h.filter(p=>e.timeStamp-p[2]<110),a=h[0]||[drag.x,drag.y,e.timeStamp],dt=Math.max(.016,(e.timeStamp-a[2])/1000),m=Math.min(innerWidth,innerHeight),vx=(e.clientX-a[0])/dt/m,vy=-(e.clientY-a[1])/dt/m,sp=Math.hypot(vx,vy),d=camDir(),s=new V3(-d.z,0,d.x);
  if(sp>.6){const k=Math.min(1,3.2/sp),v=d.clone().multiplyScalar(vy*2.7*k).addScaledVector(s,vx*2.7*k);v.y=2.6+clamp(vy,0,3)*1.2;t.launch(v);t.thrown=/ball|fruit/.test(t.cat);sfx.whoosh()}
  else{t.launch({x:0,y:0,z:0},{x:0,y:0,z:0});if(t.cat==='ball')t.thrown=true}}
G.dragEnd=()=>{if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,400)}};

// ---------- touching the world
const ptr=new Map();let cam={yaw:.32,pitch:.33,zoom:1},pinch=0,intro=true,hug=null;
// which kitten, and exactly which bit of her, is under the finger
const loc=new V3();
function skin(x,y,only){const r=aim(x,y);if(!isFinite(r.direction.x))return null;const roots=only?[only.pet.root]:here().filter(o=>o.pet.pop.x>.4).map(o=>o.pet.root);for(const h of ray.intersectObjects(roots,true)){let o=h.object,node=null,part='body',own=null;for(let q=o;q;q=q.parent){if(q.userData.owner){own=q.userData.owner;break}}if(!own)continue;const p=own.pet;for(let q=o;q&&!node;q=q.parent){if(q===p.head)node=p.head;else if(p.legs.includes(q)){node=q;part='paw'}else if(q===p.torso)node=p.torso}
    node=node||p.torso;if(node===p.head){p.head.worldToLocal(loc.copy(h.point));part=loc.z>.45&&Math.hypot(loc.x,loc.y+.15)<.15?'nose':loc.y>.34&&Math.abs(loc.x)>.24?'ear':'head'}else if(node===p.torso){p.torso.worldToLocal(loc.copy(h.point));part=loc.y<-.14||loc.z>.42?'belly':'body'}
    const n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):r.direction.clone().negate(),dir=r.direction.clone().sub(n).normalize(),c=camDir();return{own,node,part,point:h.point.clone(),dir,distance:h.distance,x:clamp(((h.point.x-p.pos.x)*-c.z+(h.point.z-p.pos.z)*c.x)/(.6*p.z),-1,1)}}return null}
function hit(x,y){const r=aim(x,y).clone(),best={d:1e9},pc=deco.hit(ray);const test=(p,rad,o)=>{const c=r.closestPointToPoint(p,v2);if(c.distanceTo(p)<rad){const d=c.distanceTo(r.origin);if(d<best.d)Object.assign(best,{d,...o})}};
  for(const b of G.bubs)test(b.p,b.r*1.35,{b});for(const t of G.things)if(!t.carried&&!t.auto)test(t.p,Math.max(t.r*1.5,.27),{t});const s=skin(x,y);if(pc&&pc.distance<Math.min(best.d,s?s.distance:1e9)){const back=pc.u.def.tall>1.2&&!editing()&&s&&s.distance-pc.distance<1.6;if(!back)return{d:pc.distance,piece:pc.u}}if(s&&s.distance<best.d)return{d:s.distance,s};if(best.d<1e9)return best;
  if(where){if(room.door?.visible)test(room.door.localToWorld(new V3(0,.9,.1)),.75,{exit:1});return best}
  for(const q of world.plants)if(q.ripe)test(q.p,.4,{berry:q});if(world.nest.on)test(world.nest.p,.62,{nest:1});test(new V3(TREE.x,3,TREE.z),1.5,{tree:1});if(G.tramp)test(new V3(TRP.x,.4,TRP.z),.95,{tramp:1});if(G.box)test(new V3(BOX.x,.4,BOX.z),.8,{box:1});if(musicObj)test(new V3(MUS.x,.6,MUS.z),.55,{music:1});for(const h of world.homes)if(h.on){test(new V3(h.door.x,.6,h.door.z),.6,{door:h});test(new V3(h.h.x,h.h.tall*.42,h.h.z),h.h.r*.9,{door:h})}test(new V3(POND.x,-.1,POND.z),1.6,{pond:1});return best}
canvas.addEventListener('pointerdown',e=>{if(intro)return;try{canvas.setPointerCapture(e.pointerId)}catch{}const p={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.timeStamp,sum:0,n:0};ptr.set(e.pointerId,p);if(ptr.size>2)return;
  // two fingers on the same kitten: a proper cheek squeeze
  if(ptr.size===2){const a=[...ptr.values()][0],s=skin(e.clientX,e.clientY),o=a.own;pinch=0;if(o||s){const w=o||s.own;hug={own:w,d0:Math.max(40,Math.hypot(a.x-p.x,a.y-p.y))};for(const id of ptr.keys())squish.lift(id);a.own=p.own=null;a.used=p.used=true;w.holding=true;sfx.squish(w.pet.pitch)}return}
  const h=hit(e.clientX,e.clientY);p.h=h;if(h.b){h.b.pop();G.gain(1,{fun:1});p.used=true}else if(h.t){for(const o of family())if(o.d.item===h.t&&h.t.carried)o.go('idle');h.t.auto=0;grab(h.t,e)}
  else if(h.piece&&editing()){p.piece=h.piece;p.used=true;const u=h.piece,q=under(e.clientX,e.clientY,u);p.ox=q?u.data.x-q.x:0;p.oz=q?u.data.z-q.z:0;p.oa=q?(u.data.a||0)-(q.a||0):0;p.oy=q?(u.data.y||0)-(q.y||0):0}
  else if(h.s){const s=h.s,z=s.own.pet.z;p.own=s.own;p.part=s.part;p.at=G.t;p.hx=s.x;squish.press(e.pointerId,s.node,s.point,s.dir,.3*(z<1?.62:1));s.own.awake=45;s.own.pet.sq.v-=1.6;sfx.squish(s.own.pet.pitch)}});
canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(p.piece&&ptr.size<2){const u=p.piece;if(!p.drag&&Math.hypot(p.x-p.sx,p.y-p.sy)>9){p.drag=true;choose(u);u.held=true;u.body(false);u.w.v+=3;sfx.pop()}if(p.drag)haul(p);return}
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(hug){hug.k=clamp((hug.d0-d)/hug.d0*1.7,-.7,1.05);return}if(pinch)cam.zoom=clamp(cam.zoom*pinch/d,.42,1.7);pinch=d;return}if(G.held||hug)return;
  if(p.own){const l=Math.hypot(dx,dy);p.sum+=l;p.n+=l;const s=skin(p.x,p.y,p.own);if(s){squish.slide(e.pointerId,s.point,s.dir);p.part=s.part;p.hx=s.x}if(p.sum>12){p.stroked=true;p.last=G.t;p.own.petted({x:p.hx,part:p.part});if(p.n>90){p.n=0;const P=p.own.pet;fx.emit('heart',P.headPos(v1),1,{spread:.45*P.z+.08,size:.2+.08*P.z});G.gain(.6,{fun:1.4});grant('pet')}}return}
  if(!p.used){if(Math.hypot(p.x-p.sx,p.y-p.sy)>14)G.glance=null;cam.yaw-=dx*.0062;cam.pitch=clamp(cam.pitch+dy*.0045,.06,1.05)}});
// where the finger points, on the floor or along the wall
function under(x,y,u){const r=aim(x,y);if(u.wall){const R=room.r-.1,o=r.origin,d=r.direction,a=d.x*d.x+d.z*d.z,b=o.x*d.x+o.z*d.z,c=o.x*o.x+o.z*o.z-R*R,q=b*b-a*c;if(q<0)return null;const t=(-b+Math.sqrt(q))/a,px=o.x+d.x*t,pz=o.z+d.z*t;return{x:0,z:0,a:Math.atan2(px,pz),y:o.y+d.y*t}}plane.constant=-u.o.position.y;const q=r.intersectPlane(plane,new V3());return q&&q.distanceTo(r.origin)<40?q:null}
function haul(p){const u=p.piece,q=under(p.x,p.y,u);if(!q||!u.live)return;if(u.wall)deco.slide(u,q.a+p.oa,q.y+p.oy);else deco.move(u,q.x+p.ox,q.z+p.oz)}
const up=e=>{if(press?.id===e.pointerId)press=null;if(G.held&&drag.id===e.pointerId)release(e);const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);pinch=0;
  if(hug){const w=hug.own,k=hug.k||0;w.holding=false;hug=null;w.pet.hugT=w.hugK=0;w.pet.hug.v-=k*4;sfx.jelly();fx.emit('heart',w.pet.headPos(v1),7,{out:1.2,up:1.3,spread:.4*w.pet.z+.1});G.gain(3,{fun:7});grant('pet');w.squeeze({x:0});return}
  if(p.piece){const u=p.piece;if(p.drag){deco.settle(u);sfx.step();fx.emit('puff',u.at(0,.05,0),4,{size:.3,out:1.2,up:.2,life:.5});store()}else if(u.live){choose(u);u.w.v+=3;sfx.ui()}return}
  const tap=Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<12&&e.timeStamp-p.t<380&&e.type==='pointerup',h=p.h||{};
  if(p.own){squish.lift(e.pointerId);p.own.holding=false;if(tap){grant('pet');if(tab==='hat'&&star!==p.own)setStar(p.own);else p.own.boop(p.part)}else sfx.squeak(p.own.pet.pitch)}
  else if(tap&&!p.used){if(sel&&!h.piece){choose(null);return}if(h.piece)touchPiece(h.piece);else if(h.exit)visit(null);else if(h.berry)G.pickBerry(h.berry,1);else if(h.nest)pat();else if(h.tree)shake();else if(h.box){star.cool.box=0;if(!star.busy())star.go('boxin')}else if(h.tramp){star.cool.tramp=0;if(!star.busy())star.go('toTramp')}else if(h.music){const o=tab;tab='toy';use('music');tab=o;tray()}
    else if(h.door)visit(h.door.h.id);
    else if(h.pond){const r=aim(e.clientX,e.clientY);plane.constant=.12;const q=r.intersectPlane(plane,new V3())||new V3(POND.x,0,POND.z);ripple(q.x,q.z,1.5);sfx.splash();fx.emit('drop',{x:q.x,y:0,z:q.z},12,{up:2.6,out:1.2,g:7,size:.14,life:.8})}}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*Math.exp(e.deltaY*.001),.42,1.7)},{passive:false});
function pat(){const N=world.nest;if(N.grow>=1){hatch();return}N.nudge=1;N.grow=Math.min(1,N.grow+.09);N.sp.v+=2.4;sfx.squeak(1.3);fx.emit('spark2',N.p,5,{out:.9,size:.2,spread:.3});say(N.grow>=1?'It is wiggling! Tap it!':pick(['Something inside went “mew”!','Keep patting!','It is getting bigger!']))}
let gyaw=0,gpit=0,shakeAt=-9;function shake(){world.shake=1;sfx.whoosh();for(let i=0;i<8;i++)fx.emit('puff',{x:TREE.x+rand(-1,1),y:3,z:TREE.z+rand(-1,1)},1,{size:.2,up:-.6,life:1.4});if(G.t-shakeAt<2.5)return;shakeAt=G.t;const t=spawn('fruit',Math.random()<.5?'strawberry':pick(Object.keys(FRUIT)),new V3(TREE.x+.9,2.6,TREE.z+1.2));t.launch({x:1,y:0,z:1.4});say('A treat fell out of the tree!')}

// ---------- wish bubble
let wishT=7,wish=null;const W=$('wish'),PAT='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#ff5f7e" d="M24 43C-2 24 6 4 24 15 42 4 50 24 24 43Z"/><ellipse cx="15" cy="18" rx="5" ry="4" fill="#fff" opacity=".7"/></svg>');
function grant(k){if(!wish||wish!==k)return;wish=null;W.hidden=true;wishT=rand(12,20);S.berries++;sfx.love();fx.emit('heart',star.pet.headPos(new V3()),12,{out:1.3,up:1.4});say('Just what she wanted! A strawberry for you.');G.gain(6,{fun:10})}
function wishes(dt){wishT-=dt;if(wishT<0){if(wish){wish=null;W.hidden=true;wishT=rand(14,24)}else{let k=null;if(!/sleep|toBed|eat|carry|stuffed|nope|use|house|born/i.test(star.s)){if(S.food<45&&(star.full||0)<60)k='fruit'+(Math.random()<.5?star.me.fav:pick(Object.keys(FRUIT)));else if(Math.random()<.45)k='pet';else if(S.fun<50||Math.random()<.4)k='toy'+pick(Object.keys(TOY))}if(k){wish=k;W.firstElementChild.src=k==='pet'?PAT:icons[k];W.hidden=false;sfx.ask(star.pet.pitch);wishT=9}else wishT=8}}
  if(wish){star.pet.headPos(v1);v1.y+=.95*(star.pet.baby?.6:1);v1.project(camera);W.style.transform=`translate(${clamp((v1.x*.5+.5)*innerWidth+14,8,innerWidth-76)}px,${Math.max(110,(.5-v1.y*.5)*innerHeight-50)}px)`}}

// ---------- quality
const Q=[['Cool',1.15,.3],['Smooth',1.5,.6],['Full',2,1]];let ql=2,furN=12;
function quality(i,tell){ql=i;const[n,r,g]=Q[i];ratio=Math.min(devicePixelRatio||1,r);world.grass.mesh.count=Math.floor(world.grass.n*g);world.petals.mesh.count=Math.floor(world.petals.mesh.count0*(g+.2>1?1:g+.2));look.set(i>0);furN=[4,8,12][i];if(low)furN=4;pet.quality(furN);G.kits.forEach(k=>k.pet.quality(furN));size();if(tell)say(`${n} graphics${i===0?', to save battery':''}`)}
world.petals.mesh.count0=world.petals.mesh.count;
$('qual').onclick=()=>{sfx.ui();quality((ql+2)%3,true);slow=0};
function draw(){look.track(where?1:U.night.value,where?.5:1);if(!where)renderer.compute([world.grass.compute,world.petals.compute]);look.post.render()}

// ---------- frame loop
let vw=0,vh=0;function size(){vw=innerWidth;vh=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(vw,vh,false);camera.aspect=vw/vh}
addEventListener('resize',size);size();
const foc=G.focus,camP=new V3();let last=0;var slow=0;let frames=0,dist=9;
function step(dt){G.t+=dt;const t=G.t;pet.begin();if(brain.away);else if(!intro)brain.update(dt);else{pet.look=camera.position;pet.T.sit=1;pet.mood=t%5<3.2?'open':t%5<4?'closed':'happy';pet.T.blep=t%10>7?1:0;pet.T.hz=Math.sin(t*.8)*.12;pet.yaw=damp(pet.yaw,cam.yaw+.15,3,dt)}
  const land=brain.away?false:pet.update(dt,t,G.floor(brain));
  // long presses become a squish, two fingers become a hug
  for(const p of ptr.values())if(p.own){p.own.touch=t;if(!(p.stroked&&t-p.last<.45)&&t-p.at>.32){p.own.holding=true;p.own.squeeze({x:p.hx,part:p.part});p.own.where={x:p.hx,part:p.part}}else p.own.holding=false}
  if(hug){hug.own.touch=t;hug.own.squeeze({x:0});hug.own.hugK=hug.k||0}
  if(!intro)for(const k of G.kits)if(!k.away)k.update(dt);squish.update(dt);{let v=0,w=1;for(const o of here()){const q=(o.purr||0)*(o===star?1:.6);if(q>v){v=q;w=o.pet.pitch}}audio.purring(intro?0:v,w)}
  for(const o of here())if(o.pet.flaps?.length)for(const f of o.pet.flaps)f.rotation.y=f.userData.s*(.45+Math.sin(t*(o.pet.air?25:o.pet.baby?6:4)+(o.pet.baby?1:0))*.3);
  // the wand dances by itself when it was tapped rather than dragged
  G.lure=null;for(const o of[...G.things])if(o.cat==='wand'){if(o.auto>0){o.auto-=dt;o.held=true;const q=o.auto;o.p.set(damp(o.p.x,o.hub.x+Math.cos(q*1.15)*1.3,5,dt),damp(o.p.y,height(o.p.x,o.p.z)+.4+.3*Math.sin(q*3.1),6,dt),damp(o.p.z,o.hub.z+Math.sin(q*1.7)*1.05,5,dt));o.o.rotation.z=Math.sin(q*5)*.25;if(o.auto<=0){fx.emit('puff',o.p,5,{size:.3});o.remove();continue}}if(o.held)G.lure=o}else if(o.cat==='berry'&&o.age>50){fx.emit('spark2',o.p,2,{size:.16});o.remove()}
  if(BOX.o){BOX.s=damp(BOX.s,1.24,9,dt);BOX.o.scale.setScalar(BOX.s)}if(S.nest!=null)S.nest=world.nest.grow;
  if(land&&land<-2.5&&brain.s!=='tramp'){sfx.bounce(.3);fx.emit('puff',{x:pet.pos.x,y:pet.pos.y+.06,z:pet.pos.z},5,{size:.26,out:1,up:.3,life:.5})}
  {const p=star.pet;U.petV.value.set((p.pos.x-(p.ox??p.pos.x))/dt,0,(p.pos.z-(p.oz??p.pos.z))/dt).clampLength(0,6);p.ox=p.pos.x;p.oz=p.pos.z;U.dt.value=dt;U.pet.value.set(p.pos.x,p.pos.y+p.y+p.P.y*p.z+(p.hidden?9:0),p.pos.z)}
  pushers[0].set(pet.pos.x,pet.pos.y+pet.y+pet.P.y+(pet.hidden?9:0),pet.pos.z,.66);G.kits.slice(0,8).forEach((k,i)=>pushers[11-i].set(k.pet.pos.x,k.pet.pos.y+k.pet.y,k.pet.pos.z,.34*k.pet.pop.x));{const near=G.things.filter(o=>!o.carried).sort((a,b)=>b.v.lengthSq()-a.v.lengthSq());for(let i=1;i<pushers.length-Math.min(8,G.kits.length);i++){const o=near[i-1];o?pushers[i].set(o.p.x,o.p.y-o.r,o.p.z,o.r*1.9):pushers[i].set(0,-99,0,.1)}}
  
  if(G.held){const h=G.held;handPoint(drag.x,drag.y,drag.to);h.p.lerp(drag.to,1-Math.exp(-dt*20));if(h.cat==='block'){const e=new THREE.Quaternion();h.o.quaternion.slerp(e,1-Math.exp(-dt*10))}else h.o.rotation.y+=dt*1.5;for(const b of G.things)if(h.cat==='block'&&b!==h&&b.cat==='block'&&Math.hypot(b.p.x-h.p.x,b.p.z-h.p.z)<.3)h.p.y=Math.max(h.p.y,b.p.y+.55)}
  for(const o of G.things)o.pre(dt);phys.step(dt,pet);for(const f of here())if(!f.pet.hidden)f.pet.blobs();for(const o of[...G.things])o.post(dt);G.shake=Math.max(0,(G.shake||0)-dt*1.4);for(const b of[...G.bubs])b.update(dt);fx.update(dt);world.update(dt,t);deco.update(dt,t,U.night.value);
  if(TRP.o){TRP.s=damp(TRP.s,1,10,dt);TRP.o.scale.setScalar(TRP.s);TRP.kick=damp(TRP.kick,0,7,dt);TRP.o.userData.net.position.y=.35-TRP.kick*.14*Math.cos(t*30)}
  if(musicObj){const{b,cones}=musicObj.userData,k=G.music?Math.max(0,1-(performance.now()/1000-audio.beat.t)/.35):0;b.scale.set(1+k*.05,1+(G.music?k*.09-.04:0),1+k*.05);cones.forEach(c=>c.scale.set(1+k*.15,1+k*.15,.5+k*.3))}
  if(!intro){const z=star.s==='sleep';S.food=clamp(S.food-dt*(z?.02:.055),0,100);S.fun=clamp(S.fun-dt*(z?0:.075),0,100);if(!z)S.rest=clamp(S.rest-dt*.04,0,100);wishes(dt)}
  // camera eases after the pet, sitting a little above the tray
  const deck=!intro&&editing()&&!G.glance,tall=vw/vh,want=intro?(tall<1?6.4:6.8):deck?(where?(tall<1?Math.min(23,room.r*2.6/tall):room.r*2.7):(tall<1?12.5:9.5))*cam.zoom:(tall<1?8.6:6.9)*(where?1.22:1)*cam.zoom*(G.glance?G.glance.zoom:1)*(star.pet.baby&&!(G.glance&&!G.glance.who)?.68:1),sp=intro?pet:star.pet,fy=intro?.8:sp.baby?.4:.75;if(G.glance&&(G.glance.t-=dt)<0)G.glance=null;const gl=intro?null:G.glance;if(gl&&gl.who&&!$('start').classList.contains('gone')){gl.t=.6;gl.y=-.05;gl.x=gl.who.pet.pos.x;gl.z=gl.who.pet.pos.z}gyaw=damp(gyaw,gl?.yaw!=null?Math.atan2(Math.sin(gl.yaw-cam.yaw),Math.cos(gl.yaw-cam.yaw)):0,2.6,dt);gpit=damp(gpit,gl?.pitch!=null?gl.pitch-cam.pitch:deck?Math.max(0,.62-cam.pitch):0,2.6,dt);if(deck){const u=sel&&!sel.wall?sel.data:null,drag=sel?.held,q=where?.12:u?.85:.7,fx0=where?(u?u.x*q:0):(u?u.x:star.pet.pos.x)*q,fz0=where?(u?u.z*q:.15):(u?u.z:star.pet.pos.z)*q;if(!drag||!where&&Math.hypot(fx0-foc.x,fz0-foc.z)>2.6){foc.x=damp(foc.x,fx0,drag?1.2:2.4,dt);foc.z=damp(foc.z,fz0,drag?1.2:2.4,dt)}foc.y=damp(foc.y,where?.75:.5,3,dt)}else{const k=intro||sp.baby?1:.8;foc.x=damp(foc.x,gl?gl.x:sp.pos.x*k,intro?6:2.4,dt);foc.z=damp(foc.z,gl?gl.z:sp.pos.z*k,intro?6:2.4,dt);foc.y=damp(foc.y,gl?gl.y??.55:fy+sp.pos.y+(sp.y+sp.P.y*sp.z)*.6,3,dt)}dist=damp(dist,want,intro?9:2.2,dt);
  const pt=intro?.12:cam.pitch+gpit,yw=cam.yaw+gyaw+(calm?0:Math.sin(t*.16)*.025);camP.set(foc.x+Math.sin(yw)*Math.cos(pt)*dist,foc.y+Math.sin(pt)*dist,foc.z+Math.cos(yw)*Math.cos(pt)*dist);camP.y=Math.max(camP.y,height(camP.x,camP.z)+.5);if(G.shake&&!calm){camP.x+=Math.sin(t*71)*.05*G.shake;camP.y+=Math.sin(t*83)*.05*G.shake}camera.position.copy(camP);camera.lookAt(foc);if(where){room.see(camera);room.light(U.night.value)}
  const dock=intro?(tall<1?.2:.25):.075;camera.setViewOffset(vw,vh,0,vh*dock,vw,vh)}
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(raw>.5)return;const dt=Math.min(.05,raw);step(dt);draw();
  if(sayT&&now>sayT){$('say').classList.remove('on');sayT=0}if(frames++%40===0&&!intro)hud();
  // step the quality down if the device struggles
  if(frames>150&&raw>.028&&!document.hidden)slow++;else slow=Math.max(0,slow-.4);if(slow>70&&ql>0){quality(ql-1);slow=0;frames=0}}
quality(real?2:0);
world.setHomes(S.home=clamp(S.home|0,1,HOMES.length),true);solidHomes();S.paint=S.paint||[];S.paint.forEach((c,i)=>c!=null&&HOMES[i]&&PAINT[c]&&world.paint(i,c));deco.plant(S.garden=S.garden||GARDEN());dress(pet,S.out||(S.out={}));if(S.nest!=null){world.nest.on=true;world.nest.grow=S.nest}S.kits=(S.kits||[]).slice(0,beds(HOMES.length));S.kits.forEach((d,i)=>addKit(d,new V3(pet.pos.x+Math.cos(i*1.3+2)*1.5,0,pet.pos.z+Math.sin(i*1.3+2)*1.1)));star=family()[S.star|0]||brain;world.setName(S.name);document.fonts?.load('700 60px Fredoka').then(()=>world.setName(S.name)).catch(()=>{});hud();faces();tray();$('sound').setAttribute('aria-pressed',S.sound);
if(S.met)card(brain,S.name,`${S.kits.length?`${S.name} and the kitties have`:`${S.name} has`} been waiting for you.`,'Play');else persNote();
$('play').disabled=false;$('play').textContent=S.met?'Play':'Say hello';$('hud').inert=true;
renderer.compute(world.petals.init);
requestAnimationFrame(t=>{last=t;frame(t)});
window.blipkit={go:id=>go(id),visit,choose,touchPiece,deco,room,buy,get where(){return where},get sel(){return sel},subs,tray:()=>tray(),setStar,get star(){return star},here,kinds:{fruit:Object.keys(FRUIT),toy:Object.keys(TOY),hat:Object.keys(STYLE),home:Object.keys(HOMEI),deco:Object.keys(DECO)},family,wear:(i,k)=>{wear(family()[i],k)},hatch,build2,squish,skin,ptr,ANTIC,G,pet,brain,step,cam,look,renderer,world,snap,quality,real,render:()=>draw(),use:(t,k)=>{tab=t;tray();use(k)},level};
