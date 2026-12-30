import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,rand,pick,mat,smooth,angDiff,SEE} from './util.js';
import {build,height,inside,POND,TREE,U} from './world.js';
import {Pet} from './pet.js';
import {Brain,TRICK} from './brain.js';
import {Photo,SHOW,POSES,pose,shade,only} from './jambun/photo.js';
import {FRUIT,TOY,HAT,make,block,trampoline,musicBox,bubble,FX,Thing,Bubble} from './items.js';
import {twice,press as pushed,beside,more} from './still.js';
import * as audio from './audio.js';
import {warm} from './warm.js';
import {keyFor,keepOnline} from './pals.js';
import * as felt from './jambun/shake.js';
import {Jolt} from './jolt.js';
import {Fun,GAME} from './fun.js';
import {Eggs,EGGS,KEYS,pic,makers} from './eggs.js';import {PICS} from './pics.js';
const {sfx}=audio,$=i=>document.getElementById(i),KEY=keyFor('blipkit-1'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- saved progress: every player has a Blipkit of their own (pals.js)
const fresh=()=>({name:'Blipkit',xp:0,food:62,fun:58,rest:80,fav:pick(Object.keys(FRUIT)),foundFav:false,eaten:{},hat:'none',sound:true,at:Date.now(),met:false,eggs:{},known:[],played:0});
let S=fresh();try{const o=window.claude?.hot?.data?.S||JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object')S={...S,...o}}catch{}
{const h=clamp((Date.now()-S.at)/36e5,0,72);S.food=Math.max(18,S.food-h*9);S.fun=Math.max(18,S.fun-h*9);S.rest=Math.min(100,S.rest+h*14)}
let gone=false;const store=()=>{if(gone)return;S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
try{window.claude?.hot?.snapshot?.(()=>({S}))}catch{}
keepOnline(store);more($('dots'),$('extra'));twice($('hub'),()=>{store();location.href='./'},()=>{sfx.ui();say('Tap again to see all pets.',3600)});addEventListener('storage',e=>{if(e.key===KEY&&e.newValue===null){gone=true;location.href='./'}});
setInterval(store,4000);addEventListener('pagehide',store);document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});
const STEPS=[0,25,70,135,220,330,470,640,840,1080,1400],need=l=>STEPS[l]??1400+(l-10)*340,level=()=>{let l=1;while(S.xp>=need(l))l++;return l};

// ---------- renderer, scene
const canvas=$('stage'),lite=matchMedia('(pointer:coarse)').matches||innerWidth<700;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.02;
let ratio=Math.min(devicePixelRatio||1,2);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,200),world=build(scene,lite),pm=new THREE.PMREMGenerator(renderer);
{const s=new THREE.Scene(),k=world.sky.clone();s.add(k);const box=new THREE.Mesh(new THREE.CircleGeometry(60,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#86bf63'}));box.position.y=-9;s.add(box);const soft=new THREE.Mesh(new THREE.PlaneGeometry(26,14),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.8,2.5),side:THREE.DoubleSide}));soft.position.set(-16,26,22);soft.lookAt(0,0,0);s.add(soft);scene.environment=pm.fromScene(s,.03).texture}
const pet=new Pet(scene),fx=new FX(scene);

// ---------- game state shared with the brain
const G={scene,camera,world,fx,things:[],bubs:[],save:S,held:null,tramp:null,music:null,t:0,focus:new V3(0,.8,.6),
  cam:null,solids(){const c=[...world.colliders,...(eggs?.solid||[])];if(this.tramp)c.push(this.tramp);if(this.music||musicObj)c.push({x:MUS.x,z:MUS.z,r:.45,tall:.9});return c},
  gain(xp,d={}){const l=level();S.xp+=xp;for(const k in d)S[k]=clamp(S[k]+d[k],0,100);const m=level();if(m>l){setTimeout(()=>{sfx.level();fx.emit('heart',pet.headPos(new V3()),16,{out:1.4,up:1.5});$('tag').classList.remove('up');void $('tag').offsetWidth;$('tag').classList.add('up');for(const[set,t]of[[HAT,'hat'],[TRICK,'trick']])for(const k in set)if(!set[k].egg&&set[k].lv>l&&set[k].lv<=m)news.push([t,k,set[k].name]);if(news.length)unveil();else{say(`Friendship level ${m}!`,3600);for(let i=0;i<5;i++)setTimeout(()=>{fx.emit(['star','heart','spark'][i%3],pet.headPos(new V3()).add(new V3(rand(-1,1),rand(.5,1.2),0)),9,{spread:.06,out:1.8,up:.5,g:1.1});sfx.pop()},i*260)}tray()},900)}hud()},
  say:(t,ms)=>say(t,ms),puffBubble(p){new Bubble(G,p.clone(),new V3(rand(-.4,.4),rand(.2,.7),rand(.2,.6)))},playTune(v){audio.setBox(v||!!G.music)},fruitChanged:()=>tab==='fruit'&&tray()};
// something new is shown, not told: the hat lands on its head, the trick is done at once, and its button glows
const news=[];let unveiling=0,glows='';function unveil(){if(unveiling)return;const n=news[0];if(!n)return;const wait=G.held||intro||fun.k||fun.next||eggs.s||!$('album').hidden||/eat|trick|beam/.test(brain.s)||!$('start').classList.contains('gone');if(wait){unveiling=1;setTimeout(()=>{unveiling=0;unveil()},500);return}news.shift();const[t,k,name]=n;tab=t;glows=k;if(t==='hat'){wear(k);pet.sq.v+=5;sfx.pop();fx.emit('spark',pet.headPos(new V3()),12,{out:1.2});store()}else brain.trick(k);tray();$('tray').querySelector('.new')?.scrollIntoView({inline:'center',block:'nearest'});say(`New: ${name}!`,3200);unveiling=1;setTimeout(()=>{unveiling=0;unveil()},t==='trick'?TRICK[k].len*1000+1500:3200)}
const MUS={x:-2.5,z:-1.3},TRP={x:-3.4,z:2.3,r:1.02,tall:.3,kick:0};let musicObj=null;
const brain=new Brain(G,pet);
// ---------- four games (fun.js) and the hidden surprises (eggs.js)
let eggs=null;const fun=new Fun(G,pet,brain,{on(t,k){const on=t==='start';document.body.classList.toggle('play',on);if(on){wish=null;W.hidden=true;wishT=16;press=null}else{S.known=[...fun.known];store();if(t==='done')say('Again? Again!',2600);tray()}},hint:p=>hand2(p),goal(n,of){const e=$('goal');if(e.childElementCount!==of)e.innerHTML=Array.from({length:of},()=>'<i></i>').join('');[...e.children].forEach((c,i)=>c.classList.toggle('on',i<n))}});fun.known=new Set(S.known);
eggs=new Eggs(G,pet,brain,{found(k,first){if(!first)return;sfx.star();$('foundpic').src=icons['egg'+k];const f=$('found');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');say(EGGS[k].name,3400);store();if(tab==='play')tray()},hint:p=>hand2(p),gift(p){const t=spawn('fruit',pick(Object.keys(FRUIT)),p.clone());t.v.set(.3,1.4,1.2)},night(on){if(!!world.target!==!!on)$('night').click()},busy:()=>!!(fun.k||fun.next||G.held||intro||photo.on||!$('album').hidden||!$('start').classList.contains('gone')),all(){S.all=1;store()},hat(){tab='hat';glows='saucer';wear('saucer');sfx.level();store();tray();$('tray').querySelector('.new')?.scrollIntoView({inline:'center',block:'nearest'});say('New: '+HAT.saucer.name+'!',3200)}});
function wear(h){S.hat=HAT[h]?h:'none';pet.hat.clear();const g=make(HAT,S.hat);pet.hat.add(g);pet.prop=g.userData.prop}

// ---------- icons are little renders of the real 3D things. pics.js brings them ready-made (tools/pics.cjs), whatever is missing there is drawn here
const icons={};
{const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(24,1,.1,20),k=new THREE.DirectionalLight('#fff1d8',2.8);k.position.set(-2,3,3);s.add(k,new THREE.HemisphereLight('#ffffff','#d8b9ff',1.7));s.environment=scene.environment;s.environmentIntensity=.7;renderer.setPixelRatio(1);renderer.setSize(144,144,false);renderer.setClearColor(0,0);
  for(const[set,n]of[[FRUIT,'fruit'],[TOY,'toy'],[HAT,'hat'],[GAME,'play'],[EGGS,'egg']])for(const t in set){if(t==='none')continue;if(PICS[n+t]){icons[n+t]=PICS[n+t];continue}const g=n==='egg'?pic(t):make(set,t);s.add(g);const b=new THREE.Box3().setFromObject(g),m=b.getCenter(new V3()),r=b.getSize(new V3()).length()/2;if(n==='egg'){const z=b.getSize(new V3()),q=Math.max(z.x,z.y,z.z*.5)/2+z.z*.12;c.position.set(m.x+q*.3,m.y+q*.7,m.z+q*5.3)}else c.position.set(m.x+r*.9,m.y+r*1.5,m.z+r*4.55);c.lookAt(m);renderer.render(s,c);const o=document.createElement('canvas');o.width=o.height=144;o.getContext('2d').drawImage(canvas,0,0);icons[n+t]=o.toDataURL();s.remove(g)}}

// ---------- interface
const art={quake:'M17 9h14v28H17zM22 33h4M11 14q-4 9 0 18M37 14q4 9 0 18M6 18q-2 5 0 10M42 18q2 5 0 10',spin:'M36 14A16 16 0 1 0 40 26M37 4v11H26',wave:'M13 40V24a4 4 0 0 1 8 0V12a4 4 0 0 1 8 0v12a4 4 0 0 1 8 0v6c0 8-5 11-12 11M6 8l4 4M40 6l-4 4',roll:'M6 38h34M14 30a10 10 0 1 1 18 0M34 8q8 6 6 16M40 24l5-5M40 24l-5-4',flip:'M8 40h30M12 30C6 6 38 2 38 24M38 24l-7-6M38 24l5-8',dance:'M16 36V12l22-4v24M16 36a5 5 0 1 1-10 0 5 5 0 0 1 10 0M38 32a5 5 0 1 1-10 0 5 5 0 0 1 10 0',pixel:'M6 28h12v12H6zM22 18h9v9h-9zM34 6h7v7h-7zM24 34h4v4h-4zM38 22h3v3h-3zM10 12h4v4h-4z',tornado:'M8 9h32M12 17h24M17 25h15M20 33h9M23 41h3',rainbow:'M6 38a18 18 0 0 1 36 0M14 38a10 10 0 0 1 20 0M22 38a2 2 0 0 1 4 0',fire:'M24 16V6M30 18l7-7M32 24h10M30 30l7 7M24 32v10M18 30l-7 7M16 24H6M18 18l-7-7'};
let tab='fruit',sayT=0;
function say(t,ms=2400){$('say').textContent=t;$('say').classList.add('on');sayT=performance.now()+ms}
function hud(){for(const k of['food','fun','rest']){const e=$('m'+k);e.style.width=Math.max(5,S[k])+'%';e.closest('label').classList.toggle('low',S[k]<22)}const l=level(),a=need(l-1),b=need(l);$('lvn').textContent=l;$('hf').style.clipPath=`inset(${100-clamp((S.xp-a)/(b-a))*100}% 0 0 0)`;$('nm').textContent=S.name}
function tray(){for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.t===tab);$('tray').classList.toggle('all',tab==='play');$('tabs').querySelector('[data-t=play]').classList.toggle('new',!S.played);const set={fruit:FRUIT,toy:TOY,trick:TRICK,hat:HAT,play:GAME}[tab],l=level(),next=Math.min(...Object.values(set).filter(o=>!o.egg).map(o=>o.lv||1).filter(v=>v>l));
  // of the things still to come only the next one shows, with the heart it takes
  $('tray').innerHTML=Object.entries(set).filter(([,o])=>(!o.egg||S.all)&&(o.lv||1)<=Math.max(l,next<99?next:0)).map(([k,o])=>{const lock=(o.lv||1)>l,sel=(tab==='hat'&&S.hat===k)||(k==='music'&&G.music);return`<button class="it${sel?' sel':''}${k===glows?' new':''}${tab==='fruit'&&S.foundFav&&S.fav===k?' fav':''}" data-k="${k}" aria-disabled="${lock}">${tab==='trick'?`<svg viewBox="0 0 48 46"><path d="${art[k]}"/></svg>`:k==='none'?'<svg viewBox="0 0 48 46"><circle cx="24" cy="23" r="17"/><path d="M12 35L36 11"/></svg>':`<img alt="" src="${icons[tab+k]}">`}<span>${lock?`<i class="need" role="img" aria-label="Friendship level ${o.lv}">${o.lv}</i>`:o.name}</span></button>`}).join('')+(tab==='play'?`<button class="it" data-k="book"><svg class="book" viewBox="0 0 48 46"><path class="pg" d="M24 9C18 4 10 4 4 6v32c6-2 14-2 20 3 6-5 14-5 20-3V6c-6-2-14-2-20 3Z"/><path class="st" d="M24 11l3.700 7.600 8.300 1.200-6 5.800 1.400 8.300-7.400-4-7.400 4 1.400-8.300-6-5.800 8.300-1.200Z"/></svg><span>${eggs.count()} / ${KEYS.length}</span></button>`:'')}
// the sticker book: what has been found, in colour. The others are only shadows, and a tap on one shows where to look
function album(on){const A=$('album');if(on){$('cards').innerHTML=KEYS.map(k=>`<button data-k="${k}" class="${eggs.has(k)?'got':''}" aria-label="${eggs.has(k)?EGGS[k].name:'Not found yet. Show me where'}"><img alt="" src="${icons['egg'+k]}"></button>`).join('');sfx.ui()}A.hidden=!on}
$('cards').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;album(false);if(brain.s==='sleep')brain.go('idle');brain.awake=45;if(eggs.has(k)){eggs.clear();eggs.play(k)}else eggs.where(k)};
$('shut').onclick=()=>{sfx.ui();album(false)};$('album').addEventListener('click',e=>{if(e.target===$('album'))album(false)});
$('leave').onclick=()=>{sfx.ui();fun.end(false)};
// a hand that shows what to do: tap here, or slide
let handAt=null;function hand2(p){handAt=p}
function handStep(t){const h=$('hand');h.hidden=!handAt;if(!handAt)return;let x,y;if(handAt==='drag'){x=innerWidth*(.5+.2*Math.sin(t*2.2));y=innerHeight*.74;h.style.transform=`translate(${x}px,${y}px)`;return}v1.copy(handAt).project(camera);x=(v1.x*.5+.5)*innerWidth;y=(.5-v1.y*.5)*innerHeight;if(v1.z>1){h.hidden=true;return}h.style.transform=`translate(${clamp(x,20,innerWidth-70)}px,${clamp(y,70,innerHeight-90)}px) scale(${1-.16*Math.abs(Math.sin(t*3.6))})`}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;if(t==='play'&&!S.played){S.played=1;store()}sfx.ui();tray();$('tray').scrollLeft=0}};
$('sound').onclick=()=>{S.sound=!S.sound;audio.setOn(S.sound);$('sound').setAttribute('aria-pressed',S.sound)};
$('night').onclick=()=>{world.target=world.target?0:1;$('night').classList.toggle('on',!!world.target);$('dots').classList.toggle('on',!!world.target);audio.setNight(world.target);brain.awake=world.target?6:0;say(world.target?'Night night time':'Good morning!');sfx.ui()};
$('call').onclick=()=>{sfx.whistle();brain.call()};
let asked=0;beside($('start'),$('tag'),()=>asked);pushed($('tag'),()=>{if(!$('start').classList.contains('gone'))return;asked=performance.now();sfx.yip();$('start').querySelector('h1').textContent=S.name;$('blurb').textContent=`You and ${S.name} are at friendship level ${level()}.`;$('name').value='';$('name').placeholder=S.name;$('play').textContent='Done';$('start').classList.remove('gone');$('hud').inert=true});
let told=0;$('start').onsubmit=e=>{e.preventDefault();felt.ask();audio.start();audio.setOn(S.sound);S.name=$('name').value.trim()||S.name||'Blipkit';world.setName(S.name);document.activeElement?.blur();$('start').classList.add('gone');$('hud').inert=false;intro=false;hud();store();sfx.yip();if(!S.met){S.met=true;setTimeout(()=>say('Stroke me! Or drag some fruit over'),1400,)}pet.jump(3);brain.awake=45;brain.go('giggle')};

// ---------- using things from the tray
const camDir=()=>{const f=new V3().subVectors(G.focus,camera.position);f.y=0;return f.normalize()},ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new V3(0,1,0)),v1=new V3(),v2=new V3();
const aim=(x,y)=>{const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(ndc,camera);return ray.ray};
function handPoint(x,y,o=new V3()){const r=aim(x,y),h=.85+pet.pos.y;plane.constant=-h;if(!r.intersectPlane(plane,o)||o.distanceTo(r.origin)>16)r.at(13,o);const k=Math.hypot(o.x,o.z);if(k>8.4){o.x*=8.4/k;o.z*=8.4/k}o.y=Math.max(o.y,height(o.x,o.z)+.3);return o}
const limit=(cat,n)=>{const a=G.things.filter(t=>t.cat===cat);while(a.length>=n)a.shift().remove()};
function spawn(kind,type,p){if(kind==='fruit'){limit('fruit',6);return new Thing(G,'fruit',type,make(FRUIT,type),.17,p)}limit(type,1);if(brain.d.item&&!brain.d.item.live)brain.go('idle');return new Thing(G,type,type,make(TOY,type),type==='ball'?.23:.06,p)}
const hand=()=>camera.position.clone().addScaledVector(camDir(),2.2).add(v1.set(0,-1.2,0));
function use(k){const lv=({trick:TRICK,hat:HAT}[tab]||{})[k]?.lv||1;if(fun.k)return;glows='';if(lv>level()){sfx.aww();$('tag').classList.remove('up');void $('tag').offsetWidth;$('tag').classList.add('up');say(`At heart ${lv}! Play, feed and cuddle to fill the heart.`,3000);return}
  if(k==='book'){album(true);return}if(tab==='play'){if(fun.k||fun.next)return;eggs.clear();brain.awake=45;if(brain.s==='sleep')brain.go('idle');sfx.level();fun.ask(k);return}if(k==='quake'){felt.ask(true);felt.play();if(!told++&&'ontouchstart'in window)setTimeout(()=>say('You can shake the phone, too!',4200),5600);return}if(tab==='trick'){brain.trick(k);return}if(tab==='hat'){wear(k);sfx.pop();pet.sq.v+=4;fx.emit('spark',pet.headPos(v1),8,{out:1});tray();store();return}
  brain.awake=45;if(tab==='fruit'){const f=camDir().multiplyScalar(-1.5).add(pet.pos);if(!inside(f.x,f.z,1)||G.solids().some(c=>Math.hypot(c.x-f.x,c.z-f.z)<c.r+.3))f.set(pet.pos.x*.6,0,pet.pos.z*.6+.6);f.y=height(f.x,f.z)+.2;spawn('fruit',k,hand()).toss(f);sfx.whoosh();return}
  if(k==='ball'||k==='disc'){const t=spawn('toy',k,hand()),d=camDir(),f=new V3(clamp(G.focus.x*.4+d.x*3.4+rand(-1.6,1.6),-5,3),0,clamp(G.focus.z*.4+d.z*3+rand(-1,1),-2,5));f.y=height(f.x,f.z)+.3;if(k==='ball')t.toss(f,.95);else throwDisc(t,f.sub(t.p).setY(0).normalize().multiplyScalar(7.4));sfx.whoosh();return}
  if(k==='bubbles'){const d=camDir(),s=new V3(-d.z,0,d.x);for(let i=0;i<13&&G.bubs.length<26;i++)setTimeout(()=>{const p=G.focus.clone().addScaledVector(d,-1.7).addScaledVector(s,rand(-.9,.9));p.y=height(p.x,p.z)+rand(.8,1.4);new Bubble(G,p,d.clone().multiplyScalar(rand(-.4,3)).addScaledVector(s,rand(-4,4)).setY(rand(.6,2.4)))},i*85);sfx.fizz();brain.cool.bub=0;return}
  if(k==='blocks'){limit('block',1);const cd=camDir();let bx=0,bz=0;for(const q of[1.7,-1.7,2.4,-2.4,0]){bx=G.focus.x-cd.z*q-cd.x*.3;bz=G.focus.z+cd.x*q-cd.z*.3;if(inside(bx,bz,1.4)&&G.solids().every(c=>Math.hypot(c.x-bx,c.z-bz)>c.r+.8))break}[[-.36,0],[0,0],[.36,0],[-.18,1],[.18,1],[0,2]].forEach(([x,y],i)=>setTimeout(()=>{const t=new Thing(G,'block',i,block(i),.17,new V3(bx+x,height(bx,bz)+.17+y*.345,bz));t.o.rotation.y=0;sfx.clack()},i*110));brain.cool.block=G.t+2.2;say('Can you build it taller?');return}
  if(k==='tramp'){if(!G.tramp){G.tramp=TRP;TRP.o=trampoline();TRP.o.position.set(TRP.x,height(TRP.x,TRP.z)-.02,TRP.z);TRP.s=.01;scene.add(TRP.o);sfx.boing();if(Math.hypot(pet.pos.x-TRP.x,pet.pos.z-TRP.z)<1.6)pet.pos.x+=1.8}brain.cool.tramp=0;if(!brain.busy())brain.go('toTramp');return}
  if(k==='music'){if(!musicObj){musicObj=musicBox();musicObj.position.set(MUS.x,height(MUS.x,MUS.z),MUS.z);musicObj.rotation.y=.5;scene.add(musicObj)}G.music=G.music?null:MUS;audio.setBox(!!G.music);brain.cool.dance=0;tray()}}
function throwDisc(t,v){t.v.copy(v).setY(2.1);t.fly=true;t.thrown=true;t.rest=false;t.age=0}
let press=null;
$('tray').addEventListener('pointerdown',e=>{const b=e.target.closest('.it');if(b)press={k:b.dataset.k,x:e.clientX,y:e.clientY,id:e.pointerId,b}});
addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&!G.held&&press.y-e.clientY>14){const k=press.k,ok=tab==='fruit'||(tab==='toy'&&(k==='ball'||k==='disc'));if(ok){try{press.b.setPointerCapture(e.pointerId)}catch{}grab(spawn(tab,k,handPoint(e.clientX,e.clientY)),e)}press=null}if(G.held&&e.pointerId===drag.id)track(e)});
$('tray').addEventListener('click',e=>{const b=e.target.closest('.it');if(b&&!justDragged)use(b.dataset.k);justDragged=false});
let drag={},justDragged=false;
function grab(t,e){G.held=t;t.held=true;t.carried=false;t.thrown=false;t.fly=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:[[e.clientX,e.clientY,e.timeStamp]],to:handPoint(e.clientX,e.clientY),tray:!!press};brain.awake=45;sfx.pop()}
function track(e){drag.x=e.clientX;drag.y=e.clientY;drag.h.push([e.clientX,e.clientY,e.timeStamp]);if(drag.h.length>8)drag.h.shift()}
function release(e){const t=G.held;if(!t)return;G.held=null;t.held=false;t.age=0;if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,60)}
  const h=drag.h.filter(p=>e.timeStamp-p[2]<110),a=h[0]||[drag.x,drag.y,e.timeStamp],dt=Math.max(.016,(e.timeStamp-a[2])/1000),m=Math.min(innerWidth,innerHeight),vx=(e.clientX-a[0])/dt/m,vy=-(e.clientY-a[1])/dt/m,sp=Math.hypot(vx,vy),d=camDir(),s=new V3(-d.z,0,d.x);
  if(sp>.6){const k=Math.min(1,3.2/sp);t.v.copy(d).multiplyScalar(vy*2.7*k).addScaledVector(s,vx*2.7*k);if(t.cat==='disc')throwDisc(t,t.v.clone().multiplyScalar(1.15));else{t.v.y=2.6+clamp(vy,0,3)*1.2;t.thrown=t.cat!=='block'}t.spin.set(rand(-5,5),0,rand(-5,5));sfx.whoosh()}
  else{t.v.set(0,0,0);if(t.cat==='ball'||t.cat==='disc'){t.thrown=true}}}
G.dragEnd=()=>{if(drag.tray){justDragged=true;setTimeout(()=>justDragged=false,400)}};

// ---------- touching the world
const ptr=new Map();let cam={yaw:.32,pitch:.33,zoom:1},stroke=null,pinch=0,intro=true;
function hit(x,y){const r=aim(x,y).clone(),best={d:1e9};const test=(p,rad,o)=>{const c=r.closestPointToPoint(p,v2);if(c.distanceTo(p)<rad){const d=c.distanceTo(r.origin);if(d<best.d)Object.assign(best,{d,...o})}};
  for(const b of G.bubs)test(b.p,b.r*1.35,{b});for(const t of G.things)if(!t.carried||t.cat!=='fruit')test(t.p,Math.max(t.r*1.5,.3),{t});test(pet.headPos(new V3()),.66,{pet:'head'});test(pet.bodyPos(new V3()),.56,{pet:'body'});
  test(new V3(TREE.x,3,TREE.z),1.5,{tree:1});if(G.tramp)test(new V3(TRP.x,.4,TRP.z),.95,{tramp:1});if(musicObj)test(new V3(MUS.x,.6,MUS.z),.55,{music:1});test(new V3(POND.x,-.1,POND.z),1.2,{pond:1});return best}
const toFun=(k,e)=>{const r=canvas.getBoundingClientRect();fun.finger(k,aim(e.clientX,e.clientY).clone(),(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)};let funId=null;
canvas.addEventListener('pointerdown',e=>{if(intro||numb>0)return;if(fun.k){try{canvas.setPointerCapture(e.pointerId)}catch{}funId=e.pointerId;toFun('down',e);return}try{canvas.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.timeStamp});if(ptr.size===2){stroke=null;pinch=0;return}if(ptr.size>2)return;
  const h=hit(e.clientX,e.clientY),p=ptr.get(e.pointerId);p.h=h;if(h.b){h.b.pop();G.gain(1,{fun:1});p.h={used:1}}else if(h.t){if(brain.d.item===h.t&&h.t.carried)brain.go('idle');grab(h.t,e)}else if(h.pet)stroke={n:0,sum:0}});
canvas.addEventListener('pointermove',e=>{if(fun.k){if(e.pointerId===funId)toFun('move',e);return}const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)cam.zoom=clamp(cam.zoom*pinch/d,.78,1.7);pinch=d;return}if(G.held)return;
  if(stroke){stroke.sum+=Math.hypot(dx,dy);stroke.n+=Math.hypot(dx,dy);if(stroke.sum>14){const h=hit(e.clientX,e.clientY);if(h.pet){brain.petted(true,{x:clamp(dx/8,-1,1)});if(stroke.n>70){stroke.n=0;sfx.purr();fx.emit('heart',pet.headPos(v1),1,{spread:.5});G.gain(.6,{fun:1.4})}}}return}
  if(!p.h?.used){cam.yaw-=dx*.0062;cam.pitch=clamp(cam.pitch+dy*.0045,.08,1.05)}});
const up=e=>{if(e.pointerId===funId){funId=null;if(fun.k)toFun(e.type==='pointerup'?'up':'off',e)}if(press?.id===e.pointerId)press=null;if(G.held&&drag.id===e.pointerId)release(e);const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);pinch=0;const tap=Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<12&&e.timeStamp-p.t<450,h=p.h||{};
  if(tap&&e.type==='pointerup'){if(h.pet)brain.boop(h.pet);else if(h.tree)shake();else if(h.tramp){brain.cool.tramp=0;if(!brain.busy())brain.go('toTramp')}else if(h.music){const o=tab;tab='toy';use('music');tab=o;tray()}else if(h.pond){sfx.splash();fx.emit('drop',{x:POND.x,y:0,z:POND.z},12,{up:2.6,out:1.2,g:7,size:.14,life:.8});if(!fun.next)eggs.pond()}else if(h.d===1e9&&!fun.k&&!fun.next){const r=aim(e.clientX,e.clientY).clone();eggs.tap(eggs.hit(r),r)}}stroke=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*Math.exp(e.deltaY*.001),.78,1.7)},{passive:false});
let shakeAt=-9;function shake(){world.shake=1;sfx.whoosh();for(let i=0;i<8;i++)fx.emit('puff',{x:TREE.x+rand(-1,1),y:3,z:TREE.z+rand(-1,1)},1,{size:.2,up:-.6,life:1.4});if(G.t-shakeAt<2.5)return;shakeAt=G.t;const t=spawn('fruit',Math.random()<.5?'sunplum':pick(Object.keys(FRUIT)),new V3(TREE.x+.9,2.6,TREE.z+1.2));t.v.set(1,0,1.4);say('A fruit fell out of the tree!')}

// ---------- wish bubble
let wishT=7,wish=null;const W=$('wish');
function wishes(dt){wishT-=dt;if(wishT<0){if(wish){wish=null;W.hidden=true;wishT=rand(14,24)}else{let k=null;if(!/sleep|toBed|eat|carry/i.test(brain.s)){if(S.food<45)k='fruit'+(Math.random()<.5?S.fav:pick(Object.keys(FRUIT)));else if(S.fun<50||Math.random()<.4)k='toy'+pick(Object.keys(TOY))}if(k){wish=k;W.firstElementChild.src=icons[k];W.hidden=false;sfx.ask();wishT=6}else wishT=8}}
  if(wish){pet.headPos(v1);v1.y+=.95;v1.project(camera);W.style.transform=`translate(${clamp((v1.x*.5+.5)*innerWidth+14,8,innerWidth-76)}px,${Math.max(110,(.5-v1.y*.5)*innerHeight-50)}px)`}}

// ---------- frame loop
let vw=0,vh=0;function size(){vw=innerWidth;vh=innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(vw,vh,false);camera.aspect=vw/vh}
addEventListener('resize',size);size();
G.jolt=new Jolt(G);G.cam=cam;const foc=G.focus,camP=new V3();const homeC=new V3(),gp=new V3(),gq=new V3(),look=G.look=new V3();let numb=0,last=0,slow=0,frames=0,dist=9,gk=0,pk=0,pp=.2;
function step(dt){G.t+=dt;const t=G.t;pet.begin();{const on=!intro&&!photo.on&&$('start').classList.contains('gone')&&felt.shaking(),was=G.jolt.live;G.jolt.update(dt,on,felt.strength(),brain);pet.jar=damp(pet.jar||0,on?1:0,on?12:6,dt);/* the hands that shake hold the screen as well */if(on&&felt.felt()){if(!was){ptr.clear();stroke=null;press=null;pinch=0;if(funId!==null){funId=null;fun.finger('off')}if(G.held){const h=G.held;G.held=null;h.held=false;h.age=0}}numb=.35}else numb=Math.max(0,numb-dt);document.body.classList.toggle('shaking',numb>0)}
  if(!intro)brain.update(dt);else{pet.look=camera.position;pet.T.sit=1;pet.mood=Math.sin(t*.9)>.55?'happy':'open';pet.T.hz=Math.sin(t*.8)*.12;pet.yaw=damp(pet.yaw,cam.yaw+.15,3,dt)}
  const on=G.tramp&&/tramp/.test(brain.s)&&Math.hypot(pet.pos.x-TRP.x,pet.pos.z-TRP.z)<.85,bed=brain.s==='sleep'?.17:0;if(!intro){fun.waiting(dt);if(fun.k)fun.step(dt)}const land=pet.update(dt,t,fun.floor()??(on?height(TRP.x,TRP.z)+.37:height(pet.pos.x,pet.pos.z)+bed));if(!intro)eggs.update(dt);handStep(t);
  if(land&&land<-2.5&&!on){sfx.bounce(.3);fx.emit('puff',{x:pet.pos.x,y:pet.pos.y+.06,z:pet.pos.z},5,{size:.26,out:1,up:.3,life:.5})}
  U.pet.value.set(pet.pos.x,pet.y+pet.P.y,pet.pos.z);if(pet.prop)pet.prop.rotation.y+=dt*(5+pet.speed*8+Math.abs(pet.vy)*5);
  if(G.held){const h=G.held;handPoint(drag.x,drag.y,drag.to);h.p.lerp(drag.to,1-Math.exp(-dt*20));if(h.cat==='block'){const e=new THREE.Quaternion();h.o.quaternion.slerp(e,1-Math.exp(-dt*10))}else h.o.rotation.y+=dt*1.5;for(const b of G.things)if(h.cat==='block'&&b!==h&&b.cat==='block'&&Math.hypot(b.p.x-h.p.x,b.p.z-h.p.z)<.3)h.p.y=Math.max(h.p.y,b.p.y+.55)}
  for(const o of[...G.things])o.update(dt);for(const b of[...G.bubs])b.update(dt);fx.update(dt);world.update(dt,t);
  if(TRP.o){TRP.s=damp(TRP.s,1,10,dt);TRP.o.scale.setScalar(TRP.s);TRP.kick=damp(TRP.kick,0,7,dt);TRP.o.userData.net.position.y=.35-TRP.kick*.14*Math.cos(t*30)}
  if(musicObj){const{b,cones}=musicObj.userData,k=G.music?Math.max(0,1-(performance.now()/1000-audio.beat.t)/.35):0;b.scale.set(1+k*.05,1+(G.music?k*.09-.04:0),1+k*.05);cones.forEach(c=>c.scale.set(1+k*.15,1+k*.15,.5+k*.3))}
  if(!intro){const z=brain.s==='sleep';S.food=clamp(S.food-dt*(z?.02:.055),0,100);S.fun=clamp(S.fun-dt*(z?0:.075),0,100);if(!z)S.rest=clamp(S.rest-dt*.04,0,100);if(fun.k||eggs.s){if(wish){wish=null;W.hidden=true;wishT=9}}else wishes(dt)}
  // camera eases after the pet, sitting a little above the tray
  const E=intro||fun.k?null:eggs.eye();pk=damp(pk,E?.pitch!==undefined&&!E.held?1:0,2.6,dt);if(E?.pitch!==undefined)pp=E.pitch;
  const tall=vw/vh,want=intro?(tall<1?6.4:6.8):(tall<1?9.4:7.6)*cam.zoom*(E?.zoom||1),fy=intro?.8:.75;/* a surprise is going on: the camera makes room for it, and turns if it would be out of the picture */const ek=E?.k||0,ex=lerp(pet.pos.x*(intro?1:.8),E?.at?.x||0,ek),ez=lerp(pet.pos.z*(intro?1:.8),E?.at?.z||0,ek);if(E?.yaw!==undefined&&!ptr.size&&!E.held){const d=angDiff(cam.yaw,E.yaw);if(E.turn===undefined)E.turn=Math.abs(d)>E.keep;if(E.turn){cam.yaw+=d*(1-Math.exp(-dt*3));if(Math.abs(d)<.03)E.turn=false}}else if(E&&ptr.size)E.held=1;foc.x=damp(foc.x,ex,intro?6:2.4,dt);foc.z=damp(foc.z,ez,intro?6:2.4,dt);foc.y=damp(foc.y,fy+pet.pos.y+(pet.y+pet.P.y)*.6+(E?.up||0),3,dt);dist=damp(dist,want,intro?9:2.2,dt);
  const pt=intro?.12:lerp(cam.pitch,pp,pk),yw=cam.yaw+(calm?0:Math.sin(t*.16)*.025);camP.set(foc.x+Math.sin(yw)*Math.cos(pt)*dist,foc.y+Math.sin(pt)*dist,foc.z+Math.cos(yw)*Math.cos(pt)*dist);camP.y=Math.max(camP.y,height(camP.x,camP.z)+.5);{/* a game looks from where it is best to play */fun.homeCam=homeC.copy(camP);const g=fun.view(tall);gk=damp(gk,g?1:0,g?3.4:2.6,dt);if(g){gp.copy(g.cp);gq.copy(g.cq);if(g.snap){g.snap=0;gk=1}}look.copy(foc);if(gk>.002){const e=smooth(0,1,gk);camP.lerp(gp,e);look.lerp(gq,e)}else gk=0}camera.position.copy(camP);camera.lookAt(look);
  camera.updateMatrixWorld();SEE.uAt.value.copy(pet.pos);SEE.uAt.value.y+=.75+pet.y+pet.P.y;SEE.uAt.value.applyMatrix4(camera.matrixWorldInverse);SEE.uSee.value=damp(SEE.uSee.value,intro||G.held?0:1,5,dt);
  const dock=intro?(tall<1?.2:.25):.075*(1-gk);camera.setViewOffset(vw,vh,0,vh*dock,vw,vh)}
// ---------- photo mode: only the pet, its hat and its sparkles are left, and the camera picture shines through (jambun/photo.js)
const under=shade(THREE,scene),sit={k:0,t:0,i:0};let layers=1,night=0;
const photo=new Photo({canvas,name:()=>S.name,draw:()=>renderer.render(scene,camera),sound:n=>({open:sfx.chirp,snap:sfx.clack,pop:sfx.pop,save:sfx.star})[n](),
  enter(){eggs.clear();press=null;stroke=null;ptr.clear();pinch=0;if(G.held)G.held=null;brain.go('idle');brain.awake=45;W.hidden=true;wish=null;sit.k=0;sit.t=0;layers=camera.layers.mask;night=world.target;world.target=0;scene.traverse(o=>{if(o.isLight)o.layers.enable(SHOW)});for(const o of[...fx.p,...fx.cubes])o.layers.enable(SHOW)},
  real(on){camera.layers.mask=on?1<<SHOW:layers;renderer.shadowMap.needsUpdate=true},leave(){under.visible=false;camera.layers.mask=layers;world.target=night;brain.go('idle');store()},
  tap(){sit.k=(sit.k+1)%POSES;sit.t=sit.j=0;[sfx.pop,sfx.chirp,sfx.giggle,sfx.whoosh,sfx.love][sit.k]();fx.emit(sit.k===3?'star':'heart',pet.headPos(v1),4,{spread:.5,out:.7})}});
$('pic').onclick=()=>photo.open();
function photoStep(dt){G.t+=dt;const t=G.t;pet.begin();only(pet.root);pose(pet,sit,dt,t,camera,cam.yaw+.12);const g=height(pet.pos.x,pet.pos.z);pet.update(dt,t,g);if(pet.prop)pet.prop.rotation.y+=dt*5;fx.update(dt);world.update(dt,t);under.visible=photo.live;under.position.set(pet.pos.x+Math.sin(cam.yaw)*.22,g+.02,pet.pos.z+Math.cos(cam.yaw)*.22);under.scale.setScalar(2.5*(1-.3*Math.min(1,pet.y)));U.pet.value.set(pet.pos.x,pet.y+pet.P.y,pet.pos.z);photo.aim(camera,pet.pos.x,g+.86,pet.pos.z,S.hat==='none'?1.75:1.95,1.5,cam.yaw,dt)}
// whatever goes wrong inside a game: the game ends, the picture and the pet go on
let oops=0;function safe(dt){try{step(dt);oops=0}catch(e){if(oops++%20)return;console.warn('step',e);for(const f of[()=>eggs.clear(),()=>{fun.end(false);if(fun.k)fun.end(false)},()=>brain.go('idle')])try{f()}catch{}}}
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(raw>.5)return;const dt=Math.min(.05,raw);if(photo.on){photoStep(dt);renderer.render(scene,camera);return}safe(dt);renderer.render(scene,camera);
  if(sayT&&now>sayT){$('say').classList.remove('on');sayT=0}if(frames++%40===0&&!intro)hud();
  // ease off the detail if a phone struggles
  if(frames>90&&raw>.026)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&ratio>1){ratio=Math.max(1,ratio*.8);size();renderer.render(scene,camera);slow=0}else if(slow>90&&world.grass.count>world.grassN*.45){world.grass.count=Math.floor(world.grass.count*.75);slow=0}}
wear(S.hat);world.setName(S.name);document.fonts?.load('700 60px Fredoka').then(()=>world.setName(S.name)).catch(()=>{});hud();tray();/* the box is empty, with the name she has now in grey behind it: what somebody types while the game is still loading stays */$('name').placeholder=S.name;$('sound').setAttribute('aria-pressed',S.sound);
if(S.met)$('blurb').textContent=`${S.name} has been waiting for you by the hut.`;
$('hud').inert=true;step(.03);await warm(renderer,scene,camera,[...[FRUIT,TOY,HAT].flatMap(s=>Object.keys(s).filter(k=>k!=='none').map(k=>()=>make(s,k))),()=>block(0),trampoline,musicBox,bubble,...makers,...KEYS.map(k=>()=>pic(k)),...Object.keys(GAME).map(k=>()=>make(GAME,k))],()=>renderer.render(scene,camera));$('play').disabled=false;$('play').textContent=S.met?'Play':'Say hello';
requestAnimationFrame(t=>{last=t;frame(t)});
window.blipkit={icons,fun,eggs,photo,photoStep,G,pet,brain,step,cam,render:()=>renderer.render(scene,camera),use:(t,k)=>{tab=t;tray();use(k)},level};
