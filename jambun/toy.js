// The garden as a little toy on a table. Nobody has to steer a camera: there are three pictures, and one tap or pinch goes from one to the next.
// 'isle' the whole place, 'box' the usual one, always from one of four corners, and 'face' cheek to cheek with one cat.
import * as THREE from 'three';
import {V3,TAU,clamp,lerp,damp,angDiff} from './util.js';
import {place,height,inside,keepIn} from './world.js';
import {Glide} from './view.js';
const RAD=Math.PI/180,T19=Math.tan(19*RAD),Q=Math.PI/2,TILT=.646,LONG=18,WIDE=38,a=new V3(),b=new V3(),dir=new V3(),up=new V3();
// really there: not a touch zone nobody can see, and nothing it is part of is switched off
const shown=o=>{if(o.material?.visible===false)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
export class Toy{
  // distances (dist) are what a 38 degree lens would need for the same size of picture, as in the rest of the game; the real one is D
  constructor(G,view,cam,api){Object.assign(this,{G,view,cam,api,pic:'box',now:'box',corner:Q/2,yaw:Q/2,tilt:.3,lk:0,dist:9,face0:0,give:0,t:9,snap:false,live:false,two0:null,then:null,seen:new Map(),ci:0,ct:0,stuck:0,from:new V3()});this.g=Array.from({length:7},()=>new Glide());this.ray=new THREE.Raycaster();this.ray.far=11;view.toy=this}
  get K(){return Math.exp(this.lk)}
  get D(){return this.dist*this.K}
  get lens(){return Math.atan(T19/this.K)*2/RAD}
  get room(){return !!place.room&&!place.room.isle}
  get tall(){return innerWidth<innerHeight}
  // ---------- going from picture to picture
  go(p){const v=this.view,o=this.api.star();if(p==='isle'&&!this.api.out())return;this.G.glance=null;v.tour=null;v.wait=false;v.v.set(0,0,0);v.quiet=0;v.free=p==='isle';if(v.free)v.at.set(0,0,0);this.pic=p;this.t=0;this.stuck=0;
    if(p==='face'){o.awake=45;this.from.copy(o.pet.pos);if(!o.busy()&&!/^(idle|antic|petted|belly|squished|sleep|gaze|use|ride|hop|house|born)$/.test(o.s))o.calm();this.lean()}if(this.api.calm)this.cut=true}
  nearer(){if(this.G.glance?.hold||this.pic==='isle')this.go('box');else if(this.pic==='box')this.go('face')}
  further(){if(this.G.glance?.hold||this.pic==='face')this.go('box');else if(this.pic==='box')this.go('isle')}
  // somewhere else, or the first time: start from the corner with the best view of her
  arrive(){this.pic='box';this.then=null;this.seen.clear();this.corner=this.best(this.api.star().pet.pos,[1,-1,3,-3].map(i=>i*Q/2));this.snap=true}
  // from which side can we look her in the eye? The nearest one with nothing in between
  lean(){const o=this.api.star();this.face0=this.api.side(o.pet.pos,this.size().face,o,this.near(this.corner),.3);this.turned=0}
  near(y){return Math.round((y-Q/2)/Q)*Q+Q/2}
  turn(d){this.corner=this.near(this.corner)+d*Q;this.view.quiet=0}
  // view.lock: back to the cat, from wherever we were
  lock(){const v=this.view;v.free=v.wait=false;v.tour=null;if(this.pic==='isle')this.pic='box';if(this.pic==='face'){this.from.copy(this.api.star().pet.pos);this.lean();this.t=0}}
  // how far away each picture is, on this screen
  size(){const w=innerWidth,h=innerHeight,m=Math.min(w,h),baby=this.api.star().pet.baby,base=w<h?8.6:6.9,box=lerp(6.2,8.4,clamp((m-390)/430))*h/m/(2*T19);let room=0;
    if(this.room){const r=place.room.r;const all=Math.max((2*r+.5)*1.05*h/w,(1.28*r+2.1)/(this.G.bars||.6))/(2*T19),cap=h/50/(2*T19);/* on a phone held sideways the whole room would be tiny: then nearer, and along with her */this.tight=w>h&&all>cap*1.1;room=this.tight?cap:all}return{base,box:box*(baby?.86:1),room,face:Math.max(base*.72,1.42/(this.G.bars||.6)/(2*T19))*(baby?.68:1)}}
  // ---------- every moment: where to be, and gliding there
  aim(dt,gl,deck,was){const v=this.view,s=this.size(),o=this.api.star(),p=o.pet;this.t+=dt;if(!this.live){this.live=true;if(!this.snap){this.dist=was;this.lk=0;this.yaw=v.yaw;this.tilt=v.pt;for(const g of this.g)g.v=0}}
    if(this.pic==='face'&&(gl?.u||this.t>1&&Math.hypot(p.pos.x-this.from.x,p.pos.z-this.from.z)>(p.baby?1.5:2.2)&&!gl))this.pic='box';
    if(deck){if(this.pic==='isle')v.free=false;this.pic='box'}else if(this.deck)v.lock();this.deck=deck;
    const P=this.now=deck?'box':gl?.who?'look':gl?.hold?'nest':gl?'spot':this.pic,ph=P==='face'||P==='look',grow=this.G.world.nest.grow||0;
    const want=(P==='isle'?v.full:P==='face'?s.face:P==='look'?s.base*Math.max(.55,gl.zoom)*(p.baby?.68:1):P==='nest'?s.box/(p.baby?.86:1)*.74*(1-.14*grow):this.room?s.room:P==='spot'?s.box*.84:s.box)*Math.exp(-this.give);
    if(!this.pinching)this.give=damp(this.give,0,8,dt);
    const lk=ph||P==='isle'?0:Math.log(T19/Math.tan(LONG*RAD/2)),tilt=ph?.3:TILT;let yaw=P==='face'?this.face0:P==='look'?gl.yaw??this.yaw:this.corner;yaw=this.yaw+angDiff(this.yaw,yaw);
    if(this.snap||this.cut){this.dist=want;this.lk=lk;this.yaw=yaw;this.tilt=tilt;for(const g of this.g)g.v=0}
    else{const k=3;this.dist=Math.exp(this.g[0].to(Math.log(this.dist),Math.log(want),this.pinching?11:k,dt));this.lk=this.g[1].to(this.lk,lk,k,dt);this.yaw=this.g[2].to(this.yaw,yaw,this.spin?20:P==='face'&&this.turned?9:k,dt);this.tilt=this.g[3].to(this.tilt,tilt,k,dt)}
    this.cam.yaw=this.yaw;this.cam.pitch=this.tilt;this.cam.zoom=this.dist/s.base;this.base=s.base;
    if(this.then&&(this.then.t-=dt)>0){if(!o.busy()&&!/ride|hop|house|use/.test(o.s))this.send(this.then)}else this.then=null;
    // she turns round to you when you lean in
    if(P==='face'&&this.t<1.6&&/^(idle|antic|petted|gaze)$/.test(o.s)&&!o.busy())o.turn(p.pos.x+Math.sin(this.face0),p.pos.z+Math.cos(this.face0),dt,5);return this}
  focus(dt,f,gl,sp){const v=this.view,P=this.now,g=this.g,s=this.api.star();let x,y,z,k=3;
    if(P==='look'||P==='nest'||P==='spot'){x=gl.x;z=gl.z;y=P==='nest'?.55:P==='look'?gl.y??.55:Math.min(gl.y??.55,height(x,z)+1.7)}
    else if(P==='isle')x=z=0,y=.2;
    else if(P==='face'){x=sp.pos.x;z=sp.pos.z;y=sp.pos.y+(sp.baby?.36:.9)+(sp.y+sp.P.y*sp.z)*.5;k=3+clamp(sp.speed-.9,0,4)}
    else if(this.room&&this.tight){const u=this.deck&&this.api.sel()||sp.pos,c=Math.cos(this.corner),q=Math.sin(this.corner),r=place.room.r*.55,t=this.at1=this.api.held()&&this.at1!=null?this.at1:clamp(u.x*q+u.z*c+(this.deck?.6+(this.sl||0):this.sl=0),-r,r*(this.deck?1.6:1));x=q*t;z=c*t;y=.55}
    else if(this.room){x=z=0;y=(2.1*Math.cos(TILT)-.45)/2/Math.cos(TILT)}
    else{if(this.deck){if(!v.free)v.loose();const u=this.api.sel();if(u){const X=u.x-v.at.x,Z=u.z-v.at.z,d=Math.hypot(X,Z),l=Math.min(v.half*.62,3);if(d>l){const e=(1-l/d)*(1-Math.exp(-dt*2.2));v.at.x+=X*e;v.at.z+=Z*e}}}
      if(v.free){v.k=damp(v.k,v.drag?26:v.v.lengthSq()>.05?12:3.2,v.drag?60:4,dt);x=v.at.x;z=v.at.z;y=height(x,z)+.4;k=v.k}else{const q=v.follow(dt,sp,.94,s.busy());x=q.x;z=q.z;y=.45+sp.pos.y;k=2.4+clamp(sp.speed-.9,0,4)}}
    if(this.snap||this.cut){if(!v.free&&P==='box'&&!this.room){x=sp.pos.x*.94;z=sp.pos.z*.94}f.set(x,y,z)}else{f.x=g[4].to(f.x,x,k,dt);f.z=g[5].to(f.z,z,k,dt);f.y=g[6].to(f.y,y,3,dt)}const c=this.cut;this.snap=this.cut=false;return c}
  // something came between us and her face: try another side
  hidden1(dt,k){if(this.now!=='face'||this.t<1||k>.6){this.stuck=0;return}if((this.stuck+=dt)>.5){this.stuck=-2;this.lean()}}
  // ---------- fingers
  // one finger: the garden sticks to it. A whole island or a room is a turntable instead, and comes to rest at a corner
  drag(p,dx,dy,t){const v=this.view,h=this.G.glance;if(!p.going){if(Math.hypot(p.x-p.sx,p.y-p.sy)<10)return;p.going=true}if(!h?.hold)this.G.glance=null;v.quiet=0;
    if(this.pic==='face'&&!h&&!this.deck){this.face0-=dx*.0062;this.turned=1}
    else if(this.deck&&this.room){/* a finger that just missed the sofa must not spin the room: the button does that */if(this.tight)this.sl=clamp((this.sl||0)-dy*2*this.dist*T19/innerHeight/Math.sin(TILT),-6,6)}
    else if(this.pic==='isle'||h?.hold||this.room){p.c0??=this.near(this.corner);this.corner-=dx*.0055;this.spin=true}
    else{v.loose();v.drag=true;v.wait=false;v.slide(dx,dy,Math.max(.004,(t-p.dt)/1000),p.x,p.y)}p.dt=t}
  lift(p){if(p?.c0!=null){const d=this.corner-p.c0;this.corner=p.c0+(Math.abs(d)<.3?0:Math.sign(d)*Math.max(1,Math.round(Math.abs(d)/Q)))*Q;if(this.G.glance?.hold)this.G.glance.yaw=this.corner}this.spin=false;this.two0=null;this.pinching=false}
  // two fingers: one step nearer, one step further, or a quarter turn. Only one of them each time
  two(p,q){const d=Math.max(20,Math.hypot(p.x-q.x,p.y-q.y)),an=Math.atan2(q.y-p.y,q.x-p.x),o=this.two0,mx=(p.x+q.x)/2,my=(p.y+q.y)/2;if(!o){this.two0={d,an};return}if(o.done)return;this.pinching=true;this.view.quiet=0;const r=Math.log(d/o.d),w=angDiff(o.an,an);this.give=clamp(r,-.3,.3)*.5;
    if(Math.abs(w)>.5&&Math.abs(r)<.4){this.turn(Math.sign(w));this.done()}else if(Math.abs(r)>.25){this.step(r>0?1:-1,mx,my);this.done()}}
  done(){this.two0.done=true;this.pinching=false}
  step(d,x,y){const G=this.G,v=this.view;if(d<0){if(this.pic==='box'&&!G.glance?.hold&&!this.api.out()){this.api.bump();return}this.further();return}
    if(this.pic==='isle'&&x!=null){const q=this.floor(x,y);if(q){v.dive(q.x,q.z);return}}
    if(this.pic==='box'&&!G.glance?.hold){const o=x!=null&&this.cat(x,y,130);if(o&&o!==this.api.star())this.api.star(o);this.go('face');return}if(this.pic==='isle')this.go('box')}
  wheel(dy,x,y){const t=performance.now();if(t-(this.wt||0)>260)this.wa=0;this.wt=t;if(t<(this.wn||0))return;this.wa+=dy;if(Math.abs(this.wa)>50){const s=this.wa<0?1:-1;this.wa=0;this.wn=t+650;this.step(s,x,y)}}
  // the cat nearest to a spot on the screen, no further than m pixels away. A hidden one is where her badge is
  cat(x,y,m){let best=null;for(const o of this.api.here()){if(o.pet.hidden)continue;const L=[o.pet.headPos(a).clone(),b.copy(o.pet.pos).setY(o.pet.pos.y+.3*o.pet.z)];if(this.covered(o)&&o._bx!=null){const d=Math.hypot(o._bx-x,o._by-y);if(d<Math.min(m,30)){m=d;best=o}continue}for(const p of L){p.project(this.G.camera);const d=Math.hypot((p.x*.5+.5)*innerWidth-x,(.5-p.y*.5)*innerHeight-y);if(d<m){m=d;best=o}}}return best}
  // the spot on the ground under a finger, hills and all
  floor(x,y,o=new V3()){const r=this.api.aim(x,y);let h=0;for(let i=0;i<5;i++){if(r.direction.y>-.05)return null;o.copy(r.direction).multiplyScalar((h-r.origin.y)/r.direction.y).add(r.origin);h=inside(o.x,o.z)?height(o.x,o.z):0}return o.distanceTo(r.origin)<this.D+30?o:null}
  // off she trots
  walk(x,y){const q=this.floor(x,y),o=this.api.star();if(!q||!inside(q.x,q.z,-1.2))return false;keepIn(q,1.2);if(this.pic==='face')this.go('box');const f=this.api.free(q.x,q.z,o.pet.baby?.3:.6,o.pet);this.G.fx.emit('spark2',{x:q.x,y:height(q.x,q.z)+.2,z:q.z},6,{out:1.2,size:.26});this.api.sound();if(this.view.free)this.view.wait=true;
    if(o.busy()||/ride|hop|house|use/.test(o.s)){o.hurry();this.then={x:f.x,z:f.z,t:5}}else this.send(f);return true}
  send(f){const o=this.api.star();this.then=null;o.awake=45;o.go('come',{x:f.x,z:f.z})}
  // ---------- who is behind something?
  things(){const W=this.G.world,L=place.room?[]:[...W.homes.filter(h=>h.on).map(h=>h.g),W.tree,W.kiosk];for(const u of this.api.deco().list)if((u.def.tall||0)>.8&&u.o.visible)L.push(u.o);return L}
  // is a point covered, seen from a corner?
  behind(p,yaw,L){dir.set(Math.sin(yaw)*Math.cos(TILT),Math.sin(TILT),Math.cos(yaw)*Math.cos(TILT));this.ray.set(p,dir);this.ray.near=.25;return this.ray.intersectObjects(L,true).some(h=>shown(h.object))}
  best(p,C){const L=this.things();let y=C[0],m=9;C.forEach((c,i)=>{let n=i*.4;for(const h of[.35,.9,1.4])if(this.behind(a.set(p.x,(p.y||0)+h,p.z),c,L))n+=1;if(n<m){m=n;y=c}});return y}
  // one look at one spot of one cat at a time, all the way round
  look(dt){if((this.ct-=dt)>0)return;this.ct=.045;const H=this.api.here(),n=H.length*3;if(!n)return;this.ci=(this.ci+1)%n;const o=H[this.ci/3|0],i=this.ci%3,p=o.pet;if(!o||p.hidden)return;p.headPos(a);const w=.34*p.z*(i-1);a.x+=Math.cos(this.yaw)*w;a.z-=Math.sin(this.yaw)*w;if(i===1)a.y-=.25*p.z;
    const s=this.seen.get(o)||0,bit=1<<i;this.seen.set(o,this.behind(a,this.near(this.corner),this.things())?s|bit:s&~bit)}
  covered(o){const s=this.seen.get(o)||0;return this.pic==='box'&&this.now!=='nest'&&(s&1)+(s>>1&1)+(s>>2&1)>1}
}
