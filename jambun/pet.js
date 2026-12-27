import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,angDiff,Spring,se,surface,mat,mesh,bake} from './util.js';
import {U} from './gfx.js';
import {squishy,plush} from './squish.js';
import {seedPaint,seedy,leafGeo,blossom,fuse,LEAF} from './berry.js';
import {uniform} from 'three/tsl';
const C=h=>new THREE.Color(h);
// fur colours; babies are born in one of these, mum can swap in the Style tab
export const COAT={
  berry:{name:'Strawberry',a:'#f0435d',b:'#d3264a',milk:'#ffd9d6',cream:'#fff3e6',seed:[1,.74,.24]},
  pink:{name:'Pink berry',a:'#ff8db0',b:'#f0668f',milk:'#ffe0e8',cream:'#fff6f2',seed:[1,.86,.45]},
  pine:{name:'Pineberry',a:'#ffece6',b:'#ffd3d0',milk:'#fff3ee',cream:'#fffaf4',seed:[.86,.12,.22]},
  gold:{name:'Golden berry',a:'#ffb347',b:'#f58a34',milk:'#ffe6c4',cream:'#fff6e2',seed:[1,.95,.62]},
  choc:{name:'Choc dipped',a:'#8a4a3a',b:'#643027',milk:'#ffd5cf',cream:'#fff0e2',seed:[1,.62,.7]},
  plum:{name:'Midnight',a:'#6d4bb0',b:'#4b3190',milk:'#e6dcff',cream:'#f8f2ff',seed:[1,.86,.4]}};

// ---------- a hand-drawn face: big shiny eyes, blush and brows on one see-through sheet
const FW=640,FH=360;
class Face{constructor(k=1){this.k=k;this.c=document.createElement('canvas');this.c.width=FW*k;this.c.height=FH*k;this.x=this.c.getContext('2d');this.tex=new THREE.CanvasTexture(this.c);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;this.mood='open';this.lx=0;this.ly=0;this.blink=0;this.key='';this.blush=.55}
  draw(t){const m=this.mood,lx=Math.round(this.lx*14),ly=Math.round(this.ly*10),bl=Math.round(this.blink*6)/6,an=/star|dizzy|love/.test(m)?Math.floor(t*12):0,key=[m,lx,ly,bl,an,Math.round(this.blush*8)].join();if(key===this.key)return;this.key=key;const x=this.x,all=m;x.setTransform(this.k,0,0,this.k,0,0);x.clearRect(0,0,FW,FH);
    for(const s of[-1,1]){const m=all==='wink'?(s<0?'happy':'open'):all;const cx=FW/2+s*152,cy=182;
      const g=x.createRadialGradient(cx+s*68,cy+96,4,cx+s*68,cy+96,62);g.addColorStop(0,`rgba(255,92,120,${.75*this.blush+.15})`);g.addColorStop(1,'rgba(255,110,130,0)');x.fillStyle=g;x.fillRect(cx+s*68-64,cy+32,128,128);
      x.strokeStyle='rgba(226,70,100,.75)';x.lineWidth=5;x.lineCap='round';for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(cx+s*68+i*15+4,cy+88);x.lineTo(cx+s*68+i*15-4,cy+104);x.stroke()}
      x.save();x.translate(cx,cy);x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle='#4a1d33';x.lineWidth=15;
      if(m==='happy'){x.beginPath();x.moveTo(-44,20);x.quadraticCurveTo(0,-48,44,20);x.stroke()}
      else if(m==='closed'||(bl>.8&&/open|focus|wow|sad/.test(m))){x.beginPath();x.moveTo(-42,2);x.quadraticCurveTo(0,40,42,2);x.stroke();x.lineWidth=8;x.beginPath();x.moveTo(s*40,4);x.lineTo(s*56,-4);x.moveTo(s*31,14);x.lineTo(s*45,14+8);x.stroke()}
      else if(m==='squish'){x.beginPath();x.moveTo(-s*-34,-30);x.lineTo(-s*30,2);x.lineTo(s*34,32);x.stroke()}
      else if(m==='love'){const k=1+.08*Math.sin(t*9);x.scale(k,k);x.fillStyle='#ff3f68';x.beginPath();x.moveTo(0,56);x.bezierCurveTo(-96,-14,-46,-78,0,-30);x.bezierCurveTo(46,-78,96,-14,0,56);x.fill();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(-24,-22,12,9,-.6,0,7);x.fill()}
      else if(m==='dizzy'){x.lineWidth=9;x.beginPath();for(let a=0;a<15;a+=.3){const r=a*3.4;x.lineTo(Math.cos(a*s-t*5)*r,Math.sin(a*s-t*5)*r)}x.stroke()}
      else{const wow=m==='wow'||m==='star',half=m==='sleepy',w=wow?68:62,h=(wow?78:72)*(1-bl*.9);
        x.beginPath();x.ellipse(0,0,w,h,0,0,7);x.fill();x.save();x.clip();
        const ir=x.createLinearGradient(0,-h,0,h);ir.addColorStop(0,'#4a1d33');ir.addColorStop(.45,'#7d2748');ir.addColorStop(1,'#ff7a93');x.fillStyle=ir;x.beginPath();x.ellipse(lx*.6,ly*.6+4,w*.9,h*.92,0,0,7);x.fill();
        x.fillStyle='#35122a';x.beginPath();x.ellipse(lx,ly,w*(wow?.62:.5),h*(wow?.66:.58),0,0,7);x.fill();
        if(m==='star'){x.fillStyle='#ffe27a';x.beginPath();for(let i=0;i<10;i++){const r=i%2?13:31,a=i/10*TAU-1.57+t*.7;x.lineTo(lx+Math.cos(a)*r,ly+Math.sin(a)*r)}x.fill()}
        x.fillStyle='#fff';x.beginPath();x.ellipse(-21+lx*.5,-30*(1-bl)+ly*.5,21,25*(1-bl*.8),-.3,0,7);x.fill();x.beginPath();x.arc(25+lx*.5,20+ly*.5,11,0,7);x.fill();x.globalAlpha=.65;x.beginPath();x.arc(-17+lx*.5,38+ly*.4,7,0,7);x.fill();x.globalAlpha=1;
        if(half){x.fillStyle='#fff0e2';x.fillRect(-70,-80,140,74);x.fillStyle='#4a1d33';x.fillRect(-70,-12,140,12)}if(m==='focus'){x.fillStyle='#fff0e2';x.beginPath();x.moveTo(-s*70,-34);x.lineTo(s*70,-66);x.lineTo(s*70,-110);x.lineTo(-s*70,-110);x.fill()}
        x.restore();x.lineWidth=11;x.beginPath();x.ellipse(0,0,w,h,0,Math.PI*(half?1.02:1.08),Math.PI*(half?1.98:1.92));if(!half)x.stroke();
        x.lineWidth=8;x.beginPath();x.moveTo(s*(w-8),-h*.55);x.lineTo(s*(w+13),-h*.8);x.moveTo(s*(w-1),-h*.28);x.lineTo(s*(w+17),-h*.42);x.stroke();
        if(m==='sad'){x.lineWidth=9;x.beginPath();x.moveTo(-s*34,-h-22);x.lineTo(s*22,-h-8);x.stroke();x.fillStyle='rgba(190,235,255,.95)';x.beginPath();x.ellipse(s*24,h-6,10,13,0,0,7);x.fill()}}
      x.restore()}
    this.tex.needsUpdate=true}}

const EMPTY={y:0,pitch:0,roll:0,sq:0,hx:0,hy:0,hz:0,sit:0,lie:0,jaw:0,ear:0,paw:0,wag:1,stretch:0,knead:0,belly:0,cheek:0,blep:0};
const store={}; // babies of the same colour share their shapes
export class Pet{
  constructor(scene,o={}){const{z=1,baby=false,coat='berry',pitch=1}=o;this.scene=scene;this.z=z;this.baby=baby;this.pitch=pitch;this.pos=new V3(0,0,.6);this.yaw=.25;this.y=0;this.vy=0;this.speed=0;this.phase=Math.random()*6;this.air=false;this.pal=COAT[coat]||COAT.berry;this.coat=coat;
    const D=baby?.5:1,seg=n=>Math.round(n*D),root=this.root=new THREE.Group(),flip=this.flip=new THREE.Group(),rig=new THREE.Group();flip.position.y=.55;rig.position.y=-.55;root.add(flip);flip.add(rig);scene.add(root);
    const soft=(o,rim=.45,flat=baby)=>squishy(mat({roughness:.85,...o},rim,true),flat),cache={},plain=c=>cache[c]||(cache[c]=soft({color:c,roughness:.6},.4,true));
    // the coat: cream melting into strawberry, with golden seeds and a layer of plush
    const key=baby?coat:'mum',M=store[key]||(store[key]=(()=>{const seed=uniform(new THREE.Vector3(...this.pal.seed)),paint=seedPaint(seed);return{seed,skin:soft({vertexColors:true,paint},.3),fuzz:plush(paint,baby?6:12,baby?.05:.042,baby?60:84,baby)}})());this.M=M;this.fuzz=[];
    const tones=this.tones=[],k=baby?.62:1,furG=(P,a,b,sg,rg,red,on=true)=>{const g=surface(P,sg,rg),p=g.attributes.position,t=new Float32Array(p.count),v=new V3();for(let i=0;i<p.count;i++)t[i]=red(v.fromBufferAttribute(p,i));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(p.count*3),3));seedy(g,a,b,on?(p,i)=>smooth(.3,.42,t[i]):null,k);tones.push([g,t]);this.tint(g,t);return g};
    // a skin mesh, plus a coarser copy that carries the fuzz
    const fur=(P,a,b,sg,rg,red,on)=>{const m=mesh(furG(P,a,b,sg,rg,red,on),M.skin);if(!baby){const f=this.shell(furG(P,a,b,Math.round(sg*.55),Math.round(rg*.55),red,on));m.add(f)}return m};
    const torso=this.torso=new THREE.Group();torso.position.y=.5;rig.add(torso);
    const bodyP=d=>{const p=se(.6,.47,.57,2.25)(d);const k=1+.16*smooth(.12,-.35,p.y)-.1*smooth(.1,.5,p.z);p.x*=k;p.z*=1+.05*smooth(.1,-.3,p.y);return p},bodyR=p=>.42+p.y*.5-smooth(.05,.42,p.z)*smooth(.5,.22,Math.abs(p.x))*.75;
    torso.add(fur(bodyP,.62,.55,seg(120),seg(84),bodyR));
    // leaf collar with a blossom bell: the neckwear she is born with
    this.wear={neck:new THREE.Group(),back:new THREE.Group(),hat:new THREE.Group(),face:new THREE.Group()};const leafM=soft({color:LEAF,roughness:.7},.45);
    const ruff=this.ruff=new THREE.Group();ruff.position.set(0,.3,.02);for(let i=0;i<9;i++){const a=i/9*TAU+.17,l=mesh(leafGeo(.34,.13,-.05,.12),leafM,Math.sin(a)*.43,0,Math.cos(a)*.43);l.rotation.set(.95,a,0,'YXZ');ruff.add(l)}
    const bell=blossom(.12);bell.traverse(m=>{if(m.isMesh)m.material=plain('#'+m.material.color.getHexString())});bell.position.set(0,-.2,.63);bell.rotation.x=1.35;ruff.add(bell);torso.add(ruff,this.wear.neck,this.wear.back);this.wear.neck.position.copy(ruff.position);this.wear.back.position.set(0,.1,-.52);
    // marshmallow legs with pink beans
    const legP=d=>{const p=se(.165,.21,.17,2.3)(d);if(p.y<-.02)p.z+=.05*smooth(0,-.2,p.y);return p},pk=plain(coat==='choc'?'#ff9fb4':'#ff7f98');
    this.legs=[[-.3,.29],[.3,.29],[-.33,-.27],[.33,-.27]].map(([x,z])=>{const l=new THREE.Group();l.position.set(x,-.19,z);const f=fur(legP,1,1,seg(34),seg(26),p=>-.12+.2*smooth(-.08,-.2,p.y),false);f.position.y=-.12;l.add(f,mesh(surface(se(.058,.045,.022,2),16,10),pk,0,-.17,.222));for(let j=-1;j<=1;j++)l.add(mesh(surface(se(.024,.026,.016,2),12,8),pk,j*.058,-.1-Math.abs(j)*.016,.228));torso.add(l);return l});
    // enormous round head; the red hood dips to a little point between the eyes
    const neck=this.neck=new THREE.Group();neck.position.set(0,.3,.22);torso.add(neck);const head=this.head=new THREE.Group();head.position.set(0,.38,.05);neck.add(head);if(baby)head.scale.setScalar(1.14);
    const headP=d=>{const p=se(.74,.575,.6,2.25)(d);p.x*=1+.09*smooth(.12,-.28,p.y);return p},headR=p=>{const f=smooth(-.05,.35,p.z),dip=.15*Math.exp(-((p.x/.12)**2))*f;return(p.y-.27+dip)*2.3+.24-Math.min(0,p.z)*1.7+smooth(.55,.75,Math.abs(p.x))*.12};
    head.add(fur(headP,.76,.59,seg(150),seg(104),headR));
    const patch=(uw,vh,off,el)=>{const P=[],N=[],T=[],I=[],A=44,B=28,f=(x,y)=>{const a=x*uw,e=el+y*vh,d=new V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));return headP(d.clone()).addScaledVector(d,off)};
      for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const x=i/A*2-1,y=j/B*2-1,p=f(x,y),n=f(x+.01,y).sub(p).cross(f(x,y+.01).sub(p)).normalize();P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);T.push(x*.5+.5,y*.5+.5)}
      for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g};
    this.face=new Face(baby?.5:1);this.visor=mesh(store.patch||(store.patch=patch(.98,.56,.012,-.06)),squishy(new THREE.MeshStandardNodeMaterial({map:this.face.tex,transparent:true,roughness:.22,envMapIntensity:.45,depthWrite:false}),true));this.visor.castShadow=false;this.visor.renderOrder=3;head.add(this.visor);
    // muzzle puffs, button nose, smile, whiskers
    for(const s of[-1,1])head.add(mesh(surface(se(.115,.085,.08,2.1),26,18),plain('#fff8f2'),s*.074,-.205,.566));
    head.add(mesh(surface(d=>{const p=se(.05,.034,.032,2.2)(d);p.x*=1+p.y*7;return p},20,14),soft({color:'#ff4f74',roughness:.18},.4,true),0,-.142,.641));
    const line=soft({color:'#4a1d33'},0,true);for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([[0,-.178,.653],[s*.012,-.21,.651],[s*.052,-.238,.643],[s*.096,-.218,.627]].map(p=>new V3(...p)));head.add(mesh(new THREE.TubeGeometry(c,16,.0085,7),line,0,0,0,false));
      for(let i=0;i<3;i++){const w=new THREE.CatmullRomCurve3([new V3(s*.5,-.17-i*.055,.42),new V3(s*.72,-.14-i*.075,.43),new V3(s*.92,-.16-i*.1,.38)]);head.add(mesh(new THREE.TubeGeometry(w,12,.006,5),plain('#ffffff'),0,0,0,false))}}
    const jaw=this.jaw=new THREE.Group();jaw.position.set(0,-.285,.44);jaw.add(mesh(surface(se(.088,.045,.09,2.2),24,14),plain('#fff3e6'),0,-.012,.085),mesh(surface(se(.066,.026,.072,2.2),20,12),soft({color:'#8c2145'},0,true),0,.018,.09,false));head.add(jaw);
    this.tongue=mesh(surface(se(.045,.02,.07,2.2),16,10),soft({color:'#ff7f9b',roughness:.4},.2,true),0,.03,.1,false);jaw.add(this.tongue);
    // soft triangle ears
    const earP=(a,b,c)=>d=>{const p=se(a,b,c,2.05)(d),t=(p.y+b)/(2*b);p.x*=1.28-1.0*t**1.35;p.y+=b;p.z-=t*t*.04;return p};
    this.ears=[-1,1].map(s=>{const e=new THREE.Group();e.position.set(s*.43,.31,-.02);e.add(fur(earP(.225,.2,.085),1,1,seg(36),seg(28),p=>.45+p.y*1.6,false),mesh(surface(earP(.145,.14,.05),28,20),plain('#ffc2c8'),0,.035,.062));head.add(e);return{o:e,s,z:new Spring(90,8),x:new Spring(90,8)}});
    // strawberry leaves on top, with a curly stalk and one little blossom
    const cal=this.calyx=new THREE.Group();cal.position.set(0,.575,0);for(let i=0;i<8;i++){const l=mesh(leafGeo(i%2?.36:.44,.135,.4,.2),leafM,0,.035,0);l.rotation.y=i/8*TAU+.2;cal.add(l)}
    cal.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,0,0],[.01,.11,0],[.05,.2,.01],[.13,.24,.02]].map(p=>new V3(...p))),14,.028,9),leafM));if(!baby){const b=blossom(.12);b.traverse(m=>{if(m.isMesh)m.material=plain('#'+m.material.color.getHexString())});b.position.set(-.24,.03,.3);b.rotation.set(.6,0,.4);cal.add(b)}
    this.hat=this.wear.hat;this.hat.position.set(0,.56,.02);this.wear.face.position.set(0,-.045,.62);head.add(cal,this.hat,this.wear.face);
    const W=new Set(Object.values(this.wear)),E=new Set(this.ears.map(e=>e.o));
    if(baby){for(const l of this.legs)fuse(l,M.skin);fuse(jaw,M.skin);fuse(cal,M.skin);fuse(ruff,M.skin);const h=fuse(head,M.skin,new Set([jaw,cal,this.visor,...W])),t=fuse(torso,M.skin,new Set([neck,ruff,...this.legs,...W]));head.add(this.shell(h.geometry));torso.add(this.shell(t.geometry));for(const e of this.ears)e.still=true}
    else{const F=new Set(this.fuzz);for(const l of this.legs)bake(l,F);for(const e of this.ears)bake(e.o,F);bake(jaw,new Set([this.tongue]));bake(cal);bake(ruff);bake(head,new Set([jaw,cal,this.visor,...W,...E,...F]))}
    // a plump tail that follows on springs and ends in a berry
    this.chain=Array.from({length:7},()=>this.pos.clone());const R=this.tR=baby?16:34,Q=this.tQ=baby?10:20,n=(R+1)*(Q+1),tg=this.tailG=new THREE.BufferGeometry(),ix=[],sa=[],sb=[],tt=[];
    for(let i=0;i<=R;i++)for(let j=0;j<=Q;j++){const t=i/R,an=j/Q*TAU;tt.push(-.12+.16*smooth(.35,.6,t)+smooth(.6,.68,t)*.45+smooth(.8,1,t)*.3);sa.push(Math.sin(an),Math.cos(an),t*1.25,smooth(.7,.73,t)*smooth(.985,.95,t));sb.push(.15,99);if(i<R&&j<Q){const a=i*(Q+1)+j,b=a+Q+1;ix.push(a,b,a+1,b,b+1,a+1)}}
    for(const k of['position','normal','color'])tg.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3));tg.setAttribute('seedA',new THREE.Float32BufferAttribute(sa,4));tg.setAttribute('seedB',new THREE.Float32BufferAttribute(sb,2));tg.setIndex(ix);tones.push([tg,tt]);this.tint(tg,tt);
    const tm=mesh(tg,M.skin);tm.frustumCulled=false;scene.add(tm);this.tail=[tm];this.curve=new THREE.CatmullRomCurve3(this.chain);
    this.T={};this.P={...EMPTY};this.look=null;this.sq=new Spring(220,13);this.wagT=Math.random()*9;this.blinkT=2;this.flipA=0;this.rollA=0;this.spin=0;this.fxPrism=0;this.fxFreeze=0;this.hug=new Spring(150,9);this.hugT=0;this.kneadT=Math.random()*9;this.pop=new Spring(170,11,1);this.popT=1;this.quality(12)}
  shell(g){const f=new THREE.Mesh(g,this.M.fuzz);f.castShadow=false;f.receiveShadow=true;f.renderOrder=2;f.raycast=()=>{};this.fuzz.push(f);return f}
  quality(n){const c=this.baby?Math.round(n/2):n;for(const f of this.fuzz){f.count=Math.max(1,c);f.visible=c>0}}
  tint(g,t){const c=new THREE.Color(),{a,b,milk,cream}=this.pal,A=C(a),B=C(b),M=C(milk),K=C(cream),col=g.attributes.color;for(let i=0;i<t.length;i++){const r=t[i];c.copy(K).lerp(M,smooth(-.12,.2,r)).lerp(A,smooth(.14,.28,r)).lerp(B,smooth(.5,1.2,r)*.6);col.setXYZ(i,c.r,c.g,c.b)}col.needsUpdate=true}
  dye(coat){this.coat=COAT[coat]?coat:'berry';this.pal=COAT[this.coat];this.M.seed.value.set(...this.pal.seed);for(const[g,t]of this.tones)this.tint(g,t)}
  leave(){this.scene.remove(this.root,...this.tail)}
  // targets are reset each frame, behaviour fills them, then the pose eases there
  begin(){this.T={...EMPTY};this.look=null;this.mood='open'}
  jump(v){if(this.air)return;this.vy=v;this.air=true;this.sq.v=5}
  mouth(o=new V3()){return this.head.localToWorld(o.set(0,-.25,.7))}
  headPos(o=new V3()){return this.head.getWorldPosition(o)}
  topPos(o=new V3()){return this.head.localToWorld(o.set(0,.58,0))}
  bodyPos(o=new V3()){return this.torso.getWorldPosition(o)}
  show(v){this.hidden=!v;this.root.visible=v;for(const m of this.tail)m.visible=v}
  ahead(d,o=new V3()){return o.set(this.pos.x+Math.sin(this.yaw)*d,0,this.pos.z+Math.cos(this.yaw)*d)}
  update(dt,t,floor){const P=this.P,T=this.T;const Z=this.z;if(!this.baby){this.fxPrism=Math.max(0,this.fxPrism-dt);this.fxFreeze=Math.max(0,this.fxFreeze-dt);U.prism.value=damp(U.prism.value,this.fxPrism>0?.92:0,4,dt);U.freeze.value=damp(U.freeze.value,this.fxFreeze>0?.5:0,5,dt)}
    for(const k in P)P[k]=damp(P[k],T[k]||0,k==='jaw'?26:k==='y'?5:9,dt);
    // jump physics
    const g=floor;let landed=false;if(this.air){this.vy-=15*dt;this.y+=this.vy*dt;if(this.y<=0&&this.vy<0){landed=this.vy;this.y=0;this.air=false;this.vy=0;this.sq.v-=6}}
    this.ground=this.ground===undefined?g:damp(this.ground,g,18,dt);this.pos.y=this.ground;
    const v=this.speed,run=smooth(1.6*Z,3.2*Z,v);this.phase+=v*dt*lerp(7.2,4.6,run)/Z**.75;const mv=clamp(v/1.1/Z),ph=this.phase,bob=Math.abs(Math.sin(ph))*mv*lerp(.055,.13,run);
    const breathe=Math.sin(t*2.1)*.012*(1-mv),sq=this.sq.step(0,dt);
    this.root.position.set(this.pos.x,this.pos.y+this.y+(P.y+bob+.2*P.belly)*Z,this.pos.z);this.root.rotation.y=this.yaw+this.spin;const pop=this.pop.step(this.popT,dt);this.root.scale.setScalar(Math.max(.001,pop*Z));
    this.flip.rotation.set(this.flipA,0,this.rollA+P.belly*1.36);const hug=this.hug.step(this.hugT,dt);this.flip.scale.set((1-sq*.5+breathe)*(1-hug*.34),(1+sq+P.stretch*.05-breathe*.5)*(1+hug*.2),(1-sq*.5+breathe)*(1+hug*.16));
    const sit=P.sit,lie=P.lie,tp=-.5*sit+P.pitch+Math.sin(ph*2+.6)*.1*mv*run;
    this.torso.position.y=.5-.12*sit-.2*lie;this.torso.position.z=-.04*sit;this.torso.rotation.set(tp,Math.sin(ph)*.05*mv,P.roll+Math.sin(ph)*.045*mv);
    this.kneadT+=dt*7.5;this.legs.forEach((l,i)=>{const front=i<2,off=run>.5?(front?0:Math.PI*.9)+(i%2)*.5:(i===0||i===3?0:Math.PI),a=Math.sin(ph+off),lift=Math.max(0,Math.cos(ph+off))*.075*mv;let rx=-tp-a*lerp(.55,.95,run)*(this.moon?1:mv);
      rx+=front?-1.42*lie:-1.12*sit-1.3*lie;if(this.y>.05&&!lie)rx+=front?-.6:.7;if(i===1){rx-=P.paw*(1.9+Math.sin(t*13)*.28*P.paw)}if(i===0&&P.stretch)rx-=.9*P.stretch;if(i===1&&P.stretch)rx-=.9*P.stretch;
      const kn=front?Math.max(0,Math.sin(this.kneadT+(i?Math.PI:0)))*P.knead:0;rx-=kn*.55;if(P.belly>.1)rx+=(front?-1:1)*.35*P.belly+Math.sin(t*5+i*1.7)*.22*P.belly;
      l.rotation.set(rx,0,(i%2?1:-1)*(.04+.22*lie+(front?0:.2*sit)));l.position.y=-.17+lift+(i===1?P.paw*.1:0)+(front?0:.05*sit)+kn*.09-.03*lie});
    // head tracks what it cares about
    if(this.look){const h=this.headPos(this._h||(this._h=new V3())),dx=this.look.x-h.x,dz=this.look.z-h.z,dy=this.look.y-h.y;T.hy=clamp(angDiff(this.yaw,Math.atan2(dx,dz)),-1.05,1.05);T.hx+=clamp(-Math.atan2(dy,Math.hypot(dx,dz)),-.55,.6);T.hy=T.hy||0;P.hy=damp(P.hy,T.hy,7,dt);P.hx=damp(P.hx,T.hx,7,dt)}
    this.neck.rotation.set(P.hx-tp*.85-bob*.4,P.hy,P.hz-P.belly*.28,'YXZ');this.neck.position.y=.3-.1*lie;this.jaw.visible=P.jaw>.05||P.blep>.05;this.jaw.rotation.x=P.jaw*.75;this.jaw.position.y=-.27-P.jaw*.03;this.tongue.position.z=.1+P.blep*.075;this.tongue.position.y=.03-P.blep*.012;this.tongue.rotation.x=P.blep*.5;
    // face
    const F=this.face;F.mood=this.mood;this.blinkT-=dt;if(this.blinkT<0)this.blinkT=1.6+Math.random()*3.6;F.blink=this.blinkT<.16?1-Math.abs(this.blinkT-.08)/.08:0;F.lx=clamp(P.hy*1.1,-1,1);F.ly=clamp(P.hx*1.2,-1,1);F.blush=damp(F.blush,.45+P.cheek*.6,5,dt);F.draw(t);
    // ears lag behind motion
    const yawV=angDiff(this.py??this.yaw,this.yaw)/Math.max(dt,.001);this.py=this.yaw;
    if(!this.baby)for(const e of this.ears){e.o.rotation.z=-e.s*(.34+P.ear*.75)+e.z.step(clamp(yawV*.05,-.5,.5),dt);e.o.rotation.x=e.x.step(-.08-v*.09-clamp(this.vy*.07,-.6,.6)+P.ear*.25+Math.sin(t*1.3+e.s)*.03,dt)}
    // tail: a chain of springs, skinned every frame
    this.wagT+=dt*(1.6+P.wag*2.6);const w=this._w||(this._w=new V3()),ch=this.chain;for(let i=0;i<ch.length;i++){const k=i/(ch.length-1),wag=Math.sin(this.wagT-k*2.6)*(.08+.13*P.wag)*k*1.5;w.set(wag+.42*lie*k*k,-.06+k*.62*(1-lie)+Math.sin(k*3.1)*.12,-.5-.62*Math.sin(k*2.1)*(1-.25*k)+.5*k*k*lie);this.torso.localToWorld(w);w.y=Math.max(w.y,this.ground+.12*Z);const a=i?1-Math.exp(-dt*(34-i*3.6)):1;if(ch[i].distanceToSquared(w)>4*Z*Z)ch[i].copy(w);ch[i].lerp(w,a)}
    {const g=this.tailG,pp=g.attributes.position.array,nn=g.attributes.normal.array,c=this._c||(this._c=new V3()),d=this._d||(this._d=new V3()),nx=this._n||(this._n=new V3()),bx=this._b||(this._b=new V3());let o=0;for(let i=0;i<=this.tR;i++){const k=i/this.tR;this.curve.getPoint(k,c);this.curve.getTangent(k,d);nx.set(0,1,.001).cross(d).normalize();bx.copy(d).cross(nx).normalize();
      let r=.098+.03*Math.sin(k*3.14);if(k>.62){const b=(k-.62)/.38;r=lerp(r,.172*Math.sqrt(Math.max(0,1-(b*1.5-.5)**2))*(1-.22*b),smooth(0,.16,b))}if(i===this.tR)r=0;r*=Math.max(.001,pop)*Z;
      for(let j=0;j<=this.tQ;j++){const a=j/this.tQ*TAU,ca=Math.cos(a),sa=Math.sin(a);const X=nx.x*ca+bx.x*sa,Y=nx.y*ca+bx.y*sa,Z=nx.z*ca+bx.z*sa;pp[o]=c.x+X*r;pp[o+1]=c.y+Y*r;pp[o+2]=c.z+Z*r;const e=i===this.tR?1:0;nn[o]=X*(1-e)+d.x*e;nn[o+1]=Y*(1-e)+d.y*e;nn[o+2]=Z*(1-e)+d.z*e;o+=3}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}
    return landed}
}
