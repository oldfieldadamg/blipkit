// The phone is being shaken: Blipkit grabs the ground, its eyes come loose in the visor and its tail cubes fly about. Then everything goes back where it belongs.
import {V3,clamp,damp,rand,pick} from './util.js';
import {sfx} from './audio.js';
const a=new V3(),FIXED=/^(trick|eat|effect|tramp|game|beam)$/;
export class Jolt{
  constructor(G){this.G=G;this.live=false;this.k=0;this.t=0;this.last=-99}
  update(dt,on,k,brain){const G=this.G,p=brain.pet;
    if(on&&!this.live){this.live=true;this.t=0;this.beat=0;sfx.yip();setTimeout(()=>sfx.glitch(),120);G.say(pick(['Whoa! Hold on tight!','Aaah! My eyes are rolling!','Wobbly, wobbly, WOBBLY!','Eeeek! An earthquake!']),2200);if(G.t-this.last>12){this.last=G.t;G.gain(3,{fun:8,rest:-1})}}
    if(!on&&this.live){this.live=false;if(this.t>.5)setTimeout(()=>{if(!this.live)G.say(pick(['Phew! Is everything still there?','Eyes: two. Tail: five. All here!','Again! Again!','That tickled!']),2400)},1700)}
    this.k=damp(this.k,this.live?k:0,this.live?9:5,dt);
    if(this.live){this.t+=dt;if(brain.s!=='jolt'&&!FIXED.test(brain.s)&&!(brain.s==='toTramp'&&brain.k)&&G.held?.cat!=='fruit'){brain.awake=45;if(brain.d.item?.carried)brain.drop();brain.go('jolt',{lag:rand(.5,.9),side:Math.random()<.5?-1:1})}
      if((this.beat-=dt)<0){this.beat=rand(.2,.3);sfx.rumble(this.k);if(Math.random()<.5)sfx.clack();G.world.shake=Math.max(G.world.shake,.5);G.fx.emit('puff',a.set(p.pos.x+rand(-.6,.6),p.pos.y+.08,p.pos.z+rand(-.6,.6)),2,{size:.24,out:1.1,up:.35,life:.5});for(const i of G.things)if(!i.held&&!i.carried&&i.live&&/^(ball|block|disc|fruit)$/.test(i.cat)&&i.v.y<.6&&Math.random()<.75){i.v.x+=rand(-1,1)*this.k;i.v.z+=rand(-1,1)*this.k;i.v.y=rand(1.4,2.8)*this.k;i.spin?.set(rand(-6,6),rand(-6,6),rand(-6,6));i.rest=false}}}
    // busy with something else: only the eyes and the ears show it
    if(brain.s!=='jolt'&&this.k>.15){p.T.ear=1;p.T.hz+=Math.sin(G.t*39)*.06*this.k;p.T.loose=this.k>.4?1:0}}
}
export function jolted(o,dt){const G=o.G,J=G.jolt,p=o.pet,T=p.T,d=o.d,t=o.t;p.speed=0;if(!o.k){o.k=1;p.sq.v+=6;if(!d.again)p.jump(3.6);G.fx.emit('bang',p.headPos(a),1,{size:.5,up:.5,spread:.05,life:.8})}
  if(J.live){d.e=0;const k=Math.max(.5,J.k);T.grab=1;T.ear=1;T.wag=0;T.loose=1;T.burst=1;T.roll=Math.sin(t*47)*.06*k;T.hz=Math.sin(t*39+1)*.1*k;T.jaw=.4+.35*Math.sin(t*9);p.mood='wow';if(!p.air){const s=Math.sin(t*15)*.55*k*dt;p.pos.x+=Math.cos(p.yaw)*s;p.pos.z-=Math.sin(p.yaw)*s}return}
  // over. First the eyes find their places again, then the tail comes home, cube by cube
  const e=d.e+=dt,L=d.lag;p.look=null;if(e<L){T.grab=1;T.ear=.8;T.loose=1;T.burst=1;T.roll=Math.sin(t*47)*.015;return}
  const q=e-L;if(q<1.1){T.grab=1-clamp((q-.7)*4);T.ear=.6;T.burst=1;p.mood='wow';T.hy=Math.sin(q*6)*.4;if(o.k===1){o.k=2;sfx.pick?.()}return}
  const n=Math.floor((q-1.1)/.2);if(n<=5){T.burst=1-n/5;T.sit=.6;T.hy=d.side*1;T.hx=-.05;p.mood='open';if(n!==d.n){d.n=n;if(n){sfx.pop();G.fx.emit('spark',p.tail[n-1].position,3,{size:.14,out:.8,life:.5})}}return}
  const c=d.fin||(d.fin=J.t>3.6?'dizzy':pick(['dry','dry','again','dizzy','proud']));const u=q-2.3;
  if(c==='dry'){const k=clamp(u*5)*clamp((1.2-u)*5);p.mood=u<1.2?'closed':'happy';T.roll=Math.sin(t*43)*.2*k;T.hz=Math.sin(t*43-1.1)*.4*k;T.ear=.5*k;T.wag=2;if(!d.f){d.f=1;sfx.rustle()}if(k>.5&&Math.random()<.3)G.fx.emit(pick(['puff','spark']),p.bodyPos(a),1,{size:.16,out:1.8,up:.9,life:.55,spread:.4});if(u>1.5)o.go('giggle')}
  else if(c==='again'){p.look=G.camera.position;p.mood='star';T.wag=3;if(!p.air&&u<1.5){p.jump(3.1);sfx.yip()}if(u>1.6&&!p.air)o.go('giggle')}
  else if(c==='proud'){p.look=G.camera.position;T.sit=1;T.paw=u>.3?1:0;p.mood='happy';T.wag=2.6;if(!d.f){d.f=1;sfx.star()}if(u>1.8)o.go('idle')}
  else{p.mood='dizzy';T.roll=Math.sin(t*5)*.18;T.hz=Math.sin(t*4.3)*.28;T.sit=u>1?1:0;if(!d.f&&u>1){d.f=1;p.sq.v-=6;sfx.squish?.()}if(u>2.2){sfx.giggle();o.go('giggle')}}}
