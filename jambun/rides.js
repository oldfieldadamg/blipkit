// Wobble Island: everything to slide down, bounce on, spin round in and leap through.
// Every ride moves its cats itself. run() is called each frame for each rider and says true when the ride is over.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,rand,pick,angDiff,Spring,se,surface,mesh} from './util.js';
import {berry,blossom,cap,fuse,leafGeo,leafMat} from './berry.js';
import {bx,cy,to,ba,la,put,bry,tube,heartShape,ext,live,M,disc} from './deco.js';
import {TALL} from './style.js';
import {sfx} from './audio.js';
const A=new V3(),B=new V3(),S=new V3(),N=new V3(),a=new V3(),hc=new THREE.Color();
const RB=['#ff8fa8','#ffc078','#ffe68a','#a5e3a0','#9ad4f5','#c9b0f7'];

// ---------- shapes
// pull an outline [x, y, colour] along a curve, closed at both ends
export function sweep(cv,n,prof){const P=[],K=[],I=[],m=prof.length;for(let i=0;i<=n;i++){cv.getPointAt(i/n,A);cv.getTangentAt(i/n,B);S.set(B.z,0,-B.x).normalize();N.crossVectors(B,S);for(const[x,y,c]of prof){P.push(A.x+S.x*x+N.x*y,A.y+N.y*y,A.z+S.z*x+N.z*y);hc.set(c);K.push(hc.r,hc.g,hc.b)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=i*m+j,q=i*m+(j+1)%m;I.push(p,q,p+m,q,q+m,p+m)}
  for(const[i,f]of[[0,1],[n,0]]){const o=P.length/3;for(let j=0;j<m;j++){const k=(i*m+j)*3;P.push(P[k],P[k+1],P[k+2]);K.push(K[k],K[k+1],K[k+2])}for(const[p,q,r]of THREE.ShapeUtils.triangulateShape(prof.map(([x,y])=>new THREE.Vector2(x,y)),[]))f?I.push(o+p,o+q,o+r):I.push(o+p,o+r,o+q)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g}
// a slide's outline: stripes across the seat and a fat round rail on each side
export function chute(w,cols,rim,h=.3){const o=[],n=cols.length,f=x=>.05*(x/w)**4;cols.forEach((c,i)=>{const x0=-w+2*w*i/n,x1=-w+2*w*(i+1)/n;o.push([x0,f(x0),c],[(x0+x1)/2,f((x0+x1)/2),c],[x1,f(x1),c])});
  const R=[[.0,.05],[.015,h*.55],[.05,h*.9],[.1,h],[.155,h*.9],[.185,h*.6],[.19,h*.1],[.17,-.07],[.1,-.13]];return[...o,...R.map(([x,y])=>[w+x,y,rim]),...[...R].reverse().map(([x,y])=>[-w-x,y,rim])].reverse()}
const curve=pts=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:new V3(...p)),false,'centripetal');c.arcLengthDivisions=600;return c};
// a tall round wall whose colour can swirl
const wall=(R,H,col,seg=84,rows=46)=>{const P=[],K=[],I=[];for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const y=j/rows*H,an=i/seg*TAU,r=R(y);P.push(Math.sin(an)*r,y,Math.cos(an)*r);col(hc,an,y);K.push(hc.r,hc.g,hc.b);if(j<rows&&i<seg){const p=j*(seg+1)+i,q=p+seg+1;I.push(p,p+1,q,q,p+1,q+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return mesh(g,M('#ffffff'))};
const arch=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w,0);s.lineTo(w,0);s.lineTo(w,h-w);s.absarc(0,h-w,w,0,Math.PI);s.lineTo(-w,0);return s};
// what is under a slide, down to the ground: a solid slab as wide as w, so nobody can end up beneath it
const slab=(pts,w,c,drop=.1)=>{const s=new THREE.Shape();s.moveTo(pts[0][0],0);for(const[z,y]of pts)s.lineTo(z,Math.max(.02,y-drop));s.lineTo(pts.at(-1)[0],0);s.closePath();const m=ext(s,w,c,.02);m.rotation.y=-Math.PI/2;m.position.x=w/2;return m};
// a trampoline whose net dips under a landing
function bouncer(R,y,rim,net,star){const g=new THREE.Group();g.add(mesh(new THREE.TorusGeometry(R,.115,14,48).rotateX(Math.PI/2),M(rim),0,y,0));for(let i=0;i<6;i++){const an=i/6*TAU+.5;g.add(cy(.055,.065,y,'#fff1e4',Math.sin(an)*R*.98,y/2,Math.cos(an)*R*.98,12))}for(let i=0;i<12;i++){const an=i/12*TAU;if(i%2)g.add(put(mesh(surface(se(.15,.1,.135,3),12,9),M('#fff1e4')),Math.sin(an)*R,y+.005,Math.cos(an)*R,0,an,0))}
  const n=mesh(new THREE.CircleGeometry(R-.05,48).rotateX(-Math.PI/2),M(net,{roughness:.75,side:THREE.DoubleSide}),0,0,0),bowl=[];{const seg=40,rg=8,P=[0,-1,0],I=[],K=[],c1=hc.set(net).clone(),c2=new THREE.Color(star);K.push(c2.r,c2.g,c2.b);for(let j=1;j<=rg;j++)for(let i=0;i<seg;i++){const r=j/rg,an=i/seg*TAU;P.push(Math.sin(an)*r*(R-.04),r*r-1,Math.cos(an)*r*(R-.04));const c=(Math.round(r*rg)%4<2)?c2:c1;K.push(c.r,c.g,c.b)}for(let i=0;i<seg;i++)I.push(0,1+i,1+(i+1)%seg);for(let j=0;j<rg-1;j++)for(let i=0;i<seg;i++){const p=1+j*seg+i,q=1+j*seg+(i+1)%seg;I.push(p,p+seg,q,q,p+seg,q+seg)}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));G.setIndex(I);n.geometry=G;n.material=M('#ffffff',{vertexColors:true,roughness:.7,side:THREE.DoubleSide})}
  const h=live(new THREE.Group());h.position.y=y+.02;n.scale.y=.03;n.castShadow=false;h.add(n);g.add(h);g.userData={net:n,k:0};return g}

// ---------- moving a cat about
export const tallHat=c=>TALL.test(c.me.out?.hat);
const next=(d,t)=>{d.st=(d.st|0)+1;d.t0=t;d.f=null};
// sit her on a spot of the ride (in its own measurements), facing yaw and leaning with the slope
export function seat({c,u,p,d,dt},x,y,z,yaw,lean=0,k=0){const Y=u.o.rotation.y+yaw;p.yaw=k?p.yaw+angDiff(p.yaw,Y)*(1-Math.exp(-dt*k)):Y;const w=u.at(x,y,z),q=.55*p.z,s=Math.sin(lean)*q;p.flipA=d.lean=lean;p.speed=0;p.pos.x=w.x+Math.sin(p.yaw)*s;p.pos.z=w.z+Math.cos(p.yaw)*s;c.seatY=p.ground=w.y+(Math.cos(lean)-1)*q}
// a leap to a spot in the world, h high in the middle; true on landing
export function leap({c,p,d,dt},w,len,h,{yaw,flip=0,spin=0,soft=5}={}){const t=c.t-d.t0,f=d.f||(d.f={x:p.pos.x,y:p.ground,z:p.pos.z,l:d.lean||0}),e=clamp(t/len),dx=w.x-f.x,dz=w.z-f.z;p.speed=0;p.pos.x=lerp(f.x,w.x,e);p.pos.z=lerp(f.z,w.z,e);c.seatY=p.ground=lerp(f.y,w.y,e);p.y=4*h*e*(1-e);const Y=yaw??(Math.hypot(dx,dz)>.05?Math.atan2(dx,dz):p.yaw);p.yaw+=angDiff(p.yaw,Y)*(1-Math.exp(-dt*12));const q=smooth(.08,.92,e);p.flipA=f.l*(1-smooth(0,.6,e))-q*flip*TAU;p.spin=q*spin*TAU;if(e>=1){p.y=0;p.flipA=p.spin=d.lean=0;p.sq.v-=soft;return true}return false}
// follow a curve, faster where it is steeper; ahead is how far the next cat is
function glide(X,cv,L,{x=0,back=0,top=5.6,ahead=99,drag=.35}={}){const{c,d,dt,u}=X;d.s??=0;d.v??=1;const e=clamp(d.s/L);cv.getTangentAt(e,B);const sl=Math.atan2(-B.y,Math.hypot(B.x,B.z));d.v=clamp(d.v+(Math.sin(sl)*9.5-d.v*drag)*dt,1.3,top);if(ahead<1.7)d.v=Math.min(d.v,1.1);d.s+=d.v*dt;cv.getPointAt(clamp(d.s/L),A);cv.getTangentAt(clamp(d.s/L),B);const l=Math.atan2(-B.y,Math.hypot(B.x,B.z));S.set(B.z,0,-B.x).normalize();seat(X,A.x+S.x*x,A.y,A.z+S.z*x,Math.atan2(B.x,B.z)+(back?Math.PI:0),back?-l:l);return d.s>=L}
// how she likes to go down: sitting, on her tummy, or (kittens) backwards
const HOW=['sit','sit','flop'];const style=(X)=>{const{c,p,T,d}=X;d.how??=tallHat(c)?'flop':pick(p.baby?[...HOW,'back']:HOW);if(d.how==='flop'){T.lie=.85;T.stretch=.6}else{T.sit=1;T.tuck=1;T.paw=d.how==='sit'?1:0}T.ear=.55;T.jaw=.45;T.wag=2.2;p.mood=d.how==='back'?'dizzy':'star';return d.how==='back'};
const off=(X,to,h=.35,len=.45)=>{const{c,u,d}=X;const o=d.out||(d.out=c.spot(u,to,true)||u.at(...to));return leap(X,{x:o.x,y:X.h(o.x,o.z),z:o.z},len,h)};
const fxAt=(X,k,n,o)=>X.G.fx.emit(k,X.p.bodyPos(a),n,o);

// ---------- a paddling pool full of little balls, which roll out of the way
class Balls{constructor(R,y,n=120,r=.145){this.R=R;const im=this.o=live(new THREE.InstancedMesh(new THREE.SphereGeometry(r,14,10),M('#ffffff',{roughness:.3}),n));im.castShadow=false;im.receiveShadow=true;im.frustumCulled=false;const cs=['#ff5f7e','#ffb3cf','#ffd76a','#fff4e6','#8fdcb0','#9ad0f7'];this.b=[];const m=new THREE.Matrix4();for(let i=0;i<n;i++){const an=i*2.39996,q=(R-r*1.1)*Math.sqrt((i+.5)/n),b={x:Math.sin(an)*q,z:Math.cos(an)*q,y:y+.13*((i*.618)%1),dx:0,dy:0,dz:0,vx:0,vy:0,vz:0};this.b.push(b);im.setMatrixAt(i,m.makeTranslation(b.x,b.y,b.z));im.setColorAt(i,hc.set(cs[i%6]))}this.r=r;this.m=m;this.wake=0}
  // cats: [{x, y, z, r}] in the pool's own measurements
  step(dt,cats){if(cats.length)this.wake=1.5;if((this.wake-=dt)<0)return;const R=this.R-this.r;this.b.forEach((b,i)=>{let tx=0,ty=0,tz=0;for(const c of cats){const x=b.x-c.x,z=b.z-c.z,d=Math.hypot(x,z)||.01,k=c.r+this.r-d;if(k>0&&c.y<b.y+.35){tx+=x/d*k;tz+=z/d*k;ty+=k*.34}}
      const px=b.x+tx,pz=b.z+tz,q=Math.hypot(px,pz);if(q>R){tx-=px*(1-R/q);tz-=pz*(1-R/q);ty+=(q-R)*.45}b.vx+=((tx-b.dx)*170-b.vx*17)*dt;b.vz+=((tz-b.dz)*170-b.vz*17)*dt;b.vy+=((ty-b.dy)*150-b.vy*11)*dt;b.dx+=b.vx*dt;b.dz+=b.vz*dt;b.dy=Math.max(-.02,b.dy+b.vy*dt);this.o.setMatrixAt(i,this.m.makeTranslation(b.x+b.dx,b.y+b.dy,b.z+b.dz))});this.o.instanceMatrix.needsUpdate=true}
  splash(x,z,v=3){this.wake=2;for(const b of this.b){const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz)+.2,k=Math.exp(-d*1.6);b.vy+=v*k*rand(.7,1.5);b.vx+=dx/d*v*k*.5;b.vz+=dz/d*v*k*.5}}}

const lane=i=>i?.86:-.86;
export const RIDES={
  // ---- a helter-skelter wound round a strawberry tower
  skelter:{name:'Swirly slide',d:2.4,tall:6.8,still:1,c:[[0,-.72,2.3],[-1.95,.5,.95],[-1.95,1.45,.95],[1.95,.35,.95],[3,0,.14],[2.12,-2.12,.14],[-1.41,-2.65,.14],[-2.95,.52,.14],[-2.45,-.8,.5]],big:[[2.45,-.95,.55]],cam:{y:2.35,zoom:1.62,pitch:.2,yaw:.3},
    use:{many:3,from:()=>[0,0,2.1],run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,H=u.H;
      if(!d.st){const e=clamp(t/.95);seat(X,0,0,lerp(2.1,1.2,smooth(.3,.9,e)),Math.PI,0,9);p.speed=1.5;c.seatY=null;p.mood='happy';if(e>.22)p.popT=0;if(e>=1){next(d,c.t);p.speed=0}return}
      if(d.st===1){seat(X,1.95,H,.62,Math.PI);p.popT=0;p.speed=0;if(t>.55&&![...u.crew].some(o=>o!==c&&o.d.st>1&&(o.d.s||0)<2.6&&o.d.st<4)){p.popT=1;p.pop.x=.05;p.pop.v=6;sfx.pop();sfx.ask(p.pitch);G.fx.emit('spark2',p.headPos(a),6,{out:1,size:.18});next(d,c.t)}return}
      if(d.st===2){seat(X,1.95,H,.62,Math.PI);d.s=.38;T.sit=t>.35?1:0;p.mood=t<.6?'wow':'star';T.hx=.25;T.wag=2.4;if(t>.95){sfx.whee(p.pitch);if(c.star)G.say(pick(['Wheeeee!','Round and round and down!',`${c.me.name} is off!`]));next(d,c.t)}return}
      if(d.st===3){const ahead=Math.min(99,...[...u.crew].filter(o=>o!==c&&o.d.st===3&&o.d.s>d.s).map(o=>o.d.s-d.s)),end=glide(X,u.cv,u.L,{back:style(X),ahead,top:5.2});T.roll=-.1;if(Math.random()<X.dt*9)fxAt(X,pick(['star','spark2']),1,{size:.17,out:.3,up:.4,life:.5});if(end){next(d,c.t);sfx.boing()}return}
      return off(X,[-1.95,0,p.baby?2.95:3.35],.42,.5)}},
    make(g,P,u){const H=u.H=4.2,R=1.95,pts=[[R,H,1.0],[R,H,.5]];for(let i=0;i<=46;i++){const s=i/46,an=-Math.PI/2-(1-s)*3*Math.PI,e=s-Math.sin(TAU*s)/TAU*.5;pts.push([Math.sin(an)*R,lerp(H,.56,e),Math.cos(an)*R])}pts.push([-R,.45,.55],[-R,.37,1.2],[-R,.35,1.9]);const cv=u.cv=curve(pts);u.L=cv.getLength();
      g.add(mesh(sweep(cv,190,chute(.7,['#ff9db8','#ffd0de','#fff4ea','#ffd0de','#ff9db8'],P.a)),M('#ffffff')));
      const c1=new THREE.Color(P.w),c2=new THREE.Color('#ffc2d2');g.add(wall(y=>1-.05*y/H+.1*Math.exp(-y*4),H+1.55,(c,an,y)=>c.copy(c1).lerp(c2,smooth(-.12,.12,Math.sin(an*3+y*2.1)))));
      for(const[an,y,w,h]of[[0,.02,.74,1.66],[Math.PI/2-.5,H+.02,.46,1.25]]){const deep=an===0,q=new THREE.Group();q.rotation.y=an;q.position.y=y;if(deep){const s=arch(w+.1,h+.1);s.holes.push(arch(w,h));q.add(put(ext(s,.72,P.a,.04),0,0,.5),put(ext(arch(w+.02,h+.02),.44,'#8c2747',.01),0,0,.66))}else q.add(put(ext(arch(w+.1,h+.1),.05,P.a,.04),0,0,.93),put(ext(arch(w,h),.03,'#8c2747',.01),0,.0,.99));q.add(put(ext(heartShape(.12),.03,'#ffd166',.02),0,h+(deep?.02:.2),deep?1.27:1.0));g.add(q)}
      for(const[an,y]of[[2.4,1.5],[3.9,3.2],[-.9,3.5],[.55,3.1]]){const q=new THREE.Group();q.rotation.y=an;q.position.y=y;q.add(put(cy(.22,.22,.06,P.a),0,0,.99,1.57),put(cy(.16,.16,.07,'#fff0b8'),0,0,.995,1.57));g.add(q)}
      const top=H+1.5;g.add(to(1.0,.13,P.a,0,top));{const b=berry(1.3,1.35,{seg:64,rings:44,k:.42,cap:.92,leaves:9});b.position.y=top+1.12;g.add(b)}
      // the landing at the top, with a little fence
      g.add(cy(.98,.86,.16,P.l,R-.02,H-.13,.82),tube(Array.from({length:23},(_,i)=>{const an=lerp(-.72,Math.PI*.78,i/22);return[R-.02+Math.sin(an)*.96,H-.05,.82+Math.cos(an)*.96]}),.05,P.a));for(let i=0;i<=6;i++){const an=lerp(-.62,Math.PI*.72,i/6);g.add(cy(.032,.032,.5,P.w,R+Math.sin(an)*.93,H+.17,.82+Math.cos(an)*.93,10))}g.add(tube(Array.from({length:9},(_,i)=>{const an=lerp(-.62,Math.PI*.72,i/8);return[R+Math.sin(an)*.93,H+.43,.82+Math.cos(an)*.93]}),.045,P.a));
      // candy-striped posts outside the lower turn hold the upper one up
      for(const an of[-585,-512,-440,-630]){const r=an*Math.PI/180,s=(r+3.5*Math.PI)/(3*Math.PI),h=lerp(H,.56,s-Math.sin(TAU*s)/TAU*.5)+.06;for(let i=0,n=Math.ceil(h/.22);i<n;i++)g.add(cy(.075,.075,h/n,i%2?P.w:P.a,Math.sin(r)*3.0,(i+.5)*h/n,Math.cos(r)*3.0,14));g.add(ba(.12,'#ffd166',Math.sin(r)*3.0,h+.04,Math.cos(r)*3.0))}}},

  // ---- two rainbow slides side by side, for racing into the ball pool
  racer:{name:'Race slide',d:1.8,tall:3.2,still:1,c:[[-.95,-2.4,1.0],[.95,-2.4,1.0],[-.95,-1,1.0],[.95,-1,1.0],[-.95,.5,1.0],[.95,.5,1.0],[-.8,1.6,1.0],[.8,1.6,1.0],[0,3.35,1.62],[-.86,-4.3,.6],[.86,-4.3,.6]],cam:{y:1.35,zoom:1.38,pitch:.3,yaw:.42,/* the way up is behind the slide: watch it from the side */turn:d=>(d.st|0)<3?1.95:.42},
    use:{many:4,from:()=>[0,0,-5.6],ready:u=>{const L=[...u.crew||[]].filter(o=>(o.d.st|0)<5);return L.length<2},run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0;
      if(d.lane===undefined){const L=[...u.crew].filter(o=>o!==c&&(o.d.st|0)<5).map(o=>o.d.lane);d.lane=L.includes(0)?1:L.includes(1)?0:p.baby?1:0;if(L.length)G.say(`${c.me.name} wants to race!`)}
      const x=lane(d.lane),mate=[...u.crew].find(o=>o!==c&&o.d.lane!==d.lane&&(o.d.st|0)<5),pad=u.pads[d.lane].userData;
      if(!d.st){if(leap(X,u.at(x,.42,-4.3),.42,.35,{yaw:0})){next(d,c.t);pad.k=1;sfx.boing()}return}
      if(d.st===1){seat(X,x,.42-.17*Math.sin(clamp(t/.2)*Math.PI),-4.3,0);if(t>.2){next(d,c.t);sfx.yip(p.pitch);d.spin=Math.random()<.4?1:0}return}
      if(d.st===2){if(leap(X,u.at(x,u.H,-2.62),.95,1.15,{yaw:u.o.rotation.y,spin:d.spin}))next(d,c.t);else{p.mood='star'}return}
      if(d.st===3){seat(X,x,u.H,-2.62,0);d.s=.32;T.sit=1;T.wag=2.6;p.look=mate?mate.pet.headPos(d.v3||(d.v3=new V3())):null;p.mood=mate?'focus':'star';T.hx=.15;const wait=mate&&(mate.d.st|0)<3&&t<4.5;if(t>.8&&!wait&&(!mate||mate.d.st!==3||mate.t-mate.d.t0>.7)){next(d,c.t);sfx.whee(p.pitch);if(c.star||mate?.star)G.say(mate?'Ready, steady, GO!':'Wheeeee!')}return}
      if(d.st===4){const end=glide(X,u.cv,u.L,{x,back:style(X),top:p.baby?5.1:5.0,drag:d.dr??=rand(.25,.5)});if(end){next(d,c.t);if(mate&&mate.d.st===4)G.say(`${c.me.name} wins the race!`)}return}
      if(d.st===5){d.px??=p.baby?(d.lane?.72:-.72)+rand(-.12,.12):0;d.pz??=p.baby?3.35+rand(-.45,.45):3.4;if(leap(X,u.at(d.px,p.baby?.2:.09,d.pz),.5,.45,{yaw:u.o.rotation.y})){next(d,c.t);u.balls.splash(d.px,d.pz-3.35,p.baby?3.4:5);sfx.splash?.();sfx.pop();G.fx.emit('berry',u.at(d.px,.6,d.pz),p.baby?3:7,{size:.24,out:1.6,up:2.8,g:7,life:.8,spread:.5})}return}
      if(d.st===6){seat(X,d.px,p.baby?.2:.09,d.pz,0,0,5);T.sit=.8;T.tuck=1;T.wag=2.4;p.mood=t%1.4<.9?'star':'happy';p.look=G.camera.position;if(Math.floor(t/.62)!==d.b){d.b=Math.floor(t/.62);if(d.b&&d.b<4){p.sq.v+=4;u.balls.splash(d.px,d.pz-3.35,1.7);sfx.pop()}}if(t>2.6)next(d,c.t);return}
      return off(X,[p.baby?(d.lane?1.0:-1.0):0,0,p.baby?5.2:5.6],.75,.62)}},
    make(g,P,u){const H=u.H=2.95,pts=[[-3.15,H],[-2.4,H],[-1.75,2.62],[-1.0,1.98],[-.35,1.66],[.2,1.56],[.8,1.1],[1.35,.68],[1.8,.56],[2.05,.56]],cv=u.cv=curve(pts.map(([z,y])=>[0,y,z]));u.L=cv.getLength();const edge=Array.from({length:40},(_,i)=>{cv.getPointAt(i/39,A);return[A.z,A.y]});
      for(const i of[0,1]){const m=mesh(sweep(cv,90,chute(.7,i?RB:[...RB].reverse(),i?'#ff8fb3':'#8ecbf2',.27)),M('#ffffff'));m.position.x=lane(i);g.add(m)}
      g.add(slab(edge,3.3,'#fff3e6',.12));for(const s of[-1,1])for(let i=0;i<13;i++){const e=edge[Math.floor(i/12*36)],y=e[1]-.42;if(y>.2)g.add(put(mesh(surface(se(.12,.12,.03,2),12,8),M(RB[i%6])),s*1.68,y*(i%3===1?.5:.86),e[0]+.12,0,Math.PI/2,0))}
      // a gate at the top, flags along it
      for(const s of[-1,1]){for(let i=0;i<9;i++)g.add(cy(.075,.075,.26,i%2?P.w:P.a,s*1.72,H+.25+i*.26,-3.05,14));g.add(ba(.13,'#ffd166',s*1.72,H+2.62,-3.05))}g.add(tube([[-1.72,H+2.5,-3.05],[0,H+2.28,-3.05],[1.72,H+2.5,-3.05]],.03,P.w));for(let i=0;i<9;i++){const x=-1.4+i*.35,s=new THREE.Shape();s.moveTo(-.15,0);s.lineTo(.15,0);s.lineTo(0,-.32);s.closePath();g.add(put(ext(s,.01,RB[i%6],.01),x,H+2.27+.2*(x/1.6)**2,-3.05))}
      // the pool
      g.add(to(1.42,.2,'#ff9dbb',0,.2,3.35),to(1.42,.17,'#fff3e6',0,.46,3.35),mesh(new THREE.CylinderGeometry(1.42,1.42,.07,48),M('#ffd3e0'),0,.035,3.35));for(let i=0;i<14;i++){const an=i/14*TAU;g.add(put(ext(heartShape(.075),.02,'#ffffff',.012),Math.sin(an)*1.61,.2,3.35+Math.cos(an)*1.61,0,an,0))}
      u.balls=new Balls(1.24,.17,130);u.balls.o.position.z=3.35;g.add(u.balls.o);u.pads=[0,1].map(i=>{const b=bouncer(.55,.4,i?'#ff8fb3':'#8ecbf2','#7a4aa8','#ffd76a');b.position.set(lane(i),0,-4.3);g.add(b);return b});
      u.tick=dt=>{const L=[];for(const o of u.crew||[]){if((o.d.st|0)<5)continue;const w=u.i.worldToLocal(a.copy(o.pet.pos).setY(o.pet.pos.y+o.pet.y));L.push({x:w.x,y:w.y,z:w.z-3.35,r:.66*o.pet.z+.02})}u.balls.step(Math.min(dt,.033),L);u.pads.forEach(b=>dip(b,dt))}}},

  // ---- a slice of melon, just right for a kitten
  melon:{name:'Melon slide',d:1,tall:1.1,still:1,c:[[0,-1.0,.72],[0,.1,.7],[0,1.0,.72]],cam:{y:.6,zoom:.82,pitch:.3,yaw:.6},
    use:{baby:1,many:2,from:()=>[0,0,-2.0],run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,st=d.st|0;
      if(st<4){const[y,z]=[[.27,-1.4],[.54,-1.06],[.81,-.72],[u.H,-.3]][st];if(leap(X,u.at(0,y,z),.3,.22,{yaw:u.o.rotation.y})){next(d,c.t);sfx.note(6+st*2);if(st===3)d.w=c.t}return}
      if(st===4){seat(X,0,u.H,-.3,0);T.sit=1;T.wag=2.6;p.mood='wow';p.look=G.camera.position;const busy=[...u.crew].some(o=>o!==c&&o.d.st===5);if(t>.7&&!busy){next(d,c.t);d.s=.2;sfx.whee(p.pitch)}return}
      if(st===5){if(glide(X,u.cv,u.L,{back:style(X),top:3.2,drag:.8})){next(d,c.t);sfx.pop()}return}
      return off(X,[0,0,2.35],.3,.4)}},
    make(g,P,u){const H=u.H=1.08,pts=[[-.5,H],[-.1,H],[.3,.86],[.75,.42],[1.15,.2],[1.5,.17]],cv=u.cv=curve(pts.map(([z,y])=>[0,y,z]));u.L=cv.getLength();const e=Array.from({length:30},(_,i)=>{cv.getPointAt(i/29,A);return[A.z,A.y]});g.add(mesh(sweep(cv,50,chute(.33,['#ff7f92','#ff96a5','#ff7f92'],'#6cc46a',.17)),M('#ffffff')),slab(e,.82,'#ff6f86',.08));
      for(const s of[-1,1])for(const[z,y]of[[-.3,.75],[-.32,.4],[.02,.62],[.0,.25],[.35,.42],[.42,.16],[.75,.18]])g.add(put(mesh(surface(se(.035,.055,.012,2),8,6),M('#5a2a33')),s*.435,y,z,0,s*Math.PI/2,.2));
      for(const[y,z,i]of[[.27,-1.4,0],[.54,-1.06,1],[.81,-.72,2]])g.add(bx(.94,y,.36,['#fff3e6','#c9efb8','#8fd88a'][i],0,y/2,z,9));for(const s of[-1,1]){g.add(tube([[s*.47,.5,-1.45],[s*.47,.95,-1.2],[s*.47,1.62,-.55],[s*.47,1.55,-.25],[s*.47,1.2,.1]],.04,'#6cc46a'))}}},

  // ---- three bouncers in a row, higher and higher
  trio:{name:'Triple bounce',d:1.1,tall:.45,still:1,c:[[-2.35,0,1.06],[0,0,1.06],[2.35,0,1.06]],cam:{y:1.55,zoom:1.3,pitch:.24},
    use:{many:3,from:()=>[-4.1,0,0],ready:u=>![...u.crew||[]].some(o=>o.d.pad===0),run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,Y=.44,k=p.baby?.8:1;
      if(!d.st){d.pad=0;d.n=0;if(leap(X,u.at(-2.35,Y,0),.5,.55)){next(d,c.t);land(X)}return}
      const pos=i=>(i-1)*2.35;
      if(d.st%2){const w=u.pads[d.pad].userData;seat(X,pos(d.pad),Y-.19*Math.sin(clamp(t/.2)*Math.PI),0,Math.PI/2,0,6);T.y=-.03;if(t>.2){d.n++;const free=i=>![...u.crew].some(o=>o!==c&&o.d.pad===i),go=d.n>=[2,4,6][d.pad]&&(d.pad===2||free(d.pad+1)||d.n>9);d.to=go?d.pad+1:d.pad;d.hi=(go?.95:[.8,1.25,1.75][d.pad])*k+(d.n%2?.15:0);d.len=2*Math.sqrt(2*d.hi/13);d.flip=!go&&d.hi>1&&d.n%3!==1?pick([1,1,-1]):go&&d.pad===1?1:0;d.spin=!d.flip&&Math.random()<.45?1:0;if(d.pad===2&&!go&&p.baby&&Math.random()<.5)d.flip=2;next(d,c.t);sfx.boing();if(Math.random()<.35)sfx.yip(p.pitch)}return}
      if(d.to===3){const out=off(X,[4.05,0,0],.9,.68);if(out){d.pad=9;G.fx.emit('star',p.headPos(a),12,{out:1.6,up:1.4});sfx.star();if(c.star)G.say(pick(['Ta-daaa!','Perfect landing!',`${c.me.name} touched the clouds!`]))}return out}
      p.mood=d.flip?'star':'happy';T.wag=2.4;T.ear=.4;if(leap(X,u.at(pos(d.to),Y,0),d.len,d.hi,{flip:d.flip,spin:d.spin,yaw:u.o.rotation.y+Math.PI/2})){d.pad=d.to;next(d,c.t);land(X)}else d.pad=t>.12?d.to:d.pad}},
    make(g,P,u){u.pads=[0,1,2].map(i=>{const b=bouncer(1,.42,[ '#ff8fa8','#ffc45e','#8fd3b4'][i],['#b3476e','#c26a2e','#3f8f7a'][i],['#ffd0dc','#ffe9b0','#d5f5e4'][i]);b.position.x=(i-1)*2.35;g.add(b);return b});u.tick=dt=>u.pads.forEach(b=>dip(b,dt))}},

  // ---- a bouncy castle for three
  castle:{name:'Bouncy castle',d:1.9,tall:2.6,c:[[-1.15,-.75,1.0],[0,-.9,1.0],[1.15,-.75,1.0],[-1.15,.5,.95],[0,.6,.95],[1.15,.5,.95],[-2.2,1.75,.62],[2.2,1.75,.62],[-2.2,-1.8,.62],[2.2,-1.8,.62],[-.8,1.75,.72],[0,1.75,.72],[.8,1.75,.72]],still:1,cam:{y:1.25,zoom:1.12,pitch:.3},
    use:{many:3,from:()=>[0,0,2.75],run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,Y=.46;if(d.spot===undefined){const L=[...u.crew].filter(o=>o!==c).map(o=>o.d.spot);d.spot=p.baby?[1,2,0].find(i=>!L.includes(i))??1:0}
      const[x,z]=[[0,-.15],[-1.05,.18],[1.05,.18]][d.spot];
      if(!d.st){if(leap(X,u.at(0,Y,1.15),.5,.4)){next(d,c.t);u.puff(0,1.15);sfx.jelly()}return}
      if(d.st===1){if(leap(X,u.at(x,Y,z),.45,.5)){next(d,c.t);u.puff(x,z);d.n=0;d.left=pick([7,8,9])}return}
      if(d.st===2){if(!d.air){seat(X,x,Y-.17*(p.baby?.4:1)*Math.sin(clamp(t/.22)*Math.PI),z,d.y0??0);if(t>.22||d.n===0){d.n++;if(d.n>d.left||c.d.len===0){next(d,c.t);return}d.air=1;d.t0=c.t;d.f=null;d.hi=(p.baby?.75:.62)+Math.min(.5,d.n*.08);d.L=2*Math.sqrt(2*d.hi/12);const q=Math.random();d.flip=d.hi>.9&&q<.45?pick([1,-1]):0;d.spin=!d.flip&&q<.75?1:0;d.flop=!d.flip&&!d.spin;sfx.boing();if(Math.random()<.25)sfx.giggle(p.pitch)}return}
        T.wag=2.6;p.mood=d.n%3?'star':'happy';if(d.flop){T.lie=.9;T.stretch=.6}if(leap(X,u.at(x,Y,z),d.L,d.hi,{flip:d.flip,spin:d.spin,yaw:u.o.rotation.y+(d.y0??0)})){d.air=0;d.t0=c.t;u.puff(x,z);d.y0=rand(-.5,.5)}return}
      if(d.st===3){if(leap(X,u.at(0,Y,1.3),.45,.5)){next(d,c.t);u.puff(0,1.3)}return}
      return off(X,[d.spot===1?-.7:d.spot===2?.7:0,0,2.85],.45,.5)}},
    make(g,P,u){const C1='#ff9dbb',C2='#fff3e6',C3='#ffd982';
      // the floor is a row of fat air cushions that give when somebody lands
      const fl=live(new THREE.Group());for(let i=0;i<7;i++)fl.add(put(mesh(surface(se(.31,.24,1.62,3.4),18,22),M(i%2?C2:C1)),-1.56+i*.52,.23,-.02));fuse(fl);g.add(fl);u.fl=fl;
      g.add(bx(4.1,.3,3.7,'#f77f9f',0,.15,-.05,5));
      for(const s of[-1,1])for(let i=0;i<3;i++)g.add(mesh(surface(se(.24,.26,1.42,3),30,22),M([C1,C2,C3][i]),s*1.93,.62+i*.36,-.12));for(let i=0;i<4;i++)g.add(mesh(surface(se(1.75,.26,.24,3),30,14),M([C1,C2,C3,C1][i]),0,.62+i*.36,-1.72));
      for(const[x,z]of[[-1.93,-1.7],[1.93,-1.7],[-1.93,1.45],[1.93,1.45]]){const h=z<0?2.3:1.75;for(let i=0;i<4;i++)g.add(mesh(surface(se(.4,h/8+.05,.4,2.8),22,14),M(i%2?C2:C1),x,.1+h/8*(2*i+1),z));g.add(mesh(new THREE.ConeGeometry(.44,.72,24),M(P.a),x,h+.45,z),ba(.1,'#ffd166',x,h+.84,z))}
      // a wide face over the back wall, and a soft step at the front
      for(const s of[-1,1])g.add(put(mesh(surface(se(.09,.13,.04,2),14,10),M('#4a1d33')),s*.42,1.36,-1.46),put(mesh(surface(se(.15,.09,.03,2),14,10),M('#ff7f9f')),s*.74,1.18,-1.46));g.add(put(mesh(new THREE.TorusGeometry(.14,.028,8,18,Math.PI),M('#4a1d33')),0,1.25,-1.45,0,0,Math.PI));{const b=bry(.3);b.position.set(0,2.35,-1.72);g.add(b)}
      g.add(bx(2.7,.32,.82,C3,0,.15,1.9,5));u.puff=(x,z)=>{u.pv=(u.pv||0)-3.2;sfx.jelly()};u.px=0;u.tick=dt=>{u.pv=(u.pv||0)+(-u.px*260-(u.pv||0)*9)*dt;u.px+=u.pv*dt;const q=clamp(u.px,-.3,.3);fl.scale.set(1-q*.06,1+q*.8,1-q*.06)}}},

  // ---- teacups on a turning saucer
  cups:{name:'Teacups',d:2.2,tall:1,still:1,c:[[0,0,2.42]],cam:{y:.9,zoom:1.3,pitch:.42,yaw:1.35},
    use:{many:3,from:()=>[0,0,3.05],run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0;if(d.cup===undefined){const L=[...u.crew].filter(o=>o!==c).map(o=>o.d.cup),free=[0,1,2].filter(i=>!L.includes(i));d.cup=free.sort((i,j)=>Math.abs(angDiff(0,u.ang+i*TAU/3))-Math.abs(angDiff(0,u.ang+j*TAU/3)))[0]??0}
      const an=u.ang+d.cup*TAU/3,x=Math.sin(an)*1.32,z=Math.cos(an)*1.32,y=p.baby?.66:.45;
      if(!d.st){if(!d.go&&Math.abs(angDiff(an,0))>.55&&t<9){u.want=Math.max(u.want||0,.7);p.speed=damp(p.speed,0,12,X.dt);p.look=u.at(x,1,z);T.sit=1;p.mood='star';const o=u.at(0,0,3.05);p.pos.x=damp(p.pos.x,o.x,6,X.dt);p.pos.z=damp(p.pos.z,o.z,6,X.dt);c.seatY=null;c.turn(u.o.position.x,u.o.position.z,X.dt);d.t0=c.t-Math.min(t,9);d.wt=(d.wt||0)+X.dt;if(d.wt<6)return}
        if(!d.go){d.go=1;d.t0=c.t;d.f=null;return}if(leap(X,u.at(x,y,z),.62,1.0)){next(d,c.t);sfx.clack();sfx.squish(p.pitch);d.y0=0}return}
      if(d.st===1){d.sp=damp(d.sp||0,t<6.5?2.4:0,1.2,X.dt);d.y0=(d.y0||0)+d.sp*X.dt;seat(X,x,y,z,an+d.y0,0,9);T.sit=1;T.tuck=1;T.wag=1.6;T.hz=Math.sin(t*3)*.12;T.roll=.07*d.sp/2.4;p.mood=t<2?'happy':t<5.5?'star':t<8?'dizzy':'happy';u.cups[d.cup].userData.v=d.sp;if(Math.floor(t/1.1)!==d.b){d.b=Math.floor(t/1.1);sfx.note(4+(d.b*2+d.cup*3)%11);G.fx.emit(pick(['note1','note2','star']),p.headPos(a),1,{size:.24,up:.9,spread:.3,life:1.1})}
        if(c.d.len===0&&t<6.5)c.t=d.t0+6.6;if(t>8.4){next(d,c.t)}return}
      return off(X,[Math.sin(an)*(p.baby?3.0:3.4),0,Math.cos(an)*(p.baby?3.0:3.4)],.95,.6)}},
    make(g,P,u){g.add(cy(2.36,2.5,.14,P.w,0,.07,0,64));const s=live(new THREE.Group()),q=new THREE.Group();s.position.y=.14;s.add(q);q.add(mesh(surface(disc(2.3,.075,4),64,12),M('#ffc7d6'),0,.05,0));for(let i=0;i<24;i++){const an=i/24*TAU;q.add(put(mesh(surface(se(.13,.03,.09,2.4),10,6),M(i%2?'#ffffff':'#ffe08a')),Math.sin(an)*2.12,.115,Math.cos(an)*2.12,0,an,0))}
      // a sugar bowl in the middle
      q.add(la([[0,.1],[.24,.1],[.34,.3],[.3,.5],[.2,.56],[0,.58]],P.a),ba(.09,'#ffd166',0,.66,0));for(const k of[-1,1])q.add(put(mesh(new THREE.TorusGeometry(.12,.035,8,20)),k*.36,.36,0));q.children.at(-1).material=q.children.at(-2).material=M(P.w);fuse(q);
      u.cups=[0,1,2].map(i=>{const c=new THREE.Group(),h=new THREE.Group(),an=i*TAU/3,col=['#ff9dbb','#ffd982','#a9e0c4'][i];h.add(la([[0,.05],[.5,.05],[.55,.1],[.57,.13],[.8,.28],[.93,.54],[.97,.8],[1,.82],[.96,.85],[.92,.8],[.88,.56],[.76,.33],[.55,.19],[0,.17]],col,0,0,0,48),to(.98,.037,'#ffffff',0,.83));for(let k=0;k<6;k++){const b=k/6*TAU;h.add(put(ext(heartShape(.085),.012,'#ffffff',.01),Math.sin(b)*.9,.5,Math.cos(b)*.9,-.42,b,0));h.children.at(-1).rotation.order='YXZ'}h.add(put(mesh(new THREE.TorusGeometry(.2,.05,10,24),M(col)),1.03,.52,0));c.add(h);fuse(h);c.position.set(Math.sin(an)*1.32,.1,Math.cos(an)*1.32);s.add(c);return c});g.add(s);
      u.ang=0;u.sp=0;u.tick=dt=>{const n=[...u.crew||[]].filter(o=>o.d.st).length,w=n?.95:Math.max(0,u.want||0);u.want=0;u.sp=damp(u.sp,w,1.1,dt);u.ang=(u.ang+u.sp*dt)%TAU;s.rotation.y=u.ang;for(const c of u.cups){const q=c.userData;c.rotation.y+=(q.v||0)*dt;q.v=0}}}},

  // ---- up and down, up and down
  saw:{name:'Seesaw',d:.9,tall:.7,still:1,c:[[-2,0,.62],[-1,0,.55],[0,0,.6],[1,0,.55],[2,0,.62]],cam:{y:.95,zoom:1.05,pitch:.22},
    use:{many:2,from:(c,u)=>{const L=[...u.crew||[]].map(o=>o.d.side);const s=L.includes(1)?-1:L.includes(-1)?1:c.pet.baby?1:-1;return[s*2.0,0,1.75]},run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,B=u.beam;if(d.side===undefined){const L=[...u.crew].filter(o=>o!==c).map(o=>o.d.side),w=u.i.worldToLocal(a.copy(p.pos));d.side=L.includes(1)?-1:L.includes(-1)?1:w.x>0?1:-1}const s=d.side,sp=()=>{B.updateWorldMatrix(true,false);return B.localToWorld(a.set(s*1.98,.09,0)).clone()};
      if(!d.st){if(leap(X,sp(),.5,.55,{yaw:u.o.rotation.y-s*Math.PI/2})){next(d,c.t);u.av+=s*1.5;sfx.squish(p.pitch)}return}
      if(d.st===1){const w=u.i.worldToLocal(sp());seat(X,w.x,w.y,w.z,-s*Math.PI/2,-s*u.ang);T.sit=1;T.wag=2;T.paw=0;const up=s*u.ang<-.1;p.mood=up?'star':'happy';T.ear=up?.5:0;const m=[...u.crew].find(o=>o!==c);p.look=m?m.pet.headPos(d.v3||(d.v3=new V3())):G.camera.position;if(up!==d.up){d.up=up;if(up&&Math.random()<.5)sfx.yip(p.pitch)}if(t>(m?11:7.5)||c.d.len===0){if(Math.abs(u.ang)<.25||s*u.ang>0)next(d,c.t)}return}
      return off(X,[s*2.0,0,p.baby?1.45:1.8],.5,.5)}},
    make(g,P,u){for(const z of[-.42,.42])g.add(put(mesh(surface(d=>{const p=se(.52,.62,.1,2.6)(d);p.x*=1-.42*clamp(p.y/.62*.5+.5);return p},22,18),M('#ffd982')),0,.3,z));g.add(put(cy(.09,.09,1.02,P.a),0,.66,0,1.57));for(const z of[-.54,.54])g.add(put(bry(.13),0,.68,z*1.02,z>0?1.2:-1.2));
      const b=u.beam=live(new THREE.Group()),q=new THREE.Group();b.position.y=.7;b.add(q);q.add(mesh(surface(se(2.62,.075,.42,6),60,14),M(P.a)));for(let i=-4;i<5;i++)if(i)q.add(bx(.12,.165,.72,'#fff3e6',i*.32+Math.sign(i)*.0,0,0,8));for(const s of[-1,1]){q.add(mesh(surface(se(.5,.05,.4,3),24,10),M('#fff3e6'),s*2.0,.075,0),put(cy(.035,.035,.72,'#ffd166'),s*1.18,.3,0,1.57),put(cy(.035,.035,.3,'#ffd166'),s*1.18,.17,0));q.add(mesh(surface(se(.26,.12,.36,2.5),18,12),M(P.l),s*2.12,-.12,0))}fuse(q);
      // a toy strawberry keeps a lonely rider company
      const f=u.toy=live(new THREE.Group());f.add(bry(.4));f.children[0].position.y=.42;for(const e of[-1,1])f.add(ba(.045,'#4a1d33',e*.14,.5,.385),ba(.05,'#ff9db0',e*.24,.4,.35));fuse(f);b.add(f);g.add(b);u.ang=.2;u.av=0;f.scale.setScalar(.01);
      u.tick=(dt,t)=>{const L=[...u.crew||[]].filter(o=>o.d.st===1);const n=L.length;if(n){const k=u.dir||(u.dir=1);u.av+=(k*1.05-u.av)*Math.min(1,dt*2.2);if(u.ang*k>.225){u.dir=-k;u.av*=-.55;sfx.bounce(.3);sfx.note(k>0?5:9);for(const o of L)if(o.d.side===k)o.pet.sq.v-=5;else{o.pet.sq.v+=5}}}else u.av+=((u.side0||.2)-u.ang)*6*dt-u.av*2.4*dt;u.ang=clamp(u.ang+u.av*dt,-.235,.235);b.rotation.z=-u.ang;
        const one=n===1?L[0]:null,w=one?1:.01;if(one)f.position.x=-one.d.side*1.98,f.rotation.y=one.d.side*Math.PI/2;f.scale.setScalar(damp(f.scale.x,w,8,dt));f.visible=f.scale.x>.03;f.position.y=.1}}},

  // ---- springy animals to rock on
  rocker:{name:'Rocking bunny',d:.8,tall:1,still:1,c:[[0,0,.66]],big:[[0,.72,.55]],cam:{y:1.15,zoom:1.06,pitch:.2,yaw:.7},
    use:{from:()=>[1.45,0,0],run(X){const{c,u,p,T,d,G}=X,t=c.t-d.t0,s=u.top;const sp=()=>{s.updateWorldMatrix(true,false);return u.i.worldToLocal(s.localToWorld(a.set(0,p.baby?.63:.6,p.baby?.02:-.12)))};
      if(!d.st){const w=sp();if(leap(X,u.at(w.x,w.y,w.z),.5,.75,{yaw:u.o.rotation.y})){next(d,c.t);u.v+=2;sfx.boing()}return}
      if(d.st===1){const w=sp();seat(X,w.x,w.y,w.z,0,u.x,10);T.sit=1;T.wag=2.2;T.ear=.3;T.jaw=u.v>0?.35:0;p.mood=Math.sin(t*2)>0?'star':'happy';u.go=t<7&&c.d.len!==0?1:0;const b=u.v>0;if(b!==d.b){d.b=b;if(b){sfx.squeak(.6);if(Math.random()<.3)sfx.yip(p.pitch)}}if(t>8||t>1&&c.d.len===0)next(d,c.t);return}
      return off(X,[p.baby?1.2:1.55,0,0],.4,.5)}},
    make(g,P,u){g.add(cy(.42,.48,.1,P.w,0,.05));{const pts=[];for(let i=0;i<=60;i++){const an=i/60*TAU*4,y=.1+i/60*.32;pts.push([Math.sin(an)*.2,y,Math.cos(an)*.2])}g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>new V3(...q))),140,.035,8),M('#ffd166',{roughness:.3})))}
      const s=u.top=live(new THREE.Group()),q=new THREE.Group();s.position.y=.36;s.add(q);q.add(mesh(surface(d=>{const p=se(.42,.3,.72,2.3)(d);if(p.y>0)p.y*=1-.25*Math.exp(-(((p.z+.1)/.4)**2));return p},34,24),M(P.a),0,.34,0),mesh(surface(se(.3,.29,.3,2.2),26,20),M(P.a),0,.74,.82));q.add(mesh(surface(se(.14,.1,.1,2),14,10),M('#ffffff'),0,.67,1.06),ba(.035,'#ff5f7e',0,.73,1.15));
      for(const e of[-1,1]){q.add(put(mesh(surface(se(.085,.3,.055,2.2),16,14),M(P.a)),e*.15,1.16,.74,-.25,0,-e*.18),put(mesh(surface(se(.045,.2,.03,2.2),12,10),M(P.l)),e*.152,1.17,.79,-.25,0,-e*.18),ba(.04,'#4a1d33',e*.15,.8,1.06),ba(.05,'#ffb3c6',e*.22,.68,1.0));q.add(put(cy(.035,.035,.28,'#ffd166'),e*.34,.78,.6,0,0,1.57),ba(.055,'#ffffff',e*.5,.78,.6));q.add(put(mesh(surface(se(.1,.06,.18,2.4),12,8),M('#ffffff')),e*.42,.2,.15))}q.add(mesh(surface(se(.13,.13,.13,2),14,10),M('#ffffff'),0,.45,-.76));fuse(q);g.add(s);u.x=0;u.v=0;
      u.tick=(dt,t)=>{u.v+=(-u.x*38-u.v*(u.go?.0:1.6)+(u.go?Math.sign(u.v||1)*(Math.abs(u.x)<.24?1.6:-3):0))*dt;u.x=clamp(u.x+u.v*dt,-.3,.3);if(!u.crew?.size)u.go=0;s.rotation.x=u.x}}},

  // ---- giant doughnuts to leap through
  hoops:{name:'Donut hoops',d:1.7,tall:3.2,still:1,c:[[-2.6,-1.72,.42],[-2.6,1.72,.42],[0,-1.72,.42],[0,1.72,.42],[2.6,-1.72,.42],[2.6,1.72,.42],...[-2.6,0,2.6].flatMap(x=>[[x,-.95,.4],[x,-.3,.4],[x,.3,.4],[x,.95,.4]])],cam:{y:1.2,zoom:1.3,pitch:.2,yaw:.35},
    use:{many:3,from:()=>[-4.6,0,0],ready:u=>![...u.crew||[]].some(o=>(o.d.x??-4.6)<-1.4),run(X){const{c,u,p,T,d,G}=X;d.x??=-4.6;d.v=damp(d.v||0,p.baby?4.1:4.7,3,X.dt);d.x+=d.v*X.dt;const e=(d.x+3.9)/2.6,k=e-Math.floor(e),i=Math.floor(e),jump=i>=0&&i<3,h=tallHat(c)?.12:p.baby?.85:.42;seat(X,d.x,0,0,Math.PI/2,0,10);c.seatY=null;p.ground=X.h(p.pos.x,p.pos.z);p.speed=d.v;p.y=jump?4*h*k*(1-k):0;T.ear=.7;T.wag=2;T.jaw=.3;p.mood='star';if(jump)p.flipA=-.28*Math.cos(k*Math.PI);
      if(jump&&i!==d.i&&k>.45){d.i=i;sfx.note(6+i*3);sfx.pop();u.zap(i);G.fx.emit('star',p.headPos(a),6,{out:1.4,up:.8,size:.22});if(i===2){sfx.star();if(c.star)G.say(pick(['Through all three!','Hoopla!','Hole in one… two… three!']))}}
      if(d.x>4.3){p.y=0;return true}}},
    make(g,P,u){const Q=[['#ffa3c0',.2],['#a86a44',1.1],['#c9b0f7',2.2]];u.o3=Q.map(([ic,k],i)=>{const h=live(new THREE.Group()),q=new THREE.Group(),R=1.78,r=.37;q.add(mesh(new THREE.TorusGeometry(R,r,22,72),M('#edb673')));
        // icing all round, with a wavy edge
        {const seg=120,v=16,P2=[],N2=[],I=[];for(let a1=0;a1<=seg;a1++){const an=a1/seg*TAU,w=1.35+.28*Math.sin(an*9+k)+.14*Math.sin(an*5);for(let b1=0;b1<=v;b1++){const f=b1/v*2-1,be=Math.PI*.0+f*w,rr=r*(1.02+.1*Math.sqrt(Math.max(0,1-f**4)));const cx=Math.cos(an),sy=Math.sin(an);P2.push(cx*(R-Math.sin(be)*rr),sy*(R-Math.sin(be)*rr),Math.cos(be)*rr);if(a1<seg&&b1<v){const o=a1*(v+1)+b1;I.push(o,o+1,o+v+1,o+v+1,o+1,o+v+2)}}}const G2=new THREE.BufferGeometry();G2.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));G2.setIndex(I);G2.computeVertexNormals();const n=G2.attributes.normal,p0=G2.attributes.position;let s=0;for(let j=0;j<n.count;j++)s+=n.getZ(j);if(s<0){for(let j=0;j<I.length;j+=3){const x=I[j];I[j]=I[j+1];I[j+1]=x}G2.setIndex(I);G2.computeVertexNormals()}for(let j=0;j<=v;j++){const x=n.getX(j)+n.getX(seg*(v+1)+j),y=n.getY(j)+n.getY(seg*(v+1)+j),z=n.getZ(j)+n.getZ(seg*(v+1)+j);n.setXYZ(j,x,y,z);n.setXYZ(seg*(v+1)+j,x,y,z)}q.add(mesh(G2,M(ic)))}
        for(let j=0;j<64;j++){const an=j*2.39996,be=((j*.618)%1-.5)*1.7,rr=r*1.13;const m=mesh(new THREE.CapsuleGeometry(.022,.08,3,8),M(['#fff6ea','#ff5f7e','#ffd76a','#8fdcb0','#9ad0f7'][j%5]));m.position.set(Math.cos(an)*(R-Math.sin(be)*rr),Math.sin(an)*(R-Math.sin(be)*rr),Math.cos(be)*rr);m.lookAt(m.position.x*2,m.position.y*2,m.position.z*3);m.rotateZ(j*1.7);q.add(m)}
        fuse(q);h.add(q);q.rotation.y=Math.PI/2;h.position.set((i-1)*2.6,1.66,0);g.add(h);return h});
      for(let i=0;i<3;i++)for(const s of[-1,1])g.add(put(mesh(surface(se(.4,.34,.26,2.6),18,14),M('#fff3e6')),(i-1)*2.6,.14,s*1.46),put(mesh(surface(se(.3,.1,.2,2.4),14,10),M(P.a)),(i-1)*2.6,.46,s*1.46));
      const K=[0,0,0].map(()=>new Spring(180,7,0));u.zap=i=>{K[i].v+=2.6};u.tick=dt=>K.forEach((s,i)=>{const x=s.step(0,dt);u.o3[i].scale.set(1+x*.2,1+x*.35,1+x*.35)})}},

  // ---- hop on the tiles and they sing
  scotch:{name:'Hopscotch',d:.7,flat:.055,still:1,c:[-3,-2,-1,0,1,2,3].map(i=>[0,i*.98,.62]),cam:{y:.8,zoom:1.12,pitch:.56,yaw:.12},
    use:{many:3,from:()=>[0,0,-4.1],ready:u=>![...u.crew||[]].some(o=>(o.d.i|0)<2),run(X){const{c,u,p,T,d,G}=X;d.i??=0;if(d.i<7){const w=u.at(u.tx[d.i],.06,(d.i-3)*.98);if(leap(X,w,.34,p.baby?.5:.42,{yaw:u.o.rotation.y,spin:d.i===3||d.i===6?1:0,soft:3})){sfx.note([0,2,4,5,7,9,11][d.i]+4);u.hit[d.i]=1;G.fx.emit(pick(['note1','note2','note3']),p.headPos(a),1,{size:.26,up:1,spread:.2,life:1.1});d.i++;d.t0=c.t;d.f=null;if(d.i===7&&c.star)G.say('Do re mi fa so la ti… do!')}p.mood='star';T.wag=2.4;return}
      return off(X,[0,0,p.baby?3.95:4.25],.3,.36)}},
    make(g,P,u){u.tx=[0,.1,-.1,.1,-.1,.1,0];u.hit=[0,0,0,0,0,0,0];u.tiles=u.tx.map((x,i)=>{const h=live(new THREE.Group()),q=new THREE.Group();q.add(bx(1.12,.1,.86,RB[i%6],0,0,0,8),put(ext(heartShape(.2),.012,'#ffffff',.008),0,.05,.03,-Math.PI/2));fuse(q);h.add(q);h.position.set(x,.0,(i-3)*.98);g.add(h);return h});u.tick=dt=>u.hit.forEach((k,i)=>{u.hit[i]=damp(k,0,5,dt);u.tiles[i].position.y=-.03*Math.sin(u.hit[i]*Math.PI)})}}
};
function land(X){const{u,d,p}=X,q=u.pads[d.pad].userData;q.k=1;X.G.fx.emit('puff',a.set(p.pos.x,p.pos.y+.1,p.pos.z),2,{size:.2,out:.9,up:.2,life:.4})}
function dip(b,dt){const q=b.userData;q.t=(q.t||0)+dt;if(q.k){q.k=0;q.t=0}const e=q.t,d=e<.2?.2*Math.sin(e/.2*Math.PI):.05*Math.exp(-(e-.2)*7)*Math.sin((e-.2)*34)*-1;q.net.scale.y=.03+Math.max(-.05,d)}
