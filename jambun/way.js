// Finding the way round big things: a coarse map of where a cat can stand, searched only when the straight line is blocked.
const CELL=.3,SIZE=[.24,.52],edges=new WeakMap();
export class Way{
  // room: what the edge of this place is remembered under, so that only the things standing about are drawn in anew
  constructor(r,inside,solids,big=[],room={}){const all=[solids,[...solids,...big]],n=this.n=Math.ceil(r*2/CELL);this.r=r;let E=edges.get(room);if(!E||E.r!==r)edges.set(room,E={r,g:SIZE.map(m=>{const g=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!inside(this.x(i),this.x(j),m+.45))g[j*n+i]=1;return g})});
    this.maps=SIZE.map((m,w)=>{const g=E.g[w].slice();for(const c of all[w]){const q=c.r+m,j1=this.i(c.z+q),i1=this.i(c.x+q);for(let j=this.i(c.z-q);j<=j1;j++)for(let i=this.i(c.x-q);i<=i1;i++)if((c.x-this.x(i))**2+(c.z-this.x(j))**2<q*q)g[j*n+i]=1}return g})}
  x(i){return(i+.5)*CELL-this.r}
  i(x){return Math.max(0,Math.min(this.n-1,Math.floor((x+this.r)/CELL)))}
  map(baby){return this.maps[baby?0:1]}
  shut(x,z,baby){return!!this.map(baby)[this.i(z)*this.n+this.i(x)]}
  // is the straight line clear?
  see(x0,z0,x1,z1,baby){const g=this.map(baby),d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/(CELL*.5));for(let k=1;k<=n;k++){const t=k/n;if(g[this.i(z0+(z1-z0)*t)*this.n+this.i(x0+(x1-x0)*t)])return false}return true}
  // the nearest open spot, going outwards in rings
  near(x,z,baby){const g=this.map(baby),n=this.n,i=this.i(x),j=this.i(z);if(!g[j*n+i])return{x,z,i,j};for(let q=1;q<n;q++){let best=null,b=1e9;for(let a=-q;a<=q;a++)for(const[u,v]of[[i+a,j-q],[i+a,j+q],[i-q,j+a],[i+q,j+a]])if(u>=0&&v>=0&&u<n&&v<n&&!g[v*n+u]){const d=Math.hypot(this.x(u)-x,this.x(v)-z);if(d<b){b=d;best={x:this.x(u),z:this.x(v),i:u,j:v}}}if(best)return best}return{x:0,z:0,i,j}}
  // where to head next to get there, or null if she can go straight
  next(x0,z0,x1,z1,baby){const T=this.near(x1,z1,baby);if(this.see(x0,z0,T.x,T.z,baby))return T.x===x1&&T.z===z1?null:T;
    const g=this.map(baby),n=this.n,S=this.near(x0,z0,baby),s=S.j*n+S.i,e=T.j*n+T.i,cost=new Float32Array(n*n).fill(1e9),from=new Int32Array(n*n).fill(-1),heap=[],pop=()=>{const top=heap[0],v=heap.pop();if(heap.length){let k=0;for(;;){let c=k*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=v[0])break;heap[k]=heap[c];k=c}heap[k]=v}return top};
    const put=v=>{let k=heap.push(v)-1;while(k){const q=(k-1)>>1;if(heap[q][0]<=v[0])break;heap[k]=heap[q];k=q}heap[k]=v};
    cost[s]=0;put([0,s]);while(heap.length){const[,c]=pop();if(c===e)break;const ci=c%n,cj=(c-ci)/n,b=cost[c];for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const i=ci+di,j=cj+dj;if(i<0||j<0||i>=n||j>=n)continue;const k=j*n+i;if(g[k]||(di&&dj&&(g[cj*n+i]||g[j*n+ci])))continue;const w=b+(di&&dj?1.414:1);if(w<cost[k]-1e-4){cost[k]=w;from[k]=c;put([w+Math.hypot(i-T.i,j-T.j),k])}}}
    if(from[e]<0&&e!==s)return T;const path=[];for(let k=e;k>=0&&k!==s;k=from[k])path.push(k);
    // the furthest point along it she can already see
    for(const k of path){const x=this.x(k%n),z=this.x((k-k%n)/n);if(this.see(x0,z0,x,z,baby))return{x,z}}const k=path.at(-2)??path.at(-1)??s;return{x:this.x(k%n),z:this.x((k-k%n)/n)}}
}
