// the lab pet's page: its save, its buttons and its sounds
import {twice,press,beside,more} from '../still.js';import {warm} from '../warm.js';import {Photo} from '../jambun/photo.js';import {game} from './play.js';import {GIFTS,HATS} from './gifts.js';import {PLAY,KEYS} from './games.js';import {EGGS,KEYS as FIND} from './eggs.js';import {S as SOUND,SR,tune} from './sound.js';import {keyFor,read,now,keepOnline,DUCK} from '../pals.js';import * as felt from '../jambun/shake.js';
const $=i=>document.getElementById(i),cv=$('c'),KEY=keyFor(DUCK),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// nobody has named it yet
export const NONAME='???';
const S={name:NONAME,ver:0,xp:0,food:70,ate:{},trips:0,got:0,hat:'',sound:true,at:Date.now(),met:false,eggs:{},...read(DUCK,now())};
if(typeof S.name!=='string')S.name=NONAME;for(const k of['xp','food','trips','got'])if(!Number.isFinite(S[k]))S[k]=k==='food'?70:0;for(const k of['ate','eggs'])if(!S[k]||typeof S[k]!=='object')S[k]={};S.ver=S.ver?1:0;S.food=clamp(S.food-Math.max(0,Date.now()-S.at)/36e5*8,15,100);
let gone=false;const store=()=>{if(gone||!S.met)return;S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
// hearts never run out: after the last of these every further one takes as long as the one before
const STEPS=[0,25,70,135,220,330,470,640,840,1080,1400],need=l=>STEPS[l]??1400+(l-10)*340,level=()=>{let l=1;while(S.xp>=need(l))l++;return l};
// ---------- sound
let ac,master,music,mg,lull=null;const buf={},made={},raw=n=>made[n]=made[n]||SOUND[n](),toBuf=d=>{const b=ac.createBuffer(1,d.length,SR);b.getChannelData(0).set(d);return b};
const play=(n,v=1)=>{const hi=n.endsWith('^');if(hi)n=n.slice(0,-1);if(!ac||!S.sound||!SOUND[n])return;buf[n]=buf[n]||toBuf(raw(n));const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=(hi?1.45:1)+(/^n\d/.test(n)?0:(Math.random()-.5)*.05);g.gain.value=v*.8;s.connect(g);g.connect(master);s.start()};
const wake=()=>{if(ac){if(ac.state!=='running')ac.resume();return}const X=window.AudioContext||window.webkitAudioContext;if(!X)return;ac=new X();const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;master=ac.createGain();master.gain.value=S.sound?1:0;master.connect(c);c.connect(ac.destination);ac.resume();setTimeout(()=>{music=ac.createBufferSource();music.buffer=toBuf(lull||tune());music.loop=true;mg=ac.createGain();mg.gain.value=A.playing==='song'?.03:.2;music.connect(mg);mg.connect(master);music.start()},500)};
// ---------- the lab
let q=Math.min(devicePixelRatio||1,2),begun=false;const A=game(cv,{dpr:q,w:innerWidth,h:innerHeight,sfx:(n,v)=>begun&&play(n,v)});window.A=A;if(S.ver)A.use(1),A.home();
const hud=()=>{const l=level(),a=need(l-1),b=need(l);A.gifts.next=S.got;A.gifts.progress(S.got<l-1?1:(S.xp-a)/(b-a));$('lvn').textContent=l;$('hf').style.clipPath=`inset(${100-clamp((S.xp-a)/(b-a),0,1)*100}% 0 0 0)`;$('nm').textContent=S.name};
// ---------- presents: one for every heart, opened one after the other. What was inside is kept
const own=k=>k==='idea'?!!S.all:S.got>GIFTS.findIndex(g=>g[0]===k),dress=()=>{const L=['',...HATS.filter(own)],nx=L[(L.indexOf(S.hat)+1)%L.length];$('hat').hidden=L.length<2;const no=$('hat').firstChild,x=no?.getContext('2d');if(x){x.clearRect(0,0,160,160);x.drawImage(A.faces[S.ver],0,0)}for(const c of $('hat').children)c.hidden=c.dataset.k!==(nx||'none');$('cell').hidden=!own('cell');$('snacks').classList.toggle('four',own('cell'))};
let P=null,bringing=false;const presents=()=>{if(bringing||!begun||S.got>=level()-1)return;bringing=true;const i=S.got;A.gifts.bring(i,k=>{S.got=i+1;if(HATS.includes(k))S.hat=k;bringing=false;dress();hud();store();A.cheer();setTimeout(presents,1600)})};
const gain=n=>{const l=level();S.xp+=n;if(level()>l)setTimeout(()=>{$('tag').classList.remove('up');void $('tag').offsetWidth;$('tag').classList.add('up');presents()},700);hud()};
let strokeAt=0,toyAt=-1e4,wish=null;const SN=['berry','chip','bolt','cell'],want=()=>{wish=S.food<55&&begun?wish||SN[Math.floor(Math.random()*(own('cell')?4:3))]:null;for(const k of SN)$(k).classList.toggle('want',k===wish)};
A.on=(what,k,how,i)=>{if(!begun)return;if(what==='game'){played(k,how,i);return}if(what==='egg'){found(k);return}if(what==='ate'){S.ate[k]=(S.ate[k]||0)+1;S.food=clamp(S.food+22,0,100);gain(k===wish?7:4);wish=null;want()}else if(what==='trip'){S.trips++;gain(4)}else if(what==='boop'||what==='pop')gain(1);else if(what==='shake')gain(3);else if(what==='toy'){if(performance.now()-toyAt<2500)return;toyAt=performance.now();gain(3)}else if(performance.now()-strokeAt>900){strokeAt=performance.now();gain(1)}store()};
for(const k of SN){const b=$(k);b.append(A.icons[k]);b.onclick=()=>{wake();b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop');A.feed(k)}}
// ---------- games: one button turns the snacks into pictures. While one is played there is nothing else on the screen but the way out
const HUD=$('hud'),PT={spark:1,mix:3,song:8,hide:2,hop:1,wire:3,glow:1,dance:2,ride:1,brew:3};let trayT=0;const tray=on=>{clearTimeout(trayT);HUD.classList.toggle('pick',!!on);$('fun').setAttribute('aria-expanded',!!on);if(on)trayT=setTimeout(()=>A.next||tray(false),15000);else for(const b of $('games').children)b.classList.remove('sure')};
const quietly=on=>{if(mg)mg.gain.setTargetAtTime(on?.03:.2,ac.currentTime,.25)};
const lit=(i,c)=>{[...$('keys').children].forEach((b,j)=>b.classList.toggle(c,j===i))};
const played=(k,how,i)=>{if(how==='start'){tray(false);$('extra').classList.remove('open');HUD.classList.add('playing');$('keys').hidden=k!=='song'&&k!=='glow';$('keys').classList.toggle('pots',k==='glow');if(k==='song'||k==='glow')quietly(true);S.games=(S.games|0)+1;$('fun').classList.remove('new')}
  else if(how==='next'){lit(i,k==='glow'?'sel':'go')}else if(how==='play'){lit(-1,'on');setTimeout(()=>{lit(i,'on');setTimeout(lit,190,-1,'on')},20)}
  else if(how==='point'){gain(PT[k])}else if(how==='done'||how==='stop'){HUD.classList.remove('playing');$('keys').hidden=true;lit(-1,'go');lit(-1,'sel');quietly(false);if(how==='done')gain(3)}store()};
$('fun').append(A.icons.fun);$('fun').classList.toggle('new',!S.games);$('fun').onclick=()=>{wake();play('open',.6);tray(true)};
const signs=()=>{for(const k of PLAY){const c=$('g-'+k).firstChild,x=c.getContext('2d');x.clearRect(0,0,160,160);x.drawImage(A.signs[S.ver][k]||A.icons[k],0,0)}};
for(const k of PLAY){const b=$('g-'+k),c=document.createElement('canvas');c.width=c.height=160;b.append(c);b.onclick=()=>{wake();if(!begun)return;for(const o of $('games').children)o.classList.toggle('sure',o===b);play('key'+PLAY.indexOf(k)%5,.8);A.play(k)}}signs();
// ---------- the sticker book: what has been found, in colour. The others are only shadows, and a tap on one shows where to look
const pic=k=>{const c=document.createElement('canvas');c.width=c.height=160;c.getContext('2d').drawImage(A.card(k),0,0);return c},all=()=>FIND.every(k=>S.eggs[k]);
const album=on=>{const L=$('cards');L.textContent='';if(on){for(const k of FIND){const b=document.createElement('button'),got=!!S.eggs[k];b.type='button';b.className=got?'got':'';b.setAttribute('aria-label',got?EGGS[k].name:'Not found yet. Show me where');b.append(pic(k));b.onclick=()=>{album(false);tray(false);if(!begun)return;if(got){A.eggs.unwhere();A.eggs.ask=k}else A.eggs.where(k)};L.append(b)}$('book').classList.remove('new')}$('album').hidden=!on;play('open',on?.6:.4)};
const found=k=>{if(k==='party'){if(S.all)return;S.all=1;S.hat='idea';A.gifts.give('idea');A.gifts.wear('idea');dress();signs();store();return}if(S.eggs[k])return;S.eggs[k]=1;gain(5);const f=$('found');f.replaceChildren(document.createElement('i'),pic(k));f.classList.remove('on');void f.offsetWidth;f.classList.add('on');play('power',.55);$('book').classList.add('new');$('fun').classList.add('new');if(all()&&!S.all)A.eggs.ask='party';store()};
$('book').onclick=()=>{wake();album(true)};$('shut').onclick=()=>album(false);$('album').onclick=e=>{if(e.target===$('album'))album(false)};if(all()&&!S.all)A.eggs.ask='party';
$('back').onclick=()=>{wake();A.next='';tray(false);play('open',.4)};$('stop').onclick=()=>{wake();play('open',.5);A.games.end(false)};
KEYS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','CDEFG'[i]);b.style.setProperty('--c',c);b.onpointerdown=e=>{e.preventDefault();wake();b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');A.games.key(i)};b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)A.games.key(i)}};$('keys').append(b)});
// the button wears the other colouring: a tap and the pet has it
$('ver').append(A.faces[0],A.faces[1]);$('ver').onclick=()=>{wake();S.ver=A.ver?0:1;A.swap(S.ver);dress();signs();store()};
const mute=()=>{$('snd').classList.toggle('off',!S.sound);$('snd').setAttribute('aria-pressed',S.sound);if(master)master.gain.value=S.sound?1:0};$('snd').onclick=()=>{S.sound=!S.sound;wake();mute();store()};mute();
// one button for the hats: it wears the one that comes next
{const no=document.createElement('canvas');no.width=no.height=160;no.dataset.k='none';$('hat').append(no);for(const k of HATS){const c=A.icons[k];c.dataset.k=k;$('hat').append(c)}}$('hat').onclick=()=>{wake();const L=['',...HATS.filter(own)];S.hat=L[(L.indexOf(S.hat)+1)%L.length]||'';A.gifts.wear(S.hat);play('swap',.5);dress();store()};
if(!own(S.hat))S.hat='';for(const[k]of GIFTS.slice(0,S.got))A.gifts.give(k);if(S.all)A.gifts.give('idea');A.gifts.wear(S.hat);dress();
// ---------- photo mode: the pet in front of the real room (jambun/photo.js)
more($('dots'),$('extra'));let turn=0;const photo=new Photo({canvas:cv,name:()=>S.name===NONAME?'???':S.name,draw:A.draw,sound:n=>play({open:'hello',snap:'pop',pop:'open',save:'yum'}[n],.7),
  enter(){const on=begun;begun=false;A.still();begun=on;A.gifts.quiet=true;A.hold=true;P=null},real:on=>A.alone(on),leave(){A.under.visible=false;A.alone(false);A.gifts.quiet=false;A.hold=false;A.size(innerWidth,innerHeight,q);slide(0);presents()},tap(){wake();turn++;if(turn%3===0)A.dance();else if(turn%3===1)A.boop();else{A.laugh();A.stroke()}}});
// ---------- shaking the phone, or the button that does the same (jambun/shake.js). The hands that shake hold the screen as well: touches do not count then
let numb=0;const quake=d=>{const on=begun&&!photo.on&&felt.shaking(),r=on&&felt.felt();if(r&&numb<=0)P=null;numb=r?.35:Math.max(0,numb-d);A.jar=on?felt.strength():0;document.body.classList.toggle('shaking',numb>0)};
$('jolt').onclick=()=>{wake();felt.ask(true);if(begun)felt.play()};
$('pic').onclick=()=>{wake();if(begun)photo.open()};window.photoMode=photo;
// ---------- naming it
/* the box is always empty, with the name she has now in grey behind it: nothing to delete first, and what somebody types while the game is still loading stays */
const about=()=>{$('title').textContent=S.name;$('name').placeholder=S.name;if(S.name!==NONAME)$('blurb').textContent='A little duck made of floating pieces. It lives in this lab and loves electricity!'};
const ask=()=>{$('name').value='';about();$('start').classList.remove('gone');$('hud').inert=true;begun=false;A.next='';A.eggs.unwhere();$('album').hidden=true;tray(false);offT=1;A.gifts.quiet=true};
about();let asked=S.met;$('play').textContent=S.met?'Play':'Say hello';
$('start').onsubmit=e=>{e.preventDefault();felt.ask();wake();/* no name yet: show where it goes. Whoever cannot write taps once more */if(!asked&&!$('name').value.trim()){asked=true;const b=$('name');b.classList.remove('here');void b.offsetWidth;b.classList.add('here');b.focus();play('open',.6);return}asked=true;S.name=$('name').value.trim().slice(0,12)||S.name;S.met=true;begun=true;$('title').textContent=S.name;$('play').textContent='Play';document.activeElement?.blur();$('start').classList.add('gone');$('hud').inert=false;offT=0;A.gifts.quiet=false;hud();want();store();A.cheer();setTimeout(presents,2600)};
const out=()=>{store();location.href='./'};let since=0;beside($('start'),$('tag'),()=>since);press($('tag'),()=>{if(!begun)return;since=performance.now();wake();play('open',.6);ask()});twice($('hub'),out,()=>{wake();play('open',.6)});$('all').onclick=out;
// ---------- one finger: tap things, stroke the pet, or drag to look around
const xy=e=>[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];let G=null;
cv.onpointerdown=e=>{if(!begun)return;wake();if(numb>0)return;/* in a game every finger counts, the last one down is the one that drags */if(A.playing){P=null;G=e.pointerId;try{cv.setPointerCapture(G)}catch{}A.games.finger('down',...xy(e));return}if(!A.next)tray(false);if(P)return;try{cv.setPointerCapture(e.pointerId)}catch{}P={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,on:A.pick(...xy(e)),az:A.azT,pt:A.ptT}};
cv.onpointermove=e=>{if(G!==null&&e.pointerId===G){A.games.finger('move',...xy(e));return}if(!P||e.pointerId!==P.id)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;P.m=Math.max(P.m,Math.hypot(dx,dy));if(P.m<16)return;if(P.on==='pet')A.stroke();else{A.azT=clamp(P.az-dx/innerWidth*1.8,-.75,.75);A.ptT=clamp(P.pt+dy/innerHeight*1.2,.02,.62)}};
cv.onpointerup=cv.onpointercancel=e=>{if(G!==null&&e.pointerId===G){G=null;A.games.finger('up',...xy(e));return}if(!P||e.pointerId!==P.id)return;if(P.m<16&&e.type==='pointerup')A.tap(...xy(e));P=null};
addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
let off=1,offT=1;const slide=d=>{off+=(offT-off)*Math.min(1,d*5);if(Math.abs(offT-off)<.004)off=offT;const tall=innerHeight>innerWidth;A.shift(tall?0:.2*off,tall?.2*off:0)};
const fit=()=>{A.size(innerWidth,innerHeight,q);slide(0)};addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
keepOnline(store);setInterval(()=>{if(begun&&!document.hidden){S.food=clamp(S.food-.25,0,100);want();store()}},5000);addEventListener('storage',e=>{if(e.key===KEY&&e.newValue===null){gone=true;location.href='./'}});
A.gifts.quiet=true;hud();fit();A.step(.03);await warm(A.r,A.scene,A.cam,A.things,A.draw);lull=tune();$('play').disabled=false;/* its voices are worked out one by one while somebody reads the card */(function voice(L){if(L.length)setTimeout(()=>{raw(L.shift());voice(L)},60)})(Object.keys(SOUND));
// whatever goes wrong inside a game: the game ends, the picture and the pet go on
let oops=0;const safe=d=>{try{A.step(d);oops=0}catch(e){if(oops++%20)return;console.warn('step',e);for(const f of[()=>A.games.end(false),()=>A.eggs.over()])try{f()}catch{}}};
let last=0,slow=0,n=0;const loop=t=>{requestAnimationFrame(loop);const d=(t-last)/1000;last=t;if(d<=0||d>1)return;if(off!==offT)slide(d);if(photo.on)A.pose(Math.min(d,.05),photo);else{quake(d);safe(Math.min(d,.05))}A.draw();document.body.dataset.v=A.ver;if(++n>40){slow=slow*.95+d*.05;if(slow>.03&&q>1){q=Math.max(1,q-.35);slow=.016;n=0;fit()}}};requestAnimationFrame(loop);
