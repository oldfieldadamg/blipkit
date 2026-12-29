// The phone is being shaken: the pieces lose each other and whirl through the lab, drop on the pad, and put themselves together again. The first try is usually wrong.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp} from '../util.js';
const N=['head','body','tail','foot'],UP=new V3(0,1,0),pick=a=>a[Math.floor(Math.random()*a.length)],rand=(a,b)=>a+Math.random()*(b-a);
// how it can go wrong: where each piece ends up, seen from the pet, and how it is turned. up: these pieces make room for a hat
const WRONG=[
 // the plate on its head like a hat
 {head:[0,1.0,.1],body:[0,1.98,.08],tail:[0,.75,-1.0],foot:[0,.3,-.2],up:'body'},
 // upside down
 {head:[0,.95,.35,0,0,Math.PI],body:[0,1.72,-.3,0,0,Math.PI],tail:[0,2.35,-.75],foot:[0,2.55,.25],up:'head body tail foot'},
 // a tower
 {foot:[0,.3,-.1],tail:[0,.9,-.1],body:[0,1.42,-.1],head:[0,2.18,.05]},
 // the tail where the bill looks, the foot where the tail was
 {head:[0,1.5,-1.0],body:[0,.94,-.05],tail:[0,1.35,.95],foot:[0,.95,-1.95]},
 // the two fins have changed places and the head hangs below the plate
 {body:[0,1.75,-.2],head:[0,.85,.15],tail:[0,2.4,-.2],foot:[0,1.3,-1.25],up:'body tail'}];
export class Jolt{
  constructor(A,{ev,burst}){this.A=A;this.ev=ev;this.burst=burst;this.k=0;this.on=false;this.f='';this.t=0;this.last=-1;this.beat=0}
  get live(){return this.f!==''}
  local(n,w){const R=this.A.crit.root;return w.clone().sub(R.position).applyAxisAngle(UP,-R.rotation.y).sub(this.A.al.p[n].home)}
  start(){const A=this.A,al=A.al;this.f='fly';this.t=0;this.beat=0;A.state='quake';A.feel('wow',99);al.far={};al.turn={};al.hat=A.gifts.worn?.userData.h||0;this.a=rand(0,TAU);this.dir=pick([-1,1]);this.o=N.map((n,i)=>({n,a:i*TAU/4+rand(-.3,.3),y:rand(0,TAU),v:rand(1.6,2.6),w:new V3()})).sort(()=>Math.random()-.5);this.ev('panic');this.burst(A.crit.root.position.clone().add(new V3(0,1.4,0)),30,[...A.cols(),'#fff'],{v:3,up:1,life:.7});A.L.icon='bolt';A.L.iconT=3;if(A.t-(this.told??-99)>12){this.told=A.t;A.on?.('shake')}}
  // on: the phone moves this very moment, k: how hard
  step(dt,on,k){const A=this.A,al=A.al;this.k=damp(this.k,on?k:0,on?10:5,dt);this.on=on;if(on){A.L.party=Math.max(A.L.party,.8);if((this.beat-=dt)<0){this.beat=rand(.16,.26);A.L.flash=Math.floor(Math.random()*5);A.L.pulse(pick(['#ff7ab8','#5affea','#ffe14a']));if(this.f!=='fly')for(const n of N)al.kick(n,rand(-2,2)*k,rand(-.4,1.8)*k,rand(-1.4,1.4)*k);if(this.f==='fly'||Math.random()<.5)this.ev(pick(['clonk','clonk','crunch','key'+Math.floor(Math.random()*5)]),.5)}}else if(this.lit)A.L.flash=-1;this.lit=on;
   /* whoever shakes a present gets it open */const o=A.gifts.open;if(on&&o?.f==='wait'&&o.t>.4)A.gifts.tapped();
   /* and whoever shakes while a surprise is on has seen enough of it */if(on&&A.state==='egg'&&A.eggs.t>1)A.eggs.over();if(on&&this.f!=='fly'&&(A.state==='idle'||A.state==='quake')&&!A.next&&!A.gifts.busy)this.start();
   if(!this.f)return;this.t+=dt;const t=A.t,R=A.crit.root;
   if(this.f==='fly'){/* they stay in the picture, whatever its shape */const T=Math.tan(A.cam.fov*Math.PI/360),d=(A.dist||9)-.4,w=Math.min(1.9,T*A.cam.aspect*d-.7),h=Math.min(1.45,T*d-1.1),K=clamp(this.k,.45,1.2);this.a+=this.dir*dt*(3.2+2.6*K);
     for(const o of this.o){const a=this.a+o.a;o.w.set(Math.cos(a)*w*(.72+.28*Math.sin(t*o.v+o.y)),1.75+Math.sin(a)*h*(.7+.3*Math.cos(t*o.v*1.3+o.y)),.35+.4*Math.sin(t*2.3+o.y));o.w.y=Math.max(.75,o.w.y);al.far[o.n]=this.local(o.n,o.w);if(Math.random()<dt*5)al.kick(o.n,rand(-4,4)*K,rand(-3,4)*K,rand(-2,2)*K);al.p[o.n].rv.addScaledVector(new V3(rand(-1,1),rand(-1,1),rand(-1,1)),dt*170*K)}
     al.openT=.5+.4*Math.sin(t*15);al.look={x:Math.sin(t*9),y:Math.cos(t*7)};if(Math.random()<dt*22){const o=pick(this.o);this.burst(A.crit.parts[o.n].getWorldPosition(new V3()),1,A.cols(),{v:.9,life:.45,size:.05})}
     if(!on&&this.t>.35){this.f='drop';this.t=0;this.n=0;al.openT=0;A.L.flash=-1;const k=Math.min(1,w/1.6);/* a wide picture has the buttons in front of the pad */this.lift=A.cam.aspect<.8?0:.45;/* the head comes down last and in the middle of the row, where one sees it best */this.o.forEach((o,i)=>{const x=o.n==='head'?0:[-1.3,1.25,.0][this.o.filter(q=>q.n!=='head').indexOf(o)]*k;o.to=new V3(x,this.lift+(o.n==='head'?.72:o.n==='body'?.42:.5),o.n==='head'?.75:x?.25:-.95);o.at=i*.11;o.hit=0});al.turn={tail:[0,0,1.2],foot:[0,0,-.9],body:[.1,0,-.2],head:[0,0,.35]}}}
   else if(this.f==='drop'){for(const o of this.o){if(this.t>o.at)al.far[o.n]=this.local(o.n,o.to);if(!o.hit&&this.t>o.at+.42){o.hit=1;this.ev('clonk',.6);al.kick(o.n,0,1.5,0);this.burst(o.to.clone().setY(.2),5,['#dff4ff','#b9b0f0'],{v:1,up:.8,life:.4,size:.05})}}
     /* where is everybody? */al.look={x:Math.sin((this.t-.7)*4.2),y:-.2};al.eyes=this.t<.75?'happy':'wow';if(this.t>.8&&!this.n){this.n=1;this.ev('oops',.8)}if(this.t>1.75){let i;do i=Math.floor(Math.random()*WRONG.length);while(i===this.last);this.last=i;this.w=Math.random()<.16?null:WRONG[i];this.f=this.w?'wrong':'home';this.t=0;this.n=0;if(this.w)this.ev('scramble')}}
   else if(this.f==='wrong'){const hat=A.gifts.worn?.userData.h||0,low=this.w.head[1]<1.2?this.lift*(hat?.4:1):0;N.forEach((n,i)=>{if(this.t<i*.12)return;const q=this.w[n],h=al.p[n].home;al.far[n]=new V3(q[0]-h.x,q[1]-h.y+low+(this.w.up?.includes(n)?hat*.8:0),q[2]-h.z);al.turn[n]=[q[3]||0,q[4]||0,q[5]||0]});/* proud at first, then it looks at itself */if(this.t<1.25){al.eyes=this.t>.55?'happy':'open';al.look={x:0,y:0};if(this.t>.55&&!this.n){this.n=1;this.ev('happy',.7);A.L.icon='star';A.L.iconT=1}}else{al.eyes='wow';al.openT=this.t>1.45?.6:0;al.look={x:.6*Math.sin((this.t-1.25)*5),y:-.8};if(this.n===1){this.n=2;this.ev('oops',.9)}}if(this.t>2.35){this.f='home';this.t=0;this.n=0;al.openT=0}}
   else if(this.f==='home'){if(!this.n){this.n=1;al.far=null;al.turn=null;al.hat=0;A.feel('gather',9);this.ev('scramble',.8);for(const n of N)al.kick(n,rand(-1.5,1.5),rand(1,3),rand(-1,1));this.burst(R.position.clone().add(new V3(0,1.4,0)),18,A.cols(),{v:2.2,up:1,life:.6})}
     if(this.t>.75){this.f='';this.k=0;A.state='joy';A.jt=1.7;A.feel(pick(['joy','happy','happy']),9);this.ev(pick(['happy','giggle']));this.burst(R.position.clone().add(new V3(0,1.9,0)),22,['#ffcf45','#ff7ab8','#6df4ff'],{v:2.4,up:1.5,life:1});A.L.icon='heart';A.L.iconT=2.5}}}
  // the toys around the pet rattle on their feet
  rattle(toy,kid){const k=this.k,A=this.A;let i=0;for(const n in toy){if(n==='disco'){if(k>.1)toy[n].kick=Math.max(toy[n].kick||0,k);continue}const g=toy[n].g,z=k>.02?k*.11*Math.sin(A.t*(37+3*i)+i):0;i++;if(z||g.userData.z){g.rotation.z=z;g.userData.z=z!==0}}
   if(k>.15&&kid&&Math.random()<.35)for(const n of N)kid.al.kick(n,rand(-1.6,1.6)*k,rand(-.6,1.8)*k,rand(-1.2,1.2)*k)}}
