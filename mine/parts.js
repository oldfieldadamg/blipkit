// Everything a pet can be put together from. Every part hangs on a fixed place of the head or the back, so that all of them go together.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,se,surface,mat,mesh,fuse} from '../util.js';
import {piece,dress} from './coat.js';
export const COLORS=['#ff8fb1','#ff7a66','#ff9f3d','#ffd23f','#b6e04a','#54cf8a','#3fc9c4','#5cb8ff','#5f86ff','#a98bff','#d77bf0','#a56a48','#fffaf2','#5a5470'];
export const START={a:7,b:12,pat:0,ears:'cat',eyes:0,nose:'kitty',tail:'fox',wings:'none',voice:0};
export const C=h=>new THREE.Color(h);
const once=f=>{const m=new Map();return(k,...r)=>{if(!m.has(k))m.set(k,f(k,...r));return m.get(k)}};
// what is not fur: horns, leaves, noses. One paint for all of it
export const plain=mat({vertexColors:true,roughness:.42},.35);
const glowy=(c,e=.55)=>mat({color:c,emissive:c,emissiveIntensity:e,roughness:.3},.4);
const ball=(x,y,z,n=2,s=20,r=14)=>surface(se(x,y,z,n),s,r);
const sh=(P,s,r,k)=>dress(surface(P,s,r),k);
const SHAPE=once((k,f)=>f());const g=(k,f)=>SHAPE(k,f);
// ---------- the head and the body
export const headP=d=>{const p=se(.52,.445,.46,2.3)(d);p.x*=1+.08*smooth(.14,-.26,p.y);if(p.z>0)p.z+=.045*Math.exp(-((p.x/.16)**2+((p.y+.165)/.1)**2));return p};
export const bodyP=d=>{const p=se(.325,.32,.285,2.25)(d);p.x*=1+.12*smooth(.12,-.2,p.y);p.z*=1+.1*smooth(.1,-.2,p.y);return p};
const ang=p=>[Math.atan2(p.x,p.z),Math.atan2(p.y,Math.hypot(p.x,p.z))];
const FACE=[-.12,.7,.47];
export const HEAD=()=>g('head',()=>sh(headP,60,42,p=>{const[a,e]=ang(p),q=Math.hypot(a/FACE[1],(e-FACE[0])/FACE[2]),m=Math.hypot(a/.4,(e+.42)/.26);return[0,0,smooth(1.02,1.55,q)*(p.z<0?1:1),1-smooth(.75,1.1,m)]}));
export const BODY=()=>g('body',()=>sh(bodyP,40,30,p=>{const m=p.z>0?Math.hypot(p.x/.215,(p.y+.05)/.235):9;return[0,0,.8,1-smooth(.82,1.08,m)]}));
export const ARM=()=>g('arm',()=>sh(d=>{const p=se(.088,.165,.09,2.3)(d);const k=1+.16*smooth(.02,-.12,p.y);p.x*=k;p.z*=k;p.y-=.115;return p},24,20,p=>[0,smooth(-.215,-.245,p.y)*.9,.55,0]));
export const FOOT=()=>g('foot',()=>sh(d=>{const p=se(.115,.1,.15,2.4)(d);if(p.y<0)p.y*=.8;p.z+=.045;return p},28,20,(p,n)=>{const h=Math.hypot(p.x/.05,(p.y+.005)/.045),toe=Math.min(...[-1,0,1].map(s=>Math.hypot((p.x-s*.055)/.022,(p.y-.052+Math.abs(s)*.01)/.02)));return[0,n.z>.6?Math.max(1-smooth(.8,1.15,h),1-smooth(.8,1.2,toe)):0,n.z>.5?.0:.5,0]}));
// ---------- ears, and what else sits on a head. Each gives [left, right, middle]; an ear grows upwards from its own zero point
const inner=(w,y0,y1)=>(p,n)=>n.z>.25?(1-smooth(w*.75,w*1.05,Math.abs(p.x)))*smooth(y0,y0+.05,p.y)*(1-smooth(y1-.05,y1,p.y)):0;
const tri=(w,h,dz,k=.66)=>d=>{const p=se(w,h,dz,2.15)(d);p.x*=1-k*clamp((p.y+h*.45)/(h*1.45));if(p.z>0)p.z*=.55;p.y+=h*.62;return p};
const EARS0={
  cat:()=>sh(tri(.175,.19,.075),28,20,(p,n)=>{const q=inner(.105*(1-.62*clamp((p.y-.03)/.27)),.03,.25)(p,n);return[0,q,(1-q)*.75,0]}),
  fox:()=>sh(tri(.19,.27,.08),30,24,(p,n)=>{const q=inner(.11*(1-.6*clamp((p.y-.03)/.38)),.03,.3)(p,n);return[smooth(.27,.32,p.y),q,(1-q)*.8,0]}),
  pony:()=>sh(tri(.1,.15,.06,.7),24,18,(p,n)=>{const q=inner(.06*(1-.6*clamp(p.y/.2)),.02,.18)(p,n);return[0,q,(1-q)*.6,0]}),
  bunny:()=>sh(d=>{const p=se(.108,.33,.06,2.2)(d);p.x*=1+.14*smooth(-.1,.18,p.y);if(p.z>0)p.z*=.6;p.y+=.29;p.z-=p.y*p.y*.16;return p},26,34,(p,n)=>{const q=n.z>.2?(1-smooth(.045,.068,Math.abs(p.x)))*smooth(.06,.12,p.y)*(1-smooth(.46,.53,p.y)):0;return[0,q,(1-q)*.7,0]}),
  bear:()=>sh(d=>{const p=se(.15,.145,.075,2.1)(d);if(p.z>0)p.z*=.6;p.y+=.085;return p},26,20,(p,n)=>{const q=n.z>.25?1-smooth(.07,.1,Math.hypot(p.x,p.y-.085)):0;return[0,q,(1-q)*.8,0]}),
  mouse:()=>sh(d=>{const p=se(.235,.23,.06,2.05)(d);if(p.z>0)p.z*=.5;p.y+=.19;return p},34,26,(p,n)=>{const q=n.z>.25?1-smooth(.145,.18,Math.hypot(p.x,p.y-.19)):0;return[0,q,(1-q)*.55,0]}),
  puppy:()=>sh(d=>{const p=se(.125,.235,.055,2.3)(d);p.x*=1+.2*smooth(.05,-.2,p.y);p.y-=.17;p.z+=.03;return p},26,28,()=>[1,0,.8,0]),
  lamb:()=>sh(d=>{const p=se(.085,.17,.05,2.1)(d);p.x*=1-.35*smooth(.02,-.16,p.y);p.y-=.12;return p},22,20,(p,n)=>{const q=n.z>.3?1-smooth(.03,.05,Math.hypot(p.x,(p.y+.12)*.45)):0;return[0,q,(1-q)*.4,0]}),
  fin:()=>sh(d=>{const p=se(.05,.15,.11,2)(d);p.x*=.6;p.y+=.1;p.z-=p.y*.5;p.y+=.02*Math.sin(p.z*46);return p},20,20,()=>[1,0,0,0]),
  small:()=>sh(d=>{const p=se(.1,.1,.06,2.1)(d);if(p.z>0)p.z*=.6;p.y+=.06;return p},22,16,(p,n)=>{const q=n.z>.25?1-smooth(.045,.068,Math.hypot(p.x,p.y-.06)):0;return[0,q,(1-q)*.7,0]})};
const ear=k=>g('ear'+k,EARS0[k]);
const horn=()=>g('horn',()=>{const c=[];for(let i=0;i<9;i++){const t=i/8,r=.062*(1-t)+.012;c.push([new THREE.TorusGeometry(r,.018*(1-t*.5),8,20),i%2?'#fff1b8':'#ffc93c',0,.03+t*.3,0,Math.PI/2+.12,0,0])}c.push([new THREE.ConeGeometry(.066,.36,20),'#ffdf7a',0,.17,0]);return fuse(c)});
const dhorn=()=>g('dhorn',()=>fuse([0,1,2,3].map(i=>[ball(.052-.011*i,.06,.052-.011*i),i%2?'#fff4dc':'#ffe7b8',0,.02+i*.058,-.012*i*i,-.2*i])));
const leaf=()=>g('leaf',()=>{const L=d=>{const p=se(.1,.016,.17,2)(d);p.x*=1-.45*smooth(0,.17,p.z)-.25*smooth(0,-.17,p.z);p.z+=.17;p.y+=.12*Math.sin(p.z*5.2);return p};return fuse([[new THREE.CylinderGeometry(.018,.026,.13,10),'#4fb866',0,.055,0],[surface(L,18,12),'#66cf78',0,.1,0,-.1,.95,0],[surface(L,18,12),'#7be08b',0,.1,0,-.1,-.95,0]])});
const gill=()=>g('gill',()=>{const L=[];[[.5,.24],[.0,.28],[-.5,.22]].forEach(([a,l])=>{for(let i=0;i<8;i++){const t=(i+1)/8,x=l*t*Math.cos(a),y=l*t*Math.sin(a)+.06*t*t;L.push([ball(.03*(1-t*.35),.03*(1-t*.35),.03,2,10,8),i%2?'#ff7fa3':'#ff93b2',x,y,0]);if(i>1)for(const s of[-1,1])L.push([ball(.012,.034*(1-t*.3),.012,2,8,6),'#ff5e8c',x-Math.sin(a)*s*.034,y+Math.cos(a)*s*.034,0,0,0,a+s*.5])}});return fuse(L)});
const wool=()=>g('wool',()=>{const L=[],P=[[0,.03,.13,.13],[-.15,.0,.09,.115],[.15,0,.09,.115],[0,.08,-.02,.145],[-.16,.04,-.06,.12],[.16,.04,-.06,.12],[0,.05,-.17,.13],[-.27,-.06,-.03,.09],[.27,-.06,-.03,.09]];const V=[];for(const[x,y,z,r]of P)V.push([ball(r,r*.86,r,2,20,14),'#fff',x,y,z]);const f=fuse(V);return dress(f,()=>[0,0,1,.75])});
const stalk=()=>g('stalk',()=>{const c=new THREE.CatmullRomCurve3([new V3(0,0,0),new V3(0,.12,-.01),new V3(0,.23,.03),new V3(0,.3,.09)]);return fuse([[new THREE.TubeGeometry(c,16,.014,8),'#4a3a66']])});
const at=(o,az,el,k=.93)=>{const d=new V3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));o.position.copy(headP(d)).multiplyScalar(k);return o};
const pair=(f,az,el,rz,{ry=0,rx=0,k}={})=>[-1,1].map(s=>{const o=new THREE.Group(),i=new THREE.Group();o.add(i);i.add(f(s));at(o,s*az,el,k);o.rotation.set(rx,s*ry,-s*rz,'ZYX');o.userData.i=i;return o});
const mid=(o,az,el,k=.96,rx=0)=>{const q=new THREE.Group(),i=new THREE.Group();q.add(i);i.add(o);at(q,az,el,k);q.rotation.x=rx;q.userData.i=i;return q};
export const EARS={
  cat:c=>[...pair(()=>piece(c,ear('cat')),1.1,.92,.42,{ry:.28})],
  bear:c=>[...pair(()=>piece(c,ear('bear')),1.25,.86,.6,{ry:.2})],
  bunny:c=>[...pair(()=>piece(c,ear('bunny')),1.25,1.08,.24,{ry:.2,k:.9})],
  puppy:c=>[...pair(()=>piece(c,ear('puppy')),1.42,.62,-.5,{ry:.35,k:1.0})],
  fox:c=>[...pair(()=>piece(c,ear('fox')),1.12,.94,.36,{ry:.28})],
  mouse:c=>[...pair(()=>piece(c,ear('mouse')),1.25,.8,.62,{ry:.15})],
  unicorn:c=>[...pair(()=>piece(c,ear('pony')),1.35,1.0,.35,{ry:.3}),mid(mesh(horn(),plain),0,.98,.95,.42)],
  dragon:c=>[...pair(()=>piece(c,ear('fin'),false),1.55,.42,1.05,{ry:.1}),...pair(()=>mesh(dhorn(),plain),.95,1.1,.3,{k:.95})],
  lamb:c=>[...pair(()=>piece(c,ear('lamb')),1.5,.42,-1.0,{ry:.2,k:.97}),mid(piece(c,wool()),Math.PI,1.45,.93)],
  axolotl:c=>[...pair(s=>{const m=mesh(gill(),plain);m.scale.x=s;return m},1.62,.2,0,{ry:.35,k:.95})],
  bug:c=>[...pair(s=>{const q=new THREE.Group(),b=mesh(g('bugball',()=>ball(.055,.055,.055)),c.lamp,0,.31,.1);q.add(mesh(stalk(),plain),b);return q},1.0,1.18,.38,{ry:-.2})],
  sprout:c=>[...pair(()=>piece(c,ear('small')),1.35,.8,.62,{ry:.2}),mid(mesh(leaf(),plain),Math.PI,1.5,.98)]};
// ---------- tails: a chain that swings, or one piece
function chain(c,R,len,curve,k,extra){const top=new THREE.Group(),L=[];let q=top;R.forEach((r,i)=>{const j=new THREE.Group();j.position.set(0,0,i?-len:0);j.rotation.x=curve(i);q.add(j);const m=piece(c,g(`t${k}${i}`,()=>sh(se(r,r,r*1.18,2),22,16,p=>[k==='fox'||k==='squirrel'?(i>=R.length-2?1:0):k==='cat'&&i===R.length-1?1:0,0,k==='dragon'?.25:1,0])));m.position.z=-len*.35;j.add(m);extra?.(j,i,r);L.push(j);q=j});top.userData.L=L;return top}
const spike=()=>g('spike',()=>ball(.025,.075,.055,1.7,12,10)),starG=()=>g('stari',()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.055:.12,a=i/10*TAU;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}return new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:4}).translate(0,0,-.015)});
const finG=()=>g('finG',()=>sh(d=>{const p=se(.24,.022,.15,2)(d),a=Math.abs(p.x)/.24;p.z-=.12+a*.1*(p.z<0?1:.35);p.z+=p.z<-.12?(1-a)*.09:0;return p},36,16,p=>[p.z<-.12?1:.4,0,0,0]));
export const TAILS={
  none:()=>null,
  puff:c=>{const t=new THREE.Group();t.add(piece(c,g('puff',()=>sh(se(.135,.135,.135,2),24,18,()=>[0,0,1.25,.55]))));t.children[0].position.z=-.07;return t},
  fox:c=>chain(c,[.075,.115,.145,.13,.08],.12,i=>[.75,.2,.05,-.15,-.2][i],'fox'),
  cat:c=>chain(c,[.06,.058,.056,.056,.056,.06],.1,i=>[1.0,.2,.1,-.15,-.45,-.5][i],'cat'),
  squirrel:c=>chain(c,[.09,.14,.18,.19,.15,.1],.13,i=>[1.15,.35,.12,-.5,-.75,-.7][i],'squirrel'),
  curl:c=>{const t=new THREE.Group(),P=[];for(let i=0;i<=26;i++){const a=i/26*TAU*1.35;P.push(new V3(Math.sin(a)*.065,.02+(1-Math.cos(a))*.06,-.03-i/26*.15))}t.add(piece(c,g('curl',()=>dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),40,.032,10),()=>[0,.55,0,0])),false));return t},
  dragon:c=>chain(c,[.15,.135,.115,.095,.075,.05],.14,i=>[.3,.12,.1,-.05,-.3,-.4][i],'dragon',(j,i,r)=>{const s=piece(c,spike(),false);s.position.set(0,r*.95,-.045);s.scale.setScalar(1.1-i*.14);s.traverse(o=>o.geometry);j.add(s)}),
  mermaid:c=>chain(c,[.11,.09,.07],.12,i=>[.55,.1,.15][i],'mer',(j,i)=>{if(i===2){const f=piece(c,finG(),false);f.position.z=-.02;f.rotation.set(1.15,0,0);j.add(f)}}),
  star:c=>chain(c,[.045,.042,.04,.04],.11,i=>[.95,.25,.1,-.2][i],'thin',(j,i)=>{if(i===3){const s=mesh(starG(),c.lamp,0,.03,-.15);s.rotation.set(0,Math.PI,0);j.add(s)}})};
// ---------- wings
const outline=(P,depth=.012)=>{const s=new THREE.Shape();s.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++){const q=P[i];q.length===4?s.quadraticCurveTo(q[2],q[3],q[0],q[1]):s.lineTo(q[0],q[1])}return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:3,curveSegments:14}).translate(0,0,-depth/2)};
const flat=(P,z)=>[...P].length&&se(...P);
const wingB=()=>g('wingB',()=>{const f=fuse([[surface(d=>{const p=se(.23,.2,.02,2.1)(d);p.x+=.2;p.y+=.13+p.x*.28;return p},34,18),'#fff'],[surface(d=>{const p=se(.16,.15,.02,2.1)(d);p.x+=.15;p.y-=.12+p.x*.15;return p},28,16),'#fff']]);return dress(f,p=>{const u=Math.hypot((p.x-.22)/.15,(p.y-.19)/.13),v=Math.hypot((p.x-.17)/.1,(p.y+.15)/.09),q=Math.hypot((p.x-.36)/.035,(p.y-.27)/.035);return[Math.min(u,v)<1||q<1?0:1,0,0,Math.min(u,v)<.62?1:0]})});
const wingA=()=>g('wingA',()=>{const L=[];[[.42,.3,1],[.24,.33,.96],[.05,.32,.88],[-.15,.28,.78],[-.34,.21,.66]].forEach(([a,l,k])=>L.push([surface(d=>{const p=se(l*.55,.062*k+.012,.024,2.2)(d);p.x+=l*.55;return p},22,12),'#ffffff',.02,.06+a*.12,-.005*L.length,0,0,a+.18]));return dress(fuse(L),p=>[smooth(.26,.36,p.x)*.55,0,0,1])});
const wingD=()=>g('wingD',()=>dress(outline([[0,.05],[.22,.34,.06,.25],[.52,.3,.4,.36],[.42,.1,.42,.2],[.28,.03,.33,.11],[.12,-.09,.2,.03],[0,-.06]]),p=>[1,0,0,0]));
const boneD=()=>g('boneD',()=>{const t=(a,b,c)=>new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(...a),new V3(...b),new V3(...c)),12,.014,8);return dress(fuse([[t([0,.04,0],[.06,.25,0],[.22,.34,0]),'#fff'],[t([.22,.34,0],[.4,.36,0],[.52,.3,0]),'#fff'],[t([.22,.34,0],[.35,.24,0],[.42,.1,0]),'#fff'],[t([.22,.34,0],[.26,.18,0],[.28,.03,0]),'#fff']]),()=>[0,0,0,0])});
const wingF=()=>g('wingF',()=>fuse([[surface(d=>{const p=se(.25,.085,.008,2)(d);p.x+=.24;return p},30,10),'#fff',0,.06,0,0,0,.5],[surface(d=>{const p=se(.18,.07,.008,2)(d);p.x+=.17;return p},26,10),'#fff',0,-.02,0,0,0,-.3]]));
const rocket=()=>g('rocket',()=>{const L=[];for(const s of[-1,1])L.push([ball(.085,.19,.085,2.6),'#ff6f61',s*.1,0,0],[ball(.05,.05,.05),'#ffd23f',s*.1,.17,0],[new THREE.CylinderGeometry(.045,.07,.07,18),'#5a5470',s*.1,-.2,0]);L.push([surface(se(.07,.09,.05,4),16,12),'#fff4e0',0,.01,0],[ball(.035,.035,.02),'#5ff0ea',0,.02,-.05]);return fuse(L)});
const flap=(c,f,x,y,z,ry,k=1.5)=>{const w=new THREE.Group();for(const s of[-1,1]){const o=new THREE.Group();o.position.set(s*x,y,z);const m=f();m.scale.set(s*k,k,k);o.add(m);o.userData.s=s;o.userData.ry=ry;w.add(o)}w.userData.flap=w.children.slice();return w};
export const WINGS={
  none:()=>null,
  butterfly:c=>flap(c,()=>piece(c,wingB(),false),.05,.1,-.27,.42),
  angel:c=>flap(c,()=>piece(c,wingA(),false),.07,.06,-.27,.55),
  dragon:c=>flap(c,()=>{const w=new THREE.Group();w.add(piece(c,wingD(),false),piece(c,boneD(),false));return w},.06,.04,-.26,.5),
  fairy:c=>flap(c,()=>{const m=mesh(wingF(),c.veil);m.castShadow=false;return m},.05,.08,-.28,.45),
  rocket:c=>{const w=new THREE.Group(),r=mesh(rocket(),plain,0,.03,-.4);r.scale.setScalar(1.25);w.add(r);w.userData.jet=1;return w}};
// ---------- noses. The mouth is drawn (face.js), a beak is not
const NG={kitty:()=>fuse([[surface(d=>{const p=se(.036,.026,.024,2.2)(d);p.x*=1+p.y*9;return p},18,12),'#ff6f8d']]),bear:()=>fuse([[ball(.062,.043,.036,2.2),'#4a3040'],[ball(.02,.01,.008),'#cdbfd2',-.012,.02,.03,-.5]]),bunny:()=>fuse([[ball(.03,.022,.02,2.1),'#ff8fb1']]),dot:()=>fuse([[ball(.02,.016,.014),'#5a3550']]),
  pig:()=>fuse([[ball(.1,.076,.052,2.8,26,16),'#ff9db8'],[ball(.017,.028,.012),'#c9557c',-.034,0,.048],[ball(.017,.028,.012),'#c9557c',.034,0,.048]]),
  up:()=>fuse([[surface(d=>{const p=se(.125,.042,.115,2.3)(d);p.y=Math.max(p.y,-.008)-p.z*p.z*.9;p.z+=.05;return p},28,16),'#ffa62b']]),low:()=>fuse([[surface(d=>{const p=se(.1,.03,.09,2.3)(d);p.y=Math.min(p.y,.006)-p.z*p.z*.7;p.z+=.045;return p},24,14),'#ff9218'],[ball(.05,.01,.05),'#ff7f8e',0,.008,.04]])};
export const NOSES=['kitty','bear','bunny','beak','pig','fang','dot'];
export const noseG=k=>g('nose'+k,NG[k]||NG.kitty);
