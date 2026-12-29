import * as THREE from 'three';
import {vinyl} from './gfx.js';
import {fine} from './slim.js';
export const mat=vinyl;
export const TAU=Math.PI*2, V3=THREE.Vector3;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
// repeatable random, so the island always looks the same
export function seeded(s){return (a=1,b)=>{s=(s*16807)%2147483647;const r=s/2147483647;return b===undefined?r*a:a+r*(b-a)}}
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
export function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=lerp;return L(L(L(h3(i,j,k),h3(i+1,j,k),u),L(h3(i,j+1,k),h3(i+1,j+1,k),u),v),L(L(h3(i,j,k+1),h3(i+1,j,k+1),u),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)}
export class Spring{constructor(k=120,d=10,x=0){this.k=k;this.d=d;this.x=x;this.v=0}
  step(t,dt){this.v+=((t-this.x)*this.k-this.v*this.d)*dt;this.x+=this.v*dt;if(this.x!==this.x){this.x=t===t?t:0;this.v=0}return this.x}}

// rounded-box-ish ellipsoid: n=2 is a sphere, higher is squarer
export const se=(a,b,c,n=2.5)=>d=>d.clone().multiplyScalar(Math.pow(Math.abs(d.x/a)**n+Math.abs(d.y/b)**n+Math.abs(d.z/c)**n,-1/n));
// sculpt a closed surface from a direction->point function, with true normals
export function surface(P,seg=40,rings=28,color){
  const g=new THREE.SphereGeometry(1,seg,rings),pos=g.attributes.position,nor=g.attributes.normal,col=color?new Float32Array(pos.count*3):null;
  const d=new V3(),t1=new V3(),t2=new V3(),up=new V3(),c=new THREE.Color(),e=2e-3;
  for(let i=0;i<pos.count;i++){d.fromBufferAttribute(pos,i).normalize();const p=P(d.clone());
    up.set(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0);t1.crossVectors(d,up).normalize();t2.crossVectors(d,t1);
    const a=P(d.clone().addScaledVector(t1,e).normalize()).sub(p),b=P(d.clone().addScaledVector(t2,e).normalize()).sub(p),n=a.cross(b).normalize();
    if(n.dot(d)<0)n.negate();
    pos.setXYZ(i,p.x,p.y,p.z);nor.setXYZ(i,n.x,n.y,n.z);
    if(col){color(p,n,c);c.toArray(col,i*3)}}
  if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.computeBoundingSphere();return g}

// (places on a picture are of no use without a picture, and shapes that carry the same things can share more)
export function mesh(g,m,x=0,y=0,z=0,shadow=true){if(m?.rimK!==undefined&&!m.map&&g.attributes.uv)g.deleteAttribute('uv');const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=shadow;return o}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData={ctx:x,c};return t}

// fold many still pieces into one mesh per material, so there is far less to draw
export function bake(root,keep=new Set()){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),gone=[];
  (function walk(o){for(const c of o.children){if(keep.has(c))continue;if(c.isMesh&&!c.isInstancedMesh&&!c.count&&!c.material.map&&!c.geometry.attributes.seedA){const k=c.material.uuid+(c.castShadow?1:0)+(c.receiveShadow?1:0)+(c.geometry.attributes.color?1:0);if(!by.has(k))by.set(k,[]);by.get(k).push(c)}walk(c)}})(root);
  for(const list of by.values()){if(list.length<2)continue;const P=[],N=[],C=[],col=!!list[0].geometry.attributes.color;for(const m of list){const g=(m.geometry.index?fine(m.geometry).toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));P.push(g.attributes.position.array);N.push(g.attributes.normal.array);if(col)C.push(g.attributes.color.array);gone.push(m)}
    const join=a=>{const o=new Float32Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o},g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(join(P),3));g.setAttribute('normal',new THREE.BufferAttribute(join(N),3));if(col)g.setAttribute('color',new THREE.BufferAttribute(join(C),3));
    const o=new THREE.Mesh(g,list[0].material);o.castShadow=list[0].castShadow;o.receiveShadow=list[0].receiveShadow;root.add(o)}
  for(const m of gone)if(m.children.length){m.geometry=new THREE.BufferGeometry();m.visible=true;m.isMesh=false}else m.parent.remove(m)}
