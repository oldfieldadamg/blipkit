// soft vinyl, puffy triangles and stickers that follow a round surface
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,se,surface,mesh} from '../util.js';
const C=h=>new THREE.Color(h);
// soft toy vinyl with patterns worked out per pixel, so every colour edge stays crisp
export function paint(o,pattern='',cols={},rim=.38){const m=new THREE.MeshPhysicalMaterial({roughness:.42,metalness:0,envMapIntensity:.75,clearcoat:.35,clearcoatRoughness:.35,...o});
  m.onBeforeCompile=s=>{for(const k in cols)s.uniforms[k]={value:C(cols[k])};
    s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader='varying vec3 vO;\n'+Object.keys(cols).map(k=>`uniform vec3 ${k};`).join('')+'\nfloat ed(float d){float w=fwidth(d)*.8+1e-5;return smoothstep(-w,w,d);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 p=vO;'+pattern+'}').replace('#include <opaque_fragment>',`{vec3 V=normalize(vViewPosition);float r=pow(1.-saturate(dot(normal,V)),3.);outgoingLight+=(diffuseColor.rgb*.7+.2)*r*${rim.toFixed(2)};}\n#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>pattern+rim+Object.keys(cols).join();return m}
// a horn: a tube along a curve that gets thinner and ends round
export function horn(pts,r0,r1,N=48,M=28){const c=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p))),P=[],I=[],fr=c.computeFrenetFrames(N);
  for(let i=0;i<=N+8;i++){const cap=Math.max(0,i-N)/8,t=Math.min(1,i/N),a=cap*Math.PI/2,r=lerp(r0,r1,Math.pow(t,.8))*Math.max(.001,Math.cos(a)),o=c.getPointAt(t).addScaledVector(fr.tangents[Math.min(i,N)],Math.sin(a)*r1),n=fr.normals[Math.min(i,N)],b=fr.binormals[Math.min(i,N)];
    for(let j=0;j<=M;j++){const u=j/M*TAU;P.push(o.x+(n.x*Math.cos(u)+b.x*Math.sin(u))*r,o.y+(n.y*Math.cos(u)+b.y*Math.sin(u))*r,o.z+(n.z*Math.cos(u)+b.z*Math.sin(u))*r)}}
  for(let i=0;i<N+8;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<=N+8;i++){const a=i*(M+1),b=a+M,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}return g}
// a puffy rounded triangle, corners A B C in the xy plane, h thick
export function fin(A,B,Cc,h=.07,r=.075,puff=.05,flare=0,seg=132,rings=92){const T=[A,B,Cc],cx=(A[0]+B[0]+Cc[0])/3,cy=(A[1]+B[1]+Cc[1])/3,q=T.map(p=>[p[0]-cx,p[1]-cy]);
  const inr=q.map((p,i)=>{const n=q[(i+1)%3],ex=n[0]-p[0],ey=n[1]-p[1],l=Math.hypot(ex,ey);return[ey/l,-ex/l,(p[0]*ey-p[1]*ex)/l]});if(inr[0][2]<0)inr.forEach(e=>{e[0]*=-1;e[1]*=-1;e[2]*=-1});
  const f=(x,y,z)=>{let m=-1e9,s=0;for(const e of inr){const d=x*e[0]+y*e[1]-e[2]+r;m=Math.max(m,d)}const th=h+puff*clamp(-m/.25),dz=Math.abs(z)-th+r;
      // distance to the shrunk triangle, corners included
      let dt;if(m<=0)dt=m;else{dt=1e9;for(let i=0;i<3;i++){const a=V[i],b=V[(i+1)%3],ex=b[0]-a[0],ey=b[1]-a[1],t=clamp(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey));dt=Math.min(dt,Math.hypot(x-a[0]-ex*t,y-a[1]-ey*t))}}
      const a=Math.max(dt,0),b=Math.max(dz,0);return Math.hypot(a,b)+Math.min(Math.max(dt,dz),0)-r};
  // corners of the triangle moved in by r
  const V=[0,1,2].map(i=>{const a=inr[(i+2)%3],b=inr[i],D=a[0]*b[1]-a[1]*b[0],p=a[2]-r,k=b[2]-r;return[(p*b[1]-a[1]*k)/D,(a[0]*k-p*b[0])/D]});
  const S=new V3(1,1,.32);const g=surface(d=>{const u=d.clone().multiply(S).normalize();let lo=0,hi=3;for(let i=0;i<34;i++){const m=(lo+hi)/2;f(u.x*m,u.y*m,u.z*m)<0?lo=m:hi=m}u.multiplyScalar(lo);u.z*=1+flare*clamp(-u.y*2.2+.35,0,1.2);return u},seg,rings);g.userData.c=[cx,cy];return g}
// a round sticker that follows the surface P, for eyes and cheeks
export function disc(P,az,el,ru,rv,off,tilt=0){const d0=new V3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),r=new V3(Math.cos(az),0,-Math.sin(az)),u=new V3().crossVectors(d0,r),pos=[],nor=[],uv=[],I=[],R=20,A=72,ct=Math.cos(tilt),st=Math.sin(tilt);
  const f=(x,y,o)=>{const X=(x*ct-y*st),Y=(x*st+y*ct),d=d0.clone().addScaledVector(r,X).addScaledVector(u,Y).normalize();return P(d.clone()).addScaledVector(d,o)};
  for(let i=0;i<=R;i++)for(let j=0;j<=A;j++){const q=i/R,a=j/A*TAU,x=Math.cos(a)*q,y=Math.sin(a)*q,o=off*Math.sqrt(Math.max(0,1-q**6))-.004*(q>.99),p=f(x*ru,y*rv,o),e=.004,n=f(x*ru+e,y*rv,off).sub(f(x*ru-e,y*rv,off)).cross(f(x*ru,y*rv+e,off).sub(f(x*ru,y*rv-e,off))).normalize();n.addScaledVector(r,x*q**8*.8).addScaledVector(u,y*q**8*.8).normalize();pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(x*.5+.5,y*.5+.5)}
  for(let i=0;i<R;i++)for(let j=0;j<A;j++){const a=i*(A+1)+j,b=a+A+1;I.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);return g}
