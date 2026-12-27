// What the big kitten decides to do, moment to moment.
import {TAU,V3,clamp,lerp,damp,rand,pick,angDiff,smooth} from './util.js';
import {height,inside,BED,POND} from './world.js';
import {FRUIT} from './items.js';
import {sfx,beat} from './audio.js';
import {ANTIC,FEEL,feel,chooseAntic,pers} from './antics.js';
export const TRICK={hug:{name:'Big hug',len:2.7},belly:{name:'Belly rub',len:1},knead:{name:'Biscuits',len:5},jelly:{name:'Wobble',len:2.6},loaf:{name:'Be a loaf',len:5},pose:{name:'Pose',len:4},spin:{name:'Twirl',len:1.1},dance:{name:'Dance',len:5},flip:{name:'Backflip',len:1.3},pixel:{name:'Sprinkles',len:4.5}};
const a=new V3(),b=new V3();
export class Brain{constructor(G,pet){this.G=G;this.pet=pet;this.go('idle');this.idleKind='look';this.awake=0;this.cool={};this.hint=0}
  go(s,d={}){this.s=s;this.t=0;this.d=d;this.k=0}
  off(k){return(this.cool[k]||0)>this.G.t}
  rest(k,s){this.cool[k]=this.G.t+s}
  busy(){return/trick|eat$|effect|tramp|carry|boxin/.test(this.s)}
  bubs(){return this.G.bubs.filter(b=>!b.own)}
  get me(){return{name:this.G.save.name,pers:this.G.save.pers}}
  calm(){this.go('idle');this.idleKind='sit'}
  antic(n){if(this.d.item?.carried)return;this.last=n;this.go('antic',{n,s:{n:-1}});if(Math.random()<.5)this.G.say(`${this.G.save.name} ${ANTIC[n].say}`)}
  // walk towards a point, steering round trees and ponds; true once there
  walk(x,z,sp,stop,dt){const p=this.pet,dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<stop){p.speed=damp(p.speed,0,14,dt);return true}
    let ux=dx/d,uz=dz/d;for(const c of this.G.solids()){const cx=c.x-p.pos.x,cz=c.z-p.pos.z,cd=Math.hypot(cx,cz),f=(cx*ux+cz*uz)/cd;if(cd<c.r+1.15&&f>.1&&cd<d+c.r){const s=(cx*uz-cz*ux)>0?-1:1,w=smooth(c.r+1.15,c.r+.45,cd)*1.7;ux+=(-cz/cd*-s)*w;uz+=(cx/cd*-s)*w}}
    const want=Math.atan2(ux,uz),da=angDiff(p.yaw,want);p.yaw+=da*(1-Math.exp(-dt*(5+sp*1.6)));const face=Math.max(.12,Math.cos(da));p.speed=damp(p.speed,Math.min(sp,.5+(d-stop)*3.2)*face,7,dt);
    p.pos.x+=Math.sin(p.yaw)*p.speed*dt;p.pos.z+=Math.cos(p.yaw)*p.speed*dt;this.stepT=(this.stepT||0)+p.speed*dt;if(this.stepT>.42){this.stepT=0;sfx.step();if(p.speed>2.6)this.G.fx.emit('puff',a.set(p.pos.x,p.pos.y+.06,p.pos.z),1,{size:.24,life:.5,up:.4})}return false}
  turn(x,z,dt,k=6){const p=this.pet,d=angDiff(p.yaw,Math.atan2(x-p.pos.x,z-p.pos.z));p.yaw+=d*(1-Math.exp(-dt*k));return Math.abs(d)<.25}
  face(dt){const c=this.G.camera.position;return this.turn(c.x,c.z,dt)}
  front(d=3.4){const c=this.G.camera.position,p=this.G.focus,x=c.x-p.x,z=c.z-p.z,l=Math.hypot(x,z)||1;a.set(p.x+x/l*Math.min(d,l-3),0,p.z+z/l*Math.min(d,l-3));const r=Math.hypot(a.x,a.z);if(r>6.6)a.multiplyScalar(6.6/r);if(Math.hypot(a.x-POND.x,a.z-POND.z)<2.6)a.x-=2.4;return a}
  call(){if(this.busy())return;this.awake=45;if(this.s==='carry')return;const f=this.front(1.4);this.go('come',{x:f.x,z:f.z})}
  trick(n){this.awake=45;if(this.s==='eat'||this.s==='trick')return;if(this.d.item?.carried)this.drop();if(n==='belly'){this.touch=this.G.t;this.go('belly');this.G.say('Tummy time! Rub, rub, rub!');return}this.go('trick',{n,s:{n:-1}})}
  drop(){const i=this.d.item;if(i){i.launch({x:Math.sin(this.pet.yaw)*1.1,y:1.6,z:Math.cos(this.pet.yaw)*1.1});i.thrown=false;i.fly=false}}
  // a stroke, a long press, or a tap. part is where the finger landed
  petted(where){this.awake=45;this.touch=this.G.t;this.where=where;if(/petted|belly/.test(this.s)||(this.busy()&&!(this.s==='trick'&&/loaf|knead/.test(this.d.n))))return;if(/house|ride|hop|eat|born/.test(this.s))return;if(this.d.item?.carried)this.drop();this.go('petted')}
  squeeze(where){this.awake=45;this.touch=this.G.t;this.where=where;if(FEEL.test(this.s)&&this.s!=='petted'||this.busy()||/house|ride|hop|eat|born/.test(this.s))return;if(this.d.item?.carried)this.drop();this.go('squished')}
  boop(part){this.awake=45;const G=this.G,p=this.pet;if(this.busy())return;if(this.s==='sleep'){sfx.yawn();G.say(`${G.save.name} woke up!`);this.go('idle');return}G.gain(1,{fun:2});p.sq.v+=4;
    if(part==='nose'){G.say('Boop!');this.go('sneeze')}else if(part==='ear'){p.ears.forEach(e=>e.z.v+=9*e.s);sfx.squeak();this.antic('tilt')}else if(part==='paw'){sfx.squeak(1.2);G.fx.emit('heart',p.bodyPos(a),2);this.go('five')}else if(part==='belly'){this.touch=G.t;this.go('belly')}else{p.jump(2.6);sfx.mew();G.fx.emit('heart',p.headPos(a),2);this.go('giggle')}}
  hunt(dt,go){const G=this.G,p=this.pet,T=p.T,i=G.lure,d=this.d,q=p.baby?.62:1;if(!i?.live){if(this.k>0)sfx.chirp(p.pitch);this.go('idle');return}p.look=i.p;p.mood='focus';const n=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);d.st??=0;d.c??=0;
    if(d.st===0){if(n>1.55*q)go(i.p.x,i.p.z,3,1.4*q);else{this.turn(i.p.x,i.p.z,dt,10);T.pitch=.2;T.roll=Math.sin(this.t*23)*.08;T.y=-.04;T.wag=3;T.ear=-.2;d.w=(d.w||0)+dt;if(d.w>(d.need||.7)){d.st=1;d.w=0;d.need=rand(.5,1.1);d.at=this.t;p.jump(p.baby?3:4.3);if(Math.random()<.6)sfx.yip(p.pitch)}}}
    else if(d.st===1){if(inside(i.p.x,i.p.z,.7))go(i.p.x,i.p.z,4.8*q,.15);const near=p.mouth(b).distanceTo(i.p)<.62*Math.max(.75,q);if(near){d.st=2;d.at=this.t;d.c++;sfx.pop();p.sq.v+=5;G.fx.emit('star',i.p,7,{out:1.2,size:.2});G.gain(2,{fun:5});if(d.c===3)G.say(`${this.me.name} is a mighty hunter!`)}else if(!p.air&&this.t-d.at>.8)d.st=0}
    else{p.mood='star';T.sit=.7;T.paw=1;this.turn(i.p.x,i.p.z,dt,9);if(this.t-d.at>.8)d.st=0}}
  think(){const G=this.G,S=G.save,p=this.pet;
    if(G.held?.cat==='fruit')return this.go('beg',{item:G.held});
    const near=f=>G.things.filter(t=>f(t)&&!t.held&&!t.carried&&t.p.y>-1).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];
    const food=near(t=>t.cat==='fruit'&&t.age>.35);if(food)return this.go('toEat',{item:food});
    if(G.lure)return this.go('hunt');if(G.held?.cat==='ball')return this.go('watch',{item:G.held});
    const flying=near(t=>t.cat==='ball'&&t.thrown);if(flying)return this.go('fetch',{item:flying});
    if(this.bubs().length&&!this.off('bub'))return this.go('bubble');
    if(G.music&&!this.off('dance'))return this.go('dance');
    if((G.world.target===1||S.rest<14)&&this.awake<=0&&S.rest<99)return this.go('toBed');
    const tower=G.things.filter(t=>t.cat==='block'&&!t.held&&t.p.y>height(t.p.x,t.p.z)+.45)[0];if(tower&&!this.off('block'))return this.go('stalk',{item:tower});
    if(G.world.target===1&&this.awake<=0&&S.rest<99.5)return this.go('toBed');
    if(G.box&&!this.off('box'))return this.go('boxin');
    // mostly silly things, picked to suit her personality
    if(Math.random()<.56)return this.antic(chooseAntic(S.pers,this.last));
    const o=['look','sit','wander','wander','butterfly','come'];if(G.tramp&&!this.off('tramp'))o.push('tramp','tramp');const ball=near(t=>t.cat==='ball');if(ball&&!this.off('ball'))o.push('nudge','nudge');if(S.pers==='zoomy')o.push('zoom','zoom');if(G.kits.length)o.push('lick','lick');if(near(t=>t.cat==='berry'))o.push('zoom');
    const c=pick(o);if(c==='wander'){for(let i=0;i<20;i++){const x=rand(-5.5,5),z=rand(-3.2,5.2);if(G.solids().every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8))return this.go('wander',{x,z})}}
    if(c==='tramp')return this.go('toTramp');if(c==='nudge')return this.go('nudge',{item:ball});if(c==='butterfly')return this.go('butterfly',{f:pick(G.world.flies)});if(c==='zoom')return this.go('zoom',{n:1});if(c==='come'){const f=this.front(1.6);return this.go('come',{x:f.x,z:f.z})}if(c==='lick'){const k=pick(G.kits.filter(k=>!/house|ride|hop/.test(k.s)));if(k)return this.go('lick',{kit:k})}this.go('idle');this.idleKind=c}
  // something the pet should drop everything for
  interrupt(){const G=this.G;if(this.busy()||/petted|squished|belly|zoom|float|hunt|meet|five/.test(this.s))return false;if(G.lure)return true;if(this.s==='sleep'){return false}const it=this.d.item;
    if(G.held?.cat==='fruit'&&this.s!=='beg')return true;if(/toEat|beg|fetch/.test(this.s))return false;
    if(G.things.some(t=>!t.held&&!t.carried&&((t.cat==='fruit'&&t.age>.35)||(t.thrown&&t.cat==='ball'))))return true;
    if(G.held?.cat==='ball'&&this.s!=='watch')return true;
    return/idle|wander|come|butterfly|antic/.test(this.s)&&((this.bubs().length&&!this.off('bub'))||(G.music&&!this.off('dance')))}
  update(dt){const G=this.G,p=this.pet,T=p.T,S=G.save;this.t+=dt;this.awake=Math.max(0,this.awake-dt);let sp=0;this.purr=0;p.hugT=G.squeezed||0;
    if(!/trick|antic/.test(this.s)){p.flipA=0;p.rollA=0;p.spin=0;p.moon=0}
    if(this.interrupt())this.think();
    const d=this.d,t=this.t; // read after any change of mind
    const pace=pers(S.pers).speed,moving=(x,z,s,st)=>{sp=1;return this.walk(x,z,s*pace,st,dt)};if(FEEL.test(this.s))feel(this,dt);
    switch(this.s){
    case'antic':{const A=ANTIC[d.n];this.purr=A.purr||0;if(A.run(p,T,t,d.s,G)){p.spin=0;p.moon=0;this.go('idle');this.idleKind='sit'}break}
    case'five':{p.look=G.camera.position;T.sit=1;T.paw=1;p.mood='happy';T.hz=.15;this.face(dt);if(t>.4&&!this.k){this.k=1;G.fx.emit('star',p.bodyPos(a),4,{out:1});sfx.chirp();G.say('High five!')}if(t>1.8)this.calm();break}
    case'hunt':this.hunt(dt,moving);break;
    case'lick':{const k=d.kit;if(!G.kits.includes(k)||/house|ride|hop/.test(k.s)||t>9){this.go('idle');break}const q=k.pet;p.look=q.headPos(b);if(!this.k){if(moving(q.pos.x,q.pos.z,2.2,1.28)){this.k=1;this.t=0;if(!FEEL.test(k.s)){k.go('idle');k.d.wait=2.6}}}else{this.turn(q.pos.x,q.pos.z,dt,8);T.pitch=.2;T.stretch=.45;T.hx=.3+Math.sin(t*9)*.14;T.blep=.5+.5*Math.sin(t*9);p.mood='closed';q.mood='love';this.purr=.6;if(t>.5&&this.k===1){this.k=2;q.sq.v-=3;sfx.mew(q.pitch);G.fx.emit('heart',q.headPos(a),4,{spread:.2})}if(t>2.3)this.calm()}break}
    case'meet':{const q=d.kit.pet;p.look=q.headPos(b);p.mood='love';T.wag=2.6;if(moving(d.x??q.pos.x,d.z??q.pos.z,3,d.x===undefined?1.4:.25)){this.turn(q.pos.x,q.pos.z,dt,8);T.hx=.1;if(!this.k){this.k=1;this.t=0;sfx.ask();G.fx.emit('heart',p.headPos(a),8,{out:1})}if(t>2.4)this.go('lick',{kit:d.kit})}else if(t>9)this.calm();break}
    case'boxin':{const m=G.box;if(!m){this.go('idle');break}p.look=a.set(m.x,.5,m.z);if(this.k===0){if(moving(m.x,m.z,2.8,1.55)||t>7){this.k=1;d.fx=p.pos.x;d.fz=p.pos.z;this.t=0;p.jump(4.6);sfx.yip()}}
      else if(this.k===1){const e=clamp(t/.55);p.pos.x=lerp(d.fx,m.x,e);p.pos.z=lerp(d.fz,m.z,e);p.speed=0;if(!p.air&&t>.4){this.k=2;this.t=0;sfx.squish();G.say('If it fits, she sits.')}}
      else{p.speed=0;p.pos.x=m.x;p.pos.z=m.z;p.look=G.camera.position;this.face(dt);const c=t%3.2,up=c>2.1;T.sit=1;T.tuck=1;T.y=up?.02:-.62;p.pos.x-=Math.sin(p.yaw)*.13;p.pos.z-=Math.cos(p.yaw)*.13;p.mood=up?'star':c<1.2?'open':'focus';T.hy=up?0:Math.sin(t*1.7)*.5;if(up&&this.n!==Math.floor(t/3.2)){this.n=Math.floor(t/3.2);sfx.mew();G.fx.emit('spark',p.headPos(a),5,{out:1});if(this.n===0)G.say('Peekaboo!')}if(t>9.8){this.rest('box',26);G.gain(3,{fun:8});this.k=1.5;const f=p.ahead(1.9,a);d.ax=f.x;d.az=f.z;this.go('hopout',{...d,x:p.pos.x,z:p.pos.z});p.jump(4.4)}}break}
    case'hopout':{const e=clamp(t/.55);p.speed=0;p.pos.x=lerp(d.x,d.ax,e);p.pos.z=lerp(d.z,d.az,e);if(e>=1&&!p.air)this.go('giggle');break}
    case'idle':{const k=this.idleKind;p.look=G.camera.position;if(k==='sit'){T.sit=1;T.wag=.6;if(t>1)T.hz=Math.sin(t*.9)*.18}else if(k==='look'){p.look=null;T.hy=Math.sin(t*1.1)*.7;T.hx=Math.sin(t*.7)*.12}else if(k==='scratch'){T.sit=1;T.hz=.38;T.hy=.3;T.paw=clamp(Math.sin(t*1.3)*3);p.mood='happy'}else if(k==='stretch'){T.pitch=.32*clamp(Math.sin(t*1.1)*2);T.stretch=clamp(Math.sin(t*1.1)*2);T.hx=-.3*T.stretch;p.mood='closed'}
      if(S.rest<25)p.mood='sleepy';else if(S.food<20||S.fun<15){p.mood='sad';T.ear=.7}
      if(t>rand(1.5,3.4))this.think();break}
    case'wander':{if(d.x===undefined||moving(d.x,d.z,1.25,.25)||t>9){this.go('idle');this.idleKind=pick(['look','sit','scratch'])}break}
    case'come':{p.mood='happy';T.ear=-.15;T.wag=2.4;if(moving(d.x,d.z,3.6,.4)||t>6){sfx.yip();G.fx.emit('heart',p.headPos(a),2);this.go('idle');this.idleKind='sit'}break}
    case'beg':{const h=G.held;if(!h||h.cat!=='fruit'){this.go('idle');this.idleKind='look';t>.5&&0;break}p.look=h.p;T.wag=2.2;p.mood='star';const m=p.mouth(b),dd=Math.hypot(h.p.x-p.pos.x,h.p.z-p.pos.z);if(m.distanceTo(h.p)<.5&&!p.air){h.held=false;G.held=null;G.dragEnd?.();this.eat(h);break}if(dd>.95)moving(h.p.x,h.p.z,3,.85);else{this.turn(h.p.x,h.p.z,dt,9);T.sit=1;T.jaw=.45+.15*Math.sin(t*9);T.paw=.5}if(!this.k&&t>.2){this.k=1;sfx.ask()}break}
    case'toEat':{const i=d.item;if(!i.live||i.held||t>14){this.think();break}p.look=i.p;p.mood='wow';if(moving(i.p.x,i.p.z,3.2,i.rest||t<1.2?.88:1.1)){if(this.turn(i.p.x,i.p.z,dt,10)&&(i.rest||t>1.4))this.eat(i)}break}
    case'eat':{const i=d.item;p.speed=damp(p.speed,0,12,dt);const m=p.mouth(b);i.p.lerp(m,1-Math.exp(-dt*12));T.sit=.7;this.face(dt);const c=t-.45,n=Math.floor(c/.5);p.mood=n%2?'happy':'open';T.jaw=c<0?.9:Math.max(0,Math.sin(c/.5*TAU))*.9;i.o.visible=n<3;i.s=lerp(1,.35,clamp((n+1)/3));if(n>this.k&&n<4){this.k=n;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06});p.sq.v-=1.5}if(this.k===0&&c>0&&!d.b){d.b=1;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06})}if(c>1.75){sfx.gulp();i.remove();G.granted?.('fruit'+i.type);this.ate(i.type)}break}
    case'effect':this.effect(dt);break;
    case'giggle':{p.mood='happy';T.wag=2.6;this.face(dt);T.hz=Math.sin(t*16)*.1;if(t>.9){this.go('idle');this.idleKind='sit'}break}
    case'sneeze':{p.mood=t<.55?'dizzy':t<.8?'closed':'happy';T.hx=t<.55?-.4:t<.8?.5:0;T.jaw=t<.7?.6:0;if(!this.k){this.k=1;sfx.sneeze()}if(t>.55&&this.k===1){this.k=2;p.sq.v-=5;G.fx.emit('spark',p.mouth(b),8,{out:1.4,size:.14,life:.6})}if(t>1.5){this.go('idle');this.idleKind='sit'}break}
    case'watch':{const h=G.held;if(!h){this.go('idle');this.idleKind='look';this.t=1;break}p.look=h.p;p.mood='focus';T.pitch=.12;T.wag=2.4;T.roll=Math.sin(t*13)*.05;this.turn(h.p.x,h.p.z,dt);break}
    case'fetch':{const i=d.item;if(!i.live||i.held||t>14){this.think();break}p.look=i.p;p.mood='focus';const lead=i.cat==='disc'&&i.fly?.4:.15,x=i.p.x+i.v.x*lead,z=i.p.z+i.v.z*lead,m=p.mouth(b),near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z),hi=i.p.y-p.pos.y;
      if(inside(x,z,.7))moving(x,z,4.7,.3);else this.turn(x,z,dt);if(hi>1&&hi<2.7&&near<1.3&&!p.air&&i.age>.5){p.jump(4.4+hi*.5);sfx.yip()}
      if(i.age>.4&&(m.distanceTo(i.p)<.55||(near<.75&&hi<.75))){const air=p.air;i.carried=true;i.thrown=false;i.fly=false;sfx.pop();G.fx.emit(air?'star':'spark',m,air?9:4,{size:.2,out:1});G.gain(air?6:4,{fun:air?14:9,rest:-1.5});if(air)G.say('What a catch!');const f=this.front();this.go('carry',{item:i,x:f.x,z:f.z})}
      else if(Math.hypot(i.p.x-POND.x,i.p.z-POND.z)<POND.r&&near<2.4){p.speed*=.8;T.pitch=.15}break}
    case'carry':{const i=d.item;p.mood='happy';T.jaw=.5;T.wag=2.4;T.hx=-.12;i.p.copy(p.head.localToWorld(b.set(0,i.cat==='ball'?-.37:-.25,i.cat==='ball'?.76:.8)));if(i.cat==='disc')i.o.quaternion.copy(p.root.quaternion);if(!i.live||i.held){i.carried=false;this.go('idle');break}if(moving(d.x,d.z,3.1,.35)||t>7){if(this.face(dt)||t>8){this.drop();sfx.chirp();this.rest('ball',14);this.go('await',{item:i})}}break}
    case'await':{p.mood=t<1?'happy':'star';p.look=G.camera.position;T.sit=1;T.wag=2.2;this.face(dt);if(t>5)this.go('idle');break}
    case'nudge':{const i=d.item;if(!i.live||i.held||t>8){this.go('idle');break}p.look=i.p;p.mood='focus';if(moving(i.p.x,i.p.z,2.6,.62)){i.launch({x:Math.sin(p.yaw)*2.6,y:2.4,z:Math.cos(p.yaw)*2.6});p.sq.v+=3;sfx.bounce(.5);if(++this.k>2){this.rest('ball',18);G.gain(0,{fun:4});this.go('idle')}}break}
    case'bubble':{const c=this.bubs().filter(q=>q.age>.6).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];p.mood='wow';T.wag=2.2;if(!this.bubs().length||t>25){this.rest('bub',this.bubs().length?8:0);G.gain(3,{fun:5});sfx.giggle();this.go('giggle');break}if(!c)break;p.look=c.p;const near=Math.hypot(c.p.x-p.pos.x,c.p.z-p.pos.z),hi=c.p.y-p.pos.y;moving(c.p.x,c.p.z,2.7,.35);if(near<.7&&!p.air&&hi>1.2)p.jump(clamp(2.4+hi*1.25,3,5.6));if(t>(d.next||.5))for(const q of G.bubs)if(q.age>.8&&q.p.distanceTo(p.headPos(a))<.5+q.r){d.next=t+.4;q.pop();G.gain(1,{fun:2});p.mood='happy';break}break}
    case'dance':{if(!G.music||t>16){this.rest('dance',G.music?5:0);if(t>4)G.gain(4,{fun:8});this.go('idle');break}const m=G.music,x=m.x+1,z=m.z+1.7;if(!this.k){if(moving(x,z,3,.4)||t>5)this.k=1;else p.look=a.set(m.x,.6,m.z);break}this.dance(dt);break}
    case'stalk':{const i=d.item;p.look=i.p;p.mood='focus';const near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);if(!i.live||t>10){this.rest('block',12);this.go('idle');break}if(!this.k){if(moving(i.p.x,i.p.z,2.2,1.9)&&this.turn(i.p.x,i.p.z,dt)){this.k=1;this.t=0}break}
      if(this.k===1){T.pitch=.22;T.roll=Math.sin(t*22)*.07;T.y=-.05;T.wag=3;if(t>1.1){this.k=2;p.jump(3.1);sfx.yip()}break}moving(i.p.x,i.p.z,4.6,.3);if(near<.75||t>2.4){sfx.crash();for(const q of G.things)if(q.cat==='block'){const dx=q.p.x-p.pos.x,dz=q.p.z-p.pos.z,l=Math.hypot(dx,dz)+.1;if(l<1.5){const k=1.5-l*.6;q.kick((dx/l*rand(1.5,3.2)+Math.sin(p.yaw)*2)*k,rand(1.6,4.4)*k,(dz/l*rand(1.5,3.2)+Math.cos(p.yaw)*2)*k,7)}}G.shake=.5;G.fx.emit('star',i.p,12,{out:2,up:2});G.gain(5,{fun:14,rest:-2});G.say('CRASH! Again, again!');this.rest('block',14);this.go('giggle')}break}
    case'toTramp':{const m=G.tramp;if(!m){this.go('idle');break}p.look=a.set(m.x,.4,m.z);if(!this.k){if(moving(m.x,m.z,2.8,1.5)||t>7){this.k=1;d.fx=p.pos.x;d.fz=p.pos.z;this.t=0;p.jump(4.4);sfx.yip()}}else{const e=clamp(t/.55);p.pos.x=lerp(d.fx,m.x,e);p.pos.z=lerp(d.fz,m.z,e);p.speed=0;if(!p.air&&t>.4)this.go('tramp')}break}
    case'tramp':{const m=G.tramp;if(!m){this.go('idle');break}p.speed=0;p.pos.x=damp(p.pos.x,m.x,8,dt);p.pos.z=damp(p.pos.z,m.z,8,dt);p.mood=p.vy>0?'star':'happy';T.wag=2.5;this.face(dt);if(!p.air){if(this.k>=6){const f=p.ahead(2,a);if(!d.out){d.out=1;d.ax=f.x;d.az=f.z;this.t=0;p.jump(4.2)}else{this.rest('tramp',22);G.gain(5,{fun:16,rest:-4});this.go('giggle')}}else{this.k++;p.jump(4.4+this.k*.55);sfx.boing();m.kick=1;d.trick=this.k===3||this.k===5?1:this.k===4?2:0;d.v=p.vy}}
      if(d.out){p.pos.x=lerp(m.x,d.ax,clamp(t/.55));p.pos.z=lerp(m.z,d.az,clamp(t/.55))}else if(p.air&&d.trick){const e=clamp((d.v-p.vy)/(2*d.v)),q=e*e*(3-2*e)*TAU;if(d.trick===1)p.flipA=-q;else p.spin=q*2}break}
    case'butterfly':{const f=d.f;if(!f.visible||t>7){this.go('idle');this.idleKind='sit';break}p.look=f.position;p.mood='wow';T.wag=2;const n=Math.hypot(f.position.x-p.pos.x,f.position.z-p.pos.z);if(inside(f.position.x,f.position.z,1.4))moving(f.position.x,f.position.z,1.9,.5);if(n<.9&&!p.air&&t>1.5&&Math.random()<dt*2){p.jump(3.4);sfx.yip()}break}
    case'zoom':{p.mood='star';T.jaw=d.hot?.5:.2;T.blep=1;T.ear=.6;const an=(d.a??(d.a=Math.atan2(p.pos.z,p.pos.x)))+.55,x=Math.cos(an)*3.1-.3,z=Math.sin(an)*2.6+1.2;if(moving(x,z,d.hot?6.4:4.6,.75))d.a=an;if(d.hot&&Math.random()<dt*26)G.fx.emit(pick(['star','spark2','puff']),p.bodyPos(b),1,{size:.24,up:.5,life:.5});if(t>(d.hot?5:3)){G.gain(2,{fun:6});this.go('giggle')}break}
    case'toBed':{p.mood='sleepy';if(moving(BED.x,BED.z,1.3,.18)||t>12){p.speed=0;sfx.yawn();this.go('sleep')}else T.hx=.15;break}
    case'sleep':{p.mood='closed';T.lie=clamp(t);T.hx=.28*T.lie;T.hz=.22*T.lie;T.wag=.05;T.ear=.8;p.pos.x=damp(p.pos.x,BED.x-Math.sin(.35)*.2,3,dt);p.pos.z=damp(p.pos.z,BED.z-Math.cos(.35)*.2,3,dt);p.yaw+=angDiff(p.yaw,.35)*(1-Math.exp(-dt*2));S.rest=Math.min(100,S.rest+dt*1.1);if(t-this.k>2.6){this.k=t;G.fx.emit('z',p.headPos(b).add(a.set(.3,.5,0)),1,{size:.32,up:.45,out:.2,life:2.4,spread:.05});sfx.snore()}if(G.world.target===0&&S.rest>=96||this.awake>0){sfx.yawn();G.gain(3,{});this.awake=30;this.go('idle');this.idleKind='stretch'}break}
    case'trick':this.doTrick(dt);break}
    if(!sp)p.speed=damp(p.speed,0,12,dt);
    // never walk through scenery or off the edge
    if(!/ramp|box|hopout/.test(this.s))for(const c of G.solids()){const dx=p.pos.x-c.x,dz=p.pos.z-c.z,q=Math.hypot(dx,dz),m=c.r+.42;if(q<m&&q>0){p.pos.x=c.x+dx/q*m;p.pos.z=c.z+dz/q*m}}
    for(let i=0;i<30&&!inside(p.pos.x,p.pos.z,.9);i++){p.pos.x*=.99;p.pos.z*=.99}
    if(this.hint>0)this.hint-=dt}
  dance(dt){const p=this.pet,T=p.T,now=performance.now()/1000,ph=clamp((now-beat.t)/.5),n=beat.n,b4=Math.floor(n/4)%4;p.mood=b4===3?'love':'happy';T.wag=2.6;this.face(dt);T.y=Math.abs(Math.sin(ph*Math.PI))*.11;const s=n%2?1:-1;if(b4===0){T.roll=s*.17;T.hz=-s*.28}else if(b4===1){T.hy=s*.6;T.paw=n%2;T.roll=s*.1}else if(b4===2){p.spin=((n%4+ph)/4)*TAU}else{T.sit=n%2;T.hx=-.25;T.ear=n%2?.8:-.1}if(n!==this.bn){this.bn=n;this.G.fx.emit(pick(['note1','note2','note3']),p.headPos(b),1,{size:.34,up:1.1,spread:.6,life:1.4})}}
  doTrick(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,n=this.d.n,K=TRICK[n],e=clamp(t/K.len),fin=()=>{if(this.k===9)return;this.k=9;p.flipA=p.rollA=p.spin=0;const fresh=!this.off('t'+n);p.hugT=0;G.gain(fresh?5:1,{fun:8,rest:-2});this.rest('t'+n,25);sfx.star();G.fx.emit('star',p.headPos(a),7,{out:1.2,up:1.2});this.go('giggle')};
    p.speed=0;if(n!=='pixel')this.face(dt);p.look=n==='pixel'?null:G.camera.position;p.mood='happy';T.wag=2;
    if(n==='hug'){this.purr=1;const h=smooth(.25,.7,t)*(t<1.95?1:0);p.hugT=h*.95;T.sit=.5;T.cheek=1;p.mood=t<1.95?'squish':'love';T.roll=Math.sin(t*9)*.05*h;if(t>.25&&!this.k){this.k=1;sfx.squish()}if(t>1.95&&this.k===1){this.k=2;sfx.jelly();sfx.love();p.sq.v+=6;for(let i=0;i<3;i++)G.fx.emit('heart',p.headPos(a),8,{out:1.6,up:1.6,spread:.5,size:.3})}}
    else if(n==='knead'){this.purr=.9;T.knead=1;T.sit=.35;T.hx=.16;T.cheek=.8;p.mood=t%2<1.2?'closed':'happy';if(!this.k){this.k=1;G.say('Making biscuits…')}if(Math.random()<dt*2.2)G.fx.emit('heart',p.bodyPos(a),1,{spread:.4,size:.2})}
    else if(n==='jelly'){p.mood=e<.8?'wow':'happy';const q=Math.floor(t/.27);if(q!==this.k&&t<2){this.k=q;p.sq.v+=(q%2?-1:1)*13*(1-e);if(q%2===0)sfx.jelly()}T.roll=Math.sin(t*13)*.15*(1-e);T.hz=Math.sin(t*11+1)*.25*(1-e);T.y=Math.abs(Math.sin(t*11))*.05*(1-e)}
    else if(ANTIC[n]){this.purr=ANTIC[n].purr||0;if(ANTIC[n].run(p,T,t,this.d.s,G))fin()}
    else if(n==='spin'){p.look=null;const q=e*e*(3-2*e);p.spin=q*TAU*2;T.y=.12*Math.sin(e*Math.PI);T.ear=.6;if(!this.k){this.k=1;sfx.whoosh()}}
    else if(n==='flip'){p.look=null;if(t<.3){T.y=-.08;T.pitch=.12;p.mood='focus'}else{if(!this.k){this.k=1;p.jump(6.2);sfx.boing()}const q=clamp((t-.36)/.68);p.flipA=-q*q*(3-2*q)*TAU}}
    else if(n==='dance'){if(!G.music&&!this.k){this.k=1;G.playTune(true)}this.dance(dt);if(e>=1&&!G.music)G.playTune(false)}
    else if(n==='pixel'){const d=this.d;p.mood='star';if(!this.k){this.k=1;for(let i=0;i<40;i++){const x=rand(-3.6,2.6),z=rand(-1,4.2);if(Math.hypot(x-p.pos.x,z-p.pos.z)>1.8&&G.solids().every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8)){d.x=x;d.z=z;break}}d.x??=0;d.z??=1;const c=G.camera.position;d.yaw=Math.atan2(c.x-d.x,c.z-d.z);sfx.glitch();sfx.whoosh();G.hop.start(d.x,d.z,d.yaw)}
      G.hop.at(t/3.9);if(t>1.9&&this.k===1){this.k=2;p.pos.x=d.x;p.pos.z=d.z;p.yaw=d.yaw;p.ground=undefined;sfx.star()}if(t>3.9&&this.k===2){this.k=3;G.hop.end();p.pop.x=.92;p.pop.v=3.4;sfx.yip();G.fx.emit('star',p.headPos(a),14,{out:1.8,up:1.4})}}
    if(e>=1)fin()}
  startle(){this.antic('startle')}
  eat(i){i.held=false;i.carried=true;this.go('eat',{item:i})}
  ate(type){const G=this.G,S=G.save,F=FRUIT[type],p=this.pet,fav=S.fav===type;S.eaten[type]=(S.eaten[type]||0)+1;G.gain(fav?14:7,{food:F.food,fun:F.fun+(fav?12:0),rest:F.rest||0});G.fx.emit('heart',p.headPos(a),fav?12:4,{out:.8});if(fav){sfx.love();G.say(S.foundFav?`${F.name}! The best one!`:`${S.name} LOVES ${F.name}! That's her favourite!`);S.foundFav=true}else G.say(F.note);G.fruitChanged?.();this.go('effect',{type})}
  effect(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,k=this.d.type;p.look=G.camera.position;p.mood='happy';this.face(dt);T.wag=2;const end=s=>{if(t>s){this.go('idle');this.idleKind='sit'}};const once=(at,f)=>{if(t>=at&&this.k<=at){this.k=at+.001;f()}};
    if(k==='strawberry'){once(0,()=>{sfx.star();p.jump(3.2);G.fx.emit('star',p.headPos(a),14,{out:1.6,up:1.4})});p.mood='star';p.look=null;p.spin=smooth(0,1,t/.9)*TAU;end(1.6)}
    else if(k==='puff'){once(0,()=>sfx.fizz());p.mood=t<.6?'wow':'happy';T.y=t<3.6?.95:0;T.roll=Math.sin(t*2)*.16;T.pitch=Math.sin(t*1.6)*.12;if(t<3.4&&Math.random()<dt*7)G.puffBubble(p.mouth(a));if(!this.d.h&&t>1.6){this.d.h=1;sfx.giggle()}end(4.6)}
    else if(k==='icepop'){once(0,()=>{sfx.brr();p.fxFreeze=3});p.mood=t<2.6?'dizzy':'happy';if(t<2.8){T.roll=Math.sin(t*48)*.12;T.jaw=.4;T.ear=.8;if(Math.random()<dt*24)G.fx.emit('snow',p.mouth(a),1,{size:.17,up:.1,g:.5,life:1.3,out:.35,vel:b.set(Math.sin(p.yaw)*1.4,0,Math.cos(p.yaw)*1.4),grow:.8})}end(3.6)}
    else if(k==='catnip'){p.mood='wow';T.ear=-.2;T.roll=Math.sin(t*40)*.06;T.wag=3;once(0,()=>{sfx.yip();G.fx.emit('bang',p.headPos(a),1,{size:.5,up:.4,spread:.05})});if(t>.9)this.go('zoom',{hot:1})}
    else if(k==='milk'){once(0,()=>sfx.yawn());p.mood='sleepy';T.jaw=clamp(Math.sin(t*1.8)*1.2);T.hx=-.2;T.sit=1;if(Math.random()<dt*5)G.fx.emit('spark',p.headPos(a),1,{size:.18,spread:.7});if(t>2){this.awake=0;G.save.rest=Math.min(G.save.rest,88);this.go('toBed')}}
    else{once(0,()=>{p.fxPrism=14;sfx.level();p.jump(3)});p.mood='star';if(Math.random()<dt*14)G.fx.emit(pick(['star','spark','heart']),p.bodyPos(a),1,{spread:.8,size:.2});end(2.2)}}
}
