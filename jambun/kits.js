// The baby kitties: small, squeaky, and always up to something.
import {TAU,V3,clamp,lerp,smooth,damp,rand,pick,angDiff} from './util.js';
import {height,inside,keepIn,place,BED} from './world.js';
import {PATCH} from './home.js';
import {Pet} from './pet.js';
import {Brain,nose} from './brain.js';
import {ANTIC,chooseAntic,pers} from './antics.js';
import {sfx} from './audio.js';
import {tot} from './physics.js';
import {dress,TALL} from './style.js';
import {together} from './mama.js';
const a=new V3(),b=new V3();
export const NAMES=['Pip','Dot','Jammy','Bean','Truffle','Button','Crumb','Poppet','Tart','Scone','Pudding','Biscuit','Sorbet','Posy','Jelly','Minnow'];
// where everyone sleeps: the first two snuggle up against mum on the big cushion, the rest make a ring round the bed
const nook=(i,n)=>{const f=.35;if(i<2){const s=i?-1:1,a=.86*s,b=-.28;return[BED.x+Math.cos(f)*a+Math.sin(f)*b,BED.z-Math.sin(f)*a+Math.cos(f)*b,f-s*.12]}const an=f+(i-2-(n-3)/2)*.72;return[BED.x+Math.sin(an)*1.86,BED.z+Math.cos(an)*1.86,an+1.9]};
// states with a kitten's own way of doing things. Everything else, she does just like her mum
// on the way to a toy or a door they are still in each other's way; only once they sit in it they are not
const walks=o=>/^(use|house)$/.test(o.s)&&!(o.k>0);
const OWN=/^(mama|audience|born|follow|tag|nuzzle|tail|ride|hop|ball|pick|house|toBed|sleep)$/,TINY=/^(idle|antic|wander|zoom|butterfly|beg)$/;
// a newborn is tiny. Stroking and feeding makes it grow, in three steps that everybody can see
const zOf=d=>.43*(1-.27*clamp(+d.tiny||0));
export class Kit extends Brain{
  constructor(G,data,at){const p=new Pet(G.scene,{z:zOf(data),baby:true,coat:data.coat,pitch:data.pitch});super(G,p);this.data=data;p.pos.copy(at);p.yaw=rand(TAU);p.root.userData.owner=this;this.pet=p;tot(p);dress(p,data.out||{});this.go('idle');this.d.wait=rand(.3,2)}
  cared(n=1){const d=this.data;if(!(d.tiny>0)||this.G.t-(this.careT??-9)<1.6)return;this.careT=this.G.t;const was=Math.ceil(d.tiny*3);d.tiny=Math.max(0,d.tiny-.042*n);if(d.tiny<.01)d.tiny=0;const left=Math.ceil(d.tiny*3);if(was===left)return;const p=this.pet;p.pop.x=.8;p.pop.v=5;p.sq.v+=5;sfx.level();sfx.mew(p.pitch);this.G.fx.emit('star',p.bodyPos(a),12,{out:1.2,up:1.4,spread:.2,size:.24});this.G.say(left?`Look, ${d.name} is growing!`:`${d.name} is big and strong now!`,3000,[this,'heart']);this.G.gain(4)}
  petted(w){super.petted(w);this.cared()}
  eat(i){super.eat(i);this.cared(2.5)}
  get me(){return this.data}
  get slot(){return this.G.kits.indexOf(this)}
  calm(){this.go('idle');this.d.wait=1.2}
  say(line,odds=1){if(Math.random()<odds&&place.room?.id!=='shop')this.G.say(`${this.me.name} ${line}`)}
  boop(part){const p=this.pet;if(this.s==='mama'&&this.d.S.tap(this))return;if(this.star&&!OWN.test(this.s))return super.boop(part);this.awake=30;if(this.s==='sleep'){sfx.yawn(p.pitch);this.go('idle');return}if(/eat|house/.test(this.s)||this.busy())return;sfx.mew(p.pitch);p.sq.v+=4;this.G.fx.emit('heart',p.headPos(a),2,{spread:.15});this.G.gain(1,{fun:1.5});this.G.say(pick([`Mew! I'm ${this.me.name}!`,`${this.me.name} says mew!`,`Boop! Hello, ${this.me.name}!`]),1600);if(/ride|hop/.test(this.s))return;
    if(part==='nose')this.antic('sneeze');else if(part==='belly')this.go('belly',{},this.touch=this.G.t);else{p.jump(2.2);this.go('idle');this.d.wait=.8}}
  think(){if(this.star)return super.think();if(this.next){const n=this.next;this.next=null;return this.trick(n)}const G=this.G,room=!!place.room,p=this.pet,mum=G.brain,m=mum.pet,k=this.me.pers,far=Math.hypot(m.pos.x-p.pos.x,m.pos.z-p.pos.z);if(G.wanted&&!G.held){this.go('idle');this.d.wait=.4;return}
    const I=place.room?.isle,fly=room?I?.flies:G.world.flies;if(this.loo())return;if(G.world.target===1&&this.awake<=0)return this.bedtime();
    if((this.full||0)>78&&!this.off('stuffed'))return this.go('stuffed');const use=this.pickUse();if(use&&Math.random()<(I?.72:room?.45:.16))return this.go('use',{u:use});
    if(far>(I?12:4.4)||(far>2.7&&Math.random()<pers(k).follow*(I?.3:1)))return this.go('follow');
    /* mama is busy with one of the others: come and see */const show=mum.s==='mama'&&!mum.d.S.all.includes(this);if(show&&!mum.d.S.K.moves&&Math.random()<.6)return this.antic(chooseAntic(k,this.last));const o=show?['antic','antic','wander']:['antic','antic','antic','antic','wander',fly?.length?'butterfly':'wander','play'],calm=/idle|antic|petted|sleep/.test(mum.s)&&!mum.away&&!G.kits.some(q=>q.s==='ride');if(calm&&!TALL.test(G.save.out?.hat))o.push('ride','ride');if(!/tramp|trick|domino|mama/.test(mum.s))o.push('tail','nuzzle','nuzzle');if(G.things.some(t=>t.cat==='ball'&&!t.held&&!t.carried))o.push('ball','ball','ball');if(!room&&(G.world.homes.filter(h=>h.on).length>1||Math.random()<.4))o.push('house');if(!room&&G.world.plants.some(q=>q.ripe)&&!this.off('pick'))o.push('pick');const pals=G.near().filter(q=>q!==this&&q.data);if(pals.length)o.push('tag','tag');
    const c=pick(o);
    if(c==='antic')return this.antic(chooseAntic(k,this.last));if(c==='wander'){for(let i=0;i<20;i++){const o=I?p:m,x=o.pos.x+rand(-3,3),z=o.pos.z+rand(-2.4,2.4);if(inside(x,z,1.4)&&G.solids().every(q=>Math.hypot(q.x-x,q.z-z)>q.r+.5))return this.go('wander',{x,z})}}
    if(c==='butterfly')return this.go('butterfly',{f:pick(fly)});if(c==='tag'){return this.go('tag',{to:pick(pals)})}
    if(c==='pick'){const q=pick(G.world.plants.filter(q=>q.ripe));return this.go('pick',{q})}
    if(c==='play'){this.go('zoom');return}if(c==='nuzzle'&&/idle|antic/.test(mum.s)&&!mum.off('rub')&&!(G.t-(mum.touch??-9)<4)&&together(G,pick(['rub','rub','nose']),[this])){mum.rest('rub',20);return}this.go(c)}
  antic(n){this.last=n;this.go('antic',{n,s:{n:-1}});if(ANTIC[n].say)this.say(ANTIC[n].say,.22)}
  update(dt){const G=this.G,p=this.pet,m=G.brain.pet,star=this.star;p.z=damp(p.z,zOf(this.data),2.5,dt);p.begin();const own=()=>OWN.test(this.s)||(!star&&TINY.test(this.s));
    if(own())this.mine(dt);else{super.update(dt)}
    if((walks(this)||!/ride|hop|house|use|tramp|boxin|hopout|guest/.test(this.s))){const e=Math.min(1,dt*18),MS=this.s==='mama'&&this.d.S,late=MS&&MS.push&&!MS.play&&!MS.here.has(this)&&MS.t<7,act=MS&&(MS.push||MS.play&&!MS.K.line);/* in a scene everybody has her own place already */if(!m.hidden&&!act)p.aside(m,e);if(!act||late/* gently, on the last steps to her place */)for(const o of G.kits)if(o!==this&&!o.away&&(walks(o)||!/ride|hop|house|use|tramp|box/.test(o.s)))p.aside(o.pet,late?e*.4:e);{const S=!this.busy()&&!/toBed|sleep/.test(this.s);for(const c of G.solids()){const dx=p.pos.x-c.x,dz=p.pos.z-c.z,q=Math.hypot(dx,dz),r=c.r+.2;if(q<r&&q>0){p.pos.x=c.x+dx/q*r;p.pos.z=c.z+dz/q*r}}if(S&&!act)nose(p,G,this,dt)}keepIn(p.pos,p.z)}
    p.update(dt,G.t+this.slot*1.7,this.floor??G.floor(this));this.floor=null}
  mine(dt){const G=this.G,p=this.pet,Z=p.z,m=G.brain.pet;this.t+=dt;this.awake=Math.max(0,this.awake-dt);p.hugT=this.hugK||0;this.tummy(dt);const T=p.T,sp=pers(this.me.pers).speed*(1-.42*p.tum);this.purr=0;let mv=0,floor=null;
    if(!/antic|trick/.test(this.s)){p.flipA=p.rollA=p.spin=0;p.moon=0}
    if(this.star){if(this.interrupt()){this.think();if(!OWN.test(this.s))return}}
    // things worth dropping everything for
    else if(!/house|ride|hop|sleep|born|toBed/.test(this.s)){const h=G.held;if(this.next)this.think();else if(h?.cat==='fruit'&&this.s!=='beg'&&(this.full||0)<100&&(G.aimed===this||Math.hypot(h.p.x-p.pos.x,h.p.z-p.pos.z)<3.6))this.go('beg');else if(G.lure&&this.s!=='hunt'&&!this.off('hunt'))this.go('hunt');else if(/idle|antic|wander/.test(this.s)&&!this.off('ball')){const f=G.things.find(t=>t.cat==='ball'&&t.thrown);if(f)this.go('ball')}if(!OWN.test(this.s)&&!TINY.test(this.s))return}
    const d=this.d,t=this.t,go=(x,z,s,st)=>{mv=1;return this.walk(x,z,s*sp,st,dt)},
      // in no hurry: she walks when it is near, and trots or runs when it is far
      amble=(x,z,s,st)=>go(x,z,lerp(Math.min(s,.85),s,smooth(1,3.4,Math.hypot(x-p.pos.x,z-p.pos.z))),st);
    switch(this.s){
    case'mama':mv=1;d.S.step(this,dt,go);break;
    case'audience':{const q=d.S.mum.pet;p.look=(t%5<3?q:d.S.kits[0].pet).headPos(this._m||(this._m=new V3()));if(!this.k){T.mast=.8;p.mood='happy';if(go(d.x,d.z,2.6,.15)||t>7){this.k=1;this.t=0}}else{this.turn(q.pos.x,q.pos.z,dt,7);T.sit=1;T.wag=1.8;p.mood=t%4<1.6?'star':'happy';if(!p.air&&Math.random()<dt*.25){p.jump(1.6);if(Math.random()<.4)sfx.chirp(p.pitch)}}if(d.S.over||t>40){this.go('idle');this.d.wait=rand(.4,1.6)}break}
    case'born':{p.mood=t<.7?'closed':t<1.7?'wow':t<3||t%5<1.4?'happy':t%5<3.6?'star':'open';T.sit=1;/* she looks at you while you think of a name */if(t>3){T.hz=Math.sin(t*1.3)*.13;T.wag=1.6;p.look=G.camera.position}if(this.k===0&&t>.8){this.k=1;sfx.mew(p.pitch)}if(this.k===1&&t>2){this.k=2;sfx.mew(p.pitch*1.05);p.jump(2.4);G.fx.emit('heart',p.headPos(a),6,{spread:.3})}this.face(dt);if(t>3&&(G.naming!==this||t>150))this.go('nuzzle');break}
    case'idle':{p.look=t%4<2.6?G.camera.position:m.headPos(this._m||(this._m=new V3()));T.sit=1;T.wag=1.4;if(t>(d.wait??1))this.think();break}
    case'antic':{const A=ANTIC[d.n];this.purr=(A.purr||0)*.5;if(A.run(p,T,t,d.s,G)){p.spin=0;p.moon=0;this.go('idle');this.d.wait=rand(.3,1.4)}break}
    case'follow':{const n=G.kits.length,i=this.slot,an=m.yaw+Math.PI+(i-(n-1)/2)*.62,r=1.4+.36*(i%2),x=m.pos.x+Math.sin(an)*r,z=m.pos.z+Math.cos(an)*r;p.mood='happy';T.wag=1.4;T.mast=.9;p.look=m.headPos(b);if(amble(x,z,3.1,.25)||t>12)this.go('idle');break}
    case'wander':if(go(d.x,d.z,.8,.2)||t>11)this.go('idle');break;
    case'zoom':{p.mood='star';T.ear=.5;const an=(d.a??(d.a=Math.atan2(p.pos.z-m.pos.z,p.pos.x-m.pos.x)))+.6,x=m.pos.x+Math.cos(an)*1.9,z=m.pos.z+Math.sin(an)*1.7;if(!inside(x,z,1)||go(x,z,3.9,.5))d.a=an;if(t>3.2)this.antic(Math.random()<.5?'topple':'bounce');break}
    case'tag':{const o=d.to;if(!o||o.s==='house'||t>6){this.go('idle');break}p.mood='star';T.wag=2.6;if(/idle|wander/.test(o.s)&&t>.4){o.go('zoom')}if(go(o.pet.pos.x,o.pet.pos.z,3.6,.62)&&t>.5){sfx.giggle(p.pitch);p.sq.v+=4;o.pet.sq.v+=5;o.pet.jump(2);G.fx.emit('star',p.headPos(a),5,{out:.9,size:.18});this.antic('bounce')}break}
    case'nuzzle':{p.look=m.headPos(b);const an=m.yaw+(this.slot%2?1:-1)*(.72+.78*(this.slot>>1&1)+.3*(this.slot>>2)),x=m.pos.x+Math.sin(an)*1.15,z=m.pos.z+Math.cos(an)*1.15;if(!this.k){T.mast=1;if(amble(x,z,2.6,.15)||t>9){this.k=1;this.t=0;sfx.chirp(p.pitch)}}else{this.turn(m.pos.x,m.pos.z,dt,8);p.mood='love';T.cheek=1;T.hz=Math.sin(t*5)*.25;T.pitch=.08;this.purr=.4;if(t>.5&&this.k===1){this.k=2;G.fx.emit('heart',p.headPos(a),3,{spread:.2});if(/idle|antic/.test(G.brain.s)){G.brain.nuzzled=G.t}}if(t>2.4)this.go('idle')}break}
    case'tail':{const c=m.chain[6];p.look=c;p.mood='focus';if(!this.k){if(go(c.x,c.z,2.2,.72)){d.w=(d.w||0)+dt;this.turn(c.x,c.z,dt,9);T.pitch=.2;T.roll=Math.sin(t*24)*.09;T.wag=3;if(d.w>.9){this.k=1;this.t=0;p.jump(2.6);sfx.yip(p.pitch)}}if(t>7)this.go('idle')}else{if(p.air)go(c.x,c.z,3,.2);if(!p.air&&t>.3){if(this.k===1){this.k=2;m.sq.v+=4;sfx.squeak(1);G.fx.emit('star',c,4,{out:.8,size:.18});if(/idle|antic/.test(G.brain.s))G.brain.antic('startle')}p.mood='star';if(t>1.3)this.antic('bounce')}}break}
    case'ride':{const top=m.topPos(this._t||(this._t=new V3())),hatty=.03;if(this.k===0){if(!/idle|antic|petted|sleep/.test(G.brain.s)||t>6){this.go('idle');break}p.look=top;if(go(m.pos.x,m.pos.z,2.8,1)){this.k=1;this.t=0;d.x=p.pos.x;d.z=p.pos.z;d.y=p.ground;sfx.yip(p.pitch);p.sq.v+=5}break}
      const e=clamp(t/.55);mv=1;p.speed=0;if(this.k===1){const over=smooth(.3,1,e),rise=smooth(0,.62,e);p.pos.x=lerp(d.x,top.x,over);p.pos.z=lerp(d.z,top.z,over);floor=p.ground=lerp(d.y,top.y-hatty,rise);p.y=Math.sin(e*Math.PI)*.4;if(e>=1){this.k=2;this.t=0;p.y=0;p.sq.v-=6;m.sq.v-=4;sfx.squish(p.pitch);G.fx.emit('heart',p.headPos(a),3);G.brain.rider=this;this.say('found the best seat!',.6)}}
      else{p.pos.x=top.x;p.pos.z=top.z;p.ground=floor=top.y-hatty;p.yaw+=angDiff(p.yaw,m.yaw)*(1-Math.exp(-dt*7));T.lie=.75;T.wag=1.6;T.roll=m.P.roll*.8-m.P.hz*.7;p.mood=t%4<2.4?'happy':'closed';this.purr=.3;if(!G.quake?.live&&t>rand(9,14)||!/idle|antic|petted|sleep|wander|giggle|come|quake/.test(G.brain.s)||m.P.belly>.3||m.air||Math.abs(m.spin)>.4){G.brain.rider=null;const w=m.yaw+(this.slot%2?-1:1)*1.75,f=keepIn(a.set(m.pos.x+Math.sin(w)*1.45,0,m.pos.z+Math.cos(w)*1.45),.3);this.k=3;this.t=0;d.x=p.pos.x;d.z=p.pos.z;d.y=p.ground;d.ax=f.x;d.az=f.z;sfx.chirp(p.pitch);this.go('hop',{...d})}}break}
    case'hop':{const e=clamp(t/.5);mv=1;p.speed=0;const out=1-(1-e)**2;p.pos.x=lerp(d.x,d.ax,out);p.pos.z=lerp(d.z,d.az,out);p.ground=floor=lerp(d.y,height(d.ax,d.az),e**2.6);p.y=Math.sin(e*Math.PI)*.3;p.mood='wow';// if mum moves into the way, drift clear of her
      if(!m.hidden&&e<1){const x=p.pos.x,z=p.pos.z;p.aside(m,Math.min(1,dt*20));const q=Math.max(.15,out);d.ax+=(p.pos.x-x)/q;d.az+=(p.pos.z-z)/q;b.set(d.ax,0,d.az);keepIn(b,.3);d.ax=b.x;d.az=b.z;keepIn(p.pos,.1)}if(e>=1){p.y=0;p.sq.v-=6;this.go('idle')}break}
    case'ball':{const i=G.things.find(t=>t.cat==='ball'&&!t.held&&!t.carried);if(!i||t>9){this.rest('ball',8);this.go('idle');break}p.look=i.p;p.mood='focus';if(go(i.p.x,i.p.z,3.5,.45)&&i.p.y-p.pos.y<.7){i.launch({x:Math.sin(p.yaw)*2.2+rand(-.6,.6),y:rand(1.4,2.4),z:Math.cos(p.yaw)*2.2+rand(-.6,.6)});i.thrown=false;p.sq.v+=4;sfx.squeak(p.pitch*.8);if(++this.k>3){this.rest('ball',14);G.gain(1,{fun:2});this.antic('bounce')}}break}
    case'butterfly':{const f=d.f;if(!f.visible||t>6){this.go('idle');break}p.look=f.position;p.mood='wow';if(inside(f.position.x,f.position.z,1.3))go(f.position.x,f.position.z,2.1,.4);if(!p.air&&t>1&&Math.random()<dt*1.6){p.jump(3);if(Math.random()<.5)sfx.chirp(p.pitch)}break}
    case'pick':{const q=d.q;if(!q.ripe||t>12){this.go('idle');break}p.look=q.p;if(amble(q.p.x+.3,q.p.z+.3,2.6,.35)){this.rest('pick',50);G.pickBerry(q,1);this.say('picked a berry for you!');sfx.chirp(p.pitch);this.antic('bounce')}break}
    case'house':{const H=G.world.homes.filter(h=>h.on),A=d.A||(d.A=pick(H)),q=A.door;if(this.k===0){p.look=a.set(q.x,.5,q.z);if(amble(q.x,q.z,2.9,.3)||t>12){this.k=1;this.t=0}}
      else if(this.k===1){mv=1;p.speed=1.4;p.yaw=q.yaw+Math.PI;p.pos.x-=Math.sin(q.yaw)*dt*.9;p.pos.z-=Math.cos(q.yaw)*dt*.9;p.popT=0;if(t>.55){this.k=2;this.t=0;d.B=pick(H);d.w=rand(1.4,3.4)}}
      else if(this.k===2){p.mood='happy';if(t>d.w){const o=d.B.door;p.pos.set(o.x,0,o.z);p.yaw=o.yaw;p.ground=undefined;p.popT=1;p.pop.x=.05;p.pop.v=6;this.k=3;this.t=0;p.jump(3);sfx.mew(p.pitch);G.fx.emit('spark2',a.set(o.x,.6,o.z),8,{out:1,size:.2});if(d.B!==A)this.say(`went in the ${A.h.name.toLowerCase()} and came out of the ${d.B.h.name.toLowerCase()}!`,.6)}}else{p.mood='star';if(t>.9)this.go('idle')}break}
    case'beg':{const h=G.held;if(!h||h.cat!=='fruit'){this.go('idle');break}p.look=h.p;p.mood='star';T.wag=2.6;const dd=Math.hypot(h.p.x-p.pos.x,h.p.z-p.pos.z);const mine=G.aimed===this;if(mine&&G.aimT>.2&&p.mouth(b).distanceTo(h.p)<.45){h.held=false;G.held=null;G.dragEnd?.();h.carried=true;this.eat(h);break}if(G.aimed?mine&&dd>.6:dd>.75+.16*this.slot)go(h.p.x,h.p.z,2.8,.7+.16*this.slot);else{this.turn(h.p.x,h.p.z,dt,9);T.sit=1;T.jaw=.4+.2*Math.sin(t*10);T.stretch=.4;if(!p.air&&Math.random()<dt*1.2)p.jump(1.9)}if(!this.k&&t>.3){this.k=1;sfx.ask(p.pitch)}break}
    case'toBed':{const[x,z,an]=nook(this.slot,G.kits.length);p.mood='sleepy';if(go(x,z,1.05,.2)||t>16)this.go('sleep',{an});break}
    case'sleep':{if(this.star)G.save.rest=Math.min(100,G.save.rest+dt*1.1);T.lie=1;T.hx=.26;T.hz=this.slot%2?.22:-.22;T.ear=.8;T.wag=.05;p.mood='closed';p.yaw+=angDiff(p.yaw,d.an??p.yaw)*(1-Math.exp(-dt*2));if(t-this.k>3.4){this.k=t;G.fx.emit('z',p.headPos(b).add(a.set(.1,.25,0)),1,{size:.18,up:.35,out:.15,life:2,spread:.04})}if(G.world.target===0||this.awake>0)this.antic('yawn');break}}
    if(!mv)p.speed=damp(p.speed,0,12,dt);
    if(!/ride|hop|house/.test(this.s))for(const c of G.solids()){const dx=p.pos.x-c.x,dz=p.pos.z-c.z,q=Math.hypot(dx,dz),r=c.r+.2;if(q<r&&q>0){p.pos.x=c.x+dx/q*r;p.pos.z=c.z+dz/q*r}}
    this.floor=floor}
}
