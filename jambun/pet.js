import * as THREE from 'three';
import {Mouth,carve,bald,SMILE} from './mouth.js';
import {TAU,V3,clamp,lerp,damp,smooth,angDiff,Spring,se,surface,mat,mesh,bake} from './util.js';
import {U,LAYER} from './gfx.js';
import {squishy,plush} from './squish.js';
import {coatPaint,seedy,leafGeo,blossom,fuse,LEAF} from './berry.js';
import {COAT} from './face.js';
const C=h=>new THREE.Color(h),PLUSH='plush';
export {COAT};

// ---------- a hand-drawn face: big shiny eyes, blush and brows on one see-through sheet
const FW=640,FH=360;
class Face{constructor(k=1){this.k=k;this.c=document.createElement('canvas');this.c.width=FW*k;this.c.height=FH*k;this.x=this.c.getContext('2d');this.tex=new THREE.CanvasTexture(this.c);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;this.mood='open';this.lx=0;this.ly=0;this.blink=0;this.key='';this.blush=.55}
  draw(t){const m=this.mood,lx=Math.round(this.lx*14),ly=Math.round(this.ly*10),bl=Math.round(this.blink*6)/6,an=/star|dizzy|love|fright/.test(m)?Math.floor(t*12):0,key=[m,lx,ly,bl,an,Math.round(this.blush*8)].join();if(key===this.key)return;this.key=key;const x=this.x,all=m;x.setTransform(this.k,0,0,this.k,0,0);x.clearRect(0,0,FW,FH);
    for(const s of[-1,1]){const m=all==='wink'?(s<0?'happy':'open'):all;const cx=FW/2+s*152,cy=182;
      const g=x.createRadialGradient(cx+s*68,cy+96,4,cx+s*68,cy+96,62);g.addColorStop(0,`rgba(255,92,120,${.75*this.blush+.15})`);g.addColorStop(1,'rgba(255,110,130,0)');x.fillStyle=g;x.fillRect(cx+s*68-64,cy+32,128,128);
      x.strokeStyle='rgba(226,70,100,.75)';x.lineWidth=5;x.lineCap='round';for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(cx+s*68+i*15+4,cy+88);x.lineTo(cx+s*68+i*15-4,cy+104);x.stroke()}
      x.save();x.translate(cx,cy);x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle='#4a1d33';x.lineWidth=15;
      if(m==='happy'){x.beginPath();x.moveTo(-44,20);x.quadraticCurveTo(0,-48,44,20);x.stroke()}
      else if(m==='closed'||(bl>.8&&/open|focus|wow|sad/.test(m))){x.beginPath();x.moveTo(-42,2);x.quadraticCurveTo(0,40,42,2);x.stroke();x.lineWidth=8;x.beginPath();x.moveTo(s*40,4);x.lineTo(s*56,-4);x.moveTo(s*31,14);x.lineTo(s*45,14+8);x.stroke()}
      else if(m==='squish'){x.beginPath();x.moveTo(-s*-34,-30);x.lineTo(-s*30,2);x.lineTo(s*34,32);x.stroke()}
      else if(m==='love'){const k=1+.08*Math.sin(t*9);x.scale(k,k);x.fillStyle='#ff3f68';x.beginPath();x.moveTo(0,56);x.bezierCurveTo(-96,-14,-46,-78,0,-30);x.bezierCurveTo(46,-78,96,-14,0,56);x.fill();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(-24,-22,12,9,-.6,0,7);x.fill()}
      else if(m==='dizzy'){x.lineWidth=9;x.beginPath();for(let a=0;a<15;a+=.3){const r=a*3.4;x.lineTo(Math.cos(a*s-t*5)*r,Math.sin(a*s-t*5)*r)}x.stroke()}
      else{const eek=m==='fright',wow=m==='wow'||m==='star'||eek,half=m==='sleepy',w=wow?68:62,h=(wow?78:72)*(1-bl*.9);
        x.beginPath();x.ellipse(0,0,w,h,0,0,7);x.fill();x.save();x.clip();
        const ir=x.createLinearGradient(0,-h,0,h);ir.addColorStop(0,'#4a1d33');ir.addColorStop(.45,'#7d2748');ir.addColorStop(1,'#ff7a93');x.fillStyle=ir;x.beginPath();x.ellipse(lx*.6,ly*.6+4,w*.9,h*.92,0,0,7);x.fill();
        x.fillStyle='#35122a';if(eek){/* scared stiff: big bright eyes with small dark pupils that tremble */x.fillStyle='#fffaf7';x.beginPath();x.ellipse(0,2,w*.86,h*.88,0,0,7);x.fill();const j=an*2.4,X=lx*1.6+Math.sin(j*3.1)*2.4,Y=ly*1.3+4+Math.cos(j*2.3)*2;x.fillStyle='#8c2a50';x.beginPath();x.ellipse(X,Y,w*.46,h*.44,0,0,7);x.fill();x.fillStyle='#35122a';x.beginPath();x.ellipse(X,Y,w*.35,h*.34,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.ellipse(X-10,Y-12,10,12,-.3,0,7);x.fill();x.beginPath();x.arc(X+11,Y+10,5,0,7);x.fill()}else{x.beginPath();x.ellipse(lx,ly,w*(wow?.62:.5),h*(wow?.66:.58),0,0,7);x.fill()}
        if(m==='star'){x.fillStyle='#ffe27a';x.beginPath();for(let i=0;i<10;i++){const r=i%2?13:31,a=i/10*TAU-1.57+t*.7;x.lineTo(lx+Math.cos(a)*r,ly+Math.sin(a)*r)}x.fill()}
        if(!eek){x.fillStyle='#fff';x.beginPath();x.ellipse(-21+lx*.5,-30*(1-bl)+ly*.5,21,25*(1-bl*.8),-.3,0,7);x.fill();x.beginPath();x.arc(25+lx*.5,20+ly*.5,11,0,7);x.fill();x.globalAlpha=.65;x.beginPath();x.arc(-17+lx*.5,38+ly*.4,7,0,7);x.fill();x.globalAlpha=1}
        if(half){x.fillStyle='#fff0e2';x.fillRect(-70,-80,140,74);x.fillStyle='#4a1d33';x.fillRect(-70,-12,140,12)}if(m==='focus'){x.fillStyle='#fff0e2';x.beginPath();x.moveTo(-s*70,-34);x.lineTo(s*70,-66);x.lineTo(s*70,-110);x.lineTo(-s*70,-110);x.fill()}
        x.restore();x.lineWidth=11;x.beginPath();x.ellipse(0,0,w,h,0,Math.PI*(half?1.02:1.08),Math.PI*(half?1.98:1.92));if(!half)x.stroke();
        x.lineWidth=8;x.beginPath();x.moveTo(s*(w-8),-h*.55);x.lineTo(s*(w+13),-h*.8);x.moveTo(s*(w-1),-h*.28);x.lineTo(s*(w+17),-h*.42);x.stroke();
        if(eek){x.lineWidth=10;x.beginPath();x.moveTo(-s*30,-h-30);x.quadraticCurveTo(s*4,-h-28,s*30,-h-12);x.stroke()}if(m==='sad'){x.lineWidth=9;x.beginPath();x.moveTo(-s*34,-h-22);x.lineTo(s*22,-h-8);x.stroke();x.fillStyle='rgba(190,235,255,.95)';x.beginPath();x.ellipse(s*24,h-6,10,13,0,0,7);x.fill()}}
      x.restore()}
    this.tex.needsUpdate=true}}

// how high she stands, where each leg joins (front left, front right, back left, back right) and where each paw rests: standing, sitting and lying down
const TALL=.65,HIPS=[[-.28,-.14,.36],[.28,-.14,.36],[-.32,-.15,-.34],[.32,-.15,-.34]],STAND=[[.275,.4],[.325,-.39]],SIT=[[.17,.38],[.43,.02]],LIE=[[.21,.56],[.48,-.18]];
// how real cats go. at: when each paw comes down (front left, front right, back left, back right) as a part of one round,
// duty: how much of the round it stays down. Walking, back left is followed by front left; trotting, they go in diagonal
// pairs; running, the back pair pushes and the front pair lands. up/down: from which pace she changes over
const GAIT=[{at:[.22,.72,0,.5],duty:.65,lift:.075,bend:.06,stride:f=>.73*Math.max(.3,f)**.41,up:2,sway:1,bob:.015},{at:[.52,.02,0,.5],duty:.46,lift:.1,bend:.08,stride:f=>.69+.156*f,down:1.7,up:3.7,upB:2.9,sway:.55,bob:.02},{at:[.5,.63,0,.08],duty:.36,lift:.15,bend:.13,stride:f=>.98+.21*f,down:3.3,downB:2.5,sway:.3,bob:0}];
// where the tail goes: held up behind her, or curled round her on the floor
const TAIL=[[0,.12,-.42],[0,.22,-.68],[0,.41,-.85],[0,.61,-.91],[0,.82,-.86],[0,.98,-.75],[0,1.07,-.61]],STREAM=[[0,.12,-.42],[0,.2,-.67],[0,.26,-.92],[0,.31,-1.11],[0,.37,-1.31],[0,.43,-1.5],[0,.5,-1.67]],MAST=[[0,.12,-.42],[0,.27,-.63],[0,.52,-.71],[0,.72,-.74],[0,.93,-.76],[0,1.13,-.74],[0,1.31,-.7]],CURL=[0,0,[.2,.13,-.88],[.48,.125,-.87],[.71,.125,-.68],[.83,.13,-.44],[.85,.15,-.2]];
const TUCK=[0,[0,.42,-.72],[.03,.62,-.8],[.08,.82,-.82],[.14,1.0,-.8],[.2,1.15,-.74],[.24,1.25,-.64]];
const _m=new THREE.Matrix4(),_i=new THREE.Matrix4(),_q=new THREE.Quaternion(),_r=new THREE.Quaternion(),_e=new THREE.Euler(),_f=new V3(),_g=new V3(),_u=new V3(),DOWN=new V3(0,-1,0),fr=x=>x-Math.floor(x);
const _t=new V3(),_ta=[0,0,0];
const EMPTY={y:0,pitch:0,roll:0,sq:0,hx:0,hy:0,hz:0,sit:0,lie:0,jaw:0,ear:0,paw:0,wag:1,stretch:0,knead:0,belly:0,cheek:0,blep:0,tuck:0,mast:0,hold:0,limp:0,grab:0,puff:0};
// a kitten who is carried by the scruff lets everything hang
const HANG=[[0,.12,-.42],[0,.12,-.64],[0,.0,-.82],[0,-.2,-.88],[0,-.4,-.82],[0,-.56,-.7],[0,-.66,-.52]];
const store={}; // babies of the same colour share their shapes
export class Pet{
  constructor(scene,o={}){const{z=1,baby=false,coat='berry',pitch=1}=o;this.scene=scene;this.z=z;this.baby=baby;this.pitch=pitch;this.pos=new V3(0,0,.6);this.yaw=.25;this.y=0;this.vy=0;this.speed=0;this.phase=Math.random()*6;this.air=false;this.pal=COAT[coat]||COAT.berry;this.coat=coat;
    const D=baby?.5:1,seg=n=>Math.round(n*D),root=this.root=new THREE.Group(),flip=this.flip=new THREE.Group(),rig=new THREE.Group();flip.position.y=.55;rig.position.y=-.55;root.add(flip);flip.add(rig);scene.add(root);
    const soft=(o,rim=.45,flat=baby)=>squishy(mat({roughness:.85,...o},rim,true),flat),cache={},plain=c=>cache[c]||(cache[c]=soft({color:c,roughness:.6},.4,true));
    // the coat: cream melting into strawberry, with golden seeds and a layer of plush
    const key=baby?coat:'mum',M=store[key]||(store[key]=(()=>{const seed={value:new THREE.Vector3(...this.pal.seed)},my=m=>{if(m)m.seedK=seed.value;return m},paint=coatPaint();return{seed,skin:my(soft({vertexColors:true,paint},.3)),fuzz:my(plush(paint,baby?6:12,baby?.05:.042,baby?60:84,baby)),brush:my(baby?null:plush(paint,12,.042,84,false,true))}})());this.M=M;this.fuzz=[];
    const tones=this.tones=[],k=baby?.62:1,furG=(P,a,b,sg,rg,red,on=true)=>{const g=surface(P,sg,rg),p=g.attributes.position,t=new Float32Array(p.count),v=new V3();for(let i=0;i<p.count;i++)t[i]=red(v.fromBufferAttribute(p,i));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(p.count*3),3));seedy(g,a,b,on?(p,i)=>smooth(.3,.42,t[i]):null,k);tones.push([g,t]);this.tint(g,t);return g};
    // a skin mesh, plus a coarser copy that carries the fuzz
    const fur=(P,a,b,sg,rg,red,on)=>{const m=mesh(furG(P,a,b,sg,rg,red,on),M.skin);if(!baby){const f=this.shell(furG(P,a,b,Math.round(sg*.55),Math.round(rg*.55),red,on));m.add(f)}return m};
    const torso=this.torso=new THREE.Group();torso.position.y=TALL;rig.add(torso);this.rig=rig;
    // a chubby loaf on four legs: round chest, a tummy that sags a little, and a soft thigh each side
    const bodyP=d=>{const p=se(.52,.43,.615,2.2)(d),x=Math.abs(p.x);p.x*=1+.1*smooth(.1,-.28,p.y)+.05*smooth(.1,-.4,p.z)-.07*smooth(.25,.6,p.z);p.x+=Math.sign(p.x)*.05*Math.exp(-(((p.z+.34)/.2)**2)-(((p.y+.1)/.22)**2))*smooth(.22,.44,x);if(p.y<0)p.y-=.025*(1-(p.z/.63)**2)*smooth(0,-.3,p.y);return p},bodyR=p=>.47+p.y*1-smooth(.2,.55,p.z)*smooth(.44,.16,Math.abs(p.x))*.6;
    this.barrel=[fur(bodyP,.62,.55,seg(120),seg(84),bodyR)];torso.add(this.barrel[0]);this.tum=0;
    // leaf collar with a blossom bell: the neckwear she is born with
    this.wear={neck:new THREE.Group(),back:new THREE.Group(),hat:new THREE.Group(),face:new THREE.Group()};const leafM=soft({color:LEAF,roughness:.7},.45);
    const ruff=this.ruff=new THREE.Group();ruff.position.set(0,.2,.33);ruff.rotation.x=.62;for(let i=0;i<9;i++){const a=i/9*TAU+.17,l=mesh(leafGeo(.34,.13,-.05,.12),leafM,Math.sin(a)*.43,0,Math.cos(a)*.43);l.rotation.set(.95,a,0,'YXZ');ruff.add(l)}
    const bell=blossom(.12);bell.traverse(m=>{if(m.isMesh)m.material=plain('#'+m.material.color.getHexString())});bell.position.set(0,0,.5);bell.rotation.x=.75;ruff.add(bell);torso.add(ruff,this.wear.neck,this.wear.back);this.wear.neck.position.copy(ruff.position);this.wear.neck.rotation.copy(ruff.rotation);this.wear.back.position.set(0,.36,-.12);
    // four marshmallow legs. Each has a soft limb that reaches from the hip to wherever its paw is, and a round mitten paw with toes and pink beans underneath
    const limbP=d=>{const p=se(.15,.29,.165,2.3)(d);p.y-=.18;return p},pawP=d=>{const p=se(.165,.118,.195,2.35)(d);p.z+=.045;if(p.y<0)p.y*=.86;p.z-=.02*smooth(.1,.2,p.z)*(.5+.5*Math.cos(p.x*76))*smooth(.09,0,p.y);p.y+=.1;return p},pk=plain(coat==='choc'?'#ff9fb4':'#ff7f98'),toe=plain('#eba7a4');
    this.legs=HIPS.map(([x,y,z],i)=>{const l=new THREE.Group(),limb=new THREE.Group(),paw=new THREE.Group();l.position.set(x,y,z);limb.add(fur(limbP,1,1,seg(34),seg(26),p=>.36+(p.y+.1)*1.35,false));paw.add(fur(pawP,1,1,seg(44),seg(30),()=>-.1,false));
      for(const j of[-1,1])paw.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[j*.045,.135,.2],[j*.047,.1,.232],[j*.047,.055,.236]].map(p=>new V3(...p))),8,.0075,6),toe,0,0,0,false));
      paw.add(mesh(surface(se(.07,.02,.055,2),16,10),pk,0,.002,.0));for(const j of[-1.5,-.5,.5,1.5])paw.add(mesh(surface(se(.026,.018,.03,2),12,8),pk,j*.058,.006,.128-Math.abs(j)*.014));l.add(limb,paw);l.userData={limb,paw,side:i%2?1:-1,front:i<2};torso.add(l);return l});
    // enormous round head; the red hood dips to a little point between the eyes
    const neck=this.neck=new THREE.Group();neck.position.set(0,.2,.36);torso.add(neck);const head=this.head=new THREE.Group();head.position.set(0,.36,.14);neck.add(head);if(baby)head.scale.setScalar(1.14);
    const headP=d=>{const p=se(.74,.575,.6,2.25)(d);p.x*=1+.09*smooth(.12,-.28,p.y);return carve(p)},headR=p=>{const f=smooth(-.05,.35,p.z),dip=.15*Math.exp(-((p.x/.12)**2))*f;return(p.y-.27+dip)*2.3+.24-Math.min(0,p.z)*1.7+smooth(.55,.75,Math.abs(p.x))*.12};
    {const h=fur(headP,.76,.59,seg(150),seg(104),headR);head.add(h);h.traverse(o=>{const g=o.geometry;if(!g)return;const p=g.attributes.position,a=g.attributes.seedA,v=new V3();for(let i=0;i<p.count;i++)a.array[i*4+1]+=75*bald(v.fromBufferAttribute(p,i));const c=g.attributes.color,k=g.userData.ao=new Float32Array(p.count);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);k[i]=1-.2*bald(v);c.setXYZ(i,c.getX(i)*k[i],c.getY(i)*k[i]*(.92+.08*k[i]),c.getZ(i)*k[i])}})}
    const patch=(uw,vh,off,el)=>{const P=[],N=[],T=[],I=[],A=44,B=28,f=(x,y)=>{const a=x*uw,e=el+y*vh,d=new V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));return headP(d.clone()).addScaledVector(d,off)};
      for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const x=i/A*2-1,y=j/B*2-1,p=f(x,y),n=f(x+.01,y).sub(p).cross(f(x,y+.01).sub(p)).normalize();P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);T.push(x*.5+.5,y*.5+.5)}
      for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g};
    this.face=new Face(baby?.5:1);this.visor=mesh(store.patch||(store.patch=patch(.98,.56,.012,-.06)),squishy(new THREE.MeshStandardNodeMaterial({map:this.face.tex,transparent:true,roughness:.22,envMapIntensity:.45,depthWrite:false}),true));this.visor.castShadow=false;this.visor.renderOrder=3;head.add(this.visor);
    // muzzle puffs, button nose, smile, whiskers
    for(const s of[-1,1])head.add(mesh(surface(se(.115,.073,.08,2.1),26,18),plain('#fff8f2'),s*.074,-.191,.566));
    head.add(mesh(surface(se(.04,.034,.05,2.1),16,12),plain('#fff8f2'),0,-.22,.561));
    head.add(mesh(surface(d=>{const p=se(.05,.034,.032,2.2)(d);p.x*=1+p.y*7;return p},20,14),soft({color:'#ff4f74',roughness:.18},.4,true),0,-.142,.641));
    const line=soft({color:'#4a1d33'},0,true);for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3(SMILE.map(([x,y,z])=>new V3(s*x,y,z)));head.add(mesh(new THREE.TubeGeometry(c,24,.0085,7),line,0,0,0,false));
      for(let i=0;i<3;i++){const w=new THREE.CatmullRomCurve3([new V3(s*.5,-.17-i*.055,.42),new V3(s*.72,-.14-i*.075,.43),new V3(s*.92,-.16-i*.1,.38)]);head.add(mesh(new THREE.TubeGeometry(w,12,.006,5),plain('#ffffff'),0,0,0,false))}}
    this.mouthM=new Mouth(store.mouth||(store.mouth=soft({vertexColors:true,roughness:.5,side:THREE.DoubleSide},.12,true)));const maw=this.mouthM.mesh;head.add(maw);
    // soft triangle ears
    const earP=(a,b,c)=>d=>{const p=se(a,b,c,2.05)(d),t=(p.y+b)/(2*b);p.x*=1.28-1.0*t**1.35;p.y+=b;p.z-=t*t*.04;return p};
    this.ears=[-1,1].map(s=>{const e=new THREE.Group();e.position.set(s*.43,.31,-.02);e.add(fur(earP(.225,.2,.085),1,1,seg(36),seg(28),p=>.45+p.y*1.6,false),mesh(surface(earP(.145,.14,.05),28,20),plain('#ffc2c8'),0,.035,.062));head.add(e);return{o:e,s,z:new Spring(90,8),x:new Spring(90,8)}});
    // strawberry leaves on top, with a curly stalk and one little blossom
    const cal=this.calyx=new THREE.Group();cal.position.set(0,.575,0);for(let i=0;i<8;i++){const l=mesh(leafGeo(i%2?.36:.44,.135,.4,.2),leafM,0,.035,0);l.rotation.y=i/8*TAU+.2;cal.add(l)}
    cal.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,0,0],[.01,.11,0],[.05,.2,.01],[.13,.24,.02]].map(p=>new V3(...p))),14,.028,9),leafM));if(!baby){const b=blossom(.12);b.traverse(m=>{if(m.isMesh)m.material=plain('#'+m.material.color.getHexString())});b.position.set(-.24,.03,.3);b.rotation.set(.6,0,.4);cal.add(b)}
    this.hat=this.wear.hat;this.hat.position.set(0,.56,.02);this.wear.face.position.set(0,-.045,.62);head.add(cal,this.hat,this.wear.face);
    const W=new Set(Object.values(this.wear)),E=new Set(this.ears.map(e=>e.o));
    this.fluff=baby?[]:this.legs.map(l=>l.userData.paw.children[0].children[0]);
    if(baby){for(const l of this.legs){fuse(l.userData.limb,M.skin);fuse(l.userData.paw,M.skin)}fuse(cal,M.skin);fuse(ruff,M.skin);const h=fuse(head,M.skin,new Set([maw,cal,this.visor,...W])),t=fuse(torso,M.skin,new Set([neck,ruff,...this.legs,...W]));head.add(this.shell(h.geometry));const ts=this.shell(t.geometry);torso.add(ts);this.barrel=[t,ts];for(const e of this.ears)e.still=true}
    else{const F=new Set(this.fuzz);for(const l of this.legs)bake(l.userData.paw,F);for(const e of this.ears)bake(e.o,F);bake(cal);bake(ruff);bake(head,new Set([maw,cal,this.visor,...W,...E,...F]))}
    this.wear.paws=this.legs.map(l=>{const g=new THREE.Group();l.userData.paw.add(g);return g});
    // a plump tail that follows on springs and ends in a berry
    this.chain=Array.from({length:7},()=>this.pos.clone());const R=this.tR=baby?16:34,Q=this.tQ=baby?10:20,n=(R+1)*(Q+1),tg=this.tailG=new THREE.BufferGeometry(),ix=[],sa=[],sb=[],tt=[],re=[];
    for(let i=0;i<=R;i++)for(let j=0;j<=Q;j++){const t=i/R,an=j/Q*TAU;tt.push(lerp(.6,-.02,smooth(.16,.5,t))+smooth(.62,.68,t)*.5+smooth(.8,1,t)*.25);re.push(t*1.3,Math.sin(an)*.13,Math.cos(an)*.13);sa.push(Math.sin(an),Math.cos(an),t*1.25,smooth(.7,.73,t)*smooth(.985,.95,t));sb.push(.15,99);if(i<R&&j<Q){const a=i*(Q+1)+j,b=a+Q+1;ix.push(a,a+1,b,b,a+1,b+1)}}
    for(const k of['position','normal','color'])tg.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3));tg.setAttribute('seedA',new THREE.Float32BufferAttribute(sa,4));tg.setAttribute('seedB',new THREE.Float32BufferAttribute(sb,2));tg.setAttribute('rest',new THREE.Float32BufferAttribute(re,3));tg.setIndex(ix);tones.push([tg,tt]);this.tint(tg,tt);
    const tm=mesh(tg,M.skin);tm.frustumCulled=false;scene.add(tm);this.tail=[tm];if(!baby){const tf=this.shell(tg);tf.material=M.brush;tf.frustumCulled=false;scene.add(tf);this.tail.push(tf)}this.curve=new THREE.CatmullRomCurve3(this.chain);
    this.side=Math.random()<.5?-1:1;this.T={};this.P={...EMPTY};this.look=null;this.sq=new Spring(220,13);this.wagT=Math.random()*9;this.blinkT=2;this.flipA=0;this.rollA=0;this.spin=0;this.fxPrism=0;this.fxFreeze=0;this.hug=new Spring(150,9);this.hugT=0;this.kneadT=Math.random()*9;this.hand=new V3();this.tip=null;this.pop=new Spring(170,11,1);this.popT=1;this.quality(12)}
  shell(g){const f=new THREE.Mesh(g,this.M.fuzz);/* the renderer would otherwise prepare the plush once more for every paw and ear: these are all alike */f.uuid=PLUSH;f.layers.set(LAYER);/* no fur in the pond's mirror */f.castShadow=false;f.receiveShadow=true;f.renderOrder=2;f.raycast=()=>{};this.fuzz.push(f);return f}
  quality(n){const c=this.baby?Math.round(n/2):n;for(const f of this.fuzz){f.count=Math.max(1,c);f.visible=c>0&&!f.off}}
  tint(g,t){const c=new THREE.Color(),{a,b,milk,cream}=this.pal,A=C(a),B=C(b),M=C(milk),K=C(cream),col=g.attributes.color,ao=g.userData.ao;for(let i=0;i<t.length;i++){const r=t[i];c.copy(K).lerp(M,smooth(-.12,.2,r)).lerp(A,smooth(.14,.28,r)).lerp(B,smooth(.5,1.2,r)*.6);const k=ao?ao[i]:1;col.setXYZ(i,c.r*k,c.g*k*(.92+.08*k),c.b*k)}col.needsUpdate=true}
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
  // rough shapes of her head, chest and rump, so cats can lean on each other without sinking in
  blobs(){const Z=this.z,B=this._bl||(this._bl=[0,1,2].map(()=>({p:new V3(),r:0,h:0}))),k=this.baby?1.14:1;this.head.getWorldPosition(B[0].p);B[0].r=.76*Z*k;B[0].h=.56*Z*k;this.torso.localToWorld(B[1].p.set(0,0,.2));this.torso.localToWorld(B[2].p.set(0,0,-.25));const f=1+.2*this.tum;for(const i of[1,2]){B[i].r=.57*Z*f;B[i].h=.45*Z*f}return B}
  // step aside from another cat; e is how quickly
  aside(o,e){const mine=this.blobs();let x=0,z=0;for(const a of mine)for(const b of o.blobs()){const dy=(a.p.y-b.p.y)/(a.h+b.h);if(Math.abs(dy)>=1)continue;const dx=a.p.x-b.p.x,dz=a.p.z-b.p.z,d=Math.hypot(dx,dz)||.01,n=(a.r+b.r)*Math.sqrt(1-dy*dy)-d;if(n>0){const k=n*e;if(Math.abs(dx/d*k)>Math.abs(x))x=dx/d*k;if(Math.abs(dz/d*k)>Math.abs(z))z=dz/d*k}}this.pos.x+=x;this.pos.z+=z}
  // keep a point outside a rounded shape that belongs to one of her parts
  shut(p,part,a,b,c){part.worldToLocal(p);const q=Math.sqrt((p.x/a)**2+(p.y/b)**2+(p.z/c)**2);if(q<1&&q>.001)p.multiplyScalar(1/q);part.localToWorld(p)}
  // almost everything here is carried on from one frame to the next, so a single bad number would stay, and a head or a tail be gone for good
  heal(){if(this.ox!==this.ox||this.oz!==this.oz){this.ox=this.pos.x;this.oz=this.pos.z}for(const k in this){const v=this[k];if(typeof v==='number'&&v!==v)this[k]=0}}
  update(dt,t,floor){this.heal();const P=this.P,T=this.T;{const f=this.fright||0;if(f>.02){if(f>.25)this.mood='fright';T.ear=Math.max(T.ear,.9*f);T.puff=f;T.roll+=Math.sin(t*47)*.035*f;T.hz+=Math.sin(t*39)*.05*f;T.jaw=Math.max(T.jaw,.3*f*(1+Math.sin(t*9))/2)}}const Z=this.z;if(!this.baby){this.fxPrism=Math.max(0,this.fxPrism-dt);this.fxFreeze=Math.max(0,this.fxFreeze-dt);U.prism.value=damp(U.prism.value,this.fxPrism>0?.92:0,4,dt);U.freeze.value=damp(U.freeze.value,this.fxFreeze>0?.5:0,5,dt)}
    // one bad number would stay for ever, and take her head with it
    for(const k in P)P[k]=damp(P[k]===P[k]?P[k]:0,T[k]||0,k==='jaw'?26:k==='blep'?18:/* a tail stays puffed for a while */k==='puff'?(T.puff>P.puff?14:.9):k==='grab'?(T.grab>P.grab?17:7):/^(roll|hz)$/.test(k)&&T.puff>.5?30:k==='y'?5:k==='sit'||k==='lie'?7:9,dt);
    // jump physics
    const g=floor;let landed=false;if(this.air){this.vy-=15*dt;this.y+=this.vy*dt;if(this.y<=0&&this.vy<0){landed=this.vy;this.y=0;this.air=false;this.vy=0;this.sq.v-=6}}
    this.ground=this.ground===undefined?g:damp(this.ground,g,18,dt);this.pos.y=this.ground;
    // small cats change from walking to trotting to running sooner than big ones
    const v=this.speed,s=v/Z,f=Math.abs(v)/Math.sqrt(Z),yaw0=this.yaw0??this.yaw;this.yaw0=this.yaw;this.yr=damp(this.yr||0,clamp(angDiff(yaw0,this.yaw)/Math.max(dt,.001),-7,7),18,dt);
    let G=this.gait||0;{const g=GAIT[G],hi=this.baby&&g.upB||g.up,lo=this.baby&&g.downB||g.down;if(hi&&f>hi)G++;else if(lo&&f<lo)G--;this.gait=G=this.moon?0:G}const g3=GAIT[G],W=this.gw||(this.gw={run:0,trot:0,duty:.65,lift:.075,bend:.06,sway:1,bob:.015,at:[...GAIT[0].at]});
    for(const k of['duty','lift','bend','sway','bob'])W[k]=damp(W[k],g3[k],9,dt);W.run=damp(W.run,G===2?1:0,9,dt);W.trot=damp(W.trot,G===1?1:0,9,dt);for(let i=0;i<4;i++){const d=fr(g3.at[i]-W.at[i]+.5)-.5;W.at[i]+=d*(1-Math.exp(-dt*9))}
    // turning on the spot takes steps too: the ground a paw covers is part forward, part round
    const run=W.run,spin=this.air||this.spin?0:Math.abs(this.yr)*.42*Z*smooth(.9,.25,s),pace=Math.abs(v)+spin,stride=this.moon?.7:lerp(g3.stride(f),.5,spin/(pace+.01)),duty=Math.min(W.duty,.56/stride),round=stride*Z/Math.max(pace,.02),fwd=this.moon?stride*duty:v*round*duty/Z,arc=clamp(this.yr*round*duty,-.8,.8)*smooth(.02,.1,spin);
    this.phase+=(this.moon?v:pace)*dt*TAU/(stride*Z);const A=this.moon?1:smooth(.03,.35,pace/Z)*(1-.7*P.sit*(1-P.lie))*(1-P.lie),ph=this.phase,mv=A,wad=this.baby?1.5:1,sit=P.sit*(1-P.lie),lie=P.lie,up=smooth(.03,.22,this.y/Z),free=Math.max(up,P.belly);
    const breathe=Math.sin(t*2.1)*.012*(1-mv),sq=this.sq.step(0,dt),low=clamp(P.y,-.1,0),bob=A*(W.bob*-Math.cos(ph*2)-.05*run*Math.cos(ph-.94));
    this.root.position.set(this.pos.x,this.pos.y+this.y+(P.y-low+.01*P.belly+.09*Math.sin(Math.PI*clamp(P.belly)))*Z,this.pos.z);this.root.rotation.y=this.yaw+this.spin;const pop=this.pop.step(this.popT,dt);this.root.scale.setScalar(Math.max(.001,pop*Z));
    this.flip.rotation.set(this.flipA,0,this.rollA+P.belly*1.36);const hug=this.hug.step(this.hugT,dt),tallS=(1+sq+P.stretch*.05-breathe*.5)*(1+hug*.2);const wide=(1-sq*.5+breathe)*(1-hug*.34),bl=clamp(P.belly);this.flip.scale.set(lerp(wide,tallS,bl),lerp(tallS,wide,bl),(1-sq*.5+breathe)*(1+hug*.16));
    this.flip.position.y=.55*lerp(tallS,1,up); // squash down onto the paws, not up off the ground
    // a very full tummy makes a very round kitty
    const tm=this.tum;if(tm!==this._tm){this._tm=tm;for(const b of this.barrel){b.scale.set(1+.26*tm,1+.2*tm,1+.1*tm);b.position.set(0,-.02*tm,-.05*tm)}const B=this.wear.back;B.scale.set(1+.26*tm,1+.2*tm,1+.1*tm);B.position.set(0,.36*(1+.2*tm)-.02*tm,-.12-.06*tm);this.wear.neck.scale.setScalar(1+.12*tm);this.ruff.scale.setScalar(1+.12*tm)}
    const tp=-.6*sit+P.pitch-Math.cos(ph-.5)*(this.baby?.15:.12)*A*run-clamp(this.vy/4.5,-1,1)*.26*up*(1-P.belly),T3=this.torso,sway=Math.sin(ph)*.05*A*W.sway*wad,lean=Math.sin(ph+.5)*.038*A*W.sway*wad;
    const gr=P.grab*(1-lie)*(1-P.belly);T3.position.set(0,TALL-.145*sit*(1-gr)-.22*lie-.215*gr*(1-up)-.07*P.stretch*(1-sit)+low+bob+tm*(.015+.05*sit+.075*lie),-.1*sit);T3.rotation.set(tp,sway,P.roll*(1-.55*Math.max(sit,lie))+lean);T3.updateMatrix();_m.copy(T3.matrix);_i.copy(_m).invert();
    this.kneadT+=dt*4.6;this.legs.forEach((l,i)=>{const{limb,paw,side,front}=l.userData,n=front?0:1,far=smooth(.85,1,lie);
      // where this paw stands, sits or lies
      let x=lerp(lerp(STAND[n][0],SIT[n][0],sit),LIE[n][0],lie)*side+side*(front?-.04:.05)*A,z=lerp(lerp(STAND[n][1],SIT[n][1],sit),LIE[n][1]+(front?.2*far:0),lie),y=0,rx=0,ry=side*lerp(.06,front?.05:.35,Math.max(sit,lie));
      // one step: planted and carried back under her, then lifted, tucked and swung forward
      if(A>.001){const u=fr(ph/TAU-W.at[i]);let c;if(u<duty)c=.5-u/duty;else{const q=(u-duty)/(1-duty);c=q*q*(3-2*q)-.5;const bend=(q<.62?Math.sin(q/.62*Math.PI)*.95:-Math.sin((q-.62)/.38*Math.PI)*.3)*A;rx+=bend;y+=Math.sin(Math.PI*q)*W.lift*A+Math.max(0,Math.sin(bend))*W.bend}z+=(c*fwd-(front?0:.03))*A;if(arc){const r=c*arc*A,X=x*Math.cos(r)+z*Math.sin(r);z=z*Math.cos(r)-x*Math.sin(r);x=X}}
      if(front&&P.stretch>.01)z+=.3*P.stretch*(1-sit);
      // holding on for dear life: all four paws as far out as they go
      if(gr>.001){x=lerp(x,side*(front?.6:.68),gr);z=lerp(z,front?.72:-.6,gr);ry=lerp(ry,side*(front?.5:1.1),gr)}
      if(front&&P.knead>.01){const kn=Math.max(0,Math.sin(this.kneadT+(i?Math.PI:0)))*P.knead;y+=.13*kn;z+=.05*kn;rx+=.35*kn}
      _f.set(x,y,z);_q.setFromEuler(_e.set(rx,ry,0,'YXZ'));
      // off the ground the paws belong to her body instead: tucked for a leap, paddling on her side
      if(free>.001){const k=P.belly>up?1:0,w=Math.sin(t*5+i*1.7)*.07*P.belly,rise=clamp(this.vy/3,-1,1);if(k)_g.set(side*(front?.22:.26),-.47-w*.4,(front?.44:-.36)+w);else _g.set(side*.25,front?-.4+.06*rise:-.43,front?.52+.1*rise:-.5-.1*rise);if(gr>.001&&!k)_g.lerp(_u.set(side*.62,-.2,front?.62:-.62),gr);_g.applyMatrix4(_m);_f.lerp(_g,free);_r.setFromEuler(_e.set(k?.5+w*3:front?.45+.3*rise:.95,0,0)).premultiply(T3.quaternion);_q.slerp(_r,free)}
      // while she rolls over, a paw that would dip into the grass is lifted clear of it
      if(P.belly>.001){const F=this.flip,dip=.17*Math.sin(Math.min(1.57,Math.abs(F.rotation.z)))+.01-(F.position.y+_g.copy(_f).add(this.rig.position).multiply(F.scale).applyQuaternion(F.quaternion).y+this.root.position.y/Z-this.pos.y/Z);if(dip>0)_f.add(_g.set(0,dip,0).applyQuaternion(_r.copy(F.quaternion).invert()).divide(F.scale))}
      if(i===1&&P.paw>.001){_g.set(.36,.58+Math.sin(t*13)*.05*P.paw,.8);if(sit<.5)_g.y-=.17*(1-sit);if(this.baby)_g.y-=.07;_f.lerp(_g,P.paw);_r.setFromEuler(_e.set(-1.25,.1,0));_q.slerp(_r,P.paw)}
      // a paw laid gently on somebody (hand is a place in the world)
      if(i===1&&P.hold>.001){this.rig.worldToLocal(_g.copy(this.hand));_f.lerp(_g,P.hold);_r.setFromEuler(_e.set(-.35,0,0));_q.slerp(_r,P.hold)}
      _f.applyMatrix4(_i).sub(l.position);_q.premultiply(_r.copy(T3.quaternion).invert());_u.set(0,.12,-.015).applyQuaternion(_q);_g.copy(_f).add(_u);let L=_g.length();if(L>.72){_g.multiplyScalar(.72/L);_f.copy(_g).sub(_u);L=.72}
      paw.position.copy(_f);paw.quaternion.copy(_q);const k=Math.max(.42,L/.38),w=clamp(1/Math.sqrt(k),.88,1.12);limb.scale.set(w,k,w);limb.quaternion.setFromUnitVectors(DOWN,_g.normalize())});
    // head tracks what it cares about
    if(this.look){const h=this.headPos(this._h||(this._h=new V3())),dx=this.look.x-h.x,dz=this.look.z-h.z,dy=this.look.y-h.y;T.hy=clamp(angDiff(this.yaw,Math.atan2(dx,dz)),-1.05,1.05);T.hx+=clamp(-Math.atan2(dy,Math.hypot(dx,dz)),-.55,.6);/* the head is looked up from where it was: one bad number here would keep itself alive */T.hy=T.hy||0;T.hx=T.hx||0;P.hy=damp(P.hy,T.hy,7,dt);P.hx=damp(P.hx,T.hx,7,dt)}
    this.neck.rotation.set(P.hx-tp*.85+Math.sin(ph*2+.8)*.02*A*(1-run),P.hy-sway*.8,P.hz-lean*.8-P.belly*.75,'YXZ');this.neck.position.set(.16*P.belly,.2-.1*lie-(this.baby?.04:.1)*smooth(.8,1,lie),.36);this.mouthM.shape(P.jaw,P.blep,this.vis===false?0:P.hy*-.03);
    // face
    const F=this.face;F.mood=this.mood;this.blinkT-=dt;if(this.blinkT<0)this.blinkT=2.4+Math.random()*5;F.blink=this.blinkT<.16?1-Math.abs(this.blinkT-.08)/.08:0;F.lx=clamp(P.hy*1.1,-1,1);F.ly=clamp(P.hx*1.2,-1,1);F.blush=damp(F.blush,.45+P.cheek*.6,5,dt);F.draw(t);
    // ears lag behind motion
    const yawV=angDiff(this.py??this.yaw,this.yaw)/Math.max(dt,.001);this.py=this.yaw;
    if(!this.baby&&(this.flick=(this.flick??3)-dt)<0){this.flick=3.5+Math.random()*6;if(P.lie<.5||Math.random()<.4){const e=this.ears[Math.random()*2|0];e.z.v+=e.s*(4+Math.random()*3)}}
    if(!this.baby)for(const e of this.ears){e.o.rotation.z=-e.s*(.34+P.ear*.75)+e.z.step(clamp(yawV*.05,-.5,.5),dt);e.o.rotation.x=e.x.step(-.08-v*.09-clamp(this.vy*.07,-.6,.6)+P.ear*.25+Math.sin(t*1.3+e.s)*.03,dt)}
    // tail: springs that follow a held-up curl, or wrap round her on the floor. The first two points are part of her, so the base never drifts
    this.wagT+=dt*(1.3+P.wag*1.5);const strut=A*(1-Math.max(sit,lie)),tr=strut*Math.max(run*.95,W.trot*.45)*(1-P.mast),mast=P.mast*(1-tr);const w=this._w||(this._w=new V3()),ch=this.chain,down=Math.max(sit,lie)*(1-free);this.root.updateMatrixWorld(true);for(let i=0;i<ch.length;i++){const k=i/(ch.length-1),wag=lerp(Math.sin(this.wagT-k*2.6)*Math.min(.42,.07+.1*P.wag),Math.sin(ph-k*1.6)*lerp(.17,.1,run)+Math.sin(this.wagT-k*2.6)*.05,strut)*k*1.4*(1-.6*mast),q0=TAIL[i],q1=STREAM[i],q2=MAST[i],q=_ta;_t.set(lerp(q0[0],q1[0],tr),lerp(q0[1],q1[1],tr),lerp(q0[2],q1[2],tr)).lerp(_u.set(...q2),mast);if(P.limp>.01)_t.lerp(_u.set(...HANG[i]),P.limp);_t.toArray(_ta);w.set(q[0]+wag*(1-down),q[1]-(i===1?.24:.1)*lie*(1-free),q[2]+(i===1?.02:.04)*lie);this.torso.localToWorld(w);
      if(i>1&&down>.001){const c=CURL[i];_g.set(c[0]*this.side,c[1]+Math.max(0,wag)*.4,c[2]-(c[0]>.7?wag*.3:0));/* she can flick just the tip, for somebody to chase */if(i>3&&this.tip)_g.addScaledVector(this.tip,(i-3)/3);this.rig.localToWorld(_g);w.lerp(_g,down)}
      if(i&&P.tuck>.01){_g.set(TUCK[i][0]*this.side,TUCK[i][1],TUCK[i][2]);this.rig.localToWorld(_g);w.lerp(_g,P.tuck)}
      const a=i<2?1:1-Math.exp(-dt*(30-i*3.2));if(i<2||!(ch[i].distanceToSquared(w)<=4*Z*Z))ch[i].copy(w);else ch[i].lerp(w,a);
      if(i>1){const r=i>4?.17:.13;this.shut(ch[i],this.torso,.59*(1+.26*tm)+r,.455*(1+.2*tm)+r,.64*(1+.1*tm)+r);this.shut(ch[i],this.head,.8+r,.6+r,.63+r);ch[i].y=Math.max(ch[i].y,this.ground+(r+.02)*Z)}}
    {const g=this.tailG,pp=g.attributes.position.array,nn=g.attributes.normal.array,c=this._c||(this._c=new V3()),d=this._d||(this._d=new V3()),nx=this._n||(this._n=new V3()),bx=this._b||(this._b=new V3());let o=0;nx.set(1,0,0).transformDirection(this.torso.matrixWorld);
      // each ring is turned only as far as the tail bends, so it can't twist
      for(let i=0;i<=this.tR;i++){const k=i/this.tR;this.curve.getPoint(k,c);this.curve.getTangent(k,d);nx.addScaledVector(d,-nx.dot(d)).normalize();bx.copy(d).cross(nx).normalize();
      let r=.128-.03*smooth(0,.5,k);if(k>.62){const b=(k-.62)/.38;r=lerp(r,.175*Math.sqrt(Math.max(0,1-(b*1.5-.5)**2))*(1-.22*b),smooth(0,.16,b))}if(i===this.tR)r=0;/* a fright makes a bottle brush of it */if(P.puff>.02&&i<this.tR)r=k<.66?lerp(r,.205-.02*k,P.puff*smooth(.06,.3,k)):r*(1+.3*P.puff);r*=Math.max(.001,pop)*Z;
      const r0=r;for(let j=0;j<=this.tQ;j++){if(P.puff>.05)r=r0*(1+.09*P.puff*Math.sin((j%this.tQ)*2.4+i*2.3));const a=j/this.tQ*TAU,ca=Math.cos(a),sa=Math.sin(a);const X=nx.x*ca+bx.x*sa,Y=nx.y*ca+bx.y*sa,Q=nx.z*ca+bx.z*sa,e=k>.8?smooth(.8,1,k):0;pp[o]=c.x+X*r;pp[o+1]=c.y+Y*r;pp[o+2]=c.z+Q*r;const m=Math.hypot(X*(1-e)+d.x*e,Y*(1-e)+d.y*e,Q*(1-e)+d.z*e)||1;nn[o]=(X*(1-e)+d.x*e)/m;nn[o+1]=(Y*(1-e)+d.y*e)/m;nn[o+2]=(Q*(1-e)+d.z*e)/m;o+=3}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}
    return landed}
}
