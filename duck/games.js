// ten things to play with the pet, five of them in more.js. Nobody can lose, every one of them ends by itself, and there is nothing to read
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,se,surface,mesh} from '../util.js';
import {rbox,PIX} from './lab.js';import {MORE,SIGN2} from './more.js';
const C=h=>new THREE.Color(h),sm=o=>new THREE.MeshStandardMaterial({roughness:.4,envMapIntensity:.8,...o}),rand=(a,b)=>a+Math.random()*(b-a),pick=l=>l[Math.floor(Math.random()*l.length)];
// how far in front of the pet the sparks fly
const Z=1.2;
export const PLAY=['spark','mix','song','hide','hop','wire','glow','dance','ride','brew'];
const COL=['#ffe14a','#ff7ab8','#6df4ff','#7dff8a','#c79bff'];
// the colours of the keys, like the buttons on the desk
export const KEYS=['#ff4f6d','#ffd23f','#3fe07a','#3fb8ff','#c46bff'];
// old children's songs that need no more than five notes. A number is a longer note
const SONGS=['E D C D E E E2 D D D2 E G G2','C C C D E2 D2 C E D D C3','E E F G G F E D C C D E E D D3','E2 D2 C3 E2 D2 C3 C C C C D D D D E2 D2 C3','C E F G3 C E F G3 C E F G2 E2 C2 E2 D3'].map(s=>s.split(' ').map(n=>['CDEFG'.indexOf(n[0]),+n[1]||1]));
// a little spark that is alive: round, glowing, with two feelers like lightning
function ling(c){const g=new THREE.Group(),m=sm({color:c,emissive:c,emissiveIntensity:.6,roughness:.3}),ink=sm({color:'#2a1f57',roughness:.3}),z=(s)=>{const P=[[.05,.13],[.12,.2],[.07,.24],[.15,.36]].map(([x,y])=>new V3(x*s,y,0)),k=new THREE.CurvePath();for(let i=1;i<P.length;i++)k.add(new THREE.LineCurve3(P[i-1],P[i]));return mesh(new THREE.TubeGeometry(k,18,.018,8),m,0,0,0,false)};
  g.add(mesh(surface(se(.19,.175,.17,2.15),36,24),m,0,0,0,false),z(1),z(-1));for(const s of[-1,1]){g.add(mesh(surface(se(.034,.05,.02,2),14,10),ink,s*.075,.025,.155,false),mesh(surface(se(.012,.014,.008,2),8,6),new THREE.MeshBasicMaterial({color:'#fff'}),s*.075+.011,.045,.174,false),mesh(surface(se(.028,.017,.01,2),10,8),sm({color:'#ff6f9f'}),s*.125,-.035,.138,false),mesh(surface(se(.035,.035,.035,2),12,10),new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(1.5)}),s*.155,.375,0,false))}
  const q=mesh(new THREE.TorusGeometry(.03,.01,8,16,Math.PI),ink,0,-.03,.168,false);q.rotation.z=Math.PI;g.add(q);return g}
// a hand that shows where to tap, for the first time
function hand(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const p=()=>{x.beginPath();x.roundRect(48,14,22,62,11);x.roundRect(48,56,58,52,20);x.roundRect(66,46,20,40,10);x.roundRect(84,50,20,40,10);x.roundRect(24,62,46,20,10)};x.lineJoin='round';x.strokeStyle='#3b2a84';x.lineWidth=12;p();x.stroke();x.fillStyle='#fff';p();x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// ---------- the pictures on the buttons
export const SIGN={...SIGN2,
 spark(){const g=new THREE.Group();for(const[c,x,y,s]of[['#ffe14a',-.04,-.08,1.25],['#6df4ff',.2,.2,.62],['#ff7ab8',-.23,.23,.55]]){const l=ling(c);l.position.set(x,y,s);l.scale.setScalar(s);l.rotation.y=-.35;g.add(l)}return g},
 song(){const g=new THREE.Group();KEYS.forEach((c,i)=>{const b=mesh(rbox(.115,.52-i*.055,.09,.04),sm({color:c,emissive:c,emissiveIntensity:.25,roughness:.25}),-.26+i*.13,0,0);b.add(mesh(surface(se(.022,.022,.012,2),12,8),sm({color:'#fff'}),0,.17-i*.024,.05,false));g.add(b)});const s=mesh(new THREE.CylinderGeometry(.018,.018,.42,12),sm({color:'#fff6e0'}),.08,-.1,.17);s.rotation.z=-.7;const h=mesh(surface(se(.07,.07,.07,2),20,14),sm({color:'#ff9d3f'}),-.06,.06,.17);g.add(s,h);return g},
 pad(){const g=new THREE.Group(),w=sm({color:'#8d6bff'}),k=sm({color:'#2a2150'});g.add(mesh(rbox(.5,.27,.14,.09),w));for(const s of[-1,1])g.add(mesh(surface(se(.13,.16,.09,2.3),26,18),w,s*.21,-.06,0));g.add(mesh(rbox(.15,.05,.04,.015),k,-.17,.03,.085),mesh(rbox(.05,.15,.04,.015),k,-.17,.03,.085));[[0,.065,'#ffd23f'],[.055,.01,'#ff5a7a'],[-.055,.01,'#3fe07a'],[0,-.045,'#3fb8ff']].forEach(([x,y,c])=>g.add(mesh(surface(se(.03,.03,.02,2),14,10),sm({color:c,emissive:c,emissiveIntensity:.4}),.17+x,.02+y,.085)));return g}};

export class Games{constructor(A,scene,cam,api){Object.assign(this,{A,scene,cam,api});this.k='';this.sn=Math.floor(Math.random()*SONGS.length);this.g=new THREE.Group();scene.add(this.g);
   this.halo=[0,1,2,3].map(i=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:A.gl,color:COL[i],blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));s.visible=false;this.g.add(s);return s});
   this.finger1=new THREE.Sprite(new THREE.SpriteMaterial({map:hand(),transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));this.finger1.renderOrder=9;this.finger1.center.set(.46,.88);this.finger1.visible=false;this.g.add(this.finger1);this.known=new Set()}
  get root(){return this.A.crit.root}
  // half of what can be seen across, and the height of the upper edge, z in front of the middle
  wide(z=0){const c=this.cam;return Math.tan(c.fov*Math.PI/360)*c.aspect*((this.A.dist||9)-z)}
  high(z=0){return this.A.fy+Math.tan(this.cam.fov*Math.PI/360)*((this.A.dist||9)-z)}
  get tall(){return this.cam.aspect<.8}
  // how far a finger is from a thing, 1: right at its edge
  off(p,r,px,py){const c=this.cam,v=p.clone().project(c),q=new V3(r,0,0).applyQuaternion(c.quaternion).add(p).project(c);return Math.hypot((px-v.x)*c.aspect,py-v.y)/Math.abs((q.x-v.x)*c.aspect||1e-3)}
  // the place under the finger, z in front of the middle
  spot(px,py,z){const c=this.cam,d=new V3(px,py,.5).unproject(c).sub(c.position).normalize();return c.position.clone().addScaledVector(d,(z-c.position.z)/d.z)}
  ling(i){return ling(COL[i%5])}
  // always: also for somebody who has done it before
  show(p,always){const f=this.finger1;f.visible=!!p&&(!!always||!this.known.has(this.k));if(f.visible){const b=.08*Math.abs(Math.sin(this.t*3.4));f.position.copy(p);f.position.y-=.12+b;f.position.z+=.5;f.scale.setScalar(.85-b)}}
  start(k){this.k=k;this.t=0;this.quiet=0;this.n=0;this.fin=0;this.over=null;this.A.L.count=null;this[k+'0']?.();this.A.on?.('game',k,'start')}
  point(n=1){this.n+=n;this.A.on?.('game',this.k,'point')}
  // ok: played to the end
  end(ok){if(!this.k||this.over)return;if(this.k==='hop'){this.H.out=1;return}this[this.k+'X']?.();this.over={t:0,ok,p:this.root.position.clone(),y:this.root.rotation.y,s:this.root.scale.x};this.clear()}
  clear(){const al=this.A.al;al.far=null;al.openT=0;this.finger1.visible=false;for(const h of this.halo)h.visible=false;for(const l of this.L||[])this.g.remove(l.g);this.L=null;this.A.L.count=null;this.A.L.flash=-1;this.A.L.sleep=0;this.A.ptT=.1;this.root.rotation.z=0;this.root.visible=true}
  step(dt){this.t+=dt;this.quiet+=dt;const o=this.over,A=this.A;if(o){/* home again */o.t+=dt;const u=smooth(0,.45,o.t),R=this.root;R.position.lerpVectors(o.p,A.home0,u);if(o.p.distanceTo(A.home0)>.3)R.position.y+=Math.sin(u*Math.PI)*.4;R.rotation.y=lerp(o.y,A.yaw0,u);R.scale.setScalar(lerp(o.s,1,u));if(o.t>=.45){const k=this.k;this.k='';this.over=null;A.finish(o.ok);A.on?.('game',k,o.ok?'done':'stop')}return}
    this[this.k](dt,this.t)}
  finger(e,px,py){if(!this.k||this.over)return;if(e==='down')this.quiet=0;this[this.k+'F']?.(e,px,py)}

  // ---------- sparks: tap one and the pet swoops over and gulps it down
  spark0(){const A=this.A,R=this.root;this.goal=8;this.q=[];this.ct=0;A.L.count=[0,8];R.updateMatrixWorld(true);this.lb=A.beak(new V3(),.4).sub(R.position).applyAxisAngle(new V3(0,1,0),-R.rotation.y);this.L=[];COL.forEach((c,i)=>{const g=ling(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:A.gl,color:c,blending:THREE.AdditiveBlending,transparent:true,opacity:.55,depthWrite:false}));s.scale.setScalar(1.05);s.position.z=-.1;g.add(s);this.g.add(g);const l={g,c,i,ph:i*1.7,b:new V3(),p:new V3(),st:'new',t:-i*.18};this.place(l);this.L.push(l)});this.api.ev('bubble',.6)}
  place(l){const w=this.wide(Z),X=Math.min(this.tall?2:3.1,w-.62),lo=1.5,hi=this.tall?Math.min(4.3,this.high(Z)-1.45):Math.min(3.5,this.high(Z)-.95);let best=null,far=-1;for(let i=0;i<30;i++){const p=new V3(rand(-X,X),rand(lo,hi),Z);/* not in front of its face */let d=Math.min(9,p.distanceTo(new V3(-.55,1.75,Z))-.35,p.distanceTo(new V3(.5,1.1,Z))-.2);/* nor next to the way out */const q=p.clone().project(this.cam);if(q.x>.6&&q.y>.4)d-=5;for(const o of this.L||[])if(o!==l&&o.st!=='gone')d=Math.min(d,o.b.distanceTo(p));if(d>far){far=d;best=p}}l.b.copy(best);l.p.copy(best)}
  spark(dt,t){const A=this.A,R=this.root,al=A.al,{ev,burst}=this.api;const free=this.L.filter(l=>l.st==='fly');
    for(const l of this.L){l.t+=dt;if(l.st==='new'){const k=smooth(0,.45,l.t);l.g.scale.setScalar(Math.max(.001,k*(1+.25*Math.sin(k*Math.PI))));if(l.t>.45)l.st='fly'}else if(l.st==='gone'){if(l.t>.6&&!this.fin){l.st='new';l.t=0;this.place(l)}continue}
      const e=l.st==='hot'?.12:1;if(this.fin&&l.st!=='gone'){const a=t*4+l.i*TAU/5;l.b.set(Math.sin(a)*1.35,2.0+.3*Math.sin(t*6+l.i),Math.cos(a)*1.0+.3);l.p.lerp(l.b,1-Math.exp(-dt*7))}else l.p.set(l.b.x+Math.sin(t*.75+l.ph)*.26*e,l.b.y+Math.sin(t*1.25+l.ph*2)*.2*e,l.b.z);
      l.g.position.copy(l.p);l.g.quaternion.copy(this.cam.quaternion);l.g.rotateZ(Math.sin(t*(l.st==='hot'?26:3)+l.ph)*(l.st==='hot'?.22:.14));l.g.rotateY(Math.sin(t*1.1+l.ph)*.4);if(l.st==='fly'||l.st==='hot')l.g.scale.setScalar((l.st==='hot'?1.22:1)*(1+.05*Math.sin(t*5+l.ph)))}
    if(this.fin){this.fin+=dt;R.position.lerp(A.home0,1-Math.exp(-dt*5));R.rotation.y=damp(R.rotation.y,A.yaw0,6,dt);al.openT=.4+.3*Math.sin(t*14);const L=this.L.filter(l=>l.st!=='gone');if(L.length&&this.fin>.9+.3*(5-L.length)){const l=L[0];l.st='gone';l.t=0;l.g.scale.setScalar(.001);burst(l.p,14,[l.c,'#fff'],{v:2.4,up:1});ev('n'+(5-L.length),.7)}if(this.fin>3.1)this.end(true);return}
    // nobody taps: the pet helps itself
    if(this.quiet>7&&!this.q.length&&free.length){this.quiet=3;this.grab(free.sort((a,b)=>a.p.distanceTo(R.position)-b.p.distanceTo(R.position))[0])}
    this.show(free[0]&&!this.q.length&&t>1?free[0].p:null);
    if(this.q.length){const l=this.q[0];if(!this.ct){this.s0=R.position.clone();this.y0=R.rotation.y;this.y1=(l.p.x>R.position.x+.15?1:l.p.x<R.position.x-.15?-1:Math.sign(this.y0)||-1)*.95}this.ct+=dt;const u=smooth(0,.36,this.ct),to=l.p.clone().sub(this.lb.clone().applyAxisAngle(new V3(0,1,0),this.y1));to.y=Math.max(to.y,.02);R.position.lerpVectors(this.s0,to,u);R.rotation.y=lerp(this.y0,this.y1,u);al.openT=1;al.look={x:0,y:.2};
      if(this.ct>=.36){this.ct=0;this.q.shift();l.st='gone';l.t=0;l.g.scale.setScalar(.001);al.openT=0;al.kick('head',0,-1.2,.6);al.kick('body',0,.7,0);al.kick('tail',0,1.4,-.4);al.kick('foot',0,-.8,0);burst(l.p,18,[l.c,'#fff','#ffe14a'],{v:2,up:.6,life:.6});ev('spark',.8);ev('n'+Math.min(4,this.n%5),.8);A.arcT=.35;A.L.pulse(l.c);A.L.icon='bolt';A.L.iconT=1.2;this.point();A.L.count=[this.n,this.goal];
        if(this.n>=this.goal){this.fin=.001;this.q=[];for(const x of this.L)if(x.st==='hot')x.st='fly';A.feel('volt',9);ev('power')}}}
    else{al.openT=0;R.position.lerp(A.home0,1-Math.exp(-dt*2.2));R.rotation.y=damp(R.rotation.y,A.yaw0,2.5,dt);const l=free[0];if(l)al.look={x:clamp((l.p.x-R.position.x)*-.4,-.8,.8),y:clamp((l.p.y-1.9)*.5,-.6,.8)}}}
  grab(l){l.st='hot';this.q.push(l);this.api.ev('key'+(this.q.length%5),.5)}
  sparkF(e,px,py){if(e!=='down'||this.fin||this.q.length>4)return;let b=null,m=1;for(const l of this.L){if(l.st!=='fly'&&l.st!=='new')continue;const d=this.off(l.p,.56,px,py);if(d<m){m=d;b=l}}if(b){this.known.add('spark');this.grab(b)}else{this.api.burst(this.spot(px,py,Z),4,['#6df4ff','#fff'],{v:.8,life:.35,size:.04});this.api.ev('key0',.25)}}

  // ---------- mix-up: the pieces fly apart. Tap one, or drag it, and it finds its place again
  mix0(){this.goal=3;this.A.L.count=[0,3];this.scatter()}
  // from a place in the lab to where the piece would have to move to
  local(n,w){const R=this.root,h=this.A.al.p[n].home;return w.clone().sub(R.position).applyAxisAngle(new V3(0,1,0),-R.rotation.y).sub(h)}
  scatter(){const A=this.A,al=A.al,w=Math.min(this.tall?1.55:2.5,this.wide(.4)-.75),P=[[-w,this.tall?3.75:2.9],[w,this.tall?3.55:2.8],[-w,.85],[w,.95]].sort(()=>Math.random()-.5);this.ang=0;this.loose=new Map(['head','body','tail','foot'].map((n,i)=>[n,{x:P[i][0],y:P[i][1],i,w:new V3()}]));this.land=[];al.far={};this.drag=null;this.rt=0;A.feel('wow',.9);this.api.ev('popout');this.api.burst(this.root.position.clone().add(new V3(0,1.5,0)),34,[...A.cols(),'#fff'],{v:3,up:1,life:.7});A.L.icon='wow';A.L.iconT=1.4}
  mix(dt,t){const A=this.A,al=A.al,{ev,burst}=this.api;this.rt+=dt;const r=this.n;this.ang+=dt*[0,.32,-.5][Math.min(2,r)];let i=0;const c=Math.cos(this.ang),s=Math.sin(this.ang),cy=this.tall?2.2:1.9;
    if(this.rt>.9&&al.mood==='wow')A.feel('look',99);
    for(const[n,o]of this.loose){const x=o.x,y=(o.y-cy)*(this.tall?.78:1);if(this.drag?.n===n)o.w.copy(this.drag.p);else o.w.set((x*c-y*s)+.06*Math.sin(t*1.3+o.i),cy+(x*s+y*c)/(this.tall?.78:1)+.08*Math.sin(t*1.7+o.i*2),.4);o.w.y=Math.max(.7,o.w.y);al.far[n]=this.local(n,o.w);
      const h=this.halo[o.i];h.visible=true;A.crit.parts[n].getWorldPosition(h.position);h.position.z-=.35;h.scale.setScalar((n==='head'||n==='body'?2.5:1.9)*(1+.12*Math.sin(t*4+o.i)));h.material.opacity=.42*smooth(.3,.8,this.rt)}
    const first=[...this.loose.keys()][0];this.show(first&&!this.drag&&this.rt>1.1?A.crit.parts[first].getWorldPosition(new V3()):null);
    for(const l of[...this.land]){l.t+=dt;const p=al.p[l.n];if(p.x.distanceTo(p.home)<.22&&l.t>.12||l.t>.8){this.land.splice(this.land.indexOf(l),1);const w=A.crit.parts[l.n].getWorldPosition(new V3());burst(w,14,[COL[l.i],'#fff'],{v:1.7,up:.8,life:.5});ev('n'+l.o,.9);A.L.pulse(COL[l.i]);for(const m of al.N)if(m!==l.n&&!this.loose.has(m))al.kick(m,0,1.1,0)}}
    if(this.drag&&this.quiet>14)this.mixF('up');if(this.quiet>9&&this.loose.size&&!this.drag){this.quiet=6;this.back([...this.loose.keys()][0])}
    if(!this.loose.size&&!this.land.length){if(!this.fin){this.fin=.001;al.far=null;A.feel('gather',9);this.point();A.L.count=[this.n,this.goal]}this.fin+=dt;if(this.fin>.45&&al.mood==='gather'){A.feel(this.n>=this.goal?'joy':'happy',9);ev(this.n>=this.goal?'happy':'giggle');burst(this.root.position.clone().add(new V3(0,1.9,0)),this.n>=this.goal?40:14,['#ffcf45','#ff7ab8','#6df4ff'],{v:2.4,up:1.5,life:1})}if(this.fin>(this.n>=this.goal?2.4:1.5)){this.fin=0;if(this.n>=this.goal)this.end(true);else this.scatter()}}}
  back(n){const o=this.loose.get(n);if(!o)return;this.halo[o.i].visible=false;this.loose.delete(n);delete this.A.al.far[n];this.land.push({n,i:o.i,o:Math.min(4,3-this.loose.size),t:0})}
  mixF(e,px,py){if(e==='down'){let b=null,m=1;for(const[n]of this.loose){const d=this.off(this.A.crit.parts[n].getWorldPosition(new V3()),n==='head'||n==='body'?1.0:.85,px,py);if(d<m){m=d;b=n}}if(this.drag){const n=this.drag.n;this.drag=null;this.back(n)}if(b&&this.rt>.35&&this.loose.has(b)){this.known.add('mix');this.drag={n:b,p:this.spot(px,py,.6)};this.api.ev('open',.5)}else this.api.ev('key1',.25)}else if(this.drag){if(e==='move')this.drag.p.copy(this.spot(px,py,.6));else{const n=this.drag.n;this.drag=null;this.back(n)}}}

  // ---------- a song: the next key glows. Any other key sounds nice, too
  song0(){this.S=SONGS[this.sn%SONGS.length];this.sn++;this.i=0;this.rep=null;this.mouth=0;this.A.L.count=[0,this.S.length];this.A.feel('idle',999);this.hint(this.S[0][0])}
  hint(i){this.A.on?.('game','song','next',i)}
  note(i,by){const A=this.A,al=A.al;this.api.ev('n'+i,1);this.mouth=.24;const h=.9+.35*i;al.kick('head',0,h*1.5,.2);al.kick(['foot','tail','body','tail','foot'][i],0,h*1.6,0);if(i===4)al.kick('body',0,1.2,0);A.L.flash=i;this.fl=.26;A.L.pulse(KEYS[i]);A.L.icon='note';A.L.iconT=1;this.api.burst(A.beak(new V3(),.75),5,[KEYS[i],'#fff'],{v:1.2,up:1.6,life:.7,size:.07});if(!by)this.quiet=0}
  key(i){if(this.k==='glow'&&!this.over){this.col=i;this.quiet=0;this.api.ev('key'+i,.8);this.A.on?.('game','glow','next',i);return}if(this.k!=='song'||this.over)return;this.note(i);if(this.rep)return;if(i===this.S[this.i][0]){this.i++;this.A.L.count=[this.i,this.S.length];this.hint(this.i<this.S.length?this.S[this.i][0]:-1);if(this.i>=this.S.length)this.rep={t:-.9,j:0}}}
  song(dt,t){const A=this.A,R=this.root,al=A.al;R.rotation.y=damp(R.rotation.y,-.55,4,dt);this.mouth-=dt;al.openT=this.mouth>0?.9:0;if(this.fl>0&&(this.fl-=dt)<=0)A.L.flash=-1;al.look={x:.25*Math.sin(t*.9),y:.1};const r=this.rep;
    if(r){/* all of it once more, as a concert */r.t+=dt;if(r.t>0&&r.j<this.S.length){if(!r.on){r.on=1;A.feel('happy',99)}const[n,b]=this.S[r.j++];this.note(n,1);A.on?.('game','song','play',n);r.t=-.27*b}else if(r.t>.5&&r.j>=this.S.length&&!r.end){r.end=1;A.feel('joy',99);this.api.ev('happy');this.api.burst(R.position.clone().add(new V3(0,2,0)),44,KEYS,{v:3,up:1.6,life:1.2});this.point();A.on?.('game','song','sung')}else if(r.t>2.9){if(this.A.gifts.due.length||this.n>2)this.end(true);else this.song0()}}
    else if(this.quiet>30)this.end(this.n>0)}

  // ---------- hide and seek: it peeps out from behind something
  hide0(){this.goal=4;this.A.L.count=[0,4];this.lately=[];this.go('away');this.A.feel('happy',9);this.api.ev('giggle')}
  go(f){this.f=f;this.ft=0;this.s0=this.root.position.clone();this.sc=this.root.scale.x}
  // h: out of sight, p: peeping, f: how it jumps out when it is found, y: turned, s: how small it hides, z: upside down
  spots(){const w=this.wide(.4),T=this.high(0),a=pick([-1,1]),b=this.A.gifts.toy.disco?1:a,S={desk:{h:[-2.05,.55,-4.1],p:[-2.05,.72,-4.1],y:-.25,s:.05},ball:{h:[2.2,1.35,-3.2],p:[1.85,.1,-4.1],y:-.3,s:.05},side:{h:[a*(w+1.5),.5,.2],p:[a*(w+.12),.5,.2],f:[-a*.75,.2],y:-a*.75,s:1},roof:{h:[.35,T+1.7,-.6],p:[.35,this.tall?T-.05:T+.85,-.6],f:[0,-.6],y:0,s:1,z:Math.PI}};
   /* behind the big screen. The mirror ball hangs in front of its left side, and a wide picture ends just above it */if(this.tall)S.top={h:[b*.9+.15,2.7,-8.3],p:[b*.9+.15,3.6,-8.3],y:-.3,s:.05};return S}
  hide(dt,t){const A=this.A,R=this.root,al=A.al,{ev,burst}=this.api;this.ft+=dt;const u=this.ft;
    if(this.f==='away'){R.scale.setScalar(Math.max(.03,this.sc*(1-smooth(.1,.5,u))));R.rotation.y+=dt*14*smooth(0,.4,u);if(u>.5){burst(R.position.clone().add(new V3(0,1.2,0)),18,A.cols(),{v:1.8,up:1,life:.5});ev('bubble',.7);R.visible=false;const S=this.spots(),L=Object.keys(S).filter(k=>!this.lately.includes(k)),k=pick(L);this.lately.push(k);if(this.lately.length>Object.keys(S).length-2)this.lately.shift();this.at={k,...S[k]};this.go('wait')}}
    else if(this.f==='wait'){if(u>.7){R.visible=true;R.scale.setScalar(this.at.s);R.position.set(...this.at.h);R.rotation.y=this.at.y;R.rotation.z=this.at.z||0;al.last.copy(R.position);al.ly=this.at.y;this.go('peek');this.cy=0;A.feel('look',99)}}
    else if(this.f==='peek'){/* up, a look round, and down again. Every time a bit longer */const long=1.5+.7*this.cy,P=long+1.6;if(u>P){this.ft-=P;this.cy++;this.g1=0}const q=this.ft,k=smooth(0,.35,q)*(1-smooth(.35+long,.7+long,q));R.position.lerpVectors(new V3(...this.at.h),new V3(...this.at.p),k*(1+.05*Math.sin(t*7)));R.scale.setScalar(lerp(this.at.s,1,k));R.rotation.y=this.at.y+.16*Math.sin(t*2.1);al.look={x:.5*Math.sin(t*2.4),y:0};if(!this.g1&&q>.25){this.g1=1;ev(pick(['giggle','hello','open']),.75)}if(this.cy>5)this.found()}
    else if(this.f==='found'){R.position.lerpVectors(this.s0,new V3(...this.at.p).add(new V3(this.at.f?.[0]||0,(this.at.f?.[1]??.3)+.25*Math.abs(Math.sin(u*8)),0)),smooth(0,.18,u));R.scale.setScalar(lerp(this.sc,1,smooth(0,.18,u)));R.rotation.y=this.at.y+Math.sin(u*9)*.25;if(u>.45&&al.mood==='wow'){A.feel('happy',99);ev('giggle')}if(u>1.25)this.go('home')}
    else if(this.f==='home'){if(!this.h1){R.scale.setScalar(Math.max(.03,1-smooth(0,.25,u)));if(u>.25){this.h1=1;R.rotation.z=0;R.position.copy(A.home0);R.rotation.y=A.yaw0;al.last.copy(R.position);al.ly=A.yaw0;burst(R.position.clone().add(new V3(0,1.2,0)),16,A.cols(),{v:1.8,up:1});ev('popout',.8)}}else{R.scale.setScalar(Math.max(.03,smooth(.25,.55,u)*(1+.2*Math.sin(smooth(.25,.7,u)*Math.PI))));if(u>(this.n>=this.goal?1.5:1.1)){this.h1=0;R.scale.setScalar(1);if(this.n>=this.goal)this.end(true);else this.go('away')}}}}
  found(){const A=this.A;this.point();A.L.count=[this.n,this.goal];this.go('found');A.feel('wow',99);this.api.ev('wow');this.api.burst(this.root.localToWorld(new V3(0,1.7,.5)),24,['#ffcf45','#ff7ab8','#6df4ff','#fff'],{v:2.4,up:1.2,life:.9});A.L.icon='star';A.L.iconT=1.5;A.L.pulse('#ffd23f')}
  hideF(e,px,py){if(e!=='down')return;if(this.f==='peek'){const a=this.at,q=new V3(...a.p).add(new V3(0,a.z?-1.75:1.75,0).add(new V3(Math.sin(a.y)*.5,0,Math.cos(a.y)*.5)));if(this.off(this.root.localToWorld(new V3(0,1.75,.5)),1.0,px,py)<1||this.off(q,1.05,px,py)<1){this.found();return}}/* not here: things answer all the same */let b=null,m=1.1;for(const h of this.A.L.hits){const d=this.off(h.p,h.r,px,py);if(d<m){m=d;b=h}}if(b?.n==='plasma')this.A.L.pb.boost=1;else if(b&&/tube|bub/.test(b.n))this.A.L.bub[b.i].boost=1;this.api.ev('key'+Math.floor(Math.random()*5),.5);this.A.L.pulse('#38e8ff')}

  // ---------- inside the big screen: tap and it hops, tap again and it flutters
  hop0(){const c=this.c||(this.c=Object.assign(document.createElement('canvas'),{width:160,height:100})),x=this.x||(this.x=c.getContext('2d'));x.imageSmoothingEnabled=false;if(!this.tx){this.tx=new THREE.CanvasTexture(c);this.tx.colorSpace=THREE.SRGBColorSpace;this.tx.magFilter=THREE.NearestFilter;this.tx.minFilter=THREE.LinearFilter}this.H={t:0,x:0,y:0,v:0,it:[],nx:90,n:0,goal:12,bits:[],bump:0,taps:0,sq:0,fin:0};this.A.L.count=null}
  hop(){}
  hopF(e){const h=this.H;if(e!=='down'||!h.on||h.fin)return;h.taps++;if(h.y<44){h.v=h.y<1?125:Math.max(h.v,84);this.api.ev(h.y<1?'open':'key'+(2+h.taps%3),.55);for(let i=0;i<5;i++)h.bits.push([26+rand(0,20),84-h.y,rand(-20,10),rand(-5,20),.35,'#c9c2ff'])}}
  // every frame while the pet is in the screen. Gives back true when it is time to go home
  screen(dt){const h=this.H,x=this.x,A=this.A,{ev}=this.api,W=160,HH=100,G=86;h.on=1;h.t+=dt;const t=h.t,sp=h.fin?26:lerp(32,46,smooth(0,14,t));h.x+=sp*dt;h.v-=270*dt;h.y+=h.v*dt;if(h.y<=0){if(h.v<-60)h.sq=.12;h.y=0;h.v=0}if(h.y>44){h.y=44;h.v=Math.min(h.v,0)}h.bump-=dt;h.sq-=dt;
    // what comes along: fruit on the ground, in arches and up high, and sleepy little plugs to hop over
    while(h.nx<h.x+W+30&&!h.fin){const r=Math.random(),X=h.nx,K=['apple','star','bolt','heart'];if(h.nx<170||r<.3)h.it.push({x:X,y:10,k:pick(K)});else if(r<.55){for(let i=0;i<3;i++)h.it.push({x:X+i*23,y:26+18*Math.sin((i+.5)/3*Math.PI),k:'apple'});h.nx+=46}else if(r<.75)h.it.push({x:X,y:rand(40,56),k:'star'});else{h.it.push({x:X,y:0,k:'plug'});h.it.push({x:X,y:42,k:pick(K)})}h.nx+=rand(42,58)}
    // the longer it takes, the further it can reach
    const mx=46,my=h.y+17,reach=20+Math.min(16,Math.max(0,t-22)*.8);for(const o of h.it){const X=o.x-h.x;if(o.got||X<-20)continue;if(o.k==='plug'){if(Math.abs(X-mx)<14&&h.y<9&&h.bump<0&&!h.fin){h.bump=.7;h.v=95;ev('bubble',.7);for(let i=0;i<6;i++)h.bits.push([mx,G-6,rand(-30,30),rand(10,40),.5,'#ffe14a'])}}
      else if(Math.hypot(X-mx,o.y-my)<reach){o.got=1;h.n++;this.point();ev(o.k==='apple'?'nom':'spark',.7);ev('n'+(h.n-1)%5,.8);for(let i=0;i<12;i++)h.bits.push([X,G-o.y,rand(-50,50),rand(-10,60),.55,pick(['#ffd93b','#ff5a8e','#7df9ff','#fff'])]);if(h.n>=h.goal&&!h.fin){h.fin=.001;ev('power')}}}
    h.it=h.it.filter(o=>!o.got&&o.x-h.x>-20);if(h.fin){h.fin+=dt;if(h.y<1&&h.fin<3)h.v=95;if(Math.random()<dt*26)h.bits.push([rand(10,150),rand(10,60),rand(-30,30),rand(0,40),.9,pick(COL)])}
    // ---- the picture: the town far away is quiet, so that everything that counts stands out
    const px=(i,j,w,k,c)=>{x.fillStyle=c;x.fillRect(Math.round(i),Math.round(j),w,k)},icon=(I,i,j,s,c)=>{const X=Math.round(i),Y=Math.round(j);for(const[u,v,q]of[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[0,0,0]])I.forEach((r,b)=>[...r].forEach((e,a)=>{if(e==='#')px(X+a*s+u,Y+b*s+v,s,s,q?'#fff':I===PIX.apple&&b<2?'#4bd46a':c)}))};px(0,0,W,HH,'#17104a');px(0,48,W,38,'#1e1558');for(let i=0;i<26;i++)px(((i*47.3-h.x*(.12+i%3*.06))%170+170)%170-5,(i*23)%46+2,1,1,i%4?'#5a4fd0':'#c9c2ff');
    for(let i=0;i<7;i++){const X=((i*34-h.x*.25)%238+238)%238-36,k=14+(i*37)%22;px(X,G-k,26,k,'#281c74');for(let a=0;a<3;a++)for(let b=0;b<k/7-1;b++)if((i*5+a*3+b*7+Math.floor(t*1.5))%4)px(X+4+a*7,G-k+4+b*7,3,3,i%2?'#4a2f95':'#2f4a9d')}
    px(0,G,W,HH-G,'#4a37b8');px(0,G,W,2,'#5affea');for(let i=0;i<12;i++)px(((i*16-h.x)%192+192)%192-16,G+5,8,2,'#6f5ae0');
    for(const o of h.it){const X=o.x-h.x,b=Math.round(Math.sin(t*5+o.x)*1.5);if(o.k==='plug'){px(X-8,G-14,16,14,'#ffd9b0');px(X-7,G-13,14,13,'#ff9d3f');px(X-5,G-20,3,7,'#fff1cf');px(X+2,G-20,3,7,'#fff1cf');px(X-4,G-8,3,1,'#3b2a5a');px(X+2,G-8,3,1,'#3b2a5a');px(X-1,G-5,2,1,'#3b2a5a')}else icon(PIX[o.k],X-7,G-o.y-6+b,2,{apple:'#ff5a3c',star:'#ffc21f',bolt:'#ffd21f',heart:'#ff4f8a'}[o.k])}
    const S=A.vers[A.ver].fr,sq=h.sq>0?4:0,f=S[Math.floor(t*(h.y>1?12:8))%S.length];if(!(h.bump>0&&Math.floor(h.bump*14)%2)){x.imageSmoothingEnabled=false;x.save();x.translate(20+48,Math.round(G-36-h.y+sq+1));x.scale(-1,1);x.drawImage(f,0,0,48,36-sq);x.restore()}
    for(const b of h.bits){b[0]+=b[2]*dt;b[1]-=b[3]*dt;b[3]-=70*dt;b[4]-=dt;px(b[0],b[1],2,2,b[5])}h.bits=h.bits.filter(b=>b[4]>0).slice(-120);
    for(let i=0;i<h.goal;i++)px(9+i*12,4,9,5,i<h.n?'#ffd93b':'#3a2d96');if(h.fin)icon(PIX.heart,W/2-21,20+Math.round(Math.sin(t*6)*3),6,'#ff5a8e');
    // a finger that taps
    else if(!h.taps&&t>.8)x.drawImage(this.finger1.material.map.image,104,24+(t%.8<.4?0:6),44,44);
    this.tx.needsUpdate=true;if(h.t>70&&!h.fin)h.fin=.001;return h.out||h.fin>3}
}
Object.defineProperties(Games.prototype,Object.getOwnPropertyDescriptors(MORE));
