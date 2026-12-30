// What Blipkit decides to do, moment to moment.
import {TAU,V3,clamp,lerp,damp,rand,pick,angDiff,smooth} from './util.js';
import {height,inside,BED,POND} from './world.js';
import {FRUIT} from './items.js';
import {sfx,beat} from './audio.js';
import {jolted} from './jolt.js';
export const TRICK={quake:{name:'Shake!',lv:1,len:1},spin:{name:'Spin',lv:1,len:1.1},wave:{name:'Wave',lv:1,len:2.4},roll:{name:'Roll over',lv:2,len:1.7},flip:{name:'Backflip',lv:3,len:1.3},dance:{name:'Dance',lv:4,len:5},pixel:{name:'Pixel hop',lv:5,len:2.1},tornado:{name:'Tornado',lv:7,len:2.2},rainbow:{name:'Rainbow',lv:9,len:2.4},fire:{name:'Fireworks',lv:11,len:3.6}};
const a=new V3(),b=new V3();
export class Brain{constructor(G,pet){this.G=G;this.pet=pet;this.go('idle');this.idleKind='look';this.awake=0;this.cool={};this.hint=0}
  go(s,d={}){this.s=s;this.t=0;this.d=d;this.k=0}
  off(k){return(this.cool[k]||0)>this.G.t}
  rest(k,s){this.cool[k]=this.G.t+s}
  busy(){return/trick|eat$|effect|tramp|carry|beam|game/.test(this.s)||this.s==='jolt'&&this.G.jolt?.live}
  // walk towards a point, steering round trees and ponds; true once there
  walk(x,z,sp,stop,dt){const p=this.pet,dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<stop){p.speed=damp(p.speed,0,14,dt);return true}
    let ux=dx/d,uz=dz/d;for(const c of this.G.solids()){const cx=c.x-p.pos.x,cz=c.z-p.pos.z,cd=Math.hypot(cx,cz),f=(cx*ux+cz*uz)/cd;if(cd<c.r+1.15&&f>.1&&cd<d+c.r){const s=(cx*uz-cz*ux)>0?-1:1,w=smooth(c.r+1.15,c.r+.45,cd)*1.7;ux+=(-cz/cd*-s)*w;uz+=(cx/cd*-s)*w}}
    const want=Math.atan2(ux,uz),da=angDiff(p.yaw,want);p.yaw+=da*(1-Math.exp(-dt*(5+sp*1.6)));const face=Math.max(.12,Math.cos(da));p.speed=damp(p.speed,Math.min(sp,.5+(d-stop)*3.2)*face,7,dt);
    p.pos.x+=Math.sin(p.yaw)*p.speed*dt;p.pos.z+=Math.cos(p.yaw)*p.speed*dt;const G0=this.G;this.stepT=(this.stepT||0)+p.speed*dt;if(this.stepT>.42*p.big){this.stepT=0;if(p.big>1.3){sfx.bounce(.5);G0.world.shake=Math.max(G0.world.shake,.25)}else sfx.step();if(p.speed>2.6||p.big>1.3)this.G.fx.emit('puff',a.set(p.pos.x,p.pos.y+.06,p.pos.z),1,{size:.24,life:.5,up:.4})}return false}
  turn(x,z,dt,k=6){const p=this.pet,d=angDiff(p.yaw,Math.atan2(x-p.pos.x,z-p.pos.z));p.yaw+=d*(1-Math.exp(-dt*k));return Math.abs(d)<.25}
  face(dt){const c=this.G.camera.position;return this.turn(c.x,c.z,dt)}
  front(d=3.4){const c=this.G.camera.position,p=this.G.focus,x=c.x-p.x,z=c.z-p.z,l=Math.hypot(x,z)||1;a.set(p.x+x/l*Math.min(d,l-3),0,p.z+z/l*Math.min(d,l-3));const r=Math.hypot(a.x,a.z);if(r>6.6)a.multiplyScalar(6.6/r);if(Math.hypot(a.x-POND.x,a.z-POND.z)<2.6)a.x-=2.4;return a}
  call(){if(this.busy())return;this.awake=45;if(this.s==='carry')return;const f=this.front(1.4);this.go('come',{x:f.x,z:f.z})}
  trick(n){this.awake=45;if(n==='quake')return;if(this.s==='eat'||this.s==='trick')return;if(this.d.item?.carried)this.drop();this.go('trick',{n});if(n==='wave')sfx.chirp()}
  drop(){const i=this.d.item;if(i){i.carried=false;/* beside itself: in front of it the buttons would cover it */const s=this.pet.yaw+1.25;i.v.set(Math.sin(s)*1.3,1.6,Math.cos(s)*1.3);i.thrown=false;i.fly=false}}
  petted(on,where){this.awake=45;if(on&&!this.busy()&&this.s!=='petted')this.go('petted');if(on)this.touch=this.G.t;this.where=where}
  boop(where){this.awake=45;const G=this.G,p=this.pet;if(this.busy())return;if(this.s==='sleep'){sfx.yawn();G.say(`${G.save.name} woke up!`);this.go('idle');return}
    if(where==='head'&&Math.random()<.4)this.go('sneeze');else{p.jump(2.6);sfx.giggle();G.fx.emit('heart',p.headPos(a),2);this.go('giggle')}G.gain(1,{fun:2})}
  think(){const G=this.G,S=G.save,p=this.pet;
    if(G.held?.cat==='fruit')return this.go('beg',{item:G.held});
    const near=f=>G.things.filter(t=>f(t)&&!t.held&&!t.carried&&t.p.y>-1).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];
    const food=near(t=>t.cat==='fruit'&&t.age>.35);if(food)return this.go('toEat',{item:food});
    if(G.held?.cat==='ball'||G.held?.cat==='disc')return this.go('watch',{item:G.held});
    const flying=near(t=>(t.cat==='ball'||t.cat==='disc')&&t.thrown);if(flying)return this.go('fetch',{item:flying});
    if(G.bubs.length&&!this.off('bub'))return this.go('bubble');
    if(G.music&&!this.off('dance'))return this.go('dance');
    if((G.world.target===1||S.rest<14)&&this.awake<=0&&S.rest<99)return this.go('toBed');
    const tower=G.things.filter(t=>t.cat==='block'&&!t.held&&t.p.y>height(t.p.x,t.p.z)+.45)[0];if(tower&&!this.off('block'))return this.go('stalk',{item:tower});
    if(G.world.target===1&&this.awake<=0&&S.rest<99.5)return this.go('toBed');
    // nobody is doing anything with it: every now and then it comes and asks for its child
    if(this.awake<38&&!this.off('hey')&&!G.fun?.next&&S.rest>15){this.rest('hey',rand(14,24));const K=['glass','glass','sing','tail','hop'].filter(k=>k!==this.last);const q=near(t=>t.cat==='ball');if(q&&Math.random()<.4){sfx.ask();return this.go('fetch',{item:q})}this.last=pick(K);const f=this.front(2.3);return this.go('hey',{w:this.last,x:f.x,z:f.z})}
    const o=['look','look','sit','sit','wander','wander','wander','scratch','stretch'];if(G.tramp&&!this.off('tramp'))o.push('tramp','tramp');const ball=near(t=>t.cat==='ball');if(ball&&!this.off('ball'))o.push('nudge','nudge');if(S.fun<60)o.push('butterfly','zoom');o.push('butterfly');
    const c=pick(o);if(c==='wander'){for(let i=0;i<20;i++){const x=rand(-5.5,5),z=rand(-3.2,5.2);if(G.solids().every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8))return this.go('wander',{x,z})}}
    if(c==='tramp')return this.go('toTramp');if(c==='nudge')return this.go('nudge',{item:ball});if(c==='butterfly')return this.go('butterfly',{f:pick(G.world.flies)});if(c==='zoom')return this.go('zoom',{n:1});this.go('idle');this.idleKind=c}
  // something the pet should drop everything for
  interrupt(){const G=this.G;if(this.busy()||/petted|zoom|float|jolt|beam|game/.test(this.s))return false;if(this.s==='sleep'){return false}const it=this.d.item;
    if(G.held?.cat==='fruit'&&this.s!=='beg')return true;if(/toEat|beg|fetch/.test(this.s))return false;
    if(G.things.some(t=>!t.held&&!t.carried&&((t.cat==='fruit'&&t.age>.35)||(t.thrown&&(t.cat==='ball'||t.cat==='disc')))))return true;
    if((G.held?.cat==='ball'||G.held?.cat==='disc')&&this.s!=='watch')return true;
    return/idle|wander|come|butterfly|gaze|hey/.test(this.s)&&((G.bubs.length&&!this.off('bub'))||(G.music&&!this.off('dance')))}
  update(dt){const G=this.G,p=this.pet,T=p.T,S=G.save;this.t+=dt;this.awake=Math.max(0,this.awake-dt);let sp=0;
    if(!/trick|beam/.test(this.s)){p.flipA=0;p.rollA=0;p.spin=0}
    if(this.interrupt())this.think();
    const d=this.d,t=this.t; // read after any change of mind
    const moving=(x,z,s,st)=>{sp=1;return this.walk(x,z,s,st,dt)};
    switch(this.s){
    case'idle':{const k=this.idleKind;/* a pixel hop that was cut short must not leave it invisible */if(t>.2&&p.popT===0)p.popT=1;p.look=G.camera.position;if(k==='sit'){T.sit=1;T.wag=.6;if(t>1)T.hz=Math.sin(t*.9)*.18}else if(k==='look'){p.look=null;T.hy=Math.sin(t*1.1)*.7;T.hx=Math.sin(t*.7)*.12}else if(k==='scratch'){T.sit=1;T.hz=.38;T.hy=.3;T.paw=clamp(Math.sin(t*1.3)*3);p.mood='happy'}else if(k==='stretch'){T.pitch=.32*clamp(Math.sin(t*1.1)*2);T.stretch=clamp(Math.sin(t*1.1)*2);T.hx=-.3*T.stretch;p.mood='closed'}
      if(S.rest<25)p.mood='sleepy';else if(S.food<20||S.fun<15){p.mood='sad';T.ear=.7}
      if(t>rand(3,6))this.think();break}
    case'wander':{if(d.x===undefined||moving(d.x,d.z,1.25,.25)||t>9){this.go('idle');this.idleKind=pick(['look','sit','scratch'])}break}
    case'come':{p.mood='happy';T.ear=-.15;T.wag=2.4;if(moving(d.x,d.z,3.6,.4)||t>6){sfx.yip();G.fx.emit('heart',p.headPos(a),2);this.go('idle');this.idleKind='sit'}break}
    // look at me! It comes up to the glass and waves, sings, chases its tail or hops about
    case'hey':{p.look=G.camera.position;p.mood='happy';T.wag=2.2;if(!this.k){if(moving(d.x,d.z,2.6,.35)||t>5){this.k=1;this.t=0;p.speed=0}break}if(d.w!=='tail')this.face(dt);
      if(d.w==='glass'){T.sit=1;T.hz=t<1.2?.32:-.28;T.paw=t>.5&&t<4.2?.75+.25*Math.sin(t*11):0;p.mood=t<1.4?'wow':t<4.2?'happy':'love';if(this.k===1&&t>.5){this.k=2;sfx.ask()}if(this.k===2&&t>2.4){this.k=3;sfx.giggle();G.fx.emit('heart',p.headPos(a),3,{out:.7})}if(t>5.4){this.go('idle');this.idleKind='sit'}}
      else if(d.w==='sing'){T.sit=.5;const n=Math.floor(t/.42),u=t/.42%1;T.jaw=n<9?Math.sin(u*Math.PI)*.8:0;T.hx=-.18;T.roll=Math.sin(t*3.7)*.09;T.hz=Math.sin(t*3.7)*.2;if(n!==d.n&&n<9){d.n=n;sfx.hum?.(n);G.fx.emit(pick(['note1','note2','note3']),p.mouth(b),1,{size:.32,up:1,life:1.5,spread:.2})}if(t>4.4){sfx.love();this.go('giggle')}}
      else if(d.w==='tail'){p.look=null;const e=clamp(t/2.6),q=e*e*(3-2*e);p.spin=q*TAU*3;T.hy=.75*(1-smooth(.85,1,e));T.ear=.4;p.mood=e<1?'focus':'dizzy';T.y=e<1?.06*Math.abs(Math.sin(t*9)):0;if(!d.n){d.n=1;sfx.yip()}if(e>=1){T.roll=Math.sin(t*7)*.16;if(d.n===1){d.n=2;sfx.aww();G.fx.emit('star',p.headPos(a),5,{out:.9})}}if(t>4){p.spin=0;this.go('giggle')}}
      else{p.mood='star';if(!p.air&&t>(d.n||0)){d.n=t+.75;d.h=(d.h||0)+1;p.jump(d.h===4?4.4:2.9);if(d.h===4)sfx.boing();else sfx.yip()}if(t>3.1){this.go('giggle')}}break}
    case'beg':{const h=G.held;if(!h||h.cat!=='fruit'){this.go('idle');this.idleKind='look';t>.5&&0;break}p.look=h.p;T.wag=2.2;p.mood='star';const m=p.mouth(b),dd=Math.hypot(h.p.x-p.pos.x,h.p.z-p.pos.z);if(m.distanceTo(h.p)<.5&&!p.air){h.held=false;G.held=null;G.dragEnd?.();this.eat(h);break}if(dd>.95)moving(h.p.x,h.p.z,3,.85);else{this.turn(h.p.x,h.p.z,dt,9);T.sit=1;T.jaw=.45+.15*Math.sin(t*9);T.paw=.5}if(!this.k&&t>.2){this.k=1;sfx.ask()}break}
    case'toEat':{const i=d.item;if(!i.live||i.held||t>14){this.think();break}p.look=i.p;p.mood='wow';if(moving(i.p.x,i.p.z,3.2,.88)){if(this.turn(i.p.x,i.p.z,dt,10)&&(i.rest||t>4))this.eat(i)}break}
    case'eat':{const i=d.item;p.speed=damp(p.speed,0,12,dt);const m=p.mouth(b);i.p.lerp(m,1-Math.exp(-dt*12));T.sit=.7;this.face(dt);const c=t-.45,n=Math.floor(c/.5);p.mood=n%2?'happy':'open';T.jaw=c<0?.9:Math.max(0,Math.sin(c/.5*TAU))*.9;i.o.visible=n<3;i.s=lerp(1,.35,clamp((n+1)/3));if(n>this.k&&n<4){this.k=n;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06});p.sq.v-=1.5}if(this.k===0&&c>0&&!d.b){d.b=1;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06})}if(c>1.75){sfx.gulp();i.remove();this.ate(i.type)}break}
    case'jolt':sp=1;jolted(this,dt);break;
    case'game':break;
    // something wonderful is going on: it has to be watched. The one who lifts the pet up also puts it down again
    case'gaze':{p.look=d.at;p.mood=t<1.1?'wow':d.mood||'star';T.wag=2.6;T.sit=t>1.1&&!p.air&&t%3.2>1.6?.8:0;this.turn(d.at.x,d.at.z,dt,4);if(t>(d.hop||.9)&&!p.air){d.hop=t+rand(1.3,2.4);p.jump(2.7);if(Math.random()<.5)sfx.yip()}if(t>d.len){sfx.giggle();this.go('giggle')}break}
    case'beam':{p.look=d.at||null;p.mood=d.mood||'wow';T.y=d.y||0;T.ear=-.2;T.wag=1.6;T.roll=Math.sin(t*2.1)*.12;T.pitch=Math.sin(t*1.7)*.1;p.spin=d.spin||0;if(t>20)this.go('idle');break}
    case'effect':this.effect(dt);break;
    case'petted':{p.mood=t>2.4?'love':'happy';T.sit=.6;T.wag=1.8;T.ear=.55;T.hz=(this.where?.x||0)*.3;T.hx=-.12+Math.sin(t*5)*.04;T.roll=Math.sin(t*5)*.03;this.face(dt);if(G.t-(this.touch||0)>.7){if(t>1.4)sfx.love();this.go('idle');this.idleKind='sit'}break}
    case'giggle':{p.mood='happy';T.wag=2.6;this.face(dt);T.hz=Math.sin(t*16)*.1;if(t>.9){this.go('idle');this.idleKind='sit'}break}
    case'sneeze':{p.mood=t<.55?'dizzy':t<.8?'closed':'happy';T.hx=t<.55?-.4:t<.8?.5:0;T.jaw=t<.7?.6:0;if(!this.k){this.k=1;sfx.sneeze()}if(t>.55&&this.k===1){this.k=2;p.sq.v-=5;G.fx.emit('spark',p.mouth(b),8,{out:1.4,size:.14,life:.6})}if(t>1.5){this.go('idle');this.idleKind='sit'}break}
    case'watch':{const h=G.held;if(!h){this.go('idle');this.idleKind='look';this.t=1;break}p.look=h.p;p.mood='focus';T.pitch=.12;T.wag=2.4;T.roll=Math.sin(t*13)*.05;this.turn(h.p.x,h.p.z,dt);break}
    case'fetch':{const i=d.item;if(!i.live||i.held||t>14){this.think();break}p.look=i.p;p.mood='focus';const lead=i.cat==='disc'&&i.fly?.4:.15,x=i.p.x+i.v.x*lead,z=i.p.z+i.v.z*lead,m=p.mouth(b),near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z),hi=i.p.y-p.pos.y;
      if(inside(x,z,.7))moving(x,z,4.7,.3);else this.turn(x,z,dt);if(hi>1&&hi<2.7&&near<1.3&&!p.air&&i.age>.5){p.jump(4.4+hi*.5);sfx.yip()}
      if(i.age>.4&&(m.distanceTo(i.p)<.55||(near<.75&&hi<.75))){const air=p.air;i.carried=true;i.thrown=false;i.fly=false;sfx.pop();G.fx.emit(air?'star':'spark',m,air?9:4,{size:.2,out:1});G.gain(air?6:4,{fun:air?14:9,rest:-1.5});if(air)G.say('What a catch!');const f=this.front(1.9);this.go('carry',{item:i,x:f.x,z:f.z})}
      else if(Math.hypot(i.p.x-POND.x,i.p.z-POND.z)<POND.r&&near<2.4){p.speed*=.8;T.pitch=.15}break}
    case'carry':{const i=d.item;p.mood='happy';T.jaw=.5;T.wag=2.4;T.hx=-.12;i.p.copy(p.head.localToWorld(b.set(0,i.cat==='ball'?-.37:-.25,i.cat==='ball'?.76:.8)));if(i.cat==='disc')i.o.quaternion.copy(p.root.quaternion);if(!i.live||i.held){i.carried=false;this.go('idle');break}if(moving(d.x,d.z,3.1,.35)||t>7){if(this.face(dt)||t>8){this.drop();sfx.chirp();this.rest('ball',14);this.go('await',{item:i})}}break}
    case'await':{p.mood=t<1?'happy':'star';p.look=G.camera.position;T.sit=1;T.wag=2.2;this.face(dt);if(t>5)this.go('idle');break}
    case'nudge':{const i=d.item;if(!i.live||i.held||t>8){this.go('idle');break}p.look=i.p;p.mood='focus';if(moving(i.p.x,i.p.z,2.6,.62)){i.v.set(Math.sin(p.yaw)*2.6,2.4,Math.cos(p.yaw)*2.6);i.rest=false;p.sq.v+=3;sfx.bounce(.5);if(++this.k>2){this.rest('ball',18);G.gain(0,{fun:4});this.go('idle')}}break}
    case'bubble':{const c=G.bubs.filter(q=>q.age>.6).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];p.mood='wow';T.wag=2.2;if(!G.bubs.length||t>25){this.rest('bub',G.bubs.length?8:0);G.gain(3,{fun:5});sfx.giggle();this.go('giggle');break}if(!c)break;p.look=c.p;const near=Math.hypot(c.p.x-p.pos.x,c.p.z-p.pos.z),hi=c.p.y-p.pos.y;moving(c.p.x,c.p.z,2.7,.35);if(near<.7&&!p.air&&hi>1.2)p.jump(clamp(2.4+hi*1.25,3,5.6));if(t>(d.next||.5))for(const q of G.bubs)if(q.age>.8&&q.p.distanceTo(p.headPos(a))<.5+q.r){d.next=t+.4;q.pop();G.gain(1,{fun:2});p.mood='happy';break}break}
    case'dance':{if(!G.music||t>16){this.rest('dance',G.music?5:0);if(t>4)G.gain(4,{fun:8});this.go('idle');break}const m=G.music,x=m.x+1,z=m.z+1.7;if(!this.k){if(moving(x,z,3,.4)||t>5)this.k=1;else p.look=a.set(m.x,.6,m.z);break}this.dance(dt);break}
    case'stalk':{const i=d.item;p.look=i.p;p.mood='focus';const near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);if(!i.live||t>10){this.rest('block',12);this.go('idle');break}if(!this.k){if(moving(i.p.x,i.p.z,2.2,1.9)&&this.turn(i.p.x,i.p.z,dt)){this.k=1;this.t=0}break}
      if(this.k===1){T.pitch=.22;T.roll=Math.sin(t*22)*.07;T.y=-.05;T.wag=3;if(t>1.1){this.k=2;p.jump(3.1);sfx.yip()}break}moving(i.p.x,i.p.z,4.6,.3);if(near<.75||t>2.4){sfx.crash();for(const q of G.things)if(q.cat==='block'){const dx=q.p.x-p.pos.x,dz=q.p.z-p.pos.z,l=Math.hypot(dx,dz)+.1;if(l<1.5){q.v.set(dx/l*rand(2,4)+Math.sin(p.yaw)*1.5,rand(2,4.6),dz/l*rand(2,4)+Math.cos(p.yaw)*1.5);q.spin.set(rand(-9,9),rand(-9,9),rand(-9,9));q.rest=false}}G.fx.emit('star',i.p,8,{out:1.6,up:1.6});G.gain(5,{fun:14,rest:-2});G.say('CRASH! Again, again!');this.rest('block',14);this.go('giggle')}break}
    case'toTramp':{const m=G.tramp;if(!m){this.go('idle');break}p.look=a.set(m.x,.4,m.z);if(!this.k){if(moving(m.x,m.z,2.8,1.5)||t>7){this.k=1;d.fx=p.pos.x;d.fz=p.pos.z;this.t=0;p.jump(4.4);sfx.yip()}}else{const e=clamp(t/.55);p.pos.x=lerp(d.fx,m.x,e);p.pos.z=lerp(d.fz,m.z,e);p.speed=0;if(!p.air&&t>.4)this.go('tramp')}break}
    case'tramp':{const m=G.tramp;if(!m){this.go('idle');break}p.speed=0;p.pos.x=damp(p.pos.x,m.x,8,dt);p.pos.z=damp(p.pos.z,m.z,8,dt);p.mood=p.vy>0?'star':'happy';T.wag=2.5;this.face(dt);if(!p.air){if(this.k>=6){const f=p.ahead(2,a);if(!d.out){d.out=1;d.ax=f.x;d.az=f.z;this.t=0;p.jump(4.2)}else{this.rest('tramp',22);G.gain(5,{fun:16,rest:-4});this.go('giggle')}}else{this.k++;p.jump(4.4+this.k*.55);sfx.boing();m.kick=1;d.trick=this.k===3||this.k===5?1:this.k===4?2:0;d.v=p.vy}}
      if(d.out){p.pos.x=lerp(m.x,d.ax,clamp(t/.55));p.pos.z=lerp(m.z,d.az,clamp(t/.55))}else if(p.air&&d.trick){const e=clamp((d.v-p.vy)/(2*d.v)),q=e*e*(3-2*e)*TAU;if(d.trick===1)p.flipA=-q;else p.spin=q*2}break}
    case'butterfly':{const f=d.f;if(!f.visible||t>7){this.go('idle');this.idleKind='sit';break}p.look=f.position;p.mood='wow';T.wag=2;const n=Math.hypot(f.position.x-p.pos.x,f.position.z-p.pos.z);if(inside(f.position.x,f.position.z,1.4))moving(f.position.x,f.position.z,1.9,.5);if(n<.9&&!p.air&&t>1.5&&Math.random()<dt*2){p.jump(3.4);sfx.yip()}break}
    case'zoom':{p.mood=d.hot?'dizzy':'star';T.jaw=d.hot?.8:.3;T.ear=.6;const an=(d.a??(d.a=Math.atan2(p.pos.z,p.pos.x)))+.55,x=Math.cos(an)*3.1-.3,z=Math.sin(an)*2.6+1.2;if(moving(x,z,d.hot?6.4:4.6,.75))d.a=an;if(d.hot&&Math.random()<dt*26)G.fx.emit(Math.random()<.6?'fire':'smoke',p.mouth(b),1,{size:.24,up:.9,life:.5,grow:1});if(t>(d.hot?5:3)){G.gain(2,{fun:6});this.go('giggle')}break}
    case'toBed':{p.mood='sleepy';if(moving(BED.x,BED.z,1.3,.18)||t>12){p.speed=0;sfx.yawn();this.go('sleep')}else T.hx=.15;break}
    case'sleep':{p.mood='closed';T.lie=clamp(t);T.hx=.28*T.lie;T.hz=.22*T.lie;T.wag=.05;T.ear=.8;p.pos.x=damp(p.pos.x,BED.x,3,dt);p.pos.z=damp(p.pos.z,BED.z,3,dt);p.yaw+=angDiff(p.yaw,.35)*(1-Math.exp(-dt*2));S.rest=Math.min(100,S.rest+dt*1.1);if(t-this.k>2.6){this.k=t;G.fx.emit('z',p.headPos(b).add(a.set(.3,.5,0)),1,{size:.32,up:.45,out:.2,life:2.4,spread:.05});sfx.snore()}if(G.world.target===0&&S.rest>=96||this.awake>0){sfx.yawn();G.gain(3,{});this.awake=30;this.go('idle');this.idleKind='stretch'}break}
    case'trick':this.doTrick(dt);break}
    if(!sp)p.speed=damp(p.speed,0,12,dt);
    if(this.s!=='game')this.keep(/ramp/.test(this.s));if(this.hint>0)this.hint-=dt}
  // never walk through scenery or off the edge
  keep(on){const p=this.pet;if(!on)for(const c of this.G.solids()){const dx=p.pos.x-c.x,dz=p.pos.z-c.z,q=Math.hypot(dx,dz),m=c.r+.42*p.big;if(q<m&&q>0){p.pos.x=c.x+dx/q*m;p.pos.z=c.z+dz/q*m}}
    const r=Math.hypot(p.pos.x,p.pos.z);if(!inside(p.pos.x,p.pos.z,.9)){p.pos.x-=p.pos.x/r*.05;p.pos.z-=p.pos.z/r*.05}}
  dance(dt){const p=this.pet,T=p.T,now=performance.now()/1000,ph=clamp((now-beat.t)/.5),n=beat.n,b4=Math.floor(n/4)%4;p.mood=b4===3?'love':'happy';T.wag=2.6;this.face(dt);T.y=Math.abs(Math.sin(ph*Math.PI))*.11;const s=n%2?1:-1;if(b4===0){T.roll=s*.17;T.hz=-s*.28}else if(b4===1){T.hy=s*.6;T.paw=n%2;T.roll=s*.1}else if(b4===2){p.spin=((n%4+ph)/4)*TAU}else{T.sit=n%2;T.hx=-.25;T.ear=n%2?.8:-.1}if(n!==this.bn){this.bn=n;this.G.fx.emit(pick(['note1','note2','note3']),p.headPos(b),1,{size:.34,up:1.1,spread:.6,life:1.4})}}
  doTrick(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,n=this.d.n,K=TRICK[n],e=clamp(t/K.len),fin=()=>{if(this.k===9)return;this.k=9;p.flipA=p.rollA=p.spin=0;const fresh=!this.off('t'+n);G.gain(fresh?5:1,{fun:8,rest:-2});this.rest('t'+n,25);sfx.star();G.fx.emit('star',p.headPos(a),7,{out:1.2,up:1.2});this.go('giggle')};
    p.speed=0;this.face(dt);p.look=G.camera.position;p.mood='happy';T.wag=2;
    if(n==='spin'){p.look=null;const q=e*e*(3-2*e);p.spin=q*TAU*2;T.y=.12*Math.sin(e*Math.PI);T.ear=.6;if(!this.k){this.k=1;sfx.whoosh()}}
    else if(n==='wave'){T.sit=1;T.paw=1;T.hz=.2}
    else if(n==='roll'){p.look=null;T.lie=e<.9?1:0;const q=clamp((t-.35)/.95);p.rollA=q*q*(3-2*q)*TAU;T.y=.25*Math.sin(q*Math.PI);if(!this.k&&t>.35){this.k=1;sfx.giggle()}}
    else if(n==='flip'){p.look=null;if(t<.3){T.y=-.08;T.pitch=.12;p.mood='focus'}else{if(!this.k){this.k=1;p.jump(6.2);sfx.boing()}const q=clamp((t-.36)/.68);p.flipA=-q*q*(3-2*q)*TAU}}
    else if(n==='dance'){if(!G.music&&!this.k){this.k=1;G.playTune(true)}this.dance(dt);if(e>=1&&!G.music)G.playTune(false)}
    else if(n==='pixel'){if(!this.k){this.k=1;for(let i=0;i<40;i++){const x=rand(-4,3),z=rand(-1.5,4.5);if(Math.hypot(x-p.pos.x,z-p.pos.z)>2&&G.solids().every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8)){this.d.x=x;this.d.z=z;break}}this.d.x??=0;this.d.z??=1;sfx.glitch();G.fx.scatter(p.pos,a.set(this.d.x,height(this.d.x,this.d.z),this.d.z));p.popT=0}if(t>.35&&this.k===1){this.k=2;p.pos.x=this.d.x;p.pos.z=this.d.z;p.ground=undefined}if(t>.95&&this.k===2){this.k=3;p.popT=1;p.pop.v=9;sfx.yip()}p.mood='star'}
    else if(n==='tornado'){p.look=null;const q=e*e*(3-2*e);p.spin=q*TAU*6;T.y=.55*Math.sin(e*Math.PI);T.ear=.8;p.mood='star';if(!this.k){this.k=1;sfx.whoosh()}if(this.k===1&&t>1){this.k=2;sfx.whoosh()}if(Math.random()<dt*34){const r=t*13;p.bodyPos(a);a.x+=Math.cos(r)*.75;a.z+=Math.sin(r)*.75;G.fx.emit(pick(['spark','star']),a,1,{spread:.1,size:.2,up:1.2})}}
    else if(n==='rainbow'){if(!this.k){this.k=1;p.fxPrism=12;sfx.level();p.jump(4)}T.sit=t>.9?1:0;T.hx=-.2;p.mood='star';if(Math.random()<dt*16)G.fx.emit(pick(['star','spark','heart']),p.bodyPos(a),1,{spread:.8,size:.22,up:1.3})}
    else if(n==='fire'){T.sit=1;T.paw=Math.sin(t*9)>0?1:.4;T.hx=-.35;p.mood='star';const k=Math.floor(t/.36);if(k!==this.k&&t<3.2){this.k=k;(k%2?sfx.pop:sfx.star)();p.headPos(a);a.x+=rand(-1.3,1.3);a.y+=rand(.7,1.5);a.z+=rand(-.5,.3);G.fx.emit(['star','heart','spark'][Math.max(0,k)%3],a,9,{spread:.06,out:1.9,up:.5,g:1.1,size:.24,life:1.1})}}
    if(e>=1)fin()}
  eat(i){i.held=false;i.carried=true;this.go('eat',{item:i})}
  ate(type){const G=this.G,S=G.save,F=FRUIT[type],p=this.pet,fav=S.fav===type;S.eaten[type]=(S.eaten[type]||0)+1;G.gain(fav?14:7,{food:F.food,fun:F.fun+(fav?12:0),rest:F.rest||0});G.fx.emit('heart',p.headPos(a),fav?12:4,{out:.8});if(fav){sfx.love();G.say(S.foundFav?`${F.name}! The best one!`:`${S.name} LOVES ${F.name}! That's the favourite!`);S.foundFav=true}else G.say(F.note);G.fruitChanged?.();G.granted?.('fruit'+type);this.go('effect',{type})}
  effect(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,k=this.d.type;p.look=G.camera.position;p.mood='happy';this.face(dt);T.wag=2;const end=s=>{if(t>s){this.go('idle');this.idleKind='sit'}};const once=(at,f)=>{if(t>=at&&this.k<=at){this.k=at+.001;f()}};
    if(k==='sunplum'){once(0,()=>{sfx.star();p.jump(3.2);G.fx.emit('star',p.headPos(a),14,{out:1.6,up:1.4})});p.mood='star';p.look=null;p.spin=smooth(0,1,t/.9)*TAU;end(1.6)}
    else if(k==='fizzgrape'){once(0,()=>sfx.fizz());p.mood=t<.6?'wow':'happy';T.y=t<3.6?.95:0;T.roll=Math.sin(t*2)*.16;T.pitch=Math.sin(t*1.6)*.12;if(t<3.4&&Math.random()<dt*7)G.puffBubble(p.mouth(a));if(!this.d.h&&t>1.6){this.d.h=1;sfx.giggle()}end(4.6)}
    else if(k==='frostfig'){once(0,()=>{sfx.brr();p.fxFreeze=3});p.mood=t<2.6?'dizzy':'happy';if(t<2.8){T.roll=Math.sin(t*48)*.12;T.jaw=.4;T.ear=.8;if(Math.random()<dt*24)G.fx.emit('snow',p.mouth(a),1,{size:.17,up:.1,g:.5,life:1.3,out:.35,vel:b.set(Math.sin(p.yaw)*1.4,0,Math.cos(p.yaw)*1.4),grow:.8})}end(3.6)}
    else if(k==='cinderpepper'){p.mood='wow';T.ear=-.2;T.jaw=.9;T.roll=Math.sin(t*40)*.05;once(0,()=>sfx.fire());if(Math.random()<dt*24)G.fx.emit('fire',p.mouth(a),1,{size:.24,up:.5,life:.5,grow:1.2,vel:b.set(Math.sin(p.yaw)*1.8,0,Math.cos(p.yaw)*1.8)});if(t>.9)this.go('zoom',{hot:1})}
    else if(k==='moonpear'){once(0,()=>sfx.yawn());p.mood='sleepy';T.jaw=clamp(Math.sin(t*1.8)*1.2);T.hx=-.2;T.sit=1;if(Math.random()<dt*5)G.fx.emit('spark',p.headPos(a),1,{size:.18,spread:.7});if(t>2){this.awake=0;G.save.rest=Math.min(G.save.rest,88);this.go('toBed')}}
    else{once(0,()=>{p.fxPrism=14;sfx.level();p.jump(3)});p.mood='star';if(Math.random()<dt*14)G.fx.emit(pick(['star','spark','heart']),p.bodyPos(a),1,{spread:.8,size:.2});end(2.2)}}
}
