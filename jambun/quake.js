// The phone is being shaken: everybody screams, grabs the ground and holds on. Then they look around, shake themselves and laugh.
import {V3,clamp,damp,rand,pick} from './util.js';
import {place} from './world.js';
import {sfx} from './audio.js';
import {ANTIC} from './antics.js';
const a=new V3();
// what somebody can drop at once. Whoever is up on a slide, in a house or eating holds on where she is
const LOOSE=/^(idle|antic|wander|come|five|nope|toot|stuffed|lick|meet|giggle|sneeze|watch|butterfly|zoom|await|nudge|bubble|dance|stalk|petted|squished|belly|hunt|toEat|fetch|gaze|follow|tag|nuzzle|tail|ball|pick|audience|sleep|toBed|carry|quake|beg|mama)$/,WALK=/^(toTramp|boxin|house|ride|use)$/;
const HOW=['spread','spread','leap','hide'];
// how each of them gets over it
const THEN={cuddle:['dry','phew','wash','phew'],zoomy:['bounce','again','dry','again'],sassy:['flick','wash','dry','flick'],sleepy:['phew','nap','dry','phew'],goof:['topple','hiccup','dry','again','sneeze']};
Object.assign(ANTIC,{
  dry:{say:'shook herself from nose to tail.',run(p,T,t,s,G){const k=clamp(t*5)*clamp((1.25-t)*5),w=t*43;p.mood=t<1.25?'closed':'happy';T.roll=Math.sin(w)*.2*k;T.hz=Math.sin(w-1.1)*.42*k;T.hx=.12*k;T.ear=.5*k+Math.sin(w-1.6)*.5*k;T.wag=3;if(!s.a){s.a=1;sfx.fluff(p.pitch)}if(k>.5&&Math.random()<.3)G.fx.emit(pick(['puff','spark']),p.bodyPos(a),1,{size:.16*Math.max(.6,p.z),out:1.8,up:.9,life:.55,spread:.4*p.z});if(t>1.3&&!s.b){s.b=1;sfx.chirp(p.pitch)}return t>1.9}},
  phew:{say:'needs a moment.',run(p,T,t,s,G){p.look=G.camera.position;const out=clamp(Math.sin(clamp((t-.5)/1.5)*Math.PI)*1.3);T.sit=1;p.mood=t<.5?'wow':t<2.1?'closed':'happy';T.jaw=out*.32;T.hx=-.16*out+.14*clamp((t-1.8)*2)*clamp((2.6-t)*2);T.ear=.6*out;T.paw=t>2.1&&t<3?.9:0;if(t>.55&&!s.a){s.a=1;sfx.aww(p.pitch);p.sq.v-=3;G.fx.emit('puff',p.mouth(a),2,{size:.16*Math.max(.6,p.z),out:.5,up:.2,life:.7})}return t>3.2}},
  again:{say:'wants to do that again!',run(p,T,t,s,G){p.look=G.camera.position;p.mood='star';T.wag=3;T.ear=-.2;T.jaw=.3;if(!p.air&&t<1.7){p.jump(3*(p.baby?.72:1));if(!s.a||Math.random()<.4){s.a=1;sfx.yip(p.pitch)}}if(t>1.9){T.sit=1;T.paw=1;T.jaw=0;p.mood='happy'}return t>3&&!p.air}}});
export class Quake{
  constructor(G){this.G=G;this.live=false;this.k=0;this.t=0;this.n=0;this.end=-99;this.last=-99}
  // on: somebody is shaking right now, k: how hard
  update(dt,on,k){const G=this.G,L=G.here().filter(o=>!o.away);if(on&&!this.live){this.live=true;this.t=0;this.n++;this.beat=0;this.start(L)}
    if(!on&&this.live){this.live=false;this.end=G.t;this.stop(L)}
    this.k=damp(this.k,this.live?k:0,this.live?9:5,dt);
    if(this.live){this.t+=dt;G.shake=Math.max(G.shake||0,.5*this.k);
      // also whoever comes out of a house in the middle of it
      for(const o of L)if(o.quake!==this.n)this.scare(o);
      if((this.beat-=dt)<0){this.beat=rand(.2,.3);sfx.rumble(this.k);this.toss();const o=pick(L);if(o&&!o.pet.hidden)G.fx.emit('puff',a.set(o.pet.pos.x+rand(-.5,.5)*o.pet.z,o.pet.pos.y+.08,o.pet.pos.z+rand(-.5,.5)*o.pet.z),2,{size:.24,out:1.1,up:.35,life:.5});if(!place.room&&Math.random()<.5)G.world.shake=Math.max(G.world.shake,.5)}
      if(this.t>1.4&&!this.yell&&Math.random()<dt*1.2){const o=pick(L);if(o&&!o.pet.hidden){this.yell=1.2;sfx.yip(o.pet.pitch*rand(1,1.12))}}this.yell=Math.max(0,(this.yell||0)-dt)}
    // whoever holds on where she is
    for(const o of L)o.pet.fright=o.s==='quake'?0:o.quake===this.n?damp(o.pet.fright||0,this.live?1:0,this.live?12:2.2,dt):0}
  start(L){const G=this.G;L.slice(0,4).forEach((o,i)=>{if(!o.pet.hidden)setTimeout(()=>sfx.yip(o.pet.pitch*rand(1.02,1.14)),i*rand(70,130))});G.say(pick(['Whoa! Hold on tight!','Eeeek! An earthquake!','Wobbly, wobbly, WOBBLY!','Grab the ground, everybody!','Aaaah! Who is shaking the world?']),2200);if(G.t-this.last>12){this.last=G.t;G.gain(3,{fun:8,rest:-1})}}
  stop(){if(this.t>.5)setTimeout(()=>{if(!this.live)this.G.say(pick(['Phew! Is it over?','Is everybody all right?','Again! Again!','That tickled!','What was THAT?']),2400)},1500)}
  scare(o){o.quake=this.n;const p=o.pet;if(p.hidden)return;o.awake=Math.max(o.awake,45);if(!(LOOSE.test(o.s)||WALK.test(o.s)&&!(o.k>0))||o.G.held&&o.G.aimed===o)return;if(o.d.item?.carried)o.drop();const long=o.s==='quake';o.go('quake',{how:long?'spread':pick(HOW),side:Math.random()<.5?-1:1,lag:rand(.5,1.5),ph:rand(6)})}
  // everything that lies about hops
  toss(){const G=this.G,k=this.k;for(const i of G.things)if(!i.held&&!i.carried&&i.live&&/^(ball|block|disc|fruit)$/.test(i.cat)&&!i.o.userData.eat&&i.v.y<.6&&Math.random()<.75)i.kick(rand(-1,1)*k,rand(1.2,2.6)*k,rand(-1,1)*k,6)}
}
// one cat (or kitten), from the first scream until she lets go
export function quaking(o,dt){const G=o.G,Q=G.quake,p=o.pet,T=p.T,d=o.d,t=o.t,z=p.z,live=Q.live&&o.quake===Q.n;if(live)d.off=0;else d.off=(d.off||0)+dt;const k=live?Math.max(.5,Q.k):0,e=d.off;p.speed=0;
  if(!o.k){o.k=1;p.sq.v+=6;G.fx.emit('bang',p.headPos(a),1,{size:.5*Math.max(.7,z),up:.5,spread:.05,life:.8});if(d.how==='leap')p.jump(p.baby?3.2:4.4)}
  const w=t*47+d.ph,long=Q.t>3.6,out=e>d.lag;T.grab=1;T.puff=1;T.mast=1;T.wag=0;T.ear=1;p.mood='fright';
  // on the ground she is pushed about a little, all four paws spread
  if(live){T.roll=Math.sin(w)*.055*k;T.hz=Math.sin(w*.83+1)*.09*k;T.jaw=.45+.35*Math.sin(t*9+d.ph);if(!p.air){const s=Math.sin(t*15+d.ph)*.55*k*dt*z;p.pos.x+=Math.cos(p.yaw)*s;p.pos.z-=Math.sin(p.yaw)*s}
    if(d.how==='hide'){T.hx=.34;p.mood='squish';T.jaw=.15}else{p.look=G.camera.position;if(long||t%2.6>1.9)p.mood=long?'dizzy':'squish'}}
  // it is over. She does not trust it yet: still flat on the ground, only her eyes go left and right
  else if(!out){const q=clamp(e*3);T.roll=Math.sin(w)*.016;T.hz=Math.sin(w*.8)*.02;T.jaw=0;p.mood=long?'dizzy':d.how==='hide'&&e<.5?'squish':'fright';T.hy=Math.sin(e*4.4)*.75*q*d.side;T.hx=-.05;T.ear=.7}
  else{const L=long?['topple','topple','dry']:THEN[o.me.pers]||THEN.cuddle;const n=pick(L.filter(n=>n!==G.after))||L[0];G.after=n;
    // a kitten may want her mama now
    if(p.baby&&!o.star&&!G.brain.away&&!G.brain.pet.hidden&&!long&&Math.random()<.3)return o.go('nuzzle');
    if(n==='nap')o.calm();o.antic(n)}}
