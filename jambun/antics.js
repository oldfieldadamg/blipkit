// Personalities and the endless supply of silly things kittens do. Mum and babies share all of these.
import {TAU,V3,clamp,lerp,smooth,rand,pick,angDiff} from './util.js';
import {sfx} from './audio.js';
const a=new V3(),b=new V3();
export const PERS={
  cuddle:{name:'Cuddlebug',note:'Purrs the moment you touch her',fav:['flop','loaf','blink','blep','tilt'],speed:1,follow:.8},
  zoomy:{name:'Zoomy',note:'Never, ever sits still',fav:['tail','wiggle','bounce','wiggle','startle'],speed:1.25,follow:.35},
  sassy:{name:'Little Diva',note:'Knows she is gorgeous',fav:['pose','wash','sing','pose','flick'],speed:1,follow:.3},
  sleepy:{name:'Sleepyhead',note:'One more nap, please',fav:['yawn','nap','loaf','nap','flop'],speed:.85,follow:.5},
  goof:{name:'Goofball',note:'Trips over her own paws',fav:['moonwalk','hiccup','sneeze','topple','tail','blep'],speed:1.05,follow:.5}};
export const pers=k=>PERS[k]||PERS.cuddle;
const hop=(p,v)=>p.jump(v*(p.baby?.72:1)),step=(s,n)=>s.n===n?false:(s.n=n,true),drift=(p,v)=>{p.pos.x+=Math.sin(p.yaw)*v;p.pos.z+=Math.cos(p.yaw)*v};
// each antic runs until it returns true. p = pet, T = pose, t = seconds in, s = scratch, G = game
export const ANTIC={
  tail:{say:'is chasing that sneaky tail!',run(p,T,t,s,G){if(t<2.3){const k=t*t*2.2;p.mood='focus';p.spin=-k;T.hy=.95;T.hx=.2;T.wag=3;T.roll=.1;if(step(s,Math.floor(k/3)))sfx.step();return}if(t<3.8){p.spin=0;p.mood='dizzy';T.roll=Math.sin(t*7)*.2;T.hz=Math.sin(t*6)*.3;T.blep=1;return}if(!s.f){s.f=1;p.sq.v-=6;sfx.aww(p.pitch)}T.belly=1;p.mood='dizzy';T.blep=1;return t>5.4}},
  // only when somebody is looking at her from very near
  boop:{near:1,say:'pressed her nose to the glass!',run(p,T,t,s,G){const c=G.camera.position;p.look=c;p.yaw+=angDiff(p.yaw,Math.atan2(c.x-p.pos.x,c.z-p.pos.z))*.09;p.mood=t<1?'wow':t<2.1?'closed':'happy';T.wag=1.6;T.ear=.1;T.cheek=t>1?.8:0;if(t>.55&&t<1)drift(p,.017*p.z);else if(t>1.9&&t<2.35)drift(p,-.017*p.z);if(t>1.02&&step(s,1)){sfx.boop();p.sq.v-=4;G.smudge(p)}if(t>2.1&&!s.g){s.g=1;sfx.chirp(p.pitch);G.fx.emit('heart',p.headPos(a),3,{spread:.3*p.z+.05,size:.12+.1*p.z})}return t>3.2}},
  sneeze:{say:'did a sneeze!',run(p,T,t,s,G){p.mood=t<.7?'dizzy':t<1?'closed':t<2?'wow':'happy';T.hx=t<.7?-.45*clamp(t*2):t<1?.5:0;T.jaw=t<.8?.7:0;if(t>.7&&step(s,1)){sfx.sneeze(p.pitch);p.sq.v-=6;hop(p,2.4);G.fx.emit('spark',p.mouth(b),10,{out:1.6,size:.14,life:.6})}if(t>.7&&t<1.1)drift(p,-.028*p.z);return t>2.6}},
  tilt:{say:'has a question. Mrrp?',run(p,T,t,s,G){p.look=G.camera.position;p.mood='wow';T.sit=1;const k=Math.floor(t/1.1);T.hz=(k%2?-1:1)*.42;T.ear=-.15;if(step(s,k)&&k<3)sfx.ask(p.pitch*(1+k*.06));return t>3.2}},
  blep:{say:'forgot to put her tongue away.',run(p,T,t){T.sit=1;T.blep=1;p.mood='open';T.hz=Math.sin(t*.9)*.12;return t>3.6}},
  blink:{say:'gave you a slow blink. That means “I love you”.',run(p,T,t,s,G){p.look=G.camera.position;T.sit=1;T.cheek=.6;p.mood=t>1&&t<2.3?'closed':t>=2.3?'happy':'open';if(t>2.3&&step(s,1))G.fx.emit('heart',p.headPos(a),2);return t>3.4}},
  wash:{say:'is having a very important wash.',run(p,T,t,s){T.sit=1;T.paw=clamp(Math.sin(t*4.4)*1.6+.6);T.hz=.36;T.hx=.12+Math.sin(t*8.8)*.07;p.mood=t%2<1.2?'closed':'happy';T.blep=.5+.5*Math.sin(t*8.8);return t>4}},
  loaf:{say:'is a loaf now.',purr:.5,run(p,T,t){T.lie=.82;T.hx=-.06;T.ear=.1;T.wag=.4;p.mood=t%3.4<2?'closed':'happy';T.cheek=.5;return t>5}},
  flop:{say:'flopped. Dramatic!',purr:.4,run(p,T,t,s,G){if(t<.5){p.look=G.camera.position;p.mood='wow';return}if(step(s,1)){sfx.aww(p.pitch);p.sq.v-=3}T.belly=1;p.mood=t<2.4?'closed':t<3.6?'wink':'happy';T.cheek=.7;if(t>2.4&&!s.g){s.g=1;sfx.chirp(p.pitch)}return t>5.2}},
  wiggle:{say:'pounced on… absolutely nothing!',run(p,T,t,s,G){if(t<1.5){p.mood='focus';T.pitch=.22;T.roll=Math.sin(t*24)*.085*clamp(t*2);T.y=-.05;T.wag=3;T.ear=-.2;return}if(step(s,1)){hop(p,4.2);sfx.yip(p.pitch)}if(p.air)drift(p,.042*p.z);else if(t>1.9){if(!s.g){s.g=1;G.fx.emit('puff',a.copy(p.pos).setY(p.pos.y+.1),5,{size:.3,out:1,up:.3,life:.5})}p.mood='star';T.hx=-.28;T.sit=.8}return t>3.4}},
  yawn:{say:'did the biggest little yawn.',run(p,T,t,s){T.sit=.4;const k=clamp(Math.sin(clamp(t/2.2)*Math.PI)*1.5);T.jaw=k;T.blep=k*.8;T.hx=-.32*k;p.mood=t<2.2?'closed':'sleepy';T.ear=.4*k;if(step(s,1))sfx.yawn(p.pitch);if(t>2.2){const q=clamp(Math.sin((t-2.2)*1.7)*1.6);T.sit=0;T.pitch=.32*q;T.stretch=q;T.hx=-.3*q;p.mood='closed'}return t>4}},
  stretch:{say:'had a big stretch.',run(p,T,t){const q=clamp(Math.sin(t*1.3)*2);T.pitch=.34*q;T.stretch=q;T.hx=-.3*q;p.mood='closed';return t>2.4}},
  pose:{say:'is ready for her close-up!',run(p,T,t,s,G){if(t<1){const e=clamp(t),q=e*e*(3-2*e);p.spin=q*TAU;T.y=.1*Math.sin(e*Math.PI);p.mood='happy';if(step(s,0))sfx.whoosh();return}p.spin=0;p.look=G.camera.position;T.sit=.85;T.paw=.85;T.hz=.24;T.hx=-.12;p.mood='wink';if(step(s,Math.floor(t*2.4))){G.fx.emit(pick(['star','spark','spark2']),p.headPos(a),3,{spread:.8,size:.24,up:.3,life:.7})}if(!s.m){s.m=1;sfx.star();sfx.chirp(p.pitch)}return t>3.8}},
  flick:{say:'has decided to ignore you.',run(p,T,t,s,G){T.sit=1;p.look=G.camera.position;if(t<.7){p.mood='open';return}p.look=null;T.hy=1;T.hx=-.22;p.mood='closed';T.wag=3;if(t>2.9){p.look=G.camera.position;p.mood='wink'}return t>3.9}},
  sing:{say:'is singing a little song.',run(p,T,t,s,G){T.sit=1;p.look=G.camera.position;const n=Math.floor(t/.27);T.jaw=t<2.3?.35+.45*Math.abs(Math.sin(t*11.6)):0;p.mood=t<2.3?'closed':'happy';T.hz=Math.sin(t*5.8)*.2;T.hx=-.18;if(!s.m){s.m=1;sfx.sing(p.pitch)}if(t<2.3&&step(s,n))G.fx.emit(pick(['note1','note2','note3']),p.headPos(b),1,{size:.3,up:1.1,spread:.4,life:1.3});return t>3}},
  moonwalk:{say:'can moonwalk?!',run(p,T,t,s,G){p.mood='star';T.wag=2;T.roll=Math.sin(t*9)*.07;T.hx=-.1+Math.abs(Math.sin(t*9))*.12;drift(p,-.014*p.z);p.phase+=.14;p.moon=1;if(step(s,Math.floor(t*3)))sfx.step();if(t>2.6){p.moon=0;p.spin=clamp((t-2.6)*2)*TAU}return t>3.4}},
  hiccup:{say:'has the hiccups!',run(p,T,t,s,G){T.sit=.7;const k=Math.floor(t/1.05);p.mood=t%1.05<.35?'wow':'open';if(step(s,k)&&k<4){sfx.hic(p.pitch);hop(p,1.7);G.puffBubble?.(p.mouth(a))}return t>4.2}},
  nap:{say:'fell asleep mid-thought…',purr:.25,run(p,T,t,s,G){if(t<1.4){T.sit=1;p.mood='sleepy';T.hx=.3*Math.abs(Math.sin(t*2.2));return}if(t<5.4){T.lie=1;T.hx=.26;T.hz=.2;T.ear=.8;T.wag=.05;p.mood='closed';if(step(s,Math.floor(t/1.3)))G.fx.emit('z',p.headPos(b).add(a.set(.2,.3,0)),1,{size:.26*Math.max(.7,p.z),up:.4,out:.2,life:2,spread:.05});return}if(!s.w){s.w=1;hop(p,3);sfx.yip(p.pitch)}p.mood=t<6?'wow':'happy';return t>6.8}},
  bounce:{say:'is boing-boing-boinging!',run(p,T,t,s){p.mood='happy';T.ear=.2;T.wag=2.6;if(!p.air&&t<3.6){hop(p,2.7);sfx.bounce(.35)}return t>3.9&&!p.air}},
  startle:{say:'was spooked by her own tail!',run(p,T,t,s,G){if(t<.8){T.hy=1;p.mood='open';return}if(step(s,1)){hop(p,4.6);sfx.yip(p.pitch*1.1);G.fx.emit('bang',p.headPos(a),1,{size:.5,up:.5,spread:.05,life:.8})}p.mood='wow';T.ear=-.3;T.wag=3;if(t>1.6)T.pitch=.1;return t>2.6}},
  topple:{say:'fell over. She meant to do that.',run(p,T,t,s){if(t<1.3){T.sit=1;T.roll=Math.sin(t*5)*.14*t;p.mood='sleepy';return}if(step(s,1)){sfx.squish(p.pitch);p.sq.v-=5}T.belly=1;p.mood=t<2.4?'dizzy':'happy';if(t>2.4&&!s.g){s.g=1;sfx.giggle(p.pitch)}return t>3.8}}};
export const ALL=Object.keys(ANTIC);
export const chooseAntic=(k,last)=>{for(let i=0;i<9;i++){const c=Math.random()<.68?pick(pers(k).fav):pick(ALL);if(c!==last)return c}return pick(ALL)};

// ---------- being touched
export const FEEL=/petted|squished|belly/;
export function feel(q,dt){const p=q.pet,T=p.T,t=q.t,G=q.G,v=p.pitch,idle=G.t-(q.touch??-9),wx=clamp(q.where?.x||0,-1,1);q.purr=1;p.look=null;T.cheek=1;
  if(q.s==='petted'){p.mood=t>4?(t%3<1.9?'love':'closed'):t>1.1?'closed':'happy';T.sit=.6;T.wag=1.4;T.ear=.5;T.hz=wx*.34;T.hx=-.15+Math.sin(t*5)*.04;T.roll=wx*.08+Math.sin(t*5)*.025;T.knead=t>2.4?1:0;q.face(dt);
    if(q.where?.part==='belly'&&t>1.5&&idle<.3){sfx.chirp(v);q.go('belly');return}if(idle>.9){t>1.6?sfx.love(v):sfx.chirp(v);G.fx.emit('heart',p.headPos(a),t>3?5:1,{spread:.3*p.z+.1});q.calm()}}
  else if(q.s==='squished'){p.mood='squish';T.sit=.7;T.wag=.4;T.ear=.4;T.hz=-wx*.22;T.jaw=.2;T.blep=.8;q.face(dt*.3);if(!q.holding){p.sq.v+=5;sfx.jelly();setTimeout(()=>sfx.giggle(v),160);G.fx.emit('heart',p.headPos(a),4,{spread:.4*p.z+.1});G.gain(2,{fun:4});q.calm(true)}}
  else{T.belly=1;T.wag=2;const on=idle<.5;p.mood=on?(t%2.6<1.6?'love':'squish'):t%3.4<.5?'closed':'happy';T.hy=Math.sin(t*2.1)*.2;T.blep=on?1:0;T.roll=on?Math.sin(t*16)*.04:0;q.face(dt);if(!q.k){q.k=1;sfx.mew(v)}if(idle>4.2&&t>4){sfx.chirp(v);q.calm()}}}
