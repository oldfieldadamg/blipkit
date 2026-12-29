// the pieces are held together by nothing but springs: each one drifts, lags and swings on its own, and every feeling is a way of floating
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth} from '../util.js';
const W={head:{k:64,d:8.6,lag:.3,r:70,m:4},body:{k:46,d:7,lag:.5,r:46,m:2},tail:{k:30,d:4.6,lag:.85,r:26,m:1},foot:{k:26,d:4.6,lag:.95,r:24,m:1},ear:{k:38,d:4.8,lag:.75,r:30,m:1},hand:{k:30,d:4.8,lag:.9,r:28,m:1}},wt=n=>W[n]||W[n.slice(0,-1)];
const s=Math.sin,c=Math.cos,ab=Math.abs;
// each feeling fills in where a piece would like to be: [x y z  turn x y z]. z is forward, y is up
export const MOOD={
 idle:(t,o)=>{o.head([.035*s(t*.9),.05*s(t*1.7),.03*s(t*1.1+1),.05*s(t*.8),.10*s(t*.53),.05*s(t*1.05+.6)]);o.body([.04*s(t*.8+2),.045*s(t*1.7-.9),.03*s(t*.9+2),.07*s(t*1.0+1),0,.08*s(t*.9+2),0,.5]);o.tail([.05*s(t*1.1+1),.07*s(t*1.5-1.8),.05*s(t*.8+4),0,.2*s(t*.9),.25*s(t*1.6)]);
  o.ears(q=>[.03*s(t*.9+q),.05*s(t*1.7-.7-q*.3),.03*s(t+q),.10*s(t*1.2+q),0,q*.10*s(t*1.4)+.22*Math.max(0,s(t*.9+q*1.7)-.93)*14*s(t*24)*.2]);o.hands(q=>[.05*s(t*.8+q*2),.07*s(t*1.7-1.8+q*.6),.06*s(t*.95+q),0,0,q*.2*s(t*1.1)])},
 // a bounce that runs through the pieces from the disc up to the ears, while the mitts clap
 happy:(t,o)=>{const b=(p,a)=>a*ab(s(t*6.3-p));o.body([0,b(0,.13),0,0,0,.16*s(t*6.3),0,2.4]);o.head([.08*s(t*6.3),.05+b(.6,.2),.04,0,.10*s(t*3.1),.16*s(t*6.3)]);o.ears(q=>[q*.05,.10+b(1.3,.22),0,0,0,-q*.45*ab(s(t*6.3-1.3))]);o.hands(q=>[-q*(.30+.20*s(t*12.6)),.02+b(.9,.10),.52,0,0,q*.5]);o.tail([.08*s(t*6.3-1.9),.05+b(1.9,.2),-.06,0,0,0,0,0])},
 // the disc spins like a record, the mitts whirl round it, the ears loop the loop
 joy:(t,o)=>{const a=t*5.2;o.head([.10*s(a),.36+.08*s(a*2),.03,.08*s(a),.35*s(t*2.6),.24*s(a)]);o.body([0,.08+.05*s(a*2+1),0,0,0,.10*s(a),0,8]);o.hands(q=>{const u=t*4.6+(q>0?0:Math.PI);return[c(u)*1.02-q*.85,-.04+.10*s(t*9.2),s(u)*1.0-.16,0,0,0]});o.ears(q=>[q*(.16+.10*c(a*1.1)),.34+.16*s(a*1.1),0,0,0,-q*.5]);o.tail([.10*s(a),.42+.18*c(a),-.42,0,0,0,0,5])},
 // snuggled up: ears fold down, mitts on the cheeks, everything sways together
 love:(t,o)=>{const w=s(t*2.4);o.head([.07*w,-.03+.02*s(t*4.8),0,.08,.10*w,.18*w]);o.body([.05*w,.01,.02,0,0,.10*w]);o.ears(q=>[.09*w+q*.08,-.03,0,0,0,-q*.40+.12*w]);o.hands(q=>[q*.06+.07*w,.36+.02*s(t*4.8+q),.30,0,0,q*.6]);o.tail([.10*w,-.02,.08,0,0,.35*s(t*4.8)])},
 look:(t,o)=>{o.head([0,.05+.02*s(t*5),.10,.05,0,.16+.04*s(t*3)]);o.body([0,0,-.04,.10,0,-.05]);o.ears(q=>[0,.10+.02*s(t*7+q),.04,.12,0,q*.22]);o.hands(q=>[-q*.12,.10+.04*s(t*6+q),.22,0,0,0]);o.tail([0,.14+.03*s(t*6),0,0,0,.3*s(t*7)])},
 // the mitts hold the snack
 eat:(t,o)=>{const m=s(t*18);o.head([0,.02+.022*m,.05,.05+.03*m,0,0]);o.body([0,-.015*m,0,.04,0,0]);o.ears(q=>[0,.06-.02*m,0,.05*m,0,-q*.12]);o.hands(q=>[-q*.40,.27,.78,0,0,q*.5]);o.tail([0,.05,0,0,0,.3*s(t*9)])},
 wow:(t,o)=>{const j=.014*s(t*61);o.head([j,.44,.06,-.16,0,j*3]);o.body([-j,.02,-.06,.10,0,.10]);o.ears(q=>[q*.24,.62,-.05,0,0,-q*.35]);o.hands(q=>[q*.30,.40,.10,0,0,q*.6]);o.tail([.24,.20,-.35,0,0,.9])},
 // full of electricity: pieces hum, hover far apart and tremble
 volt:(t,o)=>{const j=(p,a)=>a*(s(t*57+p)+.6*s(t*83+p*2));o.head([j(0,.014),.26+.05*s(t*7),.04,j(1,.02),0,j(2,.03)]);o.body([j(3,.016),.02,0,j(4,.03),0,j(5,.02),0,4]);o.ears(q=>[q*.16+j(q,.02),.44+.04*s(t*8+q),0,j(6+q,.05),0,-q*.2+j(7,.05)]);o.hands(q=>[q*.24+j(8+q,.02),.26+.08*s(t*7+q*1.5),.05,0,0,0]);o.tail([j(6,.02)+.1,.16+.05*s(t*8),-.24,0,0,j(9,.2)])},
 gather:(t,o)=>{o.head([0,-.02,0,0,0,0]);o.ears(q=>[-q*.03,-.03,0,0,0,0]);o.hands(q=>[-q*.06,0,0,0,0,0]);o.tail([0,0,.05,0,0,0])}};
const FOOT={idle:t=>[.07*s(t*.7+3),.05*s(t*1.7-2.6),.07*s(t*.95),.12*s(t*.9+1),.18*s(t*.75),.12*s(t*1.1+2)],happy:t=>[.16*s(t*6.3-1.9),.18*ab(s(t*6.3-1.9)),0,.3*s(t*6.3),0,.2*s(t*6.3)],joy:t=>[.5*s(t*4.7),.03,.5*c(t*4.7)-.1,0,0,.2,0,7.8],love:t=>[.05*s(t*2.4),.05,.10,0,.12*s(t*2.4),.15*s(t*4.8)],look:t=>[0,.02,-.1,.2*s(t*8),0,0],eat:t=>[0,.03*s(t*18),0,0,0,.1*s(t*9)],wow:t=>[-.3,0,.1,.4,.5,.4],volt:t=>[.03*s(t*57),0,0,.05*s(t*61),0,0,0,5]};
export class Alive{constructor(k,z={}){this.crit=k;this.N=Object.keys(k.parts);this.t=0;this.w={idle:1};this.mood='idle';this.yaw=0;this.p={};this.last=new V3().copy(k.root.position);this.ly=0;this.look={x:0,y:0};this.lx=0;this.lyy=0;this.open=0;this.openT=0;this.eyes='open';this.blink=2;this.horn=0;this.hornV=0;this.amp=1;
   for(const n of this.N){const h=k.parts[n].userData.home;this.p[n]={x:h.clone(),v:new V3(),r:new V3(),rv:new V3(),tx:new V3(),tr:new V3(),home:h.clone(),R:k.parts[n].userData.rot?new V3(k.parts[n].userData.rot.x,k.parts[n].userData.rot.y,k.parts[n].userData.rot.z):new V3()}}
   this.balls=k.balls;this.wp={}}
  kick(n,x,y,z){this.p[n].v.add(new V3(x,y,z))}
  step(dt){const k=this.crit;this.t+=dt;const t=this.t;for(const m in MOOD)this.w[m]=damp(this.w[m]||0,m===this.mood?1:0,m==='wow'||this.mood==='wow'?22:7,dt);
   for(const n of this.N){const p=this.p[n];p.tx.set(0,0,0);p.tr.set(0,0,0);p.gx=p.gy=0}let sum=0;for(const m in this.w)sum+=this.w[m];
   for(const m in this.w){const w=this.w[m]/sum;if(w<.004)continue;const o={ears:()=>{},hands:()=>{}};for(const n of this.N)o[n]=a=>{const p=this.p[n];p.tx.x+=a[0]*w;p.tx.y+=a[1]*w;p.tx.z+=a[2]*w;p.tr.x+=a[3]*w;p.tr.y+=a[4]*w;p.gx+=(a[6]||0)*w;p.gy+=(a[7]||0)*w;p.tr.z+=a[5]*w};MOOD[m](t,o);if(o.foot&&FOOT[m])o.foot(FOOT[m](t))}
   // a game has sent some pieces somewhere else
   if(this.far)for(const n in this.far){const p=this.p[n];p.tx.copy(this.far[n]);p.tr.x*=.4;p.tr.z*=.4;p.gx=p.gy=0;const q=this.turn?.[n];if(q){p.tr.x+=q[0];p.tr.y+=q[1];p.tr.z+=q[2]}}
   // the whole pet moved or turned: loose pieces stay behind for a moment
   const d=k.root.position.clone().sub(this.last),dy=Math.atan2(s(k.root.rotation.y-this.ly),c(k.root.rotation.y-this.ly));this.last.copy(k.root.position);this.ly=k.root.rotation.y;const sc=k.root.scale.x||1;if(d.length()>.9||sc<.5)d.set(0,0,0);d.applyAxisAngle(new V3(0,1,0),-k.root.rotation.y).divideScalar(Math.max(sc,.2));
   const H=2,h=dt/H;for(const n of this.N){const p=this.p[n],w=wt(n);p.x.addScaledVector(d,-w.lag).applyAxisAngle(new V3(0,1,0),-dy*w.lag*.8);for(let i=0;i<H;i++)for(const q of['x','y','z']){p.v[q]+=((p.home[q]+p.tx[q]-p.x[q])*w.k-p.v[q]*w.d)*h;p.x[q]+=p.v[q]*h;const lean=clamp(q==='x'?p.v.z*.10-p.v.y*.03:q==='z'?-p.v.x*.14:0,-.5,.5);p.rv[q]+=((p.tr[q]+lean-p.r[q])*w.r-p.rv[q]*w.r*.16)*h;p.r[q]+=p.rv[q]*h}
     if(!(p.x.length()<9)){p.x.copy(p.home);p.v.set(0,0,0);p.r.set(0,0,0);p.rv.set(0,0,0)}}
   for(const n of this.N){const p=this.p[n];for(const[a,g,q]of[['ax','gx','wx'],['ay','gy','wy']]){p[q]=damp(p[q]||0,p[g],5,dt);p[a]=(p[a]||0)+p[q]*dt;if(ab(p[g])<.4){const e=Math.round(p[a]/TAU)*TAU;p[a]=damp(p[a],e,4,dt);if(ab(p[a]-e)<.002&&ab(p[q])<.05)p[a]=0}}}
   // a piece that cannot get home because another one is in its way slips past it
   for(const n of this.N){const p=this.p[n],q=this.far?0:Math.hypot(p.home.x+p.tx.x-p.x.x,p.home.y+p.tx.y-p.x.y,p.home.z+p.tx.z-p.x.z);p.jam=q>.55?(p.jam||0)+dt:0;if(p.jam>.4)p.thin=1;else if(q<.2)p.thin=0}
   this.apart(t);
   for(const n of this.N){const p=this.p[n],o=k.parts[n];o.position.copy(p.x);const sx=p.ax,sy=p.ay;o.rotation.set(p.R.x+p.r.x+sx,p.R.y+p.r.y+sy,p.R.z+p.r.z)}
   // face
   this.blink-=dt;if(this.blink<-.11)this.blink=1.6+(s(t*7.3)*.5+.5)*3.4;this.lx=damp(this.lx,this.look.x,9,dt);this.lyy=damp(this.lyy,this.look.y,9,dt);this.open=damp(this.open,this.openT,24,dt);
   const hv=this.p.head.v;this.hornV+=((clamp(hv.y*.16+hv.z*.12,-.4,.4)-this.horn)*90-this.hornV*7)*dt;this.horn+=this.hornV*dt;
   k.set({t,yaw:k.root.rotation.y,mood:this.eyes!=='open'?this.eyes:this.blink<0?'happy':'open',open:this.open,lx:this.lx,ly:this.lyy,hornA:-this.horn,bob:.8})}
  // where the balls are now, and a push for those too close
  apart(){const e=new THREE.Euler(),P={};this.gap=9;for(const n of this.N){const p=this.p[n];e.set(p.R.x+p.r.x+p.ax,p.R.y+p.r.y+p.ay,p.R.z+p.r.z);const hat=n==='head'&&this.far&&this.hat;P[n]=(hat?[...this.balls[n],[0,.42+hat*.3,0,.3],[0,.42+hat*.75,0,.16]]:this.balls[n]).map(b=>[new V3(b[0],b[1],b[2]).applyEuler(e),b[3]])}
   for(let it=0;it<2;it++)for(let i=0;i<this.N.length;i++)for(let j=i+1;j<this.N.length;j++){const a=this.N[i],b=this.N[j],A=this.p[a],B=this.p[b];if(A.thin||B.thin)continue;let best=0,dir=null;for(const[u,r]of P[a])for(const[v,q]of P[b]){const dx=B.x.x+v.x-A.x.x-u.x,dy=B.x.y+v.y-A.x.y-u.y,dz=B.x.z+v.z-A.x.z-u.z,l=Math.hypot(dx,dy,dz)||.001,over=r+q+.045-l;if(-over+.045<this.gap)this.gap=.045-over;if(over>best){best=over;dir=[dx/l,dy/l,dz/l]}}
     if(dir){const wa=wt(a).m,wb=wt(b).m,m=wb/(wa+wb),k=best;['x','y','z'].forEach((q,g)=>{A.x[q]-=dir[g]*k*m;B.x[q]+=dir[g]*k*(1-m);const rel=(B.v[q]-A.v[q])*dir[g];if(rel<0){A.v[q]+=rel*dir[g]*.3;B.v[q]-=rel*dir[g]*.3}})}}
   for(const n of this.N){const p=this.p[n];let low=9;for(const[u,r]of P[n])low=Math.min(low,p.x.y+u.y-r);if(low<.05){p.x.y+=.05-low;p.v.y=Math.max(0,p.v.y)}}}}
