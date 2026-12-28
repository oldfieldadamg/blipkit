// our own lab pet: a bun-faced hoverer whose ears, mitts, disc and curly tail all float free
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,se,surface,mesh} from '../util.js';
import {paint,fin,disc} from './toy.js';
const s=Math.sin,c=Math.cos;
const tex=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return[t,cv.getContext('2d')]};
const eye=k=>{const[t,x]=tex(256,320);t.draw=(m,sd,lx=0,ly=0)=>{x.clearRect(0,0,256,320);x.lineCap='round';x.strokeStyle=k.ink;x.lineWidth=36;if(m==='happy'||m==='sleep'){const u=m==='happy'?1:-.7;x.beginPath();x.moveTo(46,170+u*34);x.quadraticCurveTo(128,170-u*100,210,170+u*34);x.stroke();t.needsUpdate=true;return}
  const w=m==='wow'?1.06:1,E=(X,Y,a,b,f)=>{x.fillStyle=f;x.beginPath();x.ellipse(X,Y,a,b,0,0,TAU);x.fill()};E(128,160,108*w,138*w,k.ink);x.save();x.beginPath();x.ellipse(128,160,96*w,126*w,0,0,TAU);x.clip();const g=x.createLinearGradient(0,150,0,300);g.addColorStop(0,k.ink);g.addColorStop(1,k.iris);E(128+lx*10,236-ly*10,92,74,g);x.restore();E(94+lx*20,98-ly*20,m==='wow'?42:35,m==='wow'?50:43,'#fff');E(166+lx*14,212-ly*14,18,20,'#ffffffdd');t.needsUpdate=true};return t};
let sf;const soft=()=>{if(sf)return sf;const[t,x]=tex(128,128),g=x.createRadialGradient(64,64,18,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);t.colorSpace=THREE.NoColorSpace;return sf=t};
const ring=(n,r,y,R)=>Array.from({length:n},(_,i)=>[r*s(i/n*TAU),y,r*c(i/n*TAU),R]);
const F=1,TAIL=[[-.38,-.03],[.35,.5],[.03,-.47]],FOOT=[[-.56,-.2],[-.05,.24],[.58,-.08]];
const tb=(T,R)=>{const x=(T[0][0]+T[1][0]+T[2][0])/3,y=(T[0][1]+T[1][1]+T[2][1])/3,q=T.map(a=>[a[0]-x,a[1]-y]);return[[0,0,0,R],...q.flatMap((a,i)=>{const b=q[(i+1)%3];return[[a[0]*.82,a[1]*.82,0,R],[(a[0]+b[0])*.42,(a[1]+b[1])*.42,0,R]]})]};
export class Pal{constructor(k){this.k=k;const g=this.root=new THREE.Group();this.parts={};
  const part=(n,p,r=[0,0,0])=>{const o=new THREE.Group();o.position.set(...p).multiplyScalar(F);o.scale.setScalar(F);o.rotation.set(...r);o.userData.home=o.position.clone();o.userData.rot=new V3(...r);g.add(o);return this.parts[n]=o};
  const head=part('head',[0,1.52,.56],[0,.5,0]),hp=d=>{const p=se(.6,.54,.5,2.1)(d);p.x*=1-.24*smooth(-.2,.55,p.y);p.z*=1-.12*smooth(0,.55,p.y);return p};
  head.add(mesh(surface(hp,96,64),paint({color:k.main},'diffuseColor.rgb=mix(diffuseColor.rgb,cF,ed(p.y-.27+p.x*.35));diffuseColor.rgb=mix(diffuseColor.rgb,cC,ed(.028-abs(p.y-.27+p.x*.35)));',{cF:k.fin,cC:k.stripe})));
  const st=(az,el,u,v,off,map,tilt=0)=>{const m=mesh(disc(hp,az,el,u,v,off,tilt),new THREE.MeshPhysicalMaterial({map,transparent:true,depthWrite:false,roughness:.2,clearcoat:.8,clearcoatRoughness:.1,envMapIntensity:.45}));m.castShadow=false;head.add(m);return m};
  this.eyes=[-1,1].map(q=>{const tx=eye(k);st(q*.62,.1,.2,.265,.012,tx,q*-.05);const ch=mesh(disc(hp,q*1.02,-.26,.15,.105,.008),new THREE.MeshStandardMaterial({color:k.cheek,roughness:.7,emissive:k.cheek,emissiveIntensity:.25,transparent:true,alphaMap:soft(),depthWrite:false}));ch.castShadow=false;head.add(ch);return{tx,s:q}});
  
  this.bill=new THREE.Group();this.bill.position.set(0,-.13,.43);head.add(this.bill);
  // a wide flat duckling bill that really opens
  const bl=(w,h,l,up)=>surface(d=>{const p=se(w,h,l,2.4)(d);if(up?p.y<0:p.y>0)p.y*=.25;const t=clamp((p.z+l)/(2*l));p.x*=lerp(.8,1.16,smooth(.2,.85,t));if(up)p.y+=.09*(1-t)*(1-t);p.y+=.07*t*t;return p},64,40),bm=paint({color:k.bill});
  this.up=new THREE.Group();this.lo=new THREE.Group();this.up.add(mesh(bl(.27,.075,.25,true),bm,0,.015,.17));this.lo.add(mesh(bl(.235,.06,.22,false),bm,0,-.005,.15),mesh(surface(se(.15,.02,.16,2.2),28,16),new THREE.MeshStandardMaterial({color:'#ff7f8e',roughness:.6}),0,.022,.17,false));for(const q of[-1,1])this.up.add(mesh(surface(se(.02,.012,.03,2),12,8),new THREE.MeshStandardMaterial({color:k.ink,roughness:.6}),q*.075,.108,.09,false));this.bill.add(this.up,this.lo);
  // feather tuft
  this.tuft=new THREE.Group();this.tuft.position.set(0,.5,-.02);head.add(this.tuft);for(const[a,l,z]of[[-.5,.13,0],[.5,.13,0],[0,.18,.02]]){const g=surface(se(.055,l,.05,2),24,18);g.translate(0,l*.8,0);const m=mesh(g,paint({color:k.fin}),0,0,z);m.rotation.z=a;this.tuft.add(m)}
  const b=part('body',[0,.94,-.44],[.17,0,0]);b.add(mesh(surface(se(.56,.235,.58,2.1),90,60),paint({color:k.main},'float up=ed(p.y-.012);diffuseColor.rgb=mix(cF,diffuseColor.rgb,up);diffuseColor.rgb=mix(diffuseColor.rgb,cC,ed(.125-abs(p.z+.13)));',{cF:k.fin,cC:k.stripe})));this.lamp=new THREE.MeshBasicMaterial();
  const tri=(n,p,T,h,l)=>part(n,p,[0,Math.PI/2,0]).add(mesh(fin(...T,h,.055,.05),paint({color:k.fin},'float l='+l+';diffuseColor.rgb=mix(diffuseColor.rgb,cM,ed(l));',{cM:k.main})));
  tri('tail',[0,1.13,-1.48],TAIL,.06,'min(.447*p.x-.894*p.y-.016,.933*p.x-.359*p.y-.014)');tri('foot',[0,.3,-.42],FOOT,.09,'.545*p.x+.84*p.y-.03');
  this.balls={head:[[0,0,0,.51],[-.13,-.06,0,.47],[.13,-.06,0,.47],[-.16,-.12,.68,.15],[.16,-.12,.68,.15],[0,.68,0,.16]],body:[[0,0,0,.24],...ring(12,.35,0,.24)],tail:tb(TAIL,.12),foot:tb(FOOT,.13)};for(const n in this.balls)this.balls[n]=this.balls[n].map(b=>b.map(v=>v*F));this.set({})}
 set({t=0,mood='open',open=0,lx=0,ly=0,yaw=0}){this.root.rotation.y=yaw;for(const e of this.eyes)e.tx.draw(mood,e.s,lx,ly);this.up.rotation.x=-open*.28;this.lo.rotation.x=open*.5;this.tuft.rotation.set(.12*s(t*2.3),0,.10*s(t*3.1));this.lamp.color.set(this.k.glow).multiplyScalar(1.05+.35*s(t*5))}}
export const P={mint:{main:'#f47b2c',fin:'#22907f',bill:'#ffcf45',stripe:'#fff1d8',glow:'#fff2a8',ink:'#1d2b3a',iris:'#2f9c8c',cheek:'#ff6f61'},grape:{main:'#86c43c',fin:'#6a3bb0',bill:'#ff9d3f',stripe:'#fbf6e4',glow:'#fdffb8',ink:'#2a1848',iris:'#8a63e0',cheek:'#ff8fb4'}};
