// Strawberry skin, leafy caps, and a helper that melts many small shapes into one.
import * as THREE from 'three';
import {TAU,V3,clamp,smooth,se,surface,mat,mesh} from './util.js';
import {thin,pair} from './slim.js';
import {attribute,atan,floor,fract,sqrt,max,length as len,vec2,vec3,mix,smoothstep,positionView,uniform,materialReference} from 'three/tsl';
const C=h=>new THREE.Color(h),ROW=.135;
export const LEAF='#5cba5a';
// hundreds of leaves and petals are alike: work each shape out once, and hand out copies
const had=new Map(),same=(k,f)=>{let g=had.get(k);if(!g)had.set(k,g=f());const q=new THREE.BufferGeometry().copy(g);q.type=g.type;q.parameters=g.parameters;q.userData={...g.userData};return q};
// golden seeds drawn crisply in the shader: rows of teardrops, fewer per row where the berry narrows
export const seedPaint=(gold=uniform(new THREE.Vector3(1,.74,.24)))=>c=>{const A=attribute('seedA','vec4'),B=attribute('seedB','vec2'),v=A.z.div(ROW),row=floor(v),yc=row.add(.5).mul(ROW).div(B.y),rr=sqrt(max(yc.mul(yc).oneMinus(),.02)).mul(B.x),n=max(floor(rr.mul(TAU/.185).add(.5)),3);
  const u=atan(A.x,A.y).div(TAU).add(.5).mul(n).add(row.mul(.5)),x=fract(u).sub(.5).mul(rr).mul(TAU).div(n),y=fract(v).sub(.5).mul(ROW),d=len(vec2(x.div(y.mul(-7).add(1).max(.35).mul(.0155)),y.div(.031))),aa=len(positionView).mul(.035).add(.06),on=A.w;
  const dip=smoothstep(1,2.1,d).oneMinus().mul(on),seed=smoothstep(aa.oneMinus(),aa.add(1),d).oneMinus().mul(on);return mix(c.mul(dip.mul(.3).oneMinus()),vec3(gold).mul(y.mul(7).add(1)),seed)};
// a cat's coat: the colour of the seeds is written on the material (seedK), so all cats share one recipe
let coat;export const coatPaint=()=>coat||(coat=seedPaint(materialReference('seedK','vec3')));
// where seeds go: k>1 makes them finer, k<1 bolder
export function seedy(g,a,b,on,k=1){const p=g.attributes.position,A=new Float32Array(p.count*4),B=new Float32Array(p.count*2),q=new V3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);A.set([q.x*k,q.z*k,q.y*k,on?on(q,i):0],i*4);B.set([a*k,b*k],i*2)}g.setAttribute('seedA',new THREE.BufferAttribute(A,4));g.setAttribute('seedB',new THREE.BufferAttribute(B,2));return g}
// (houses have one of their own: they can turn see-through, a berry hat must not)
let seeds;const bms={};export const berryMat=(k='')=>{let bm=bms[k];if(!bm){const paint=seeds||(seeds=seedPaint());bm=bms[k]=mat({vertexColors:true,paint,roughness:.32,envMapIntensity:.95},.38);bm.userData.paint=paint;bm.userData.shared=!k}return bm};
// a plump strawberry, widest near the top
export function berryGeo(w,h,o={}){const v=Object.values(o);return v.every(x=>typeof x==='string'||typeof x==='number'||x===undefined)?same('berry'+w+','+h+JSON.stringify(o),()=>berryGeo0(w,h,o)):berryGeo0(w,h,o)}
function berryGeo0(w,h,{col='#f0435d',deep='#c91f42',top='#ff7d86',seg=40,rings=30,k=.24/w,tip=.55}={}){const a=C(col),b=C(deep),c2=C(top);
  return seedy(surface(d=>{const p=se(w,h,w,2.15)(d),t=clamp((p.y+h)/(2*h)),f=tip+(1-tip)*Math.sin(Math.min(1,t*1.32+.12)*Math.PI/2);p.x*=f;p.z*=f;return p},seg,rings,(p,n,c)=>c.copy(a).lerp(b,smooth(.1,-h,p.y)*.55).lerp(c2,smooth(h*.35,h,p.y)*.6)),w,h*1.03,p=>smooth(h*.86,h*.72,p.y)*smooth(-h*.97,-h*.86,p.y),k)}
export function berry(w,h,o={}){const g=new THREE.Group();g.add(mesh(berryGeo(w,h,o),berryMat()),cap(w*(o.cap||.95),o.leaves||7,h*.93));return g}
const lm={};export const leafMat=(c=LEAF)=>lm[c]||(lm[c]=mat({color:c,roughness:.6},.35),lm[c].userData.shared=true,lm[c]);
// one plump leaf, growing along +z from the origin
export const leafGeo=(L,W,droop=.25,lift=.06)=>same([L,W,droop,lift].join(),()=>surface(d=>{const p=se(W,L*.055+.004,L*.55,2)(d);p.z+=L*.45;const t=clamp(p.z/L);p.x*=1.2-1.05*t*t;p.y+=L*(.05*Math.sin(t*5)-t*t*droop+t**5*lift)-Math.abs(p.x)*.18;return p},16,10));
export function cap(r,n=7,y=0,droop=.42,stalk=true){const g=new THREE.Group();g.position.y=y;for(let i=0;i<n;i++){const l=mesh(leafGeo(r*(i%2?.86:1),r*.33,droop,.14),leafMat());l.rotation.y=i/n*TAU+.2;l.position.y=r*.06;g.add(l)}
  if(stalk)g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,0,0],[.03,.24,0],[.12,.45,.02],[.3,.55,.05]].map(p=>new V3(...p).multiplyScalar(r))),10,r*.07,8),leafMat()));return g}
// a white strawberry blossom facing up
export function blossom(r,col='#ffffff'){const g=new THREE.Group(),w=mat({color:col,roughness:.6},.3),y=mat({color:'#ffcf4a',roughness:.5},.3);for(let i=0;i<5;i++){const a=i/5*TAU;g.add(mesh(same('petal'+r,()=>surface(se(r*.5,r*.13,r*.46,2.1),12,7)),w,Math.sin(a)*r*.54,0,Math.cos(a)*r*.54))}g.add(mesh(new THREE.SphereGeometry(r*.3,12,8),y,0,r*.12,0));return g}
// a strawberry slice: red rim, pink flesh, pale heart
export function slice(w,h,z){const a=C('#ef4660'),b=C('#ff9aa8'),c2=C('#fff0ee');return mesh(seedy(surface(d=>{const p=se(w,h,z,2.6)(d);p.x*=1-.32*clamp(-p.y/h*.5+.5)**1.4+.12;return p},36,22,(p,n,c)=>{const r=Math.hypot(p.x/w,(p.y+h*.05)/h);c.copy(c2).lerp(b,smooth(.18,.5,r)).lerp(a,smooth(.72,.86,r))}),1,1),berryMat())}
// melt everything under a group into a single mesh, keeping colours and seeds
export function fuse(root,m=berryMat(),keep=new Set()){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),P=[],N=[],K=[],A=[],B=[],I=[],J=[],gone=[],mx=new THREE.Matrix4(),nm=new THREE.Matrix3(),v=new V3();let base=0;
  (function walk(o){for(const c of o.children){if(keep.has(c))continue;walk(c);if(c.isMesh&&c.geometry.attributes.position&&c.visible){const g=c.geometry,p=g.attributes.position,n=g.attributes.normal,k=g.attributes.color,s=g.attributes.seedA,t=g.attributes.seedB,col=c.material.color;mx.multiplyMatrices(inv,c.matrixWorld);nm.getNormalMatrix(mx);const flip=mx.determinant()<0;
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mx);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);K.push(col.r*(k?k.getX(i):1),col.g*(k?k.getY(i):1),col.b*(k?k.getZ(i):1));s?A.push(s.getX(i),s.getY(i),s.getZ(i),s.getW(i)):A.push(0,99,0,0);t?B.push(t.getX(i),t.getY(i)):B.push(1,1)}
        const had=g.userData.slim,ix=g.index?g.index.array:null,size=mx.getMaxScaleOnAxis(),put=(L,ix,n)=>{for(let i=0;i<n;i+=3){const q=j=>base+(ix?ix[i+j]:i+j);flip?L.push(q(0),q(2),q(1)):L.push(q(0),q(1),q(2))}},f=had?null:thin(g,.009,size),l=thin(g,.055,size);
        /* what is modelled finer than a few millimetres nobody can see */if(f)put(I,f,f.length);else put(I,ix,had?had.full:ix?ix.length:p.count);if(l)put(J,l,l.length);else if(f)put(J,f,f.length);else put(J,ix,ix?ix.length:p.count);base+=p.count;gone.push(c)}}})(root);
  if(!gone.length)return null;for(const c of gone)c.parent.remove(c);const g=new THREE.BufferGeometry();for(const[k,a,n]of[['position',P,3],['normal',N,3],['color',K,3],['seedA',A,4],['seedB',B,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(I);pair(g,J);const o=mesh(g,m);root.add(o);return o}
