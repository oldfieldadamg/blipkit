// Two islands to fly to in the strawberry balloon. Each is built the first time somebody goes there, and kept for next time.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,damp,smooth,seeded,noise,rand,se,surface,mat,mesh} from './util.js';
import {place,inside} from './world.js';
import {berry,blossom,fuse,leafGeo,leafMat} from './berry.js';
import {DECO,Piece,bx,cy,to,ba,la,put,bry,tube,heartShape,ext,live,M,disc,thin} from './deco.js';
import {Way} from './way.js';
import * as gfx from './gfx.js';
import {floorMat} from './look.js';
import {Fn,positionWorld,floor,fract,abs,max,min,mix,step,smoothstep,fwidth,mod,vec2,vec3,sin,sqrt,select,uniform,length,float} from 'three/tsl';
const C=h=>new THREE.Color(h),v3=h=>{const c=C(h);return vec3(c.r,c.g,c.b)},a=new V3();
const wavy=(R,k)=>an=>R*(1+.02*Math.sin(an*3+k)+.014*Math.sin(an*5+k*2)),edge=(R,h,r)=>h-.7*smooth(.93,1.03,r/R)**2;
const POOL={x:3.9,z:-4.7,r:2.15,y:-.12},HILL={x:.35,z:-6.35};
const g2=(x,z,p,s)=>Math.exp(-((x-p.x)**2+(z-p.z)**2)/s);
const rimP=wavy(12.2,.6),rimG=wavy(11.8,2.2);
export const PLAN={
  'isle:play':{id:'isle:play',name:'Wobble Island',hello:'Welcome to Wobble Island! Tap anything to ride it.',r:12.2,rim:rimP,h:(x,z)=>edge(rimP(Math.atan2(z,x)),0,Math.hypot(x,z)),start:{x:.3,z:.6},isle:{span:14,lamp:[-2,3.4,1.6]}},
  'isle:grove':{id:'isle:grove',name:'Yum-Yum Grove',hello:'Welcome to Yum-Yum Grove! Tap a plant to pick a snack.',r:11.8,rim:rimG,start:{x:-.4,z:1.6},h(x,z){const pd=Math.hypot(x-POOL.x,z-POOL.z);let h=.17*Math.sin(x*.42+2)*Math.cos(z*.37+1)+.62*g2(x,z,HILL,3.4);h=lerp(h,-.02,smooth(3.2,2.25,pd));h-=.6*smooth(POOL.r,POOL.r-.8,pd);return edge(rimG(Math.atan2(z,x)),h,Math.hypot(x,z))},isle:{span:13.6,lamp:[2.2,3.2,.8],pond:POOL}}
};
// where everything stands: what, x, z, turn, colour set
const BUNCH=[[-11.0,-1.6],[10.6,-4.6],[-10.9,3.7],[3.7,-10.5],[11.1,.5]];
const PLAY=[['skelter',-6.3,-5.0,.42,0],['racer',7.15,-2.5,0,0],['castle',-.25,-8.3,0,0],['trio',.55,-3.25,0,0],['cups',-7.6,1.75,.6,1],['saw',5.4,4.75,.35,4],['rocker',9.6,3.35,-1.75,1],['rocker',8.0,7.3,-2.3,3],['hoops',-3.4,7.9,-.35,1],['scotch',1.5,4.9,.12,0],['melon',4.0,9.0,-.25,0]];
const GROVE=[['donuts',-6.9,-2.5,.95],['floss',-5.6,-7.2,.5],['gelato',8.1,-1.0,-1.0],['popcorn',7.6,3.6,-1.0],['palm',7.9,-6.3,-.75],['broccoli',-9.0,1.9,1.4],['macarons',-3.6,-3.6,.4],['cupcakes',-5.7,5.4,1.2],['lollies',2.6,7.6,-.1],['eggs',-1.9,8.4,.2],['carrots',5.6,6.7,-.5],['onigiri',4.9,1.35,-.6],['pancakes',-3.75,2.05,.7],['banana',-2.6,5.4,.5],['teapot',HILL.x,HILL.z,Math.atan2(POOL.x-HILL.x,POOL.z-HILL.z)]];

// ---------- ground
function ground(plan,seg=150,rg=48,paint){const P=[],K=[],I=[],U=[],S=(plan.r+1)*2,c=new THREE.Color();for(let j=0;j<=rg;j++)for(let i=0;i<=seg;i++){const an=i/seg*TAU,t=j/rg,r=t*plan.rim(an),x=Math.cos(an)*r,z=Math.sin(an)*r;P.push(x,plan.h(x,z),z);U.push(x/S+.5,z/S+.5);paint(c,x,z,t,an);K.push(c.r,c.g,c.b);if(j<rg&&i<seg){const p=j*(seg+1)+i,q=p+seg+1;I.push(p,p+1,q,q,p+1,q+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
// the same ground painted into a picture seen from above, so that paths keep a clean edge
const above=(plan,n,paint)=>{const S=(plan.r+1)*2,D=new Uint8Array(n*n*4),c=new THREE.Color();for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=((i+.5)/n-.5)*S,z=((j+.5)/n-.5)*S,o=(j*n+i)*4;D[o+3]=255;if(x*x+z*z>S*S/4)continue;paint(c,x,z);c.convertLinearToSRGB();D[o]=c.r*255;D[o+1]=c.g*255;D[o+2]=c.b*255}const t=new THREE.DataTexture(D,n,n);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// a quilt of soft padded squares, stitched round the edge, some with a heart
const quilt=c=>{const cs=['#f293ad','#f8d7a4','#86d3b0','#8db8ee','#f6cb67'].map(v3),w=positionWorld.xz.add(vec2(.75,.4)).div(1.62),id=floor(w),f=fract(w).sub(.5),k=mod(id.x.add(id.y.mul(2)).add(50),5).toVar();let col=cs[0];for(let i=1;i<5;i++)col=mix(col,cs[i],step(i-.5,k));
  const e=max(abs(f.x),abs(f.y)),aa=fwidth(e).add(.002),along=select(abs(f.x).greaterThan(abs(f.y)),f.y,f.x),seam=smoothstep(float(.485).sub(aa),float(.485).add(aa),e),puff=smoothstep(.5,.3,e),fine=smoothstep(.03,.01,aa);
  const dash=smoothstep(aa.add(.008),.006,abs(e.sub(.425))).mul(smoothstep(.1,.16,abs(fract(along.mul(7)).sub(.5)).oneMinus().sub(.62))).mul(fine);
  const x=abs(f.x),y=f.y.negate().add(.02),hy=y.sub(sqrt(x.add(.0004)).mul(.42)),hd=sqrt(x.mul(x).mul(1.15).add(hy.mul(hy))).sub(.2),ha=fwidth(hd).add(.004),has=step(.5,mod(id.x.mul(3).add(id.y).add(50),4)).oneMinus();
  let o=col.mul(mix(float(.93),float(1.02),puff));o=mix(o,vec3(1,1,1),smoothstep(ha,ha.negate(),hd).mul(has).mul(.42));o=mix(o,col.mul(vec3(.8,.7,.76)),seam);o=mix(o,vec3(1,1,1),dash.mul(.6));
  // the vertex colour carries the icing border: where it is strong, the quilt stops
  const b=smoothstep(.02,.98,c.r);return mix(o,vec3(.93,.42,.55),b)};

// ---------- the balloon: a big strawberry with a basket, moored just off the edge
DECO.balloon={name:'Strawberry balloon',fixed:1,still:1,d:1,c:[],tall:5,make(g,P,u){const b=live(new THREE.Group()),q=new THREE.Group();b.add(q);const B=berry(1.55,1.75,{seg:64,rings:46,k:.38,cap:.9,leaves:9});B.position.y=3.9;q.add(B);
  q.add(to(.62,.05,'#fff1e4',0,2.28));for(let i=0;i<8;i++){const an=i/8*TAU;q.add(thin([[Math.sin(an)*.6,2.3,Math.cos(an)*.6],[Math.sin(an)*.55,1.6,Math.cos(an)*.55],[Math.sin(an)*.6,.95,Math.cos(an)*.6]],.017,'#fff1e4'))}
  // the basket is woven waffle
  const w=la([[0,.06],[.5,.06],[.6,.14],[.68,.55],[.7,.92],[.63,.92],[.6,.55],[.52,.2],[0,.16]],'#edb673',0,0,0,40);q.add(w,to(.68,.07,'#ff8fae',0,.94),to(.56,.05,'#ff8fae',0,.1));for(let i=0;i<14;i++){const an=i/14*TAU;for(const s of[-1,1])q.add(thin([[Math.sin(an)*.6,.16,Math.cos(an)*.6],[Math.sin(an+s*.2)*.69,.55,Math.cos(an+s*.2)*.69],[Math.sin(an+s*.42)*.71,.9,Math.cos(an+s*.42)*.71]],.018,'#d99548'))}
  for(let i=0;i<4;i++){const an=i/4*TAU+.4;q.add(put(mesh(surface(se(.12,.16,.1,2.4),12,10),M(['#ffd982','#a9e0c4','#c9b0f7','#ffb3c6'][i])),Math.sin(an)*.8,.62,Math.cos(an)*.8))}
  for(let i=0;i<9;i++){const an=-1.2+i*.3,s=new THREE.Shape();s.moveTo(-.09,0);s.lineTo(.09,0);s.lineTo(0,-.19);s.closePath();q.add(put(ext(s,.006,['#ffd76a','#fff4e6','#8fdcb0'][i%3],.006),Math.sin(an)*.66,2.26,Math.cos(an)*.66,0,an,0))}
  fuse(q);g.add(b);u.bob=b;
  // a jetty out to it, with a lantern
  const j=new THREE.Group();for(let i=0;i<6;i++)j.add(bx(.98,.08,.24,i%2?'#f4cf9e':'#e6b27a',0,.02,1.02+i*.27,9));for(const s of[-1,1]){j.add(cy(.05,.06,.75,'#e6b27a',s*.5,.3,1.0),cy(.05,.06,.75,'#e6b27a',s*.5,.3,2.35),tube([[s*.5,.62,1],[s*.5,.5,1.7],[s*.5,.62,2.35]],.022,'#fff1e4'),ba(.075,'#ff8fae',s*.5,.7,1),ba(.075,'#ff8fae',s*.5,.7,2.35))}g.add(j);
  u.tick=(dt,t)=>{b.position.y=.12+Math.sin(t*.8)*.09;b.rotation.set(Math.sin(t*.6)*.018,Math.sin(t*.23)*.25,Math.cos(t*.7)*.018)}}};
export const DOCK={garden:{x:-3.8,z:-12.45,r:.28,up:.55},'isle:play':{x:-3.9,z:-12.95,r:.3,up:.62},'isle:grove':{x:3.3,z:-12.4,r:-.26,up:.62}};
const moored=(D,k,parent)=>{const q=DOCK[k],u=new Piece(D,{k:'balloon',x:q.x,z:q.z,r:q.r,c:0,up:q.up},parent);u.isBalloon=true;const t=new THREE.Mesh(new THREE.CapsuleGeometry(1.25,3.2,4,12),new THREE.MeshBasicMaterial({visible:false}));t.position.y=2.4;u.o.add(t);return u};

// a scatter of one shape, all drawn at once
const many=(g,m,list,shadow=true)=>{const im=new THREE.InstancedMesh(g,m,list.length),o=new THREE.Object3D(),c=new THREE.Color();list.forEach((q,i)=>{o.position.set(q.x,q.y,q.z);o.rotation.set(q.rx||0,q.ry||0,q.rz||0,'YXZ');typeof q.s==='object'?o.scale.set(...q.s):o.scale.setScalar(q.s??1);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(q.c)im.setColorAt(i,c.set(q.c))});im.castShadow=im.receiveShadow=shadow;im.frustumCulled=false;return im};
// little things in the grass duck when a paw comes down on them, and pop up again afterwards
const ducks=(im,list)=>{const n=list.length,o=new THREE.Object3D(),k=new Float32Array(n).fill(1),v=new Float32Array(n);return(cats,dt)=>{let ch=false;dt=Math.min(dt,.033);for(let i=0;i<n;i++){const q=list[i];let t=1;for(const c of cats){const dx=c.x-q.x,dz=c.z-q.z;if(Math.abs(dx)<1.3&&Math.abs(dz)<1.3&&c.y<q.y+.5)t=Math.min(t,smooth(c.r*.85,c.r*1.25,Math.hypot(dx,dz)))}if(k[i]===t&&!v[i])continue;v[i]+=((t-k[i])*260-v[i]*(t<k[i]?30:11))*dt;k[i]+=v[i]*dt;if(Math.abs(t-k[i])<.004&&Math.abs(v[i])<.03){k[i]=t;v[i]=0}const y=clamp(k[i],0,1.4),s=q.s??1,w=y<.03?.001:s*(1+.25*(1-y));o.position.set(q.x,q.y,q.z);o.rotation.set(q.rx||0,q.ry||0,q.rz||0,'YXZ');o.scale.set(w,Math.max(.001,s*y),w);o.updateMatrix();im.setMatrixAt(i,o.matrix);ch=true}if(ch)im.instanceMatrix.needsUpdate=true}};
const geoOf=g=>fuse(g).geometry;

export class Isles{
  constructor(G,W,scene,deco){Object.assign(this,{G,W,scene,deco,done:{},now:null});this.plan=PLAN;this.tastes=['donuts','floss','gelato','popcorn','palm','broccoli','macarons','cupcakes','lollies','eggs','carrots','onigiri'];this.home=moored(deco,'garden',W.out);deco.garden.push(this.home)}
  // a tiny island for its button
  icon(k){const g=new THREE.Group(),c=k==='play'?['#eeb673','#ffd3df','#ff9dbb']:['#c98a5e','#8fd07f','#74c884'];g.add(mesh(surface(d=>{const p=se(1,.8,1,2.2)(d);p.y=d.y>0?p.y*.12:p.y;const t=clamp(-p.y/.8);p.x*=1-.75*t;p.z*=1-.75*t;return p},40,24),M(c[0]),0,0,0),mesh(surface(disc(1.03,.12,3),40,12),M(c[1]),0,.06,0),to(1.02,.075,c[2],0,.08));const H=DECO[k==='play'?'skelter':'donuts'],h=new THREE.Group(),u={D:{G:this.G,icon:1},data:{r:0},w:{v:0},i:h,at:()=>new V3()};H.make(h,{a:'#f0435d',b:'#c91f42',l:'#ffb3c6',w:'#fff1e4'},u);h.scale.setScalar(k==='play'?.27:.4);h.position.set(0,.14,k==='play'?-.12:-.1);g.add(h);return g}
  async ready(id){if(this.done[id])return this.done[id];const m=id==='isle:play'?await import('./rides.js'):await import('./grove.js');if(this.done[id])return this.done[id];Object.assign(DECO,m.RIDES||m.PLANTS);const was=place.room,P=PLAN[id];place.room=P;try{const q=this[id==='isle:play'?'play':'grove'](P,m);q.g.visible=false;this.scene.add(q.g);
      const plan=id==='isle:play'?PLAY:GROVE;q.list=plan.map(([k,x,z,r,c])=>new Piece(this.deco,{k,x,z,r,c:c||0,...(k==='teapot'?{fall:P.h(x,z)-POOL.y+.03}:{})},q.g));q.list.push(moored(this.deco,id,q.g));P.isle.extra=P.isle.pond?[{x:P.isle.pond.x,z:P.isle.pond.z,r:P.isle.pond.r+.1}]:BUNCH.map(([x,z])=>({x,z,r:.24}));
      P.isle.way=new Way(P.r,inside,[...q.list.flatMap(u=>u.def.flat?u.ring(u.def.hard):u.spots),...P.isle.extra],q.list.flatMap(u=>u.big));return this.done[id]=q}finally{place.room=was}}
  enter(id){const q=this.now=this.done[id];q.g.visible=true;this.deco.openIsle(q.list);if(q.grass){const w=this.W.grass;q.grass.mesh.count=Math.floor(q.grass.n*Math.min(1,w.mesh.count/w.n))}return q}
  leave(){if(this.now){this.now.g.visible=false;this.now=null}}
  update(dt,t,n){this.now?.tick?.(dt,t,n)}
  base(P,g,geo,m,pal,depth){const top=new THREE.Mesh(geo,floorMat(m));top.receiveShadow=true;top.userData.always=1;g.add(top);const b=new THREE.Mesh(this.W.make.under(P.rim,depth,P.r,72,pal),this.W.make.rock);b.position.y=-.72;g.add(b);return top}

  // ---------- Wobble Island: a padded play mat on an ice-cream cone
  play(P){const g=new THREE.Group(),geo=ground(P,150,50,(c,x,z,t)=>c.setRGB(smooth(.955,.985,t),0,0)),deco=new THREE.Group();this.base(P,g,geo,mat({vertexColors:true,paint:quilt,roughness:.95,envMapIntensity:.35},0),['#eeb673','#f8d29c','#dd9450','#ff9dbb'],8);g.add(deco);
    // a fat icing rim, with little lights in it
    const N=64,rim=[],bulbs=[];for(let i=0;i<N;i++){const an=i/N*TAU,r=P.rim(an);rim.push({x:Math.cos(an)*r*.992,y:-.42,z:Math.sin(an)*r*.992,ry:-an,s:[.34,.36+.12*(i%3===0),.66],c:['#ff9dbb','#fff1e4'][i%2]});if(i%4===1)bulbs.push({x:Math.cos(an)*r*.985,y:-.03,z:Math.sin(an)*r*.985,c:['#ffd76a','#ff8fae','#8fe0ff','#a5f0b8'][(i>>2)%4]})}g.add(many(surface(se(1,1,1,2.3),14,10),mat({color:'#ffffff',roughness:.45},.3),rim));
    const bm=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#ffc878',emissiveIntensity:.1,roughness:.2});g.add(many(new THREE.SphereGeometry(.09,14,10),bm,bulbs,false));
    // flags on candy poles along the back
    const poles=[];for(let i=0;i<7;i++){const an=-Math.PI/2+(i-3)*.42,r=P.rim(an)*.945;poles.push([Math.cos(an)*r,Math.sin(an)*r])}poles.forEach(([x,z],i)=>{for(let k=0;k<8;k++)deco.add(cy(.07,.07,.36,k%2?'#fff3e6':'#ff8fae',x,.18+k*.36,z,14));deco.add(ba(.13,'#ffd166',x,2.95,z));if(i){const[x0,z0]=poles[i-1],y=t=>2.78-.55*4*t*(1-t);deco.add(tube(Array.from({length:9},(_,k)=>{const t=k/8;return[lerp(x0,x,t),y(t),lerp(z0,z,t)]}),.018,'#fff1e4'));for(let k=1;k<9;k++){const t=k/9,s=new THREE.Shape();s.moveTo(-.16,0);s.lineTo(.16,0);s.lineTo(0,-.34);s.closePath();deco.add(put(ext(s,.008,['#ff8fa8','#ffc078','#ffe68a','#a5e3a0','#9ad4f5','#c9b0f7'][(k+i)%6],.008),lerp(x0,x,t),y(t),lerp(z0,z,t),0,-Math.atan2(z-z0,x-x0),0))}}});
    // a rainbow standing on two clouds behind it all
    const rb=new THREE.Group();['#ff8fa8','#ffb77a','#ffe68a','#a5e3a0','#9ad4f5','#c9b0f7'].forEach((c,i)=>rb.add(mesh(new THREE.TorusGeometry(6.3-i*.36,.19,12,72,Math.PI),M(c,{roughness:.8}),0,0,0,false)));for(const s of[-1,1])for(const[x,y,r]of[[0,0,1.25],[-1.1,-.2,.85],[1.05,-.15,.9],[.35,.55,.8]])rb.add(mesh(surface(se(r,r*.72,r*.8,2.2),18,12),M('#fff8f8',{roughness:1}),s*5.4+x,y-.1,.1,false));rb.position.set(1.2,-1.1,-16.2);fuse(rb,mat({vertexColors:true,roughness:.85,envMapIntensity:.4},.2)).castShadow=false;g.add(rb);
    // bunches of balloons that nod in the breeze
    const bun=[];for(const[x,z]of BUNCH){const h=new THREE.Group(),q=new THREE.Group();h.position.set(x,P.h(x,z),z);q.add(mesh(surface(se(.24,.17,.24,2.4),16,10),M('#ffd166'),0,.12,0));[[-.32,2.0,.05],[.3,2.25,-.1],[0,1.75,.25],[.05,2.75,.05]].forEach(([bx1,y,bz],i)=>{q.add(thin([[0,.2,0],[bx1*.4,y*.5,bz*.4],[bx1,y-.32,bz]],.01,'#fff6ee'),mesh(surface(d=>{const p=se(.29,.36,.29,2)(d);if(p.y<0){p.x*=1-.32*(p.y/.36)**2;p.z*=1-.32*(p.y/.36)**2}return p},22,18),M(['#ff8fa8','#ffd76a','#9ad4f5','#c9b0f7'][(i+bun.length)%4],{roughness:.2}),bx1,y,bz))});h.add(q);fuse(q);g.add(h);bun.push(q)}
    // sprinkles lying about, and soft stepping dots
    {const rn=seeded(41),L=[];for(let i=0;i<90;i++){const an=rn(TAU),r=Math.sqrt(rn())*11.4,x=Math.cos(an)*r,z=Math.sin(an)*r;if(inside(x,z,.7)&&Math.hypot(x,z)>10.4)L.push({x,y:P.h(x,z)+.03,z,ry:rn(TAU),rz:Math.PI/2,s:rn(.8,1.4),c:['#ff5f7e','#ffd76a','#8fdcb0','#9ad0f7','#ffffff'][i%5]})}g.add(many(new THREE.CapsuleGeometry(.045,.16,4,10),mat({color:'#ffffff',roughness:.4},.3),L))}
    fuse(deco,this.deco.soft);return{g,ground:geo,airy:[rb,...bun],tick:(dt,t,n)=>{bm.emissiveIntensity=.1+n*2.6;bun.forEach((q,i)=>q.rotation.set(Math.sin(t*.9+i)*.05,0,Math.cos(t*.75+i*2)*.06))}}}

  // ---------- Yum-Yum Grove: rolling lawns, a strawberry-milk pond, and a snack on every branch
  grove(P,m){const g=new THREE.Group(),W=this.W,rn=seeded(913),c1=C('#a8dc7a'),c2=C('#74c884'),c3=C('#e2ea8c'),sand=C('#ffe6c8'),bed=C('#f590ab'),pd=(x,z)=>Math.hypot(x-POOL.x,z-POOL.z);
    // a winding cookie path from the middle to the pond, the pancakes and the flowers
    const path=[[-.6,2.6],[.4,1.1],[1.5,-.4],[2.3,-1.7]],path2=[[-.6,2.6],[0,4.2],[.3,5.9]],on=(x,z)=>{let d=9;for(const L of[path,path2])for(let i=1;i<L.length;i++){const[x0,z0]=L[i-1],[x1,z1]=L[i],t=clamp(((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/((x1-x0)**2+(z1-z0)**2));d=Math.min(d,Math.hypot(x-lerp(x0,x1,t),z-lerp(z0,z1,t)))}return d-.5};
    const tone=(c,x,z)=>{const q=noise(x*.5+30,0,z*.5);c.copy(c2).lerp(c1,smooth(.3,.7,q)).lerp(c3,smooth(.58,.85,noise(x*.9,8,z*.9))*.65)};
    const plots=GROVE.map(([k,x,z,r])=>{const s=Math.sin(r),q=Math.cos(r);return(m.PLANTS[k].bare||[]).map(([a1,b1,r1])=>({x:x+a1*q+b1*s,z:z-a1*s+b1*q,r:r1}))}).flat();
    const geo=ground(P,150,52,()=>{}),map=above(P,448,(c,x,z)=>{tone(c,x,z);c.lerp(sand,smooth(.1,-.08,on(x,z)));c.lerp(sand,smooth(POOL.r+.35,POOL.r+.05,pd(x,z)));c.lerp(bed,smooth(POOL.r-.2,POOL.r-.8,pd(x,z)));});
    this.base(P,g,geo,new THREE.MeshLambertMaterial({map}),['#c98a5e','#ffeccf','#8a5540','#74c884'],7.5);
    // real grass, everywhere but on the paths and under the plants
    const free=(x,z,e=0)=>inside(x,z,.12+e)&&pd(x,z)>POOL.r+.22+e&&on(x,z)>.02+e&&plots.every(q=>Math.hypot(q.x-x,q.z-z)>q.r+e),list=[],c=new THREE.Color(),blades=Math.floor(W.grass.n*1.55);
    for(let n=0,tries=0;n<blades&&tries<blades*4;tries++){const an=rn(TAU),r=Math.sqrt(rn())*P.r*1.04,x=Math.cos(an)*r,z=Math.sin(an)*r;if(!free(x,z))continue;const q=noise(x*.5+30,0,z*.5);if(rn()>.72+q*.4)continue;tone(c,x,z);c.offsetHSL(rn(-.018,.018),0,rn(-.03,.04));list.push(x,P.h(x,z)-.02,z,rn(TAU),c.r,c.g,c.b,rn(.14,.3)*(.75+q*.6));n++}
    const grass=gfx.grass(list);g.add(grass.mesh);const motes=gfx.motes(1200);g.add(motes);
    // the pond
    const p=gfx.pond(POOL),mr=p.mirror.reflector||p.mirror._reflectorBaseNode;g.add(p.mesh,p.mirror.target);if(mr){const get=mr.getVirtualCamera.bind(mr);mr.getVirtualCamera=q=>{const v=get(q);v.layers.disable(gfx.LAYER);return v}}
    const extra=new THREE.Group();g.add(extra);{const k=.32;for(let i=0;i<17;i++){const an=i/17*TAU+.1,x=POOL.x+Math.cos(an)*(POOL.r+.16),z=POOL.z+Math.sin(an)*(POOL.r+.16);if(Math.abs(Math.atan2(Math.sin(an-2.25),Math.cos(an-2.25)))<.4)continue;extra.add(put(mesh(surface(se(k*(.8+.3*((i*.37)%1)),.17,.22,2.6),16,12),M(['#fff3e6','#ffc2d2','#f7d9a8'][i%3])),x,P.h(x,z)+.04,z,0,-an+Math.PI/2,0))}}
    // cookies to step on
    const ck=new THREE.Group();ck.add(mesh(surface(d=>{const p=disc(.33,.05,3)(d);p.x*=1+.03*Math.sin(Math.atan2(d.z,d.x)*7);return p},30,10),M('#e2ad6c')));for(let i=0;i<8;i++){const an=i*2.4,r=.25*Math.sqrt((i+.5)/8);ck.add(put(mesh(surface(se(.045,.03,.04,2),8,6),M('#6b3b2a')),Math.sin(an)*r,.045,Math.cos(an)*r))}const step1=[];for(const L of[path,path2])for(let i=1;i<L.length;i++)for(let k=0;k<3;k++){const t=(k+.5)/3,x=lerp(L[i-1][0],L[i][0],t)+rn(-.1,.1),z=lerp(L[i-1][1],L[i][1],t)+rn(-.1,.1);step1.push({x,y:P.h(x,z)+.015,z,ry:rn(TAU),s:rn(.85,1.1)})}g.add(many(geoOf(ck),this.deco.soft,step1));
    // little sweets growing in the grass: gumdrops, tiny blossoms, candy canes
    const taken=GROVE.flatMap(([k,x,z,r])=>{const s=Math.sin(r),q=Math.cos(r);return m.PLANTS[k].c.map(([a1,b1,r1])=>({x:x+a1*q+b1*s,z:z-a1*s+b1*q,r:r1}))}),spot=(n,e,near=0)=>{const L=[];for(let i=0;L.length<n&&i<4000;i++){const x=rn(-P.r,P.r),z=rn(-P.r,P.r);if(free(x,z,e)&&Math.hypot(x-P.start.x,z-P.start.z)>near&&taken.every(q=>Math.hypot(q.x-x,q.z-z)>q.r+e+.12))L.push({x,z,y:P.h(x,z)})}return L};
    const gum=surface(d=>{const p=se(.13,.15,.13,2.4)(d);if(p.y<0)p.y*=.35;return p},16,12);const duck=[],low=(geo,m,L,sh)=>{const im=many(geo,m,L,sh);g.add(im);duck.push(ducks(im,L))};low(gum,mat({color:'#ffffff',roughness:.25},.5),spot(46,.12,1.8).map((q,i)=>({...q,y:q.y+.04,s:rn(.7,1.15),c:['#ff7f9f','#ffc45e','#9be0a8','#a9c8fb','#d3b2f7'][i%5]})));
    {const f=new THREE.Group();f.add(blossom(.12));f.children[0].position.y=.2;f.add(cy(.012,.014,.22,'#5cba5a',0,.09,0,6));low(geoOf(f),this.deco.soft,spot(70,.05,1.2).map((q,i)=>({...q,ry:rn(TAU),rx:rn(.4),s:rn(.7,1.1),c:['#ffffff','#ffd9e6','#fff0b8'][i%3]})),false)}
    {const f=new THREE.Group();const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(t<.62?[0,t/.62*.62,0]:[.13-.13*Math.cos((t-.62)/.38*Math.PI),.62+.13*Math.sin((t-.62)/.38*Math.PI),0])}const cv=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)));for(let i=0;i<9;i++){const L=[];for(let k=0;k<=4;k++)L.push(cv.getPoint((i+k/4)/9).toArray());f.add(tube(L,.042,i%2?'#ffffff':'#f0435d'))}const q=spot(200,.3,2.5).filter(q=>Math.hypot(q.x,q.z)>8.2).slice(0,9);low(geoOf(f),this.deco.soft,q.map(s=>({...s,ry:rn(TAU),rz:rn(-.12,.12),s:rn(.9,1.3)})))}
    // toast butterflies, each with a pat of butter
    const sh=new THREE.Shape();sh.moveTo(.02,-.12);sh.lineTo(.2,-.13);sh.lineTo(.2,.03);sh.bezierCurveTo(.27,.06,.26,.16,.17,.16);sh.lineTo(.06,.16);sh.bezierCurveTo(-.0,.15,.0,.05,.02,.03);sh.closePath();const wg=new THREE.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:false}).rotateX(-Math.PI/2),inn=wg.clone().translate(-.115,.0,.005).scale(.76,1.6,.76).translate(.115,-.004,-.005);
    const flies=['#d9984f','#e8b06a','#cf8a45','#e0a45c'].map((k,i)=>{const f=new THREE.Group(),l=new THREE.Group(),r=new THREE.Group();for(const[w,s]of[[r,1],[l,-1]]){const q=new THREE.Group();q.scale.x=s;q.add(new THREE.Mesh(wg,new THREE.MeshLambertMaterial({color:k,side:THREE.DoubleSide})),new THREE.Mesh(inn,new THREE.MeshLambertMaterial({color:'#fff0cf',side:THREE.DoubleSide})));w.add(q)}f.add(l,r,bx(.075,.055,.17,'#ffe27a',0,.0,0,9));f.userData={l,r,a:i*1.7+.5};f.scale.setScalar(.95);g.add(f);return f});P.isle.flies=flies;
    fuse(extra,this.deco.soft);
    const feet=[];return{g,ground:geo,grass,tick:(dt,t,n)=>{feet.length=0;for(const o of this.G.cats())feet.push({x:o.pet.pos.x,z:o.pet.pos.z,y:o.pet.pos.y,r:.3+.62*o.pet.z});for(const q of duck)q(feet,dt);for(const f of flies){const u=f.userData;f.visible=n<.6;u.a+=dt*.3;const x=Math.cos(u.a*1.3)*(4.4+Math.sin(u.a*2.1)*2.2)-.8,z=Math.sin(u.a)*4.6+Math.cos(u.a*2.7)+1.6,low=P.h(x,z)+1.15+Math.sin(t*2.2+u.a)*.3,up=W.over(x,z,low)-low;u.h=(u.h||0)+(up-(u.h||0))*(1-Math.exp(-dt*(up>(u.h||0)?9:2.5)));f.rotation.y=Math.atan2(x-f.position.x,z-f.position.z);f.position.set(x,low+u.h,z);const w=.45+Math.sin(t*15+u.a)*.7;u.l.rotation.z=-w;u.r.rotation.z=w}}}}
}
