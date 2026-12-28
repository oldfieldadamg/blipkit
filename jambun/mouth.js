// A real little mouth: it opens right under the smile, dark and soft inside, with a chin, two tiny teeth and a tongue that bends over the lip instead of going through it.
// One mesh, reshaped only while something moves. All measures are in the head's own space.
import * as THREE from 'three';
import {clamp,lerp,smooth} from './util.js';
const C=h=>new THREE.Color(h),NU=18,TT=18,TR=12;
// colours along the cut from the palate, down the back, over the floor, across the lip (outlined like the smile it belongs to) and round the chin
const CUT=['#5a1230','#4a0e28','#5a1230','#7a1c3e','#a3345a','#d9607e','#4a1d33','#4a1d33','#4a1d33','#fff3ea','#fff6ee','#fff6ee','#fff6ee'].map(C),TIP=C('#ff8fa8'),ROOT=C('#d9486c'),LINE=C('#e8627f'),TOOTH=C('#fffdf6');
// where the round head lies behind the mouth: dented in a little, so there is room for one
const SY=.575,SZ=.6,SE=2.25,DENT=.05;
export const dent=(x,y)=>Math.exp(-((x/.09)**2)-((y+.288)/.052)**2);
const back=(x,y)=>SZ*Math.max(0,1-Math.abs(x/.78)**SE-Math.abs(y/SY)**SE)**(1/SE)-DENT*dent(x,y);
export const carve=p=>{if(p.z>0)p.z-=DENT*dent(p.x,p.y);return p};
// no fur where the mouth is
export const bald=p=>p.z>0?smooth(.12,.5,Math.exp(-((p.x/.135)**2)-((p.y+.283)/.074)**2)):0;
// the drawn smile, right half: it is the upper lip, so the mouth opens exactly along it
export const SMILE=[[0,-.17,.65],[0,-.2,.633],[.008,-.226,.624],[.03,-.2485,.612],[.06,-.255,.607],[.09,-.248,.6185],[.11,-.23,.632],[.12,-.211,.638],[.1235,-.2,.632]];
const smile=x=>{x=Math.abs(x);for(let i=2;i<SMILE.length;i++)if(x<=SMILE[i][0]||i===SMILE.length-1){const a=SMILE[i-1],b=SMILE[i],t=clamp((x-a[0])/(b[0]-a[0]));return[i===2?-.226:lerp(a[1],b[1],t),i===2?.624:lerp(a[2],b[2],t)]}};
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
export class Mouth{
  constructor(material){const K=CUT.length,nt=(TT+1)*TR,teeth=2*10,n=K*(NU+1)+nt+teeth,P=this.P=new Float32Array(n*3),col=new Float32Array(n*3),I=[];this.t0=K*(NU+1);this.f0=this.t0+nt;
    const put=(i,c)=>{col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b},c=new THREE.Color();
    for(let i=0;i<=NU;i++)for(let j=0;j<K;j++){put(i*K+j,CUT[j]);if(i<NU&&j<K-1){const a=i*K+j,b=a+K;I.push(a,a+1,b,b,a+1,b+1)}}
    for(let i=0;i<=TT;i++)for(let j=0;j<TR;j++){const a=j/TR*Math.PI*2,mid=Math.exp(-((Math.cos(a)/.22)**2))*(Math.sin(a)>0?1:0);put(this.t0+i*TR+j,c.copy(ROOT).lerp(TIP,smooth(.15,.6,i/TT)).lerp(LINE,mid*.75*(1-smooth(.75,1,i/TT))));if(i<TT){const q=this.t0+i*TR+j,r=this.t0+i*TR+(j+1)%TR;I.push(q,q+TR,r,r,q+TR,r+TR)}}
    // two small teeth hang from the upper lip
    for(const s of[0,1]){const o=this.f0+s*10,x=(s?1:-1)*.05;for(let j=0;j<9;j++){const a=j/9*Math.PI*2;put(o+j,TOOTH);I.push(o+j,o+(j+1)%9,o+9)}put(o+9,TOOTH)}
    const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(I);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,-.3,.55),.3);
    this.mesh=new THREE.Mesh(g,material);this.mesh.receiveShadow=true;this.mesh.raycast=()=>{};this.key='';this.shape(0,0,0)}
  // o: how far open, b: how far the tongue is out, s: which way it leans
  shape(o,b,s=0){b=clamp(b,0,1);o=clamp(Math.max(o,.24*smooth(0,.25,b)),0,1.15);const key=`${Math.round(o*120)},${Math.round(b*60)},${Math.round(s*200)}`;if(key===this.key)return;this.key=key;
    const P=this.P,K=CUT.length,Q=smooth(.08,.26,o),q=Math.min(1,o*4),W=.09+.016*o,D=.128*o,Y=-.243,zl=.598+.014*q-.034*o,lip=u=>Y-D*Math.max(0,1-Math.abs(u)**2.7)**(1/2.7);
    for(let i=0;i<=NU;i++){const v=i/NU*2-1,u=Math.sin(v*Math.PI/2),c=Math.sqrt(Math.max(0,1-u*u)),x=W*u,k=Q*smooth(0,.4,c),[ly,lz]=smile(x),y=lip(u),z=zl-.028*u*u,f=y-.014*c*q,w=k=>back(x,k)+.008,d=.016+.046*c,row=[
      [1,lerp(-.226,ly-.001,k),lerp(.572,lz+.0025,k)],[1,lerp(-.242,-.2685,k),lerp(Math.max(w(-.242),.53),.578,k)],[1,lerp(lerp(-.242,-.27,k),f,.5),w(lerp(-.242,f,.55))+.016*q],[1,f,Math.min(w(f)+.045,z-.024)],[1,f-.001,lerp(Math.min(w(f)+.045,z-.024),z-.014,.6)],[1,y-.003,z-.017],[1,y-.001,z-.0145],[1,y+.001,z-.007],[1.02,y-.006,z+.0004],[1.02,y-.0066,z+.0006],[1.06,y-d*.5,z+.003*c],[1.1,y-d*.95,z-.03-.012*o],[1.1,y-d*1.25-.012,back(x*1.1,y-d*1.25-.012)-.03]];
      for(let j=0;j<K;j++){const r=row[j],n=(i*K+j)*3;P[n]=x*r[0];P[n+1]=r[1];P[n+2]=r[2]}}
    for(const s of[0,1]){const n=this.f0+s*10,x=(s?1:-1)*.056,y=lerp(-.232,-.25,Q),z=lerp(.566,.594,Q);for(let j=0;j<9;j++){const a=j/9*Math.PI*2;P.set([x+Math.cos(a)*.012,y,z+Math.sin(a)*.009],(n+j)*3)}P.set([x*.97,y-.032,z-.002],(n+9)*3)}
    // the tongue follows one path: up from the back, over the lip and down the chin. Further out only means further along it
    const y=lip(0),h=.03*smooth(.28,.9,o),zb=back(0,y+.01)+.02,path=[[zb-.02,y-.004],[zb,y+.006],[lerp(zb,zl,.5),y+.01+h*.7],[zl-.024,y+.014+h*.3*(1-b)],[zl+.002,y+.014],[zl+.017,y-.008],[zl+.02,y-.038],[zl+.013,y-.072],[zl+.004,y-.1]],end=lerp(1.75,6,b*b*(3-2*b)),at=(t,k)=>{const i=Math.min(5,Math.floor(t)),f=t-i;return cr(path[i][k],path[i+1][k],path[i+2][k],path[i+3][k],f)},fat=smooth(.03,.25,o),wide=Math.min(.052,W*.62)*fat,plump=.02*(1-b)*smooth(.3,.9,o);
    for(let i=0;i<=TT;i++){const t=i/TT,e=t*end,z=at(e,0),yy=at(e,1),z2=at(Math.min(end+.01,e+.05),0),y2=at(Math.min(end+.01,e+.05),1);let dz=z2-z,dy=y2-yy;const l=Math.hypot(dz,dy)||1;dz/=l;dy/=l;
      const r=t>.6?Math.sqrt(Math.max(0,1-((t-.6)/.4)**2)):1,w=wide*r*(.88+.16*Math.sin(t*2.6)),th=.0095*fat*Math.min(1,r*1.5+.05),sx=s*t*t;
      for(let j=0;j<TR;j++){const a=j/TR*Math.PI*2,cx=Math.cos(a),sn=Math.sin(a),up=sn*(sn>0?th+plump*r:th)-(sn>0?.005*fat*r*Math.exp(-((cx/.3)**2)):0)+.004*cx*cx*r*fat*b,n=(this.t0+i*TR+j)*3;P[n]=cx*w+sx;P[n+1]=yy+up*dz;P[n+2]=z-up*dy}}
    this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals();this.g.attributes.normal.needsUpdate=true}}
