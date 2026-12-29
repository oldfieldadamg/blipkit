import * as THREE from 'three';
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
  step(t,dt){this.v+=((t-this.x)*this.k-this.v*this.d)*dt;this.x+=this.v*dt;return this.x}}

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

// whatever stands between the camera and the pet turns see-through, in a round window that always lies over it. Its shadow stays.
// at: the pet, seen from the camera. k: 0 to 1
export const SEE={uAt:{value:new THREE.Vector3(0,0,-9)},uSee:{value:0}};
const seeHead='uniform vec3 uAt;uniform float uSee;\n',seeBody=`{float L=length(uAt),d=dot(-vViewPosition,uAt/L),r=length(-vViewPosition-uAt/L*d),R=mix(1.7,1.25,smoothstep(.55,.9,d/L)),h=dot(-vViewPosition-uAt,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)+.75;
  float gone=(1.-smoothstep(R*.72,R,r))*(1.-smoothstep(L-.75,L-.5,d))*smoothstep(.1,.32,h)*uSee;if(gone>=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}\n`;
export function veil(g){g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m.userData.see)return;m.userData.see=1;const was=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{was.call(m,s,r);Object.assign(s.uniforms,SEE);s.fragmentShader=seeHead+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+seeBody)};m.customProgramCacheKey=()=>'see'+key.call(m)});return g}

// soft vinyl look: standard shading plus a light rim
export function mat(o={},rim=.3,extra){const m=new THREE.MeshStandardMaterial({roughness:.6,metalness:0,envMapIntensity:.6,...o});
  m.onBeforeCompile=s=>{if(extra)Object.assign(s.uniforms,extra.uniforms);
    s.fragmentShader=(extra?extra.head:'')+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 V=normalize(vViewPosition);float r=pow(1.-saturate(dot(normal,V)),3.);outgoingLight+=(diffuseColor.rgb*.6+.25)*r*${rim.toFixed(2)};}\n#include <opaque_fragment>`);
    if(extra)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+extra.color)};
  m.customProgramCacheKey=()=>'rim'+rim+(extra?extra.key:'');return m}
export function mesh(g,m,x=0,y=0,z=0,shadow=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=shadow;return o}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData={ctx:x,c};return t}
// many small shapes become one, each in its own colour: one thing to draw instead of twenty. [shape, colour (none: it has its own), x,y,z, turned x,y,z, size]
export function fuse(L){const P=[],N=[],K=[],I=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();for(const[g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1]of L){const b=P.length/3,h=g.clone().applyMatrix4(m.compose(new V3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),Array.isArray(s)?new V3(...s):new V3(s,s,s))),p=h.attributes.position,n=h.attributes.normal,k=h.attributes.color;if(col)c.set(col);
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));if(!col&&k)K.push(k.getX(i),k.getY(i),k.getZ(i));else K.push(c.r,c.g,c.b)}if(h.index)for(const i of h.index.array)I.push(b+i);else for(let i=0;i<p.count;i++)I.push(b+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);return g}
