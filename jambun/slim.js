// Shadows and reflections do not need every little facet. Shapes that were modelled finely carry a second, coarser list of triangles
// at the end of the first one, made of the same points: shadows and mirrors draw that, the picture itself draws the fine one.
const all=new Set(),stack=[];
const dist=(p,a,b)=>Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b));
// shapes that are a net of rows and columns: [first point, points in a row, rows, corners in the list]
function net(g){const q=g.parameters,n=g.attributes.position.count,c=g.index?.count;if(!q||!c)return null;let a,b;
  if(g.type==='SphereGeometry'){a=q.widthSegments+1;b=q.heightSegments+1;if((q.phiLength??7)<6.28||(q.thetaLength??4)<3.14||q.thetaStart)return null;return a*b===n?[0,a,b,c]:null}
  if(g.type==='TorusGeometry'){a=q.tubularSegments+1;b=q.radialSegments+1}else if(g.type==='TubeGeometry'){a=q.radialSegments+1;b=q.tubularSegments+1}else if(g.type==='CylinderGeometry'){a=q.radialSegments+1;b=q.heightSegments+1;return[0,a,b,Math.min(c,(a-1)*(b-1)*6)]}else return null;
  return a*b===n&&c===(a-1)*(b-1)*6?[0,a,b,c]:null}
// every how many-th line stays, so that the edges come out about `edge` long; a round thing keeps at least `min` sides
const every=(n,len,edge,min)=>{const k=Math.max(min,Math.min(n,Math.round(n*len/edge)));if(k>=n)return null;const L=[];for(let i=0;i<=k;i++)L.push(Math.round(i*n/k));return L};
// the corners of g with edges about `edge` long (scale: how large it stands in the world), or null if it is coarse enough
export function thin(g,edge,scale=1){const had=g.userData.slim;if(had&&edge>=.04)return g.index.array.subarray(had.full,had.full+had.n);
  const N=net(g);if(!N)return null;const[o,a,b,c]=N,p=g.attributes.position,I=g.index.array;let across=0,down=0,m=0;
  for(let j=1;j<b-1||j===0;j+=Math.max(1,b>>2)){let s=0;for(let i=1;i<a;i++)s+=dist(p,o+j*a+i,o+j*a+i-1);across=Math.max(across,s/(a-1));if(j>=b-1)break}
  for(let i=0;i<a-1;i+=Math.max(1,a>>2)){let s=0;for(let j=1;j<b;j++)s+=dist(p,o+j*a+i,o+(j-1)*a+i);down+=s/(b-1);m++}down/=m;
  const X=every(a-1,across*scale,edge,6),Y=every(b-1,down*scale,edge,g.type==='SphereGeometry'?5:g.type==='CylinderGeometry'?1:4);if(!X&&!Y)return null;
  const cols=X||Array.from({length:a},(_,i)=>i),rows=Y||Array.from({length:b},(_,i)=>i),at=k=>[Math.floor((k-o)/a),(k-o)%a],[r0,c0]=at(I[0]),[r1,c1]=at(I[1]),[r2,c2]=at(I[2]),turn=(c1-c0)*(r2-r0)-(c2-c0)*(r1-r0)>0,out=[];
  for(let j=1;j<rows.length;j++)for(let i=1;i<cols.length;i++){const A=o+rows[j-1]*a+cols[i-1],B=o+rows[j-1]*a+cols[i],C=o+rows[j]*a+cols[i-1],D=o+rows[j]*a+cols[i];turn?out.push(A,B,D,A,D,C):out.push(A,D,B,A,C,D)}
  for(let i=c;i<I.length;i++)out.push(I[i]);return out}
// give a shape its light half. light: its corners
export function pair(g,light){const I=g.index.array,n=g.userData.slim?.full||I.length;if(g.userData.slim||light.length>n*.8)return g;const J=new(g.attributes.position.count>65535?Uint32Array:Uint16Array)(n+light.length);J.set(I.subarray?I.subarray(0,n):I.slice(0,n));J.set(light,n);
  g.setIndex(new g.index.constructor(J,1));g.setDrawRange(0,n);g.userData.slim={full:n,n:light.length};all.add(g);g.addEventListener('dispose',()=>all.delete(g));return g}
export const slim=(g,edge=.055)=>{if(g.userData.slim)return g;const L=thin(g,edge);return L?pair(g,L):g};
// only the fine half, for whoever takes a shape apart
export const fine=g=>{const s=g.userData.slim;if(!s)return g;const q=g.clone();q.userData={};q.setIndex(new g.index.constructor(g.index.array.slice(0,s.full),1));q.setDrawRange(0,Infinity);return q};
let on=false;const turn=v=>{if(v===on)return;on=v;for(const g of all){const s=g.userData.slim;v?g.setDrawRange(s.full,s.n):g.setDrawRange(0,s.full)}};
// shadows and mirrors are pictures within the picture: whatever was drawn before goes on as it was
export function watch(scene){scene.onBeforeRender=(r,s,c)=>{stack.push(on);turn(!!(c.isMirror||c.isOrthographicCamera))};scene.onAfterRender=()=>turn(stack.pop()||false)}
// after something went wrong in the middle of a picture
export const rest=()=>{stack.length=0;turn(false)};
