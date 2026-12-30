// What the lab pet does when nobody asks it for anything: it looks at its child, starts little things by itself, and in the end it dozes off. Only while it is idle, and any touch comes first.
import * as THREE from 'three';import {clamp,damp} from '../util.js';
const V3=THREE.Vector3,R=(a,b)=>a+Math.random()*(b-a);
// how far it turns towards the picture: enough for both eyes, and still a duck from the side
const FRONT=.42;
export class Life{constructor(A,api){this.A=A;this.api=api;this.alone=0;this.next=9;this.see=0;this.f=0;this.act=null;this.t=0;this.last='';this.finger=null;this.doze=0;this.on=false}
  // somebody touched the screen: it looks, and what it was up to can wait
  touch(x,y){this.alone=0;this.next=R(11,18);this.see=Math.max(this.see,3.5);if(x!==undefined)this.finger=[x,y,1.6];if(this.doze){const A=this.A;this.wake(A.al);if(A.state==='idle'){A.feel('wow',.7);this.api.ev('wow',.5)}}if(this.act)this.back=1;this.act=null}
  stare(s=3){this.see=Math.max(this.see,s)}
  step(dt){const A=this.A,al=A.al,root=A.crit.root,free=A.state==='idle'&&this.on&&!A.playing&&!A.next&&!A.hold,mine=free||/^(eat|joy)$/.test(A.state);this.see-=dt;
    if(!mine){this.f=0;if(this.act)this.back=1;this.act=null;this.alone=0;if(this.doze)this.wake(al);return}
    // it turns to the child, wherever the camera is just now
    this.f=damp(this.f,this.see>0||A.state!=='idle'||A.gifts.busy?1:0,3.2,dt);root.rotation.y=damp(root.rotation.y,A.yaw0+this.f*(FRONT+clamp(A.az,-.4,.6)),9,dt);if(!free)return;
    if(this.finger){const f=this.finger;f[2]-=dt;if(f[2]<=0)this.finger=null;else{al.look={x:clamp(f[0]*1.1+.1,-.9,.9),y:clamp((f[1]-.12)*1.4,-.8,.9)}}}
    /* called away in the middle of something: back to its own place, gently */if(this.back){const H=A.home0,q=root.position;q.lerp(H,1-Math.exp(-4*dt));if(q.distanceTo(H)<.004){q.copy(H);this.back=0}}
    this.alone+=dt;if(A.gifts.busy||A.eggs.w)return;
    if(this.back)return;if(this.alone>95){this.sleep(dt);return}
    if(this.act){this.t+=dt;if(this[this.act](this.t,dt)){this.act=null;this.next=R(10,17);A.home()}return}
    if((this.next-=dt)<0&&al.mood==='idle'){const T=A.gifts.toy,L=['yawn','peek','hum','wave','twirl','near'];if(T.ball&&T.ball.t<0)L.push('ball','ball');if(T.baby)L.push('baby','baby');if(this.alone>24&&!A.gifts.due.length)L.push('trip');const k=L.filter(q=>q!==this.last),n=k[Math.floor(Math.random()*k.length)];this.last=n;this.act=n;this.t=0;this.n=0}}
  once(k,t,s,f){if(t>=s&&this.n===k){this.n=k+1;f()}}
  yawn(t){const A=this.A;this.once(0,t,0,()=>{A.feel('look',9);this.api.ev('yawn',.7)});A.al.openT=t>.15&&t<1.2?1:0;this.once(1,t,1.3,()=>A.feel('idle',9,'sleep'));this.once(2,t,2,()=>A.feel('happy',1));return t>2.8}
  peek(t){const A=this.A,{ev}=this.api;this.see=2;this.once(0,t,.5,()=>{A.feel('gather',9,'sleep');ev('open',.35)});this.once(1,t,1.9,()=>{A.feel('wow',9);A.al.openT=.8;ev('wow',.8);A.L.icon='wow';A.L.iconT=1.2});this.once(2,t,2.6,()=>{A.al.openT=0;A.feel('happy',9);ev('giggle',.8)});return t>4}
  hum(t){const A=this.A,k=Math.floor((t-.3)/.36);this.see=2;this.once(0,t,0,()=>{A.feel('happy',9);A.L.icon='note';A.L.iconT=4});if(k>=0&&k<8&&k!==this.k){this.k=k;this.api.ev('n'+[0,2,4,2,3,1,2,0][k],.5);A.al.kick('head',0,k%2?-.5:.5,0);A.al.kick('tail',0,.5,0);this.api.burst(A.beak(new V3(),.6),2,['#ffe14a','#ff7ab8','#6df4ff'],{v:.6,up:1.6,life:.8,size:.07,g:.4})}A.al.openT=k>=0&&k<8&&((t-.3)/.36)%1<.6?.45:0;if(k>=8)this.k=-1;return t>3.9}
  wave(t){const A=this.A;this.see=2;this.once(0,t,.3,()=>{A.feel('joy',9);this.api.ev('hello',.8);A.L.icon='heart';A.L.iconT=2});return t>2.6}
  near(t){const A=this.A,R0=A.crit.root,k=t<.6?t/.6:t<3.4?1:Math.max(0,1-(t-3.4)/.6),e=k*k*(3-2*k);this.see=2;R0.position.set(A.home0.x+.1*e,A.home0.y+.12*e,A.home0.z+1.15*e);this.once(0,t,.1,()=>A.feel('look',9));this.once(1,t,1.2,()=>{this.api.ev('hello',.7);A.feel('love',9);A.L.icon='heart';A.L.iconT=2});if(t>4){R0.position.copy(A.home0);return true}}
  twirl(t){const A=this.A;this.once(0,t,0,()=>{A.feel('joy',9);this.api.ev('happy',.6)});return t>2.2}
  ball(t){this.once(0,t,.2,()=>this.A.gifts.use('toy-ball',1));return t>3.6}
  baby(t){const A=this.A;this.once(0,t,.1,()=>{A.al.look={x:-.5,y:-.5};A.gifts.use('toy-baby',1);A.feel('look',9)});this.once(1,t,1.3,()=>{A.feel('love',9);this.api.ev('giggle',.7);this.api.burst(A.gifts.toy.baby.g.position.clone().add(new V3(.3,.9,.2)),8,['#ff5a8e','#ff9ec4'],{v:.9,up:1.6,life:1,size:.08,g:.6})});return t>3.6}
  trip(t){this.A.self=1;this.A.zap(Math.random()<.6?'screen':'tube');return true}
  // it gives back only what it moved itself: a shaken phone may have taken hold of the pieces in the meantime
  wake(al){this.doze=0;if(al.far===this.lay)al.far=null;if(al.turn===this.lean)al.turn=null}
  sleep(dt){const A=this.A,al=A.al;if(!this.doze){this.doze=.01;this.act=null;A.feel('look',99);this.api.ev('yawn',.6)}const u=this.doze+=dt;al.openT=u>.2&&u<1.2?1:0;if(u<1.6)return;if(al.mood!=='idle'||al.eyes!=='sleep')A.feel('idle',99,'sleep');A.L.icon='zed';A.L.iconT=1;const b=.5+.5*Math.sin(u*6.283/3);al.far=this.lay={head:new V3(.02,-.1+.13*b,.02),body:new V3(0,-.05+.05*b,0),tail:new V3(.1,-.35+.1*b,.12),foot:new V3(0,-.03,0)};al.turn=this.lean={head:[.12,0,.22+.05*b]};if((this.sn=(this.sn??0)-dt)<0&&u<60){this.sn=6;this.api.ev('snore',.28)}}
}
