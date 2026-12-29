import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,angDiff,Spring,se,surface,mat,mesh} from './util.js';
import {height} from './world.js';
const C=h=>new THREE.Color(h),GOLD=C('#ffae2b'),AMBER=C('#ff8a2e'),CREAM=C('#fff0d2'),PLUM=C('#46296f'),CORAL=C('#ff6f61');
const prism={value:0},freeze={value:0},clock={value:0};
const skin={key:'skin',uniforms:{uPrism:prism,uFreeze:freeze,uClock:clock},head:'uniform float uPrism,uFreeze,uClock;\n',color:`{vec3 rb=.55+.45*cos(6.283*(uClock*.35-vViewPosition.y*.9+vec3(0.,.33,.67)));float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,rb*(.45+lum*.75),uPrism);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.85,1.)*(.4+lum*.7),uFreeze);}`};

// ---------- the visor face: a grid of glowing pixels
const GW=48,GH=20,CELL=12;
class Face{constructor(){this.c=document.createElement('canvas');this.c.width=GW*CELL;this.c.height=GH*CELL;this.x=this.c.getContext('2d');this.tex=new THREE.CanvasTexture(this.c);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=4;this.mood='open';this.lx=0;this.ly=0;this.blink=0;this.key='';this.t=0}
  eye(x,y,s){const m=this.mood,b=(v,w=1)=>clamp(.5-v/w);y=-y; // y up, x outward-positive after mirroring
    if(m==='happy'||m==='love2')return b(Math.abs(y-(2.4-.2*x*x))-1.1)*(Math.abs(x)<4.8);
    if(m==='closed')return b(Math.abs(y-(-2+.16*x*x))-.8)*(Math.abs(x)<4.6);
    if(m==='love'){const u=x/4.4,v=(y+.6)/4.6,q=u*u+v*v-1*.8;return q*q*q-u*u*v*v*v<0?1:0}
    if(m==='star'){const a=Math.atan2(y,x)-this.t*.8,r=Math.hypot(x,y);return b(r-(3.4+2*Math.cos(a*5-Math.PI/2)))}
    if(m==='wow')return b(Math.abs(Math.hypot(x,y)-4.1)-1.2);
    if(m==='dizzy'){const r=Math.hypot(x,y),a=Math.atan2(y,x)*s;return r<5.6&&Math.sin(r*1.9-a-this.t*7)>.1?1:0}
    const k=1-this.blink,hh=Math.max(.7,(m==='sleepy'?2.6:5.6)*k),hw=3.8,rr=Math.min(hh,3.2),ex=Math.abs(x)-hw+rr,ey=Math.abs(y+(m==='sleepy'?1.4:0))-hh+rr;let v=b(Math.hypot(Math.max(ex,0),Math.max(ey,0))+Math.min(Math.max(ex,ey),0)-rr);
    if(m==='focus')v*=b(y-2.6-x*.55);if(m==='sad')v*=b(y-3+x*.6);
    if(k>.7&&m!=='sleepy'&&x*s>.4&&x*s<2.6&&y>1.1&&y<3.6)v=2;return v}
  loose=0;draw(t){this.t=t;const un=this.loose>.02?Math.round(this.loose*12)/12:0;const lx=Math.round(this.lx*3),ly=Math.round(this.ly*2),anim=un||this.mood==='star'||this.mood==='dizzy',key=[this.mood,lx,ly,Math.round(this.blink*5),anim?Math.floor(t*(un?22:14)):0,un,this.tint].join();if(key===this.key)return;this.key=key;
    const x=this.x;x.fillStyle='#0c0718';x.fillRect(0,0,GW*CELL,GH*CELL);const pink=this.mood==='love',gold=this.mood==='star',cheek=/happy|love|star/.test(this.mood);
    if(un){const L=this.dots||(this.dots=(()=>{const L=[];const m=this.mood;this.mood='wow';const b=this.blink;this.blink=0;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)for(const s of[-1,1])if(this.eye((i+.5-GW/2-s*11.5)*s,j+.5-GH/2,s)>.5){const f=n=>{const q=Math.sin(i*12.9898+j*78.233+n)*43758.5453;return q-Math.floor(q)};L.push([i,j,f(0),f(5)])}this.mood=m;this.blink=b;return L})()),on=new Set(),jar=this.jar||0,F=Math.floor(t*22);for(const[i,j,h,g]of L){/* in the visor of a phone that is being shaken nothing stays at the bottom for long */const side=Math.sin(t*19+h*.9),X=2+h*(GW-5)+side*7*jar+(1-jar)*Math.sin(g*40)*2,hop=Math.abs(Math.sin(t*(11+g*9)+h*20))*(GH-5)*jar*(.4+.6*g),Y=GH-1.5-g*3.2*(1-jar*.5)-hop,x2=Math.round(clamp(i+(X-i)*un,0,GW-1)),y2=Math.round(clamp(j+(Y-j)*un,0,GH-1));on.add(y2*GW+x2)}
      for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){x.fillStyle=on.has(j*GW+i)?((i*5+j*3+F)%11?'rgba(116,246,240,1)':'rgba(255,255,255,1)'):'rgba(116,150,220,.07)';x.beginPath();x.roundRect(i*CELL+1,j*CELL+1,CELL-2,CELL-2,3);x.fill()}this.tex.needsUpdate=true;return}
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let v=0;for(const s of[-1,1])v=Math.max(v,this.eye((i+.5-GW/2-s*11.5-lx)*s,j+.5-GH/2-ly,s));let col=v>1.5?'255,255,255':pink?'255,120,150':gold?'255,214,90':'116,246,240';
      if(cheek&&v<.1){const cx=Math.abs(i+.5-GW/2)-19.5,cy=j+.5-GH/2-4.6;if(Math.abs(cx)<2&&Math.abs(cy)<1){v=.75;col='255,130,120'}}
      x.fillStyle=v>.04?`rgba(${col},${Math.min(1,v)})`:'rgba(116,150,220,.07)';x.beginPath();x.roundRect(i*CELL+1,j*CELL+1,CELL-2,CELL-2,3);x.fill()}
    this.tex.needsUpdate=true}}

export class Pet{
  constructor(scene){this.scene=scene;this.pos=new V3(0,0,.6);this.yaw=.25;this.y=0;this.vy=0;this.speed=0;this.phase=0;this.air=false;this.scale=1;
    const root=this.root=new THREE.Group(),flip=this.flip=new THREE.Group(),rig=new THREE.Group();flip.position.y=.55;rig.position.y=-.55;root.add(flip);flip.add(rig);scene.add(root);
    const fur=mat({vertexColors:true,roughness:.62},.42,skin);this.fur=fur;const plain=c=>mat({color:c,roughness:.55},.35,skin);
    // chubby body
    const torso=this.torso=new THREE.Group();torso.position.y=.5;rig.add(torso);
    const bodyP=d=>{const p=se(.55,.44,.52,2.35)(d);const k=1+.13*smooth(.1,-.35,p.y)-.08*smooth(.1,.5,p.z);p.x*=k;return p};
    torso.add(mesh(surface(bodyP,52,36,(p,n,c)=>{c.copy(GOLD).lerp(AMBER,smooth(.05,.42,p.y)*.55);c.lerp(CREAM,smooth(-.02,-.2,p.y-Math.max(0,p.z)*.55+.03))}),fur));
    // pixel freckles dissolving towards the tail
    for(const s of[-1,1])[[-.05,.13,.1],[-.2,.2,.13],[-.2,.04,.09],[-.33,.13,.11],[-.33,.27,.08]].forEach(([z,y,w],i)=>{const d=new V3(s,y*1.9,z*1.9).normalize(),p=bodyP(d.clone()),b=mesh(surface(se(w*.55,w*.55,.035,6),12,10),plain(i%2?'#ff6f61':'#fff0d2'),p.x,p.y,p.z);b.lookAt(p.clone().add(d));torso.add(b)});
    // collar with a pixel tag
    const collar=new THREE.Group();collar.position.set(0,.26,.2);collar.rotation.x=.3;const ring=mesh(new THREE.TorusGeometry(.37,.06,14,44).rotateX(Math.PI/2),plain('#ff6f61'));ring.scale.z=.92;const tag=mesh(surface(se(.085,.085,.04,5),18,12),mat({color:'#5ff0ea',emissive:'#5ff0ea',emissiveIntensity:.35},.3),0,-.13,.375);collar.add(ring,tag);torso.add(collar);
    // stubby legs with plum socks
    const legG=surface(d=>{const p=se(.155,.23,.165,2.5)(d);if(p.y<-.02)p.z+=.05*smooth(0,-.2,p.y);return p},30,22,(p,n,c)=>c.copy(p.y>0?GOLD:GOLD).lerp(PLUM,smooth(.02,-.03,p.y)));
    this.legs=[[-.28,.28],[.28,.28],[-.31,-.25],[.31,-.25]].map(([x,z],i)=>{const l=new THREE.Group();l.position.set(x,-.17,z);l.add(mesh(legG,fur,0,-.13,0));const pad=mesh(surface(se(.055,.05,.02,2),12,8),plain('#ff6f61'),0,-.15,.215);l.add(pad);torso.add(l);return l});
    // big round head
    const neck=this.neck=new THREE.Group();neck.position.set(0,.3,.24);torso.add(neck);const head=this.head=new THREE.Group();head.position.set(0,.33,.06);neck.add(head);
    const headP=d=>{const p=se(.62,.5,.52,2.45)(d);p.x*=1+.07*smooth(.15,-.3,p.y);return p};
    head.add(mesh(surface(headP,60,42,(p,n,c)=>{c.copy(GOLD).lerp(AMBER,smooth(.18,.5,p.y)*.6);c.lerp(CREAM,smooth(.0,-.1,p.y+.1-Math.max(0,p.z-.1)*.25+Math.abs(p.x)*.05))}),fur));
    const patch=(uw,vh,off,el)=>{const P=[],N=[],T=[],I=[],rs=12,as=64,f=(x,y)=>{const a=x*uw,e=el+y*vh,d=new V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));const p=headP(d.clone());return p.addScaledVector(d,off)};
      for(let r=0;r<=rs;r++)for(let i=0;i<=as;i++){const a=i/as*TAU,ca=Math.cos(a),sa=Math.sin(a),q=r/rs/Math.pow(ca**4+sa**4,.25),x=ca*q,y=sa*q,p=f(x,y),n=f(x+.01,y).sub(p).cross(f(x,y+.01).sub(p)).normalize();if(r===rs)p.addScaledVector(n,-off*1.6);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);T.push(x*.5+.5,y*.5+.5)}
      for(let r=0;r<rs;r++)for(let i=0;i<as;i++){const a=r*(as+1)+i,b=a+as+1;I.push(a,b,a+1,b,b+1,a+1)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g};
    this.face=new Face();head.add(mesh(patch(.92,.5,.018,.16),mat({color:'#5d3a94',roughness:.35},.4),0,0,0));
    this.visor=mesh(patch(.85,.43,.036,.16),new THREE.MeshStandardMaterial({color:'#0b0616',roughness:.14,metalness:.1,emissive:'#ffffff',emissiveMap:this.face.tex,emissiveIntensity:1.15,envMapIntensity:1.1}));this.visor.castShadow=false;head.add(this.visor);
    // muzzle, nose and a jaw that opens
    head.add(mesh(surface(d=>{const p=se(.2,.115,.15,2.2)(d);p.y-=.03*Math.exp(-((p.x/.05)**2))*(p.y<0?-1:0);return p},36,24),plain('#fff6e4'),0,-.235,.45));
    head.add(mesh(surface(d=>{const p=se(.062,.045,.04,2.3)(d);p.x*=1+p.y*5;return p},22,16),mat({color:'#ff5d5d',roughness:.25},.4),0,-.165,.595));
    for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([[0,-.225,.598],[s*.03,-.25,.594],[s*.075,-.25,.585],[s*.115,-.222,.566]].map(p=>new V3(...p)));head.add(mesh(new THREE.TubeGeometry(c,16,.0085,8),mat({color:'#46296f'},0),0,0,0,false))}
    const jaw=this.jaw=new THREE.Group();jaw.position.set(0,-.29,.36);jaw.add(mesh(surface(se(.14,.055,.14,2.2),28,16),plain('#fff0d2'),0,-.015,.07),mesh(surface(se(.105,.03,.105,2.2),22,12),mat({color:'#7a1f3d',roughness:.6},0),0,.022,.075,false),mesh(surface(se(.06,.022,.075,2.2),18,10),mat({color:'#ff7f8e',roughness:.5},.1),0,.038,.095,false));head.add(jaw);
    // leaf ears
    const earP=(a,b,c)=>d=>{const p=se(a,b,c,2.1)(d),t=(p.y+b)/(2*b);p.x*=.62+1.25*t*(1-t)*1.9-.42*t*t;p.y+=b;p.z-=t*t*.05;return p};
    this.ears=[-1,1].map(s=>{const e=new THREE.Group();e.position.set(s*.37,.3,-.03);const g=surface(earP(.2,.33,.075),34,28,(p,n,c)=>c.copy(AMBER).lerp(PLUM,smooth(.43,.49,p.y)));e.add(mesh(g,fur));const inn=mesh(surface(earP(.125,.23,.05),28,22),plain('#ff8d7c'),0,.06,.043);e.add(inn);head.add(e);return{o:e,s,z:new Spring(90,8),x:new Spring(90,8)}});
    this.hat=new THREE.Group();this.hat.position.set(0,.47,.02);head.add(this.hat);
    // floating tail cubes
    this.tail=[[.24,'#ffae2b'],[.31,'#ffae2b'],[.26,'#ff8a2e'],[.2,'#ff6f61'],[.14,'#5ff0ea']].map(([s,c],i)=>{const m=mesh(surface(se(s*.5,s*.5,s*.5,5),22,16),i===4?mat({color:c,emissive:c,emissiveIntensity:.7},.3):plain(c));scene.add(m);m.userData.i=i;m.position.copy(this.pos);return m});
    this.T={};this.P={y:0,pitch:0,roll:0,sq:0,hx:0,hy:0,hz:0,sit:0,lie:0,jaw:0,ear:0,paw:0,wag:1,stretch:0,grab:0,loose:0,burst:0,dig:0};this.big=this.bigT=1;this.look=null;this.sq=new Spring(220,13);this.wagT=0;this.blinkT=2;this.flipA=0;this.rollA=0;this.spin=0;this.fxPrism=0;this.fxFreeze=0;this.pop=new Spring(170,11,1);this.popT=1}
  // targets are reset each frame, behaviour fills them, then the pose eases there
  begin(){this.T={y:0,pitch:0,roll:0,hx:0,hy:0,hz:0,sit:0,lie:0,jaw:0,ear:0,paw:0,wag:1,stretch:0,grab:0,loose:0,burst:0,dig:0};this.look=null;this.mood='open'}
  jump(v){if(this.air)return;this.vy=v;this.air=true;this.sq.v=5}
  mouth(o=new V3()){return this.head.localToWorld(o.set(0,-.2,.72))}
  headPos(o=new V3()){return this.head.getWorldPosition(o)}
  bodyPos(o=new V3()){return this.torso.getWorldPosition(o)}
  ahead(d,o=new V3()){return o.set(this.pos.x+Math.sin(this.yaw)*d,0,this.pos.z+Math.cos(this.yaw)*d)}
  update(dt,t,floor){const P=this.P,T=this.T;clock.value=t;this.fxPrism=Math.max(0,this.fxPrism-dt);this.fxFreeze=Math.max(0,this.fxFreeze-dt);prism.value=damp(prism.value,this.fxPrism>0?.92:0,4,dt);freeze.value=damp(freeze.value,this.fxFreeze>0?.5:0,5,dt);
    for(const k in P)P[k]=damp(P[k],T[k]||0,k==='jaw'?26:k==='grab'?14:k==='loose'?(T.loose?22:5):k==='burst'?30:k==='y'?5:9,dt);
    // jump physics
    const g=floor;let landed=false;if(this.air){this.vy-=15*dt;this.y+=this.vy*dt;if(this.y<=0&&this.vy<0){landed=this.vy;this.y=0;this.air=false;this.vy=0;this.sq.v-=6}}
    this.ground=this.ground===undefined?g:damp(this.ground,g,18,dt);this.pos.y=this.ground;
    const v=this.speed,run=smooth(1.6,3.2,v);this.phase+=v*dt*lerp(7.2,4.6,run);const mv=clamp(v/1.1),ph=this.phase,bob=Math.abs(Math.sin(ph))*mv*lerp(.055,.13,run);
    const breathe=Math.sin(t*2.1)*.012*(1-mv),sq=this.sq.step(0,dt);
    this.root.position.set(this.pos.x,this.pos.y+this.y+P.y+bob,this.pos.z);this.root.rotation.y=this.yaw+this.spin;this.big=damp(this.big,this.bigT,5,dt);if(Math.abs(this.big-this.bigT)<.002)this.big=this.bigT;const pop=this.pop.step(this.popT,dt)*this.big;this.root.scale.setScalar(Math.max(.001,pop));
    this.flip.rotation.set(this.flipA,0,this.rollA);this.flip.scale.set(1-sq*.5+breathe,1+sq+P.stretch*.05-breathe*.5,1-sq*.5+breathe);
    const sit=P.sit,lie=P.lie,tp=-.5*sit+P.pitch+Math.sin(ph*2+.6)*.1*mv*run;
    const gr=P.grab*(1-lie);this.torso.position.y=.5-.12*sit*(1-gr)-.2*lie-.13*gr*(this.y>.05?0:1);this.torso.position.z=-.04*sit;this.torso.rotation.set(tp,Math.sin(ph)*.05*mv,P.roll+Math.sin(ph)*.045*mv);
    this.legs.forEach((l,i)=>{const front=i<2,off=run>.5?(front?0:Math.PI*.9)+(i%2)*.5:(i===0||i===3?0:Math.PI),a=Math.sin(ph+off),lift=Math.max(0,Math.cos(ph+off))*.075*mv;let rx=-tp-a*lerp(.55,.95,run)*mv;
      rx+=front?-1.42*lie:-1.12*sit-1.3*lie;if(this.y>.05&&!lie)rx+=front?-.6:.7;if(i===1){rx-=P.paw*(1.9+Math.sin(t*13)*.28*P.paw)}if(i===0&&P.stretch)rx-=.9*P.stretch;if(i===1&&P.stretch)rx-=.9*P.stretch;
      if(P.dig>.01&&front)rx+=P.dig*(-.55-.75*Math.sin(t*21+i*Math.PI));if(gr>.01)rx=lerp(rx,(front?-.95:.95)-tp,gr);l.rotation.set(rx,0,(i%2?1:-1)*(.04+.22*lie+(front?0:.2*sit)+.72*gr));l.position.y=-.17+lift+(i===1?P.paw*.1:0)+(front?0:.05*sit)});
    // head tracks what it cares about
    if(this.look){const h=this.headPos(this._h||(this._h=new V3())),dx=this.look.x-h.x,dz=this.look.z-h.z,dy=this.look.y-h.y;T.hy=clamp(angDiff(this.yaw,Math.atan2(dx,dz)),-1.05,1.05);T.hx+=clamp(-Math.atan2(dy,Math.hypot(dx,dz)),-.55,.6);T.hy=T.hy||0;P.hy=damp(P.hy,T.hy,7,dt);P.hx=damp(P.hx,T.hx,7,dt)}
    this.neck.rotation.set(P.hx-tp*.85-bob*.4,P.hy,P.hz,'YXZ');this.neck.position.y=.3-.1*lie;this.jaw.rotation.x=P.jaw*.75;this.jaw.position.y=-.29-P.jaw*.03;
    // face
    const F=this.face;F.mood=this.mood;this.blinkT-=dt;if(this.blinkT<0)this.blinkT=1.6+Math.random()*3.6;F.blink=this.blinkT<.16?1-Math.abs(this.blinkT-.08)/.08:0;F.lx=clamp(P.hy*1.1,-1,1);F.ly=clamp(P.hx*1.2,-1,1);F.tint=0;F.loose=P.loose;F.jar=damp(F.jar||0,this.jar||0,7,dt);F.draw(t);
    // ears lag behind motion
    const yawV=angDiff(this.py??this.yaw,this.yaw)/Math.max(dt,.001);this.py=this.yaw;
    for(const e of this.ears){e.o.rotation.z=-e.s*(.34+P.ear*.75)+e.z.step(clamp(yawV*.05,-.5,.5),dt);e.o.rotation.x=e.x.step(-.08-v*.09-clamp(this.vy*.07,-.6,.6)+P.ear*.25+Math.sin(t*1.3+e.s)*.03,dt)}
    // tail cubes trail through the air
    this.wagT+=dt*(4+P.wag*7);const q=this._q||(this._q=new THREE.Quaternion()),w=this._w||(this._w=new V3());this.torso.getWorldQuaternion(q);
    this.tail.forEach((m,i)=>{const k=i+1,wag=Math.sin(this.wagT-i*.55)*(.035+.05*P.wag)*k;w.set(wag,.02+.125*k+.018*k*k*(1-lie*.8)-lie*.13*k,-.5-.2*k+.012*k*k);this.torso.localToWorld(w);/* a cube that has come loose: it whirls about while the phone is shaken, then drops into the grass until it is called back */const off=clamp(P.burst*5-(4-i));if(off>.01){const j=this.jar||0,o=m.userData.o||(m.userData.o=new V3()),an=i*1.257+t*(j>.3?2.2+i*.3:0)+(m.userData.an||0),R=.95+.28*Math.sin(t*(7+i)+i*2)*j+.12*i;if(j<=.3&&!m.userData.set){m.userData.set=1;m.userData.an=an-i*1.257}else if(j>.3)m.userData.set=0;o.set(this.pos.x+Math.cos(an)*R,this.ground+.12+(m.userData.s0||.12)+j*(.55+.5*Math.sin(t*(9+i*1.3)+i)),this.pos.z+Math.sin(an)*R);w.lerp(o,off)}w.y=Math.max(w.y,this.ground+.09);const a=1-Math.exp(-dt*(off>.5?(this.jar>.3?14:8):30-i*4.5));if(m.position.distanceToSquared(w)>9)m.position.copy(w);m.position.lerp(w,a);m.quaternion.slerp(q,a*.7);m.rotateY(Math.sin(t*2+i)*.012);m.scale.setScalar(Math.max(.001,pop))});
    return landed}
}
