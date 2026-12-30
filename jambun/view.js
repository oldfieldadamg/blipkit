// How the world is framed: following a cat without being glued to her, looking around freely, the whole island at once,
// and a calm tour past pretty spots while nobody is touching the screen. main.js turns this into the camera's place.
import {V3,clamp,damp,smooth,angDiff,rand,pick} from './util.js';
import {place,height,R as LAND} from './world.js';
// NEAR is as close as the view stays, PEEK how far two fingers can pull it in for a moment: when they let go it eases back out.
// Whatever the fingers, the cats and the furniture do, a face never fills more than FACE of the narrow side of the screen (see clear)
const NEAR=.74,PEEK=.67,FACE=.6,CLOSE=1.7,c0=new V3(),c1=new V3();
// follows a number with a soft start as well as a soft stop, so the camera never lurches. Under a finger (k over 10) it is direct
export class Glide{constructor(){this.v=0}to(x,t,k,dt){if(k>10){const y=damp(x,t,k,dt);this.v=(y-x)/dt;return y}const w=2*k,q=w*dt,e=1/(1+q+.48*q*q+.235*q*q*q),c=x-t,m=(this.v+w*c)*dt;this.v=(this.v-w*m)*e;return t+(c+m)*e}}
export class View{
  // api: star(), here(), spots(), can(), tour() and calm
  constructor(G,cam,api){Object.assign(this,{G,cam,api,free:false,wait:false,tour:null,max:CLOSE,base:8,dist:9,full:40,yaw:0,pt:.3,upp:.01,half:2,quiet:0,rest:0,kf:1,k:3,hurry:0,dz:0,still:0,over:0,drag:false,spin:0,twist:0,mid:null,px:0,pz:0,cap:1e9,gx:new Glide(),gz:new Glide()});this.at=new V3();this.v=new V3();this.mate=new V3()}
  get R(){const q=place.room;return q?q.r*(q.isle?1.06:1.09):LAND*1.174}
  get wide(){return this.free&&this.cam.zoom>this.max*.74}
  // so far out that cats are too small to stroke
  get far(){return this.free&&this.dist>15}
  // measure the screen: how far away the whole place fits between the bars
  fit(base,dist,yaw,pt,fov,vw,vh,bars){const t=Math.tan(fov*Math.PI/360),h=t*vw/vh,p=.86,R=this.R;this.base=base;this.dist=dist;this.yaw=yaw;this.pt=pt;this.upp=2*dist*t/vh;this.half=dist*h;
    this.full=clamp(1.05*Math.max(R*Math.sqrt(1/(h*h)+Math.cos(p)**2),R*(Math.sin(p)/(t*clamp(bars,.68,1))+Math.cos(p))),14,80);/* the island may touch the edges of the screen: nearer is nicer than all of the sky around it */this.full*=place.room?.78:.72;this.max=this.api.can()?Math.max(CLOSE,this.full/base):CLOSE;if(this.cam.zoom>this.max)this.cam.zoom=this.max}
  // the further out, the more we look down on it
  get rise(){return smooth(9.6,this.full,this.dist)*.55}
  // where the middle of the picture may go: anywhere on the island close up, only its centre from far away
  get lim(){return this.R*(place.room&&!place.room.isle?.6:.86)*(1-smooth(.5,.95,this.cam.zoom/this.max))}
  // (a kitten is looked at from nearer than her mum, so the same zoom means something else once the view is free)
  loose(){if(this.free||!this.api.can())return;const k=this.kf=this.api.star().pet.baby?.68:1;this.cam.zoom*=k;this.base/=k;this.max*=k;this.free=true;this.wait=false;this.v.set(0,0,0);this.at.set(this.G.focus.x,0,this.G.focus.z)}
  // back to the cat
  lock(z){this.tour=null;const c=this.cam;if(this.free)c.zoom/=this.api.star().pet.baby?.68:1;this.free=this.wait=false;if(c.zoom>CLOSE||z)c.zoom=z||1;c.zoom=Math.max(NEAR,c.zoom);this.k=3;this.cut()}
  // people who asked their device for less motion get a cut instead of a flight
  cut(){if(this.api.calm)this.jump=true}
  whole(){if(!this.api.can())return;this.tour=null;this.G.glance=null;this.loose();this.v.set(0,0,0);this.at.set(0,0,0);this.cam.zoom=this.max;this.cut()}
  // go down to a spot on the ground
  dive(x,z){this.loose();this.v.set(0,0,0);this.at.set(x,0,z);const l=this.R*.86,d=Math.hypot(x,z);if(d>l)this.at.multiplyScalar(l/d);this.cam.zoom=1.35;this.wait=true;this.cut()}
  reset(){this.tour=null;this.free=this.wait=this.drag=false;this.v.set(0,0,0);this.mate.set(0,0,0);this.quiet=0;this.dz=this.px=this.pz=this.gx.v=this.gz.v=0}
  // the spot on the ground under a point of the screen, if there is one nearby
  ground(x,y,o){const c=this.G.camera;o.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(c).sub(c.position).normalize();if(o.y>-.06)return null;return o.multiplyScalar((.1-c.position.y)/o.y).add(c.position)}
  // the ground sticks to the finger
  slide(dx,dy,dt=.016,px,py){const u=this.upp,s=Math.sin(this.yaw),c=Math.cos(this.yaw),f=dy*u/Math.max(.35,Math.sin(this.pt));let x=-c*dx*u-s*f,z=s*dx*u-c*f;
    if(px!=null){const a=this.ground(px-dx,py-dy,c0),b=a&&this.ground(px,py,c1);if(b){const X=a.x-b.x,Z=a.z-b.z,k=Math.min(1,2.4*Math.hypot(x,z)/(Math.hypot(X,Z)||1));x=X*k;z=Z*k}}const l=this.lim,d=Math.hypot(this.at.x,this.at.z);
    if(d>l&&x*this.at.x+z*this.at.z>0){const k=.5*clamp(1-(d-l)/2.2);x*=k;z*=k}this.at.x+=x;this.at.z+=z;const q=1/Math.max(.008,dt);this.v.x=this.v.x*.6+x*q*.4;this.v.z=this.v.z*.6+z*q*.4}
  zoomBy(f,x,y){const h=this.G.glance;if(h?.hold){h.uz=clamp(h.uz*f,.8,1.7);this.hurry=.35;return}const c=this.cam,z0=c.zoom;/* going in gets heavier the nearer she is, going out never does */if(f<1&&!this.free)f=z0<NEAR+.06?1-(1-f)*.3:f**.8;/* one pinch goes no further than the garden around her, the next one goes on to the whole island */c.zoom=clamp(z0*f,this.free?NEAR:PEEK,Math.max(z0,Math.min(this.max,this.cap)));this.hurry=.35;const r=c.zoom/z0;if(!this.free&&c.zoom>2&&f>1)this.loose();if(!this.free)return;this.wait=false;
    if(x!=null&&r!==1){const vx=this.v.x,vz=this.v.z;this.slide(-x*(1-r),-y*(1-r));this.v.x=vx;this.v.z=vz}
    if(f<1&&c.zoom<1.25&&!this.tour){const p=this.api.star().pet.pos;if(Math.hypot(p.x-this.at.x,p.z-this.at.z)<2.4)this.lock()}}
  // two fingers: pinch, push along and twist, all at once
  two(a,b,vw,vh,dt){const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)},o=this.mid;this.mid=m;if(!o){this.twist=0;this.from=m;this.cap=this.free||this.cam.zoom>1.3?1e9:CLOSE;return}
    this.zoomBy(o.d/Math.max(20,m.d),m.x-vw/2,m.y-vh/2);const dx=m.x-o.x,dy=m.y-o.y,da=angDiff(o.a,m.a);if(this.G.glance?.hold)return;/* fingers report one after the other, so the middle wobbles during any pinch: only a real push counts */if(!this.free&&Math.hypot(m.x-this.from.x,m.y-this.from.y)>38)this.loose();if(this.free)this.slide(dx,dy,dt,m.x,m.y);
    this.twist+=da;if(Math.abs(this.twist)>.26||this.spun){this.spun=true;this.cam.yaw+=da}}
  lift2(){this.mid=null;this.cap=1e9;this.spun=false}
  // is she in the picture?
  sees(p,m=.92){c0.set(p.x,p.y+.5,p.z).project(this.G.camera);return c0.z<1&&Math.abs(c0.x)<m&&c0.y<(this.G.top??.8)&&c0.y>-.6}
  // any touch: the tour stops on the spot and the touch does what it would always do
  poke(){this.quiet=0;if(!this.tour)return;const was=this.tour.was;this.tour=null;this.v.set(0,0,0);this.rest=Math.max(this.rest,30);/* whoever was with her before the tour gets her back at once */if(!was.free){this.lock();return}this.cam.zoom=this.dist/this.base;this.at.set(this.G.focus.x,0,this.G.focus.z);const p=this.api.star().pet.pos;if(Math.hypot(p.x-this.at.x,p.z-this.at.z)<Math.min(1.6,this.half*.6)&&this.cam.zoom<=CLOSE)this.lock()}
  // where to look while following: she may move about in the middle of the picture before the view comes along, and kittens beside her are drawn in
  follow(dt,p,k,busy){const f=this.G.focus,hw=Math.min(this.half,4),run=p.speed>.25;this.still=run?0:this.still+dt;const rest=this.still>.7,near=smooth(.42,.85,this.cam.zoom);this.dz=damp(this.dz,rest?0:Math.min(.85,.24*hw)*near,rest?.9:6,dt);
    let mx=0,mz=0,n=0;for(const o of this.api.here()){const q=o.pet;if(q===p||q.hidden)continue;const x=q.pos.x-p.pos.x,z=q.pos.z-p.pos.z,d=Math.hypot(x,z);if(d<3.4){const w=1-d/3.4;mx+=x*w;mz+=z*w;n+=w}}
    if(n&&!busy){const l=Math.hypot(mx,mz)/n||1,m=Math.min(l*.3,.2*hw)/l/n;mx*=m;mz*=m}else mx=mz=0;this.mate.x=damp(this.mate.x,mx,.8,dt);this.mate.z=damp(this.mate.z,mz,.8,dt);
    const a=run?Math.min(.3*hw,p.speed*.2):0;let ox=p.pos.x*(k-1)+this.mate.x+Math.sin(p.yaw)*a,oz=p.pos.z*(k-1)+this.mate.z+Math.cos(p.yaw)*a;/* never so far to the side that she leaves a narrow screen */const O=Math.hypot(ox,oz),lim=.42*hw*near;if(O>lim){ox*=lim/O;oz*=lim/O}const tx=p.pos.x+ox,tz=p.pos.z+oz,dx=tx-f.x,dz=tz-f.z,L=Math.hypot(dx,dz),e=L>this.dz?1-this.dz/L:0;return{x:f.x+dx*e,z:f.z+dz*e}}
  // a squeeze is a hug, but it also takes the view back when it is close, and when the fingers come right together
  hug(z0,r){const c=this.cam;if(this.free)return;c.zoom=r>1?clamp(Math.max(Math.min(1,z0*r),z0)*Math.max(1,r*.5),PEEK,CLOSE):Math.min(z0,Math.max(.75,z0*r));this.hurry=.35}
  update(dt,hands){const ok=this.api.tour();this.quiet=hands?0:this.quiet+dt;{const c=this.cam;if(!hands&&!this.free&&!this.tour){if(c.zoom<NEAR)c.zoom=damp(c.zoom,NEAR+.01,3,dt);else if(c.zoom<.9&&this.quiet>9)c.zoom=damp(c.zoom,.92,.5,dt)}}this.rest-=dt;this.hurry-=dt;if(!this.api.can()){if(this.free||this.tour)this.lock();return}
    const p=this.api.star().pet.pos;if(this.tour){if(ok)this.play(dt);else this.lock()}
    else if(this.free){if(!this.drag&&!hands){this.at.x+=this.v.x*dt;this.at.z+=this.v.z*dt;this.v.multiplyScalar(Math.exp(-dt*5));const l=this.lim,d=Math.hypot(this.at.x,this.at.z);if(d>l){const e=l+(d-l)*Math.exp(-dt*7);this.at.multiplyScalar(e/d)}}
      if(this.wait&&!hands&&!this.wide&&Math.hypot(p.x-this.at.x,p.z-this.at.z)<2.3)this.lock();else if(!this.wide&&this.quiet>25&&!this.sees(p)&&!this.api.nice?.(this.at))this.lock()}
    if(!this.tour&&ok&&!this.api.calm&&this.quiet>26&&this.rest<0&&(!this.free||this.wide))this.begin()}
  // ---------- the tour: a kitten at play, a pretty spot or two, the whole island, and home again
  begin(){const c=this.cam,me=this.api.star(),was={free:this.free,x:this.at.x,z:this.at.z,zoom:c.zoom*(this.free||!me.pet.baby?1:.68),yaw:c.yaw},L=[],others=this.api.here().filter(o=>o!==me&&!o.pet.hidden),lively=others.filter(o=>!/idle|sleep/.test(o.s)),S=this.api.spots().sort(()=>Math.random()-.5);
    const spot=q=>L.push({x:q.x,z:q.z,y:q.y||.6,size:q.tall,far:clamp(6.4+(q.tall||1)*1.7,7.5,14)/Math.min(1,this.half/this.dist/.26)**.6,look:1,turn:pick([-.03,.03]),len:9});
    if(S[0])spot(S[0]);const o=pick(lively.length?lively:others);if(o)L.push({who:o,y:.4,far:o.pet.baby?6.6:8.6,look:1,turn:.03,len:8.5});L.push({x:0,z:0,y:.2,all:1,zoom:this.max,yaw:c.yaw+.5,turn:.06,len:11});if(S[1]&&Math.random()<.6)spot(S[1]);
    L.push({back:was,who:was.free?null:me,x:was.x,z:was.z,y:.6,zoom:was.zoom,yaw:was.yaw,turn:0,len:6});this.loose();this.tour={L,i:0,t:0,was}}
  play(dt){const T=this.tour,S=T.L[T.i],c=this.cam;T.t+=dt;if(T.t>S.len||S.who?.away||S.who?.pet.hidden){if(++T.i>=T.L.length){if(!S.back.free)this.lock();this.tour=null;this.rest=rand(35,55);this.quiet=0}else T.t=0;return}
    const q=S.who?S.who.pet.pos:S;if(S.look){S.look=0;S.zoom=S.far/this.base;S.yaw=this.api.side(q,S.far*.92,S.who,c.yaw,S.size)}if(S.all)S.zoom=this.max;const r=1-Math.exp(-dt*1.25*smooth(0,2.2,T.t));S.yaw+=S.turn*dt;const n=S.who?1-Math.exp(-dt*(1.25*smooth(0,2.2,T.t)+5*smooth(1.8,4,T.t))):r;this.at.x+=(q.x-this.at.x)*n;this.at.z+=(q.z-this.at.z)*n;c.zoom*=(Math.min(S.zoom,this.max)/c.zoom)**r;c.yaw+=angDiff(c.yaw,S.yaw)*r}
  // ---------- the camera never ends up inside anybody or anything
  clear(P,B,dt,cap){const wide=cap?.62*(innerHeight/Math.min(innerWidth,innerHeight))/Math.tan(this.G.camera.fov*Math.PI/360)/FACE:0;let ex=0,ez=0;for(const b of B){const g=b.gy??height(b.x,b.z),top=(b.gy!=null?b.tall:b.tall+g)+.3,lo=b.low?b.low+g-.4:-99;if(P.y>top||P.y<lo)continue;const x=P.x+ex-b.x,z=P.z+ez-b.z,d=Math.hypot(x,z)||.01,R=b.r+.6;if(d<R){const w=clamp((top-P.y)/.9)*(b.low?clamp((P.y-lo)/.5):1),e=(R-d)*w/d;ex+=x*e;ez+=z*e}}
    this.px=this.gx.to(this.px,ex,7,dt);this.pz=this.gz.to(this.pz,ez,7,dt);P.x+=this.px;P.z+=this.pz;
    for(let i=0;i<3;i++)for(const o of this.api.here()){const p=o.pet,bl=p._bl;if(p.hidden||!bl||p.pop.x<.3)continue;const Z=p.z,hat=p.wear.hat.children.length>0;for(let j=0;j<(hat?3:2);j++){const b=bl[j===2?0:j],r=Math.max((j===2?.42*Z:b.r)+.4,j===0?wide*Z*(o===this.api.star()?1:.85):0),y=b.p.y+(j===2?.8*Z:0),x=P.x-b.p.x,v=P.y-y,z=P.z-b.p.z,d=Math.hypot(x,v,z);if(d<r){if(d<.05){P.y+=r;continue}const e=(r-d)/d;P.x+=x*e;P.y+=v*e;P.z+=z*e}}}
    return P}
  // somebody big in front of the one we are looking at? then look over her
  peek(dt,P,star){let hit=0;const f=this.G.focus,dx=P.x-f.x,dy=P.y-f.y,dz=P.z-f.z,L=Math.hypot(dx,dy,dz)||1;if(!this.free||this.tour)for(const o of this.api.here()){const b=o.pet._bl;if(o===star||o.pet.hidden||!b)continue;const q=b[0],x=q.p.x-f.x,y=q.p.y-f.y,z=q.p.z-f.z,k=(x*dx+y*dy+z*dz)/L;if(k<L*.35||k>L+q.r)continue;const s=Math.hypot(x-dx/L*k,y-dy/L*k,z-dz/L*k);if(s<q.r+.15)hit=1}return this.over=damp(this.over,hit?.46:0,hit?2.6:.8,dt)}
}
