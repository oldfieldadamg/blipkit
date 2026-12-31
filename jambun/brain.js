// What the big kitten decides to do, moment to moment.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,rand,pick,angDiff,smooth} from './util.js';
import {height,inside,keepIn,place,bedH,BED,POND} from './world.js';
import {FRUIT} from './items.js';
import {sfx,beat} from './audio.js';
import {ANTIC,FEEL,feel,chooseAntic,pers} from './antics.js';
import {together} from './mama.js';
import {quaking} from './quake.js';
const isle=()=>place.room?.isle;
// a cat's big head keeps clear of things as well, not only her body
const nh=new V3();
export function nose(p,G,o,dt){const h=p.headPos(nh);/* only somebody who is squeezing past right now may pull her head in, not somebody who sits there */const sq=o.aid>G.t&&G.t-(o.walkT??-9)<.2;o.tuck=damp(o.tuck??1,sq?(isle()?.4:.7):1,sq?9:4,dt);const R=(p.baby?.66:.6)*p.z*o.tuck;for(const c of G.solids(!p.baby)){if((c.u?.def.tall??c.tall??1)<(p.baby?.2:.72))continue;const dx=h.x-c.x,dz=h.z-c.z,q=Math.hypot(dx,dz),m=c.r+R;if(q<m&&q>0){const k=(m-q)/q;p.pos.x+=dx*k;p.pos.z+=dz*k;h.x+=dx*k;h.z+=dz*k}}}
export const TRICK={hug:{name:'Big hug',len:2.7},belly:{name:'Belly rub',len:1},knead:{name:'Biscuits',len:5},jelly:{name:'Wobble',len:2.6},loaf:{name:'Be a loaf',len:5},pose:{name:'Pose',len:4},spin:{name:'Twirl',len:1.1},dance:{name:'Dance',len:5},flip:{name:'Backflip',len:1.3},pixel:{name:'Sprinkles',len:4.5}};
const a=new V3(),b=new V3(),ID=new THREE.Quaternion();
export class Brain{constructor(G,pet){this.G=G;this.pet=pet;this.go('idle');this.idleKind='look';this.awake=0;this.cool={};this.hint=0}
  go(s,d={}){if(s==='wander'&&!Number.isFinite(d.x))s='idle';const S=this.s==='mama'&&this.d.S;if(S&&S!==d.S){this.s='';S.leave(this)}this.s=s;this.t=0;this.d=d;this.k=0}
  leap(v){this.pet.jump(v*(this.pet.baby?.72:1))}
  get star(){return this.G.star===this}
  get q(){return this.pet.baby?.6:1}
  off(k){return(this.cool[k]||0)>this.G.t}
  rest(k,s){this.cool[k]=this.G.t+s}
  busy(){return/trick|eat$|effect|tramp|carry|boxin|guest/.test(this.s)||this.s==='quake'&&this.G.quake?.live||this.s==='use'&&this.k>0}
  bubs(){return this.G.bubs.filter(b=>!b.own)}
  get me(){return this.G.save}
  calm(){this.go('idle');this.idleKind='sit'}
  antic(n){if(this.d.item?.carried)return;this.last=n;this.go('antic',{n,s:{n:-1}});if(Math.random()<.5&&place.room?.id!=='shop')this.G.say(`${this.me.name} ${ANTIC[n].say}`)}
  // walk towards a point, steering round trees and ponds; true once there
  walk(x,z,sp,stop,dt){const p=this.pet;if(!isFinite(x+z)){p.speed=damp(p.speed,0,14,dt);return true}this.walkT=this.G.t;let dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz),rest=d-stop;if(d<stop){p.speed=damp(p.speed,0,14,dt);return true}
    // in the garden and the rooms she just walks; if something holds her up, she looks for the way round for a while
    if(!((this.sx-p.pos.x)**2+(this.sz-p.pos.z)**2<.02)){this.sx=p.pos.x;this.sz=p.pos.z;this.stall=0}else if((this.stall+=dt)>.6){this.stall=0;this.aid=this.G.t+(isle()?1.6:5);this.wayT=0}
    const W=isle()?.way||(this.aid>this.G.t?this.G.way?.():null);
    // on an island there are big things to go round, so look for a way
    if(W){this.wayT=(this.wayT||0)-dt;const m=this.wayTo;if(this.wayT<0||!m||Math.hypot(m.x-x,m.z-z)>.4||this.wp&&Math.hypot(this.wp.x-p.pos.x,this.wp.z-p.pos.z)<.25){this.wayT=.4;this.wayTo={x,z};this.wp=W.next(p.pos.x,p.pos.z,x,z,p.baby)}if(this.wp){dx=this.wp.x-p.pos.x;dz=this.wp.z-p.pos.z;const e=Math.hypot(dx,dz)||.01;rest=d<stop+1.2?e:Math.max(e,d-stop);if(e<.12&&d<stop+1.2){p.speed=damp(p.speed,0,14,dt);return true}d=Math.max(e,.7);dx*=d/e;dz*=d/e}}
    let ux=dx/d,uz=dz/d;const wide=W?.34:1.15;if(!isle()||!(this.aid>this.G.t))for(const c of this.G.solids(!p.baby)){const cx=c.x-p.pos.x,cz=c.z-p.pos.z,cd=Math.hypot(cx,cz),f=(cx*ux+cz*uz)/cd;if(cd<c.r+wide&&f>.1&&cd<d+c.r){const s=(cx*uz-cz*ux)>0?-1:1,w=smooth(c.r+wide,c.r+wide*.39,cd)*1.7;ux+=(-cz/cd*-s)*w;uz+=(cx/cd*-s)*w}}
    // and round any cat who is standing in the way, unless she is the one we are going to
    for(const o of this.G.cats?.()||[]){if(o===this||o.pet.hidden||o.pet.pos.y-p.pos.y>.8)continue;const q=o.pet.pos,r=o.pet.baby?.2:.55,R=r+(p.baby?.75:.95);if(Math.hypot(q.x-x,q.z-z)<r+(p.baby?.3:.55))continue;const cx=q.x-p.pos.x,cz=q.z-p.pos.z,cd=Math.hypot(cx,cz)||.01,f=(cx*ux+cz*uz)/cd;if(cd<R&&f>.1&&cd<d+r){const s=(cx*uz-cz*ux)>0?-1:1,w=smooth(R,r+.25,cd)*1.7;ux+=(-cz/cd*-s)*w;uz+=(cx/cd*-s)*w}}
    const want=Math.atan2(ux,uz),da=angDiff(p.yaw,want);p.yaw+=clamp(da*(1-Math.exp(-dt*(5+sp*1.6))),-dt*(3.6+sp*1.1),dt*(3.6+sp*1.1));const face=Math.max(.12,Math.cos(da));
    // up on all four paws first (but never wait for long)
    const low=Math.max(p.P.sit,p.P.lie);if(low<.12)this.riseT=0;else this.riseT=(this.riseT||0)+dt;p.speed=damp(p.speed,low>.2&&this.riseT<.6?0:Math.min(sp,.5+rest*3.2)*face,7,dt);
    p.pos.x+=Math.sin(p.yaw)*p.speed*dt;p.pos.z+=Math.cos(p.yaw)*p.speed*dt;this.stepT=(this.stepT||0)+p.speed*dt;if(this.stepT>.42){this.stepT=0;sfx.step();if(p.speed>2.6)this.G.fx.emit('puff',a.set(p.pos.x,p.pos.y+.06,p.pos.z),1,{size:.24,life:.5,up:.4})}return false}
  turn(x,z,dt,k=6){const p=this.pet,d=angDiff(p.yaw,Math.atan2(x-p.pos.x,z-p.pos.z)),m=dt*(p.baby?5.2:3.9);p.yaw+=clamp(d*(1-Math.exp(-dt*k)),-m,m);return Math.abs(d)<.25}
  face(dt){const c=this.G.camera.position;return this.turn(c.x,c.z,dt)}
  front(d=3.4){const c=this.G.camera.position,p=this.G.focus,x=c.x-p.x,z=c.z-p.z,l=Math.hypot(x,z)||1;a.set(p.x+x/l*Math.min(d,l-3),0,p.z+z/l*Math.min(d,l-3));if(place.room)return keepIn(a,1.1);const r=Math.hypot(a.x,a.z);if(r>8.6)a.multiplyScalar(8.6/r);if(Math.hypot(a.x-POND.x,a.z-POND.z)<2.6)a.x-=2.4;return a}
  call(){if(this.busy())return;this.awake=45;if(this.s==='carry')return;const f=this.front(1.4);this.go('come',{x:f.x,z:f.z})}
  trick(n){this.awake=45;if(/^(eat|trick|guest)$/.test(this.s))return;if(/house|ride|hop|born/.test(this.s)||this.s==='use'&&this.k>0){this.next=n;this.hurry();return}if(this.d.item?.carried)this.drop();if(n==='belly'){this.touch=this.G.t;this.go('belly');this.G.say('Tummy time! Rub, rub, rub!');return}this.go('trick',{n,s:{n:-1}})}
  // start afresh, for walking through a door
  reset(){const p=this.pet,u=this.d.u;if(u?.busy===this)u.busy=null;u?.crew?.delete(this);this.wp=null;if(this.s==='trick'&&this.d.n==='pixel')this.G.hop.end();this.seatY=null;this.next=null;this.rider=null;this.hugK=0;this.holding=false;p.y=0;p.vy=0;p.air=false;p.flipA=p.rollA=p.spin=0;p.moon=0;p.speed=0;p.popT=1;p.ground=undefined;p.show(true);this.go('idle');this.idleKind='look';this.d.wait=rand(.3,1.4)}
  // sit on that, please
  useNow(u){this.awake=45;if(this.busy()||/ride|hop|house|born|eat/.test(this.s))return false;if(this.d.item?.carried)this.drop();this.go('use',{u});return true}
  // where to stand before getting on, and where to land afterwards: in front if there is room, otherwise round the side
  spot(u,out,front){const p=this.pet,o=u.at(...out),{x:cx,z:cz}=u.data,R=Math.hypot(o.x-cx,o.z-cz),A=Math.atan2(o.x-cx,o.z-cz),L=this.G.solids(!p.baby),w=p.baby?.2:.42,ok=(x,z)=>inside(x,z,p.baby?.5:.95)&&L.every(c=>Math.hypot(c.x-x,c.z-z)>c.r+(c.u===u?w-.14:w+.03));for(const q of front?[0,.3,-.3]:[0,.45,-.45,.9,-.9,1.4,-1.4,2,-2,2.6,-2.6,Math.PI]){const x=cx+Math.sin(A+q)*R,z=cz+Math.cos(A+q)*R;if(ok(x,z))return{x,z}}return null}
  // finish what you are doing, somebody wants to play
  hurry(){if(this.s==='use')this.d.len=0;else if(this.s==='ride')this.t=99;else if(this.s==='house')this.d.w=0}
  drop(){const i=this.d.item;if(i){i.launch({x:Math.sin(this.pet.yaw)*1.1,y:1.6,z:Math.cos(this.pet.yaw)*1.1});i.thrown=false;i.fly=false}}
  // a stroke, a long press, or a tap. part is where the finger landed
  petted(where){this.awake=45;this.touch=this.G.t;this.where=where;if(this.s==='mama'&&this.d.S.pet(this))return;if(/petted|belly/.test(this.s)||(this.busy()&&!(this.s==='trick'&&/loaf|knead/.test(this.d.n))))return;if(/house|ride|hop|eat|born/.test(this.s))return;if(this.d.item?.carried)this.drop();this.go('petted')}
  squeeze(where){this.awake=45;this.touch=this.G.t;this.where=where;if(this.s==='mama'&&this.d.S.pet(this))return;if(FEEL.test(this.s)&&this.s!=='petted'||this.busy()||/house|ride|hop|eat|born/.test(this.s))return;if(this.d.item?.carried)this.drop();this.go('squished')}
  boop(part){this.awake=45;const G=this.G,p=this.pet;if(this.s==='mama'&&this.d.S.tap(this))return;if(this.busy())return;if(this.s==='sleep'){sfx.yawn(this.pet.pitch);G.say(`${this.me.name} woke up!`);this.go('idle');return}G.gain(1,{fun:2});p.sq.v+=4;
    if(part==='nose'){G.say('Boop!');this.go('sneeze')}else if(part==='ear'){p.ears.forEach(e=>e.z.v+=9*e.s);sfx.squeak(this.pet.pitch);this.antic('tilt')}else if(part==='paw'){sfx.squeak(1.2);G.fx.emit('heart',p.bodyPos(a),2);this.go('five')}else if(part==='belly'){this.touch=G.t;this.go('belly')}else{this.leap(2.6);sfx.mew(this.pet.pitch);G.fx.emit('heart',p.headPos(a),2);this.go('giggle')}}
  hunt(dt,go){const G=this.G,p=this.pet,T=p.T,i=G.lure,d=this.d,q=p.baby?.62:1;if(!i?.live){if(this.k>0)sfx.chirp(p.pitch);this.go('idle');return}p.look=i.p;p.mood='focus';const n=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);d.st??=0;d.c??=0;
    if(d.st===0){if(n>1.55*q)go(i.p.x,i.p.z,3,1.4*q);else{this.turn(i.p.x,i.p.z,dt,10);T.pitch=.2;T.roll=Math.sin(this.t*23)*.08;T.y=-.04;T.wag=3;T.ear=-.2;d.w=(d.w||0)+dt;if(d.w>(d.need||.7)){d.st=1;d.w=0;d.need=rand(.5,1.1);d.at=this.t;p.jump(p.baby?3:4.3);if(Math.random()<.6)sfx.yip(p.pitch)}}}
    else if(d.st===1){if(inside(i.p.x,i.p.z,.7))go(i.p.x,i.p.z,4.8*q,.15);const near=p.mouth(b).distanceTo(i.p)<.62*Math.max(.75,q);if(near){d.st=2;d.at=this.t;d.c++;sfx.pop();p.sq.v+=5;G.fx.emit('star',i.p,7,{out:1.2,size:.2});G.gain(2,{fun:5});if(d.c===3)G.say(`${this.me.name} is a mighty hunter!`)}else if(!p.air&&this.t-d.at>.8)d.st=0}
    else{p.mood='star';T.sit=.7;T.paw=1;this.turn(i.p.x,i.p.z,dt,9);if(this.t-d.at>.8)d.st=0}}
  think(){const G=this.G,S=G.save,p=this.pet,me=this.star||G.aimed===this,room=!!place.room,room4=(this.full||0)<100;
    if(this.next){const n=this.next;this.next=null;return this.trick(n)}
    /* mama is about to do something with her babies: nobody starts anything new */if(G.wanted&&!G.held&&this.s!=='mama')return this.go('idle',{wait:.4});
    if(me&&room4&&G.held?.cat==='fruit')return this.go('beg',{item:G.held});
    const near=f=>G.things.filter(t=>f(t)&&!t.held&&!t.carried&&t.p.y>-1).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];
    const W=G.want,food=me&&(W?.live&&!W.held&&!W.carried&&W.age>.35?W:near(t=>t.cat==='fruit'&&t.age>.35));if(food)return room4?this.go('toEat',{item:food}):this.off('nope')?this.lazy():this.go('nope',{item:food});if(this.loo())return;
    if(me&&G.lure)return this.go('hunt');if(me&&G.held?.cat==='ball')return this.go('watch',{item:G.held});
    const flying=me&&near(t=>t.cat==='ball'&&t.thrown);if(flying)return this.go('fetch',{item:flying});
    if(me&&this.bubs().length&&!this.off('bub'))return this.go('bubble');
    if(G.music&&!this.off('dance'))return this.go('dance');
    if((G.world.target===1||S.rest<14)&&this.awake<=0&&S.rest<99)return this.bedtime();
    const tower=me&&G.things.filter(t=>t.cat==='block'&&!t.held&&t.p.y>height(t.p.x,t.p.z)+.45)[0];if(tower&&!this.off('block'))return this.go('stalk',{item:tower});
    if(G.world.target===1&&this.awake<=0&&S.rest<99.5)return this.bedtime();
    if(me&&G.box&&!room&&!this.off('box'))return this.go('boxin');
    if((this.full||0)>78&&!this.off('stuffed'))return this.go('stuffed');
    // her babies come before the furniture
    if(!p.baby&&G.kits.length&&!this.off('mama')&&!(G.t-(this.touch??-9)<4)&&Math.random()<.8){if(together(G))return;this.rest('mama',4)}
    const use=this.pickUse();if(use&&Math.random()<(isle()?.62:room?.5:.22))return this.go('use',{u:use});
    if(!me&&!this.pet.baby&&G.star.pet&&!/house/.test(G.star.s)){const f=G.star.pet.pos,far=Math.hypot(f.x-p.pos.x,f.z-p.pos.z);if(far>(isle()?10:3.6)){a.set(p.pos.x-f.x,0,p.pos.z-f.z).setLength(1.9).add(f);keepIn(a,1);return this.go('wander',{x:a.x,z:a.z})}}
    // mostly silly things, picked to suit her personality
    if(Math.random()<.56)return this.antic(chooseAntic(this.me.pers,this.last));
    const o=['look','sit','wander','wander','come'];const fly=room?isle()?.flies:G.world.flies;if(fly?.length&&G.world.target<.5)o.push('butterfly');if(me&&G.tramp&&!room&&!this.off('tramp'))o.push('tramp','tramp');const ball=near(t=>t.cat==='ball');if(me&&ball&&!this.off('ball'))o.push('nudge','nudge');if(this.me.pers==='zoomy')o.push('zoom','zoom');if(p.baby)o.push('nuzzle','nuzzle','tail',...(G.perch()?['ride']:[]));else if(G.near().length)o.push('lick','lick');if(near(t=>t.cat==='berry'))o.push('zoom');
    const c=pick(o);if(c==='wander'){for(let i=0;i<20;i++){const q=isle(),x=q?p.pos.x+rand(-4.5,4.5):rand(-6.6,6.2),z=q?p.pos.z+rand(-4.5,4.5):rand(-3.8,6.8);if(inside(x,z,1)&&G.solids(!p.baby).every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8))return this.go('wander',{x,z})}}
    if(c==='tramp')return this.go('toTramp');if(c==='nudge')return this.go('nudge',{item:ball});if(c==='butterfly')return this.go('butterfly',{f:pick(fly)});if(c==='zoom')return this.go('zoom',{n:1});if(c==='come'){const f=this.front(1.6);return this.go('come',{x:f.x,z:f.z})}if(c==='lick'){if(together(G,'wash'))return;const k=pick(G.near().filter(k=>!/house|ride|hop|use|guest/.test(k.s)));if(k)return this.go('lick',{kit:k})}if(/nuzzle|tail|ride/.test(c))return this.go(c);this.go('idle');this.idleKind=c}
  // the big cushion outside; in a house, any soft thing will do, or just the floor
  bedtime(){if(!place.room)return this.go('toBed');const u=this.G.deco.find('nap',this)||this.G.deco.find('sit',this);if(u)return this.go('use',{u,len:36});this.go('sleep',{x:this.pet.pos.x,z:this.pet.pos.z,an:this.pet.yaw})}
  lazy(){this.go('idle');this.idleKind='sit'}
  // something the pet should drop everything for
  // up on mum's head or inside a house: come out first, then see to it
  interrupt(){if(!this.wants())return false;if(/ride|hop|house|born/.test(this.s)){this.hurry();return false}return true}
  wants(){const G=this.G;if(this.busy()||/petted|squished|belly|zoom|float|hunt|meet|five|nope|toot|guest|quake/.test(this.s))return false;if(this.next)return true;if(G.aimed===this&&G.held&&this.s!=='beg'&&(this.full||0)<100)return true;if(!this.star||(this.full||0)>=100&&this.off('nope')&&!G.lure)return false;if(G.lure)return true;if(this.s==='sleep'){return false}const it=this.d.item;
    if(G.held?.cat==='fruit'&&this.s!=='beg'&&(this.full||0)<100)return true;if(/toEat|beg|fetch|stuffed/.test(this.s))return false;
    if(G.things.some(t=>!t.held&&!t.carried&&((t.cat==='fruit'&&t.age>.35)||(t.thrown&&t.cat==='ball'))))return true;
    if(G.held?.cat==='ball'&&this.s!=='watch')return true;
    return/idle|wander|come|butterfly|antic/.test(this.s)&&((this.bubs().length&&!this.off('bub'))||(G.music&&!this.off('dance')))}
  update(dt){const G=this.G,p=this.pet,T=p.T,S=G.save;this.t+=dt;this.awake=Math.max(0,this.awake-dt);let sp=0;this.purr=0;p.hugT=this.hugK||0;this.tummy(dt);
    if(!/trick|antic/.test(this.s)){p.flipA=0;p.rollA=0;p.spin=0;p.moon=0}
    if(this.interrupt())this.think();
    const d=this.d,t=this.t; // read after any change of mind
    const q=this.q,pace=pers(this.me.pers).speed*(1-.42*(p.tum||0)),moving=(x,z,s,st)=>{sp=1;return this.walk(x,z,s*pace,st,dt)};if(FEEL.test(this.s))feel(this,dt);
    switch(this.s){
    case'antic':{const A=ANTIC[d.n];this.purr=A.purr||0;if(A.run(p,T,t,d.s,G)){p.spin=0;p.moon=0;this.go('idle');this.idleKind='sit'}break}
    case'mama':sp=1;d.S.step(this,dt,moving);break;
    case'quake':sp=1;quaking(this,dt);break;
    case'five':{p.look=G.camera.position;T.sit=1;T.paw=1;p.mood='happy';T.hz=.15;this.face(dt);if(t>.4&&!this.k){this.k=1;G.fx.emit('star',p.bodyPos(a),4,{out:1});sfx.chirp(this.pet.pitch);G.say('High five!')}if(t>1.8)this.calm();break}
    case'hunt':this.hunt(dt,moving);break;
    case'use':sp=1;this.useIt(dt,moving);break;
    case'guest':sp=1;G.shop.guest(this,dt,moving);break;
    // round the nest, watching the berry grow
    case'gaze':{const N=d.n;p.look=N.p;/* out she comes: everybody has a good look at her */if(G.t<N.babyT&&N.baby){const q=N.baby.pet;p.look=q.headPos(this.gz||(this.gz=new V3()));p.mood=t%3<1.5?'love':'wow';this.turn(q.pos.x,q.pos.z,dt,6);T.sit=1;T.tuck=.5;T.wag=2.6;if(!d.y){d.y=1;this.leap(rand(1.8,2.6))}break}if(!N.on||!G.glance?.hold||t>95){this.calm();break}if(!this.k){T.wag=1.8;p.mood='happy';if(moving(d.x,d.z,2.9,.22)||t>8){this.k=1;d.b=N.beat;d.w=rand(9)}}else{this.turn(N.p.x,N.p.z,dt,6);T.sit=1;T.tuck=.5;T.wag=1.4+N.nudge*2;T.hz=Math.sin(t*1.2+d.w)*.1;T.hx=.06;T.roll=Math.sin(t*.8+d.w)*.05;p.mood=N.grow>=.82?'wow':(t+d.w)%6<4?'star':'happy';if(N.beat!==d.b&&(d.p=(d.p||0)+dt)>d.w*.05){d.b=N.beat;d.p=0;this.leap(rand(1.7,2.5));if(Math.random()<.6)sfx.chirp(p.pitch)}}break}
    case'nope':{const i=d.item;p.look=t<1?i.p:G.camera.position;p.mood=t<1?'wow':'dizzy';T.sit=1;T.hy=t>1?Math.sin(t*9)*.35:0;if(!this.k&&t>.9){this.k=1;sfx.aww(p.pitch);G.say(pick([`${this.me.name} is much too full!`,'No more! Tummy is full!','Maybe later. So… full…']))}if(t>2.4){this.rest('nope',9);this.lazy()}break}
    case'toot':{p.mood=t<.5?'wow':t<1.4?'dizzy':'happy';T.hy=t<1.5?this.d.side*1:0;T.ear=t<1.2?-.3:.3;T.wag=2.6;if(!this.k&&t>1.3){this.k=1;sfx.giggle(p.pitch)}if(t>2.1)this.calm();break}
    case'stuffed':this.stuffed(dt);break;
    case'lick':{const k=d.kit;if(!G.near().includes(k)||/house|ride|hop|use|guest/.test(k.s)||t>9){this.go('idle');break}const q=k.pet;p.look=q.headPos(b);if(!this.k){if(moving(q.pos.x,q.pos.z,2.2,1.28)){this.k=1;this.t=0;if(!FEEL.test(k.s)){k.go('idle');k.d.wait=2.6}}}else{this.turn(q.pos.x,q.pos.z,dt,8);T.pitch=.2;T.stretch=.45;T.hx=.3+Math.sin(t*9)*.14;T.blep=.5+.5*Math.sin(t*9);p.mood='closed';q.mood='love';this.purr=.6;if(t>.5&&this.k===1){this.k=2;q.sq.v-=3;sfx.mew(q.pitch);G.fx.emit('heart',q.headPos(a),4,{spread:.2})}if(t>2.3)this.calm()}break}
    case'meet':{const q=d.kit.pet;p.look=q.headPos(b);p.mood='love';T.wag=2.6;if(moving(d.x??q.pos.x,d.z??q.pos.z,3,d.x===undefined?1.4:.25)){this.turn(q.pos.x,q.pos.z,dt,8);T.hx=.1;if(!this.k){this.k=1;this.t=0;sfx.ask(this.pet.pitch);G.fx.emit('heart',p.headPos(a),8,{out:1})}if(t>2.4)this.go('lick',{kit:d.kit})}else if(t>9)this.calm();break}
    case'boxin':{const m=G.box;if(!m){this.go('idle');break}p.look=a.set(m.x,.5,m.z);if(this.k===0){if(moving(m.x,m.z,2.8,p.baby?1.15:1.55)||t>7){this.k=1;d.fx=p.pos.x;d.fz=p.pos.z;this.t=0;p.jump(4.6);sfx.yip(this.pet.pitch)}}
      else if(this.k===1){const e=clamp(t/.55);p.pos.x=lerp(d.fx,m.x,e);p.pos.z=lerp(d.fz,m.z,e);p.speed=0;if(!p.air&&t>.4){this.k=2;this.t=0;sfx.squish(this.pet.pitch);G.say('If it fits, she sits.')}}
      else{p.speed=0;p.pos.x=m.x;p.pos.z=m.z;p.look=G.camera.position;this.face(dt);const c=t%3.2,up=c>2.1;T.sit=1;T.tuck=1;T.y=p.baby?(up?.95:-.02):up?.02:-.62;p.pos.x-=Math.sin(p.yaw)*.13*q;p.pos.z-=Math.cos(p.yaw)*.13*q;p.mood=up?'star':c<1.2?'open':'focus';T.hy=up?0:Math.sin(t*1.7)*.5;if(up&&this.n!==Math.floor(t/3.2)){this.n=Math.floor(t/3.2);sfx.mew(this.pet.pitch);G.fx.emit('spark',p.headPos(a),5,{out:1});if(this.n===0)G.say('Peekaboo!')}if(t>9.8){this.rest('box',26);G.gain(3,{fun:8});this.k=1.5;const f=p.ahead(1.9*(p.baby?.72:1),a);d.ax=f.x;d.az=f.z;this.go('hopout',{...d,x:p.pos.x,z:p.pos.z});p.jump(4.4)}}break}
    case'hopout':{const e=clamp(t/.55);p.speed=0;p.pos.x=lerp(d.x,d.ax,e);p.pos.z=lerp(d.z,d.az,e);if(e>=1&&!p.air)this.go('giggle');break}
    case'idle':{const k=this.idleKind;p.look=G.camera.position;if(k==='sit'){T.sit=1;T.wag=.6;if(t>1)T.hz=Math.sin(t*.9)*.18}else if(k==='look'){p.look=null;T.hy=Math.sin(t*1.1)*.7;T.hx=Math.sin(t*.7)*.12}else if(k==='scratch'){T.sit=1;T.hz=.38;T.hy=.3;T.paw=clamp(Math.sin(t*1.3)*3);p.mood='happy'}else if(k==='stretch'){T.pitch=.32*clamp(Math.sin(t*1.1)*2);T.stretch=clamp(Math.sin(t*1.1)*2);T.hx=-.3*T.stretch;p.mood='closed'}
      if(S.rest<25)p.mood='sleepy';else if(S.food<20||S.fun<15){p.mood='sad';T.ear=.7}
      if(t>rand(1.5,3.4))this.think();break}
    case'wander':{if(d.x===undefined||moving(d.x,d.z,1.25,.25)||t>9){this.go('idle');this.idleKind=pick(['look','sit','scratch'])}break}
    case'come':{p.mood='happy';T.ear=-.15;T.wag=2.4;if(moving(d.x,d.z,3.6,.4)||t>6){sfx.yip(this.pet.pitch);G.fx.emit('heart',p.headPos(a),2);this.go('idle');this.idleKind='sit'}break}
    case'beg':{const h=G.held;if(!h||h.cat!=='fruit'){this.go('idle');this.idleKind='look';t>.5&&0;break}p.look=h.p;T.wag=2.2;p.mood='star';const m=p.mouth(b),dd=Math.hypot(h.p.x-p.pos.x,h.p.z-p.pos.z);if(G.aimed&&G.aimed!==this){/* it is for somebody else: watch politely */this.turn(h.p.x,h.p.z,dt,6);T.sit=1;break}if(!this.star&&!G.aimed){this.calm();break}if(m.distanceTo(h.p)<.5*(p.baby?.84:1)&&!p.air&&G.aimed===this&&G.aimT>.2){h.held=false;G.held=null;G.dragEnd?.();this.eat(h);break}if(dd>.95*q)moving(h.p.x,h.p.z,3,.85*q);else{this.turn(h.p.x,h.p.z,dt,9);T.sit=1;T.jaw=.45+.15*Math.sin(t*9);T.paw=.5}if(!this.k&&t>.2){this.k=1;sfx.ask(this.pet.pitch)}break}
    case'toEat':{const W=G.want;if(this.star&&W&&W!==d.item&&W.live&&!W.held&&!W.carried&&W.age>.35){this.go('toEat',{item:W});break}
      const i=d.item;if(!i.live||i.held||i.carried&&this.s==='toEat'||t>14){this.think();break}p.look=i.p;p.mood='wow';
      // it lies somewhere she cannot get to, under a plant perhaps: hook it out with a paw, or let it hop over to her
      const far=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);if(!(far>(d.near??99)-.06)){d.near=far;d.hold=0}else if((d.hold=(d.hold||0)+dt)>.9&&(i.rest||t>4)){if(far<2.2*q){T.paw=1;if(this.turn(i.p.x,i.p.z,dt,10)||d.hold>1.8)this.eat(i);break}if(d.hold>2.5){d.hold=0;d.near=99;const f=p.ahead(.95*q,a);i.toss(a.set(f.x,p.pos.y+.2,f.z),.7);sfx.pop()}}
      if(moving(i.p.x,i.p.z,3.2,(i.rest||t<1.2?.88:1.1)*q)){if(this.turn(i.p.x,i.p.z,dt,10)&&(i.rest||t>1.4))this.eat(i)}break}
    case'eat':{const i=d.item;if(!i.live){this.think();break}const E=i.o.userData.eat?.();if(E){this.dine(i,E,dt);break}p.speed=damp(p.speed,0,12,dt);const m=p.mouth(b);i.p.lerp(m,1-Math.exp(-dt*12));T.sit=.7;this.face(dt);const c=t-.45,n=Math.floor(c/.5);p.mood=n%2?'happy':'open';T.jaw=c<0?.9:Math.max(0,Math.sin(c/.5*TAU))*.9;i.o.visible=n<3;i.s=lerp(p.baby?.85:1,.35,clamp((n+1)/3));if(n>this.k&&n<4){this.k=n;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06});p.sq.v-=1.5}if(this.k===0&&c>0&&!d.b){d.b=1;sfx.munch();G.fx.emit('crumb',m,5,{size:.09,out:.9,up:.8,g:5,life:.6,spread:.06})}if(c>1.75){sfx.gulp();i.remove();G.granted?.('fruit'+i.type);this.ate(i.type,i)}break}
    case'effect':this.effect(dt);break;
    case'giggle':{p.mood='happy';T.wag=2.6;this.face(dt);T.hz=Math.sin(t*16)*.1;if(t>.9){this.go('idle');this.idleKind='sit'}break}
    case'sneeze':{p.mood=t<.55?'dizzy':t<.8?'closed':'happy';T.hx=t<.55?-.4:t<.8?.5:0;T.jaw=t<.7?.6:0;if(!this.k){this.k=1;sfx.sneeze(this.pet.pitch)}if(t>.55&&this.k===1){this.k=2;p.sq.v-=5;G.fx.emit('spark',p.mouth(b),8,{out:1.4,size:.14,life:.6})}if(t>1.5){this.go('idle');this.idleKind='sit'}break}
    case'watch':{const h=G.held;if(!h){this.go('idle');this.idleKind='look';this.t=1;break}p.look=h.p;p.mood='focus';T.pitch=.12;T.wag=2.4;T.roll=Math.sin(t*13)*.05;this.turn(h.p.x,h.p.z,dt);break}
    case'fetch':{const i=d.item;if(!i.live||i.held||t>14){this.think();break}p.look=i.p;p.mood='focus';const lead=i.cat==='disc'&&i.fly?.4:.15,x=i.p.x+i.v.x*lead,z=i.p.z+i.v.z*lead,m=p.mouth(b),near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z),hi=i.p.y-p.pos.y;
      if(inside(x,z,.7))moving(x,z,4.7,.3);else this.turn(x,z,dt);if(hi>1*q&&hi<2.7*q&&near<1.3&&!p.air&&i.age>.5){this.leap(4.4+hi*.5);sfx.yip(this.pet.pitch)}
      if(i.age>.4&&(m.distanceTo(i.p)<.55*(p.baby?.8:1)||(near<.75*(p.baby?.8:1)&&hi<.75))){const air=p.air;i.carried=true;i.thrown=false;i.fly=false;sfx.pop();G.fx.emit(air?'star':'spark',m,air?9:4,{size:.2,out:1});G.gain(air?6:4,{fun:air?14:9,rest:-1.5});if(air)G.say('What a catch!');const f=this.front();this.go('carry',{item:i,x:f.x,z:f.z})}
      else if(Math.hypot(i.p.x-POND.x,i.p.z-POND.z)<POND.r&&near<2.4){p.speed*=.8;T.pitch=.15}break}
    case'carry':{const i=d.item;p.mood='happy';T.jaw=.5;T.wag=2.4;T.hx=-.12;if(p.baby){const f=p.ahead(.68,b);i.p.set(f.x,height(f.x,f.z)+.23,f.z);i.o.rotateOnWorldAxis(a.set(Math.cos(p.yaw),0,-Math.sin(p.yaw)),p.speed*dt/.23)}else i.p.copy(p.head.localToWorld(b.set(0,-.37,.76)));if(!i.live||i.held){i.carried=false;this.go('idle');break}if(moving(d.x,d.z,3.1,.35)||t>7){if(this.face(dt)||t>8){this.drop();sfx.chirp(this.pet.pitch);this.rest('ball',14);this.go('await',{item:i})}}break}
    case'await':{p.mood=t<1?'happy':'star';p.look=G.camera.position;T.sit=1;T.wag=2.2;this.face(dt);if(t>5)this.go('idle');break}
    case'nudge':{const i=d.item;if(!i.live||i.held||t>8){this.go('idle');break}p.look=i.p;p.mood='focus';if(moving(i.p.x,i.p.z,2.6,.62*(p.baby?.8:1))){i.launch({x:Math.sin(p.yaw)*2.6,y:2.4,z:Math.cos(p.yaw)*2.6});p.sq.v+=3;sfx.bounce(.5);if(++this.k>2){this.rest('ball',18);G.gain(0,{fun:4});this.go('idle')}}break}
    case'bubble':{const c=this.bubs().filter(q=>q.age>.6).sort((q,w)=>q.p.distanceTo(p.pos)-w.p.distanceTo(p.pos))[0];p.mood='wow';T.wag=2.2;if(!this.bubs().length||t>25){this.rest('bub',this.bubs().length?8:0);G.gain(3,{fun:5});sfx.giggle(this.pet.pitch);this.go('giggle');break}if(!c)break;p.look=c.p;const near=Math.hypot(c.p.x-p.pos.x,c.p.z-p.pos.z),hi=c.p.y-p.pos.y;moving(c.p.x,c.p.z,2.7,.35);if(near<.7&&!p.air&&hi>1.2)this.leap(clamp(2.4+hi*1.25,3,5.6));if(t>(d.next||.5))for(const q of G.bubs)if(q.age>.8&&q.p.distanceTo(p.headPos(a))<.5+q.r){d.next=t+.4;q.pop();G.gain(1,{fun:2});p.mood='happy';break}break}
    case'dance':{if(!G.music||t>16){this.rest('dance',G.music?5:0);if(t>4)G.gain(4,{fun:8});this.go('idle');break}const m=G.music,x=m.x+(p.baby?.1:1),z=m.z+(p.baby?2.7:1.7);if(!this.k){if(place.room||moving(x,z,3,.4)||t>5)this.k=1;else p.look=a.set(m.x,.6,m.z);break}this.dance(dt);break}
    case'stalk':{const i=d.item;p.look=i.p;p.mood='focus';const near=Math.hypot(i.p.x-p.pos.x,i.p.z-p.pos.z);if(!i.live||t>10){this.rest('block',12);this.go('idle');break}if(!this.k){if(moving(i.p.x,i.p.z,2.2,1.9)&&this.turn(i.p.x,i.p.z,dt)){this.k=1;this.t=0}break}
      if(this.k===1){T.pitch=.22;T.roll=Math.sin(t*22)*.07;T.y=-.05;T.wag=3;if(t>1.1){this.k=2;this.leap(3.1);sfx.yip(this.pet.pitch)}break}moving(i.p.x,i.p.z,4.6,.3);if(near<.75||t>2.4){sfx.crash();for(const q of G.things)if(q.cat==='block'){const dx=q.p.x-p.pos.x,dz=q.p.z-p.pos.z,l=Math.hypot(dx,dz)+.1;if(l<1.5){const k=1.5-l*.6;q.kick((dx/l*rand(1.5,3.2)+Math.sin(p.yaw)*2)*k,rand(1.6,4.4)*k,(dz/l*rand(1.5,3.2)+Math.cos(p.yaw)*2)*k,7)}}G.shake=.5;G.fx.emit('star',i.p,12,{out:2,up:2});G.gain(5,{fun:14,rest:-2});G.say('CRASH! Again, again!');this.rest('block',14);this.go('giggle')}break}
    case'toTramp':{const m=G.tramp;if(!m){this.go('idle');break}p.look=a.set(m.x,.4,m.z);if(!this.k){if(moving(m.x,m.z,2.8,1.5)||t>7){this.k=1;d.fx=p.pos.x;d.fz=p.pos.z;this.t=0;p.jump(4.4);sfx.yip(this.pet.pitch)}}else{const e=clamp(t/.55);p.pos.x=lerp(d.fx,m.x,e);p.pos.z=lerp(d.fz,m.z,e);p.speed=0;if(!p.air&&t>.4)this.go('tramp')}break}
    case'tramp':{const m=G.tramp;if(!m){this.go('idle');break}p.speed=0;p.pos.x=damp(p.pos.x,m.x,8,dt);p.pos.z=damp(p.pos.z,m.z,8,dt);p.mood=p.vy>0?'star':'happy';T.wag=2.5;this.face(dt);if(!p.air){if(this.k>=6){const f=p.ahead(2,a);if(!d.out){d.out=1;d.ax=f.x;d.az=f.z;this.t=0;p.jump(4.2)}else{this.rest('tramp',22);G.gain(5,{fun:16,rest:-4});this.go('giggle')}}else{this.k++;this.leap(4.4+this.k*.55);sfx.boing();m.kick=1;d.trick=this.k===3||this.k===5?1:this.k===4?2:0;d.v=p.vy}}
      if(d.out){p.pos.x=lerp(m.x,d.ax,clamp(t/.55));p.pos.z=lerp(m.z,d.az,clamp(t/.55))}else if(p.air&&d.trick){const e=clamp((d.v-p.vy)/(2*d.v)),q=e*e*(3-2*e)*TAU;if(d.trick===1)p.flipA=-q;else p.spin=q*2}break}
    case'butterfly':{const f=d.f;if(!f.visible||t>7){this.go('idle');this.idleKind='sit';break}p.look=f.position;p.mood='wow';T.wag=2;const n=Math.hypot(f.position.x-p.pos.x,f.position.z-p.pos.z);if(inside(f.position.x,f.position.z,1.4))moving(f.position.x,f.position.z,1.9,.5);if(n<.9&&!p.air&&t>1.5&&Math.random()<dt*2){this.leap(3.4);sfx.yip(this.pet.pitch)}break}
    case'zoom':{p.mood='star';T.jaw=d.hot?.5:.2;T.blep=1;T.ear=.6;const I=isle(),R=place.room;if(I&&!d.c){d.a=rand(6);d.c=keepIn(p.pos.clone(),3.2)}const an=(d.a??(d.a=Math.atan2(p.pos.z,p.pos.x)))+.55,x=I?d.c.x+Math.cos(an)*2.1:R?Math.cos(an)*(R.r-1.2):Math.cos(an)*3.7-.3,z=I?d.c.z+Math.sin(an)*2.1:R?Math.sin(an)*(R.r-1.2):Math.sin(an)*3.2+1.5;if(moving(x,z,d.hot?6.4:4.6,.75))d.a=an;if(d.hot&&Math.random()<dt*26)G.fx.emit(pick(['star','spark2','puff']),p.bodyPos(b),1,{size:.24,up:.5,life:.5});if(t>(d.hot?5:3)){G.gain(2,{fun:6});this.go('giggle')}break}
    case'toBed':{p.mood='sleepy';if(moving(BED.x,BED.z,1.3,.18)||t>12){p.speed=0;sfx.yawn(this.pet.pitch);this.go('sleep')}else T.hx=.15;break}
    case'sleep':{p.mood='closed';T.lie=clamp(t);T.hx=.28*T.lie;T.hz=.22*T.lie;T.wag=.05;T.ear=.8;p.pos.x=damp(p.pos.x,d.x??BED.x-Math.sin(.35)*.2,3,dt);p.pos.z=damp(p.pos.z,d.z??BED.z-Math.cos(.35)*.2,3,dt);p.yaw+=angDiff(p.yaw,d.an??.35)*(1-Math.exp(-dt*2));S.rest=Math.min(100,S.rest+dt*1.1);if(t-this.k>2.6){this.k=t;G.fx.emit('z',p.headPos(b).add(a.set(.3,.5,0)),1,{size:.32,up:.45,out:.2,life:2.4,spread:.05});sfx.snore()}if(G.world.target===0&&S.rest>=96||this.awake>0){sfx.yawn(this.pet.pitch);G.gain(3,{});this.awake=30;this.go('idle');this.idleKind='stretch'}break}
    case'trick':this.doTrick(dt);break}
    if(!sp)p.speed=damp(p.speed,0,12,dt);
    // never walk through scenery or off the edge
    if(!/ramp|box|hopout/.test(this.s)&&!(/^(use|guest)$/.test(this.s)&&this.k>0)){for(const c of G.solids(!p.baby)){const dx=p.pos.x-c.x,dz=p.pos.z-c.z,q=Math.hypot(dx,dz),m=c.r+(p.baby?.2:.42);if(q<m&&q>0){p.pos.x=c.x+dx/q*m;p.pos.z=c.z+dz/q*m}}nose(p,G,this,dt)}
    if(!((this.s==='use'||this.s==='guest')&&this.k>0))keepIn(p.pos,p.baby?.5:.9);
    if(this.hint>0)this.hint-=dt}
  dance(dt){const p=this.pet,T=p.T,now=performance.now()/1000,ph=clamp((now-beat.t)/.5),n=beat.n,b4=Math.floor(n/4)%4;p.mood=b4===3?'love':'happy';T.wag=2.6;this.face(dt);T.y=Math.abs(Math.sin(ph*Math.PI))*.11;const s=n%2?1:-1;if(b4===0){T.roll=s*.17;T.hz=-s*.28}else if(b4===1){T.hy=s*.6;T.paw=n%2;T.roll=s*.1}else if(b4===2){p.spin=((n%4+ph)/4)*TAU}else{T.sit=n%2;T.hx=-.25;T.ear=n%2?.8:-.1}if(n!==this.bn){this.bn=n;this.G.fx.emit(pick(['note1','note2','note3']),p.headPos(b),1,{size:.34,up:1.1,spread:.6,life:1.4})}}
  doTrick(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,n=this.d.n,K=TRICK[n],e=clamp(t/K.len),fin=()=>{if(this.k===9)return;this.k=9;p.flipA=p.rollA=p.spin=0;const fresh=!this.off('t'+n);p.hugT=0;G.gain(fresh?5:1,{fun:8,rest:-2});this.rest('t'+n,25);sfx.star();G.fx.emit('star',p.headPos(a),7,{out:1.2,up:1.2});this.go('giggle')};
    p.speed=0;if(n!=='pixel')this.face(dt);p.look=n==='pixel'?null:G.camera.position;p.mood='happy';T.wag=2;
    if(n==='hug'){this.purr=1;const h=smooth(.25,.7,t)*(t<1.95?1:0);p.hugT=h*.95;T.sit=.5;T.cheek=1;p.mood=t<1.95?'squish':'love';T.roll=Math.sin(t*9)*.05*h;if(t>.25&&!this.k){this.k=1;sfx.squish(this.pet.pitch)}if(t>1.95&&this.k===1){this.k=2;sfx.jelly();sfx.love(this.pet.pitch);p.sq.v+=6;for(let i=0;i<3;i++)G.fx.emit('heart',p.headPos(a),8,{out:1.6,up:1.6,spread:.5,size:.3})}}
    else if(n==='knead'){this.purr=.9;T.knead=1;T.sit=.35;T.hx=.16;T.cheek=.8;p.mood=t%2<1.2?'closed':'happy';if(!this.k){this.k=1;G.say('Making biscuits…')}if(Math.random()<dt*2.2)G.fx.emit('heart',p.bodyPos(a),1,{spread:.4,size:.2})}
    else if(n==='jelly'){p.mood=e<.8?'wow':'happy';const q=Math.floor(t/.27);if(q!==this.k&&t<2){this.k=q;p.sq.v+=(q%2?-1:1)*13*(1-e);if(q%2===0)sfx.jelly()}T.roll=Math.sin(t*13)*.15*(1-e);T.hz=Math.sin(t*11+1)*.25*(1-e);T.y=Math.abs(Math.sin(t*11))*.05*(1-e)}
    else if(ANTIC[n]){this.purr=ANTIC[n].purr||0;if(ANTIC[n].run(p,T,t,this.d.s,G))fin()}
    else if(n==='spin'){p.look=null;const q=e*e*(3-2*e);p.spin=q*TAU*2;T.y=.12*Math.sin(e*Math.PI);T.ear=.6;if(!this.k){this.k=1;sfx.whoosh()}}
    else if(n==='flip'){p.look=null;if(t<.3){T.y=-.08;T.pitch=.12;p.mood='focus'}else{if(!this.k){this.k=1;this.leap(6.2);sfx.boing()}const q=clamp((t-.36)/.68);p.flipA=-q*q*(3-2*q)*TAU}}
    else if(n==='dance'){if(!G.music&&!this.k){this.k=1;G.playTune(true)}this.dance(dt);if(e>=1&&!G.music)G.playTune(false)}
    else if(n==='pixel'){const d=this.d;p.mood='star';if(!this.k){this.k=1;for(let i=0;i<40;i++){const q=isle(),x=q?p.pos.x+rand(-4,4):rand(-3.6,2.6),z=q?p.pos.z+rand(-4,4):rand(-1,4.2);if(inside(x,z,1)&&Math.hypot(x-p.pos.x,z-p.pos.z)>1.8&&G.solids().every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.8)){d.x=x;d.z=z;break}}d.x??=0;d.z??=1;const c=G.camera.position;d.yaw=Math.atan2(c.x-d.x,c.z-d.z);sfx.glitch();sfx.whoosh();G.hop.start(p,d.x,d.z,d.yaw)}
      G.hop.at(t/3.9);if(t>1.9&&this.k===1){this.k=2;p.pos.x=d.x;p.pos.z=d.z;p.yaw=d.yaw;p.ground=undefined;sfx.star()}if(t>3.9&&this.k===2){this.k=3;G.hop.end();p.pop.x=.92;p.pop.v=3.4;sfx.yip(this.pet.pitch);G.fx.emit('star',p.headPos(a),14,{out:1.8,up:1.4})}}
    if(e>=1)fin()}
  startle(){this.antic('startle')}
  // something home-made: only the food goes, the dish is put down and tidied away
  dine(i,E,dt){const p=this.pet,T=p.T,d=this.d,m=p.mouth(b),B=E.beat,N=E.bites,c=this.t-.45,n=Math.floor(c/B),k=.48*(p.baby?.8:1),fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);p.speed=damp(p.speed,0,12,dt);T.sit=1;T.hx=.12;this.face(dt);p.mood=n%2?'happy':'open';T.jaw=c<0?.9:Math.max(0,Math.sin(c/B*TAU))*.8;
    d.f=damp(d.f||0,clamp((n+1)/N)*(c>0),14,dt);E.at(d.f);d.h=d.h==null?E.top:damp(d.h,E.top,9,dt);i.s=i.s+(k/.48-i.s)*Math.min(1,dt*10);i.o.quaternion.slerp(ID,1-Math.exp(-dt*12));const fl=height(p.pos.x,p.pos.z)+bedH(p.pos.x,p.pos.z)+.17*i.s;a.set(m.x+fx*(.05+.27*k),Math.max(fl,m.y-.04-(d.h*.48-.17)*i.s),m.z+fz*(.05+.27*k));i.p.lerp(a,1-Math.exp(-dt*12));
    if(n>this.k-1&&c>0&&n<N){this.k=n+1;sfx.munch();this.G.fx.emit('crumb',m,5,{size:.08,out:.9,up:.8,g:5,life:.6,spread:.06});p.sq.v-=1.5}
    if(c>N*B+.25){E.at(1);sfx.gulp();const o=i.o,s=i.s;i.remove();this.G.leave(o,s);this.G.granted?.('fruit'+i.type);this.ate(i.type,i)}}
  eat(i){i.held=false;i.carried=true;this.go('eat',{item:i})}
  ate(type,i){const G=this.G,S=G.save,F=i?.treat||FRUIT[type],p=this.pet,me=this.me,fav=me.fav===type;this.full=Math.min(125,(this.full||0)+(F.food||16)*1.5);this.need=(this.need||0)+(F.food||16)*1.1;if(this.pet.fxFreeze===undefined)this.pet.fxFreeze=0;S.eaten[type]=(S.eaten[type]||0)+1;G.gain(fav?14:7,{food:F.food,fun:F.fun+(fav?12:0),rest:F.rest||0});G.fx.emit('heart',p.headPos(a),fav?12:4,{out:.8});if(fav){sfx.love(this.pet.pitch);G.say(me.foundFav?`${F.name}! The best one!`:`${me.name} LOVES ${F.name}! That's her favourite!`,2600,['fruit'+(i.type||me.fav),'heart','heart']);me.foundFav=true}else G.say(F.note);G.fruitChanged?.();if(i?.treat?.k)G.tasted?.(i.treat.k,this,1);this.go('effect',{type})}
  effect(dt){const G=this.G,p=this.pet,T=p.T,t=this.t,k=this.d.type;p.look=G.camera.position;p.mood='happy';this.face(dt);T.wag=2;const end=s=>{if(t>s){if(this.full>78&&!this.off('stuffed'))this.go('stuffed');else{this.go('idle');this.idleKind='sit'}}};const once=(at,f)=>{if(t>=at&&this.k<=at){this.k=at+.001;f()}};
    if(k==='strawberry'){once(0,()=>{sfx.star();this.leap(3.2);G.fx.emit('star',p.headPos(a),14,{out:1.6,up:1.4})});p.mood='star';p.look=null;p.spin=smooth(0,1,t/.9)*TAU;end(1.6)}
    else if(k==='puff'){once(0,()=>sfx.fizz());p.mood=t<.6?'wow':'happy';T.y=t<3.6?.95:0;T.roll=Math.sin(t*2)*.16;T.pitch=Math.sin(t*1.6)*.12;if(t<3.4&&Math.random()<dt*7)G.puffBubble(p.mouth(a));if(!this.d.h&&t>1.6){this.d.h=1;sfx.giggle(this.pet.pitch)}end(4.6)}
    else if(k==='icepop'){once(0,()=>{sfx.brr();p.fxFreeze=3});p.mood=t<2.6?'dizzy':'happy';if(t<2.8){T.roll=Math.sin(t*48)*.12;T.jaw=.4;T.ear=.8;if(Math.random()<dt*24)G.fx.emit('snow',p.mouth(a),1,{size:.17,up:.1,g:.5,life:1.3,out:.35,vel:b.set(Math.sin(p.yaw)*1.4,0,Math.cos(p.yaw)*1.4),grow:.8})}end(3.6)}
    else if(k==='catnip'){p.mood='wow';T.ear=-.2;T.roll=Math.sin(t*40)*.06;T.wag=3;once(0,()=>{sfx.yip(this.pet.pitch);G.fx.emit('bang',p.headPos(a),1,{size:.5,up:.4,spread:.05})});if(t>.9)this.go('zoom',{hot:1})}
    else if(k==='milk'){once(0,()=>sfx.yawn(this.pet.pitch));p.mood='sleepy';T.jaw=clamp(Math.sin(t*1.8)*1.2);T.hx=-.2;T.sit=1;if(Math.random()<dt*5)G.fx.emit('spark',p.headPos(a),1,{size:.18,spread:.7});if(t>2){this.awake=0;G.save.rest=Math.min(G.save.rest,88);this.bedtime()}}
    else if(k==='mine'){once(0,()=>{sfx.star();sfx.love(p.pitch);this.leap(3);G.fx.emit('heart',p.headPos(a),12,{out:1.4,up:1.3})});p.mood=t<1?'star':'love';T.sit=t>.8?1:0;T.hz=Math.sin(t*7)*.16;end(2.4)}
    else{once(0,()=>{p.fxPrism=14;sfx.level();this.leap(3)});p.mood='star';if(Math.random()<dt*14)G.fx.emit(pick(['star','spark','heart']),p.bodyPos(a),1,{spread:.8,size:.2});end(2.2)}}

  // ---------- tummies: a lot of food makes a round, slow, slightly windy cat
  tummy(dt){const G=this.G,p=this.pet;this.full=Math.max(0,(this.full||0)-dt*.55);this.need=(this.need||0)+dt*.28;p.tum=damp(p.tum||0,smooth(38,88,this.full),1.6,dt);this.gas=(this.gas??rand(3,8))-dt*(this.full>48?1:0);
    if(this.gas<0){if(/^(idle|wander|come|follow|antic|nuzzle|sleep|stuffed)$/.test(this.s)&&!p.air){this.gas=rand(8,18);this.toot()}else this.gas=.6}}
  toot(){const G=this.G,p=this.pet,back=p.ahead(-.62*p.z,a),asleep=/sleep|stuffed/.test(this.s);this.full=Math.max(0,this.full-7);sfx.toot(p.pitch);p.sq.v+=4;back.y=p.pos.y+p.y+.42*p.z;const v={x:-Math.sin(p.yaw)*.7,y:.25,z:-Math.cos(p.yaw)*.7};G.fx.emit('toot',back,p.baby?3:5,{size:.34*Math.max(.62,p.z),out:.22,up:.35,spread:.06,life:1.5,vel:v,grow:.9});G.fx.emit('heart',back,1,{size:.15,up:.5,spread:.04,vel:v});
    if(Math.random()<.6)G.say(pick(['Pfft! Excuse me!',`${this.me.name} did a tiny toot!`,'Oopsie! Who was that?','A strawberry-scented toot!']));if(!asleep)this.go('toot',{side:Math.random()<.5?-1:1})}
  stuffed(dt){const G=this.G,p=this.pet,T=p.T,t=this.t;p.speed=0;if(t<1.2){T.sit=1;T.hx=-.12;p.mood='dizzy';if(!this.k){this.k=1;G.say(pick([`${this.me.name} is stuffed!`,'So… full… must… lie down.','One very round kitty.']))}return}
    T.belly=1;T.wag=.6;p.mood=t%4<2.6?'closed':'happy';T.blep=1;T.hy=Math.sin(t*.8)*.15;this.purr=.45;this.face(dt);if(this.k===1&&t>1.5){this.k=2;p.sq.v-=6;sfx.squish(p.pitch)}if(this.k===2&&t>3.4){this.k=3;sfx.burp(p.pitch);T.jaw=1;p.sq.v+=3;G.fx.emit('puff',p.mouth(b),2,{size:.16,up:.3,life:.7})}if(t>3.4&&t<3.7)T.jaw=.8;if(t>8.5){this.rest('stuffed',26);this.calm()}}
  // off to the litter box when it is time
  loo(){if((this.need||0)<62||this.off('loo'))return false;const u=this.G.deco.find('litter',this);if(!u)return false;if((u.mess||0)>=3){this.rest('loo',14);this.G.say('The litter box needs a scoop! Give it a tap.',3000,['decolitter','hand']);return false}this.go('use',{u});return true}
  pickUse(){if(this.off('use'))return null;const L=this.G.deco.uses(this).filter(u=>u!==this.lastUse&&!this.G.behind?.(u,this)&&u.def.use.kind!=='litter');return L.length?pick(L):null}
  // the camera follows the ride
  film(d,u,p){const G=this.G;if(this.star&&u.def.cam&&!G.calm){const q=u.def.cam;if(!d.cam)G.glance=d.cam={x:u.data.x+(q.x||0),z:u.data.z+(q.z||0),y:u.o.position.y+q.y,zoom:q.zoom*(p.baby?.8:1),pitch:q.pitch,yaw:u.data.r+(q.turn?.(d)??q.yaw??0),t:.6,u};else if(G.glance===d.cam){d.cam.t=.6;if(q.turn)d.cam.yaw=u.data.r+q.turn(d);d.cam.y=Math.max(u.o.position.y+q.y*(isle()?.65:1),p.pos.y+.55);if(isle()){const m=innerWidth<innerHeight?.88:.75;d.cam.x=lerp(u.data.x+(q.x||0),p.pos.x,m);d.cam.z=lerp(u.data.z+(q.z||0),p.pos.z,m)}}}}
  // ---------- rides: walk to the start, wait for a turn, then the ride carries her along
  rideIt(dt,go){const G=this.G,p=this.pet,T=p.T,d=this.d,u=d.u,U=u.def.use,crew=u.crew||(u.crew=new Set()),end=()=>{crew.delete(this);this.seatY=null;p.y=0;p.vy=0;p.air=false;p.flipA=p.rollA=p.spin=0;p.popT=1;this.lastUse=u;this.rest('use',this.star?rand(6,12):rand(2,6))};
    if(!u.live||!this.k&&d.len===0){end();this.calm();return}
    if(!this.k){const o=u.at(...U.from(this,u)),room=crew.size<(U.many||1)&&(!U.ready||U.ready(u)),n=Math.hypot(o.x-p.pos.x,o.z-p.pos.z);p.look=u.at(0,Math.min(2.4,u.def.tall||.6),0);if(u.def.cam?.turn&&n<4.5)this.film(d,u,p);d.w??=0;
      if(!room&&n<(p.baby?1.6:1.1)){T.sit=1;T.wag=2.4;p.mood='star';this.turn(u.o.position.x,u.o.position.z,dt,6);p.speed=damp(p.speed,0,12,dt);if((d.w+=dt)>12){end();this.calm()}return}
      // somebody may be standing on the very spot: near enough will do
      if(!(Math.hypot(p.pos.x-d.bx,p.pos.z-d.bz)<.12)){d.bx=p.pos.x;d.bz=p.pos.z;d.bt=0}else d.bt+=dt;
      if(go(o.x,o.z,(p.baby?3:2.9)*(this.star&&n>3?1.4:1),.28)||n<1.3&&d.bt>.7){if(room){this.k=1;this.t=0;d.t0=0;crew.add(this);sfx.chirp(p.pitch);G.rode?.(u,this)}}else if(this.t-d.w>22){end();this.calm()}return}
    this.film(d,u,p);
    if(U.run({c:this,u,p,T,dt,d,G,h:height})){end();if(this.star||Math.random()<.4)G.gain(this.star?4:1,{fun:this.star?14:4,rest:this.star?-2:0});p.sq.v-=3;this.go('giggle')}}
  // ---------- using the furniture: walk up, hop on, enjoy it, hop off
  useIt(dt,go){if(this.d.u.def.use.run)return this.rideIt(dt,go);const G=this.G,p=this.pet,T=p.T,d=this.d,u=d.u,U=u.def.use,t=this.t,z=p.z,stop=()=>{if(u.busy===this)u.busy=null;this.seatY=null;this.lastUse=u;this.rest('use',rand(5,12))};
    if(!u.live||(u.held&&!this.k)||(u.busy&&u.busy!==this)){stop();this.calm();return}if(u.held&&this.k===2)d.len=0;
    const L=(x,y,q)=>u.at(x,y,q),seat=U.seat?U.seat(p.baby,u):null,out=U.out?U.out(p.baby):[0,0,u.def.d+(p.baby?.5:1.05)];
    if(this.k===0){const o=d.at||(d.at=this.spot(u,out,!seat||U.front));if(!o){this.rest('use',8);this.rest('loo',10);if(this.star&&U.kind!=='litter')G.say('There is no room to get there!',2000,['no']);stop();this.calm();return}p.look=u.o.position;/* somebody stands or sits in the way: from here she can hop as well */if(!(Math.hypot(p.pos.x-d.bx,p.pos.z-d.bz)<.12)){d.bx=p.pos.x;d.bz=p.pos.z;d.bt=0}else d.bt+=dt;if(go(o.x,o.z,U.kind==='litter'?3.1:2.3,.22)||d.bt>.7&&Math.hypot(o.x-p.pos.x,o.z-p.pos.z)<(seat?1.3:.8)){u.busy=this;if(!seat){this.k=2;this.t=0}else{this.k=1;this.t=0;d.x=p.pos.x;d.z=p.pos.z;d.y=p.ground;sfx.chirp(p.pitch)}}else if(t>8){stop();this.calm()}return}
    p.speed=0;const face=y=>{p.yaw+=angDiff(p.yaw,u.o.rotation.y+y)*(1-Math.exp(-dt*8))};
    if(this.k===1){const e=clamp(t/.5),s=L(...seat),ov=smooth(.15,1,e),ri=smooth(0,.7,e);p.pos.x=lerp(d.x,s.x,ov);p.pos.z=lerp(d.z,s.z,ov);this.seatY=lerp(d.y,s.y,ri);p.y=Math.sin(e*Math.PI)*.22;face(U.yaw??0);if(e>=1){p.y=0;this.k=2;this.t=0;p.sq.v-=5;sfx.squish(p.pitch);u.bump?.()}return}
    if(this.k===3){const e=clamp(t/.45),o=d.to||(d.to=this.spot(u,out,U.front)||L(...out));p.pos.x=lerp(d.x,o.x,1-(1-e)**2);p.pos.z=lerp(d.z,o.z,1-(1-e)**2);this.seatY=lerp(d.y,height(o.x,o.z),e**2.2);p.y=Math.sin(e*Math.PI)*.2;p.mood='happy';if(e>=1){p.y=0;p.sq.v-=4;stop();const loo=U.kind==='litter';this.calm();if(loo){this.go('zoom',{n:1});G.say(pick(['All done… ZOOM!','Poop zoomies!','So much lighter!']))}}return}
    // k 2: enjoying it
    if(seat){const s=L(...seat);p.pos.x=s.x;p.pos.z=s.z;this.seatY=s.y;face(U.yaw??0)}else this.turn(u.o.position.x,u.o.position.z,dt,8);
    const len=d.len??(d.len=U.len||7);const n=Math.floor(t/(U.beat||.8)),beat=n!==d.n&&(d.n=n,true);
    switch(U.kind){
    case'nap':if(G.world.target)G.save.rest=Math.min(100,G.save.rest+dt*1.1);T.lie=clamp(t*1.4);T.hx=.24*T.lie;T.hz=.2*T.lie;T.ear=.7;T.tuck=U.tuck?1:0;p.mood='closed';this.purr=.45;if(beat&&n%2)G.fx.emit('z',p.headPos(b),1,{size:.26*Math.max(.7,z),up:.4,out:.2,life:2,spread:.05});break;
    case'sit':T.sit=1;T.tuck=U.tuck?1:0;p.look=t%5<3?G.camera.position:null;p.mood=t%5<3?'happy':'closed';T.wag=1.2;this.purr=.3;break;
    case'scratch':T.pitch=-.5;T.knead=1;T.stretch=.5;T.ear=.3;p.mood='closed';if(beat){sfx.scratch();G.fx.emit('crumb',p.mouth(b),2,{size:.07,out:.5,up:.2,g:4,life:.5});u.wob=.5}break;
    case'watch':T.sit=1;p.look=u.o.position;p.mood=n%4<2?'wow':'star';T.hz=Math.sin(t*1.3)*.22;T.wag=1.8;if(beat&&n%3===2)sfx.chirp(p.pitch);break;
    case'warm':T.lie=.85;p.mood=t%6<4?'closed':'happy';this.purr=.6;break;
    case'piano':T.sit=.75;T.knead=1;p.mood='happy';T.hz=Math.sin(t*4)*.15;if(beat){sfx.note(Math.floor(rand(4,15)));G.fx.emit(pick(['note1','note2','note3']),p.headPos(b),1,{size:.28,up:1.1,spread:.4,life:1.3});u.wob=.25}break;
    case'bath':T.sit=1;T.tuck=1;p.mood=n%5<3?'happy':'closed';T.blep=n%5===4?1:0;T.paw=clamp(Math.sin(t*1.6)*2);if(beat){sfx.plip();G.fx.emit('snow',p.headPos(b),2,{size:.16,out:.5,up:.7,spread:.35,life:1.3})}break;
    case'pit':T.sit=.8;T.tuck=1;p.mood='star';if(beat){this.leap(1.7);sfx.pop();u.splash?.()}break;
    case'peek':T.lie=.8;T.tuck=1;p.look=G.camera.position;p.mood=n%4<2?'open':'happy';T.ear=n%4===3?-.3:0;break;
    case'bowl':T.pitch=.2;T.hx=.35+Math.sin(t*9)*.12;T.jaw=Math.max(0,Math.sin(t*9));p.mood='happy';if(beat){sfx.munch();G.fx.emit('crumb',p.mouth(b),2,{size:.07,out:.5,up:.5,g:5,life:.5,spread:.05})}if(t>len-.05&&!d.fed){d.fed=1;G.gain(1,{food:6});this.full=Math.min(125,(this.full||0)+10);this.need=(this.need||0)+10}break;
    case'mirror':T.sit=1;p.look=u.o.position;p.mood=n%3===0?'wink':'love';T.hz=n%2?.25:-.25;T.paw=n%3===2?1:0;if(beat&&n%3===0)G.fx.emit('heart',p.headPos(b),1,{spread:.2,size:.2});break;
    case'litter':{T.tuck=1;const A=1.5,B=len-1.9;if(t<A){T.knead=1;T.sit=.3;T.hx=.35;p.mood='focus';if(beat){sfx.dig();G.fx.emit('sand',p.ahead(.35*z,a).setY(this.seatY+.1),3,{size:.07,out:.8,up:1,g:6,life:.5})}}
      else if(t<B){T.sit=.9;T.y=-.03;T.roll=Math.sin(t*30)*.02;p.look=G.camera.position;p.mood=t<B-.7?'closed':'love';T.ear=.4;if(!d.p&&t>A+.7){d.p=1;sfx.plop();u.soil?.()}if(!d.r&&t>B-.7){d.r=1;sfx.love(p.pitch);this.need=0;this.full=Math.max(0,this.full-28)}}
      else{T.knead=1;T.hx=.3;p.mood='happy';if(beat){sfx.dig();G.fx.emit('sand',p.ahead(-.4*z,a).setY(this.seatY+.12),4,{size:.07,out:.9,up:1.4,g:6,life:.55})}}break}}
    if(t>len){if(seat){this.k=3;this.t=0;d.x=p.pos.x;d.z=p.pos.z;d.y=this.seatY;G.gain(1,{fun:5})}else{stop();G.gain(1,{fun:4});this.calm()}}}
}
