// The egg: a child paints it, taps it, and somebody comes out who looks like it
import * as THREE from 'three';
import {TAU,V3,clamp,lerp,smooth,rand,Spring,se,surface,mat,mesh,fuse} from '../util.js';
import {plain} from './parts.js';import {matte} from './home.js';
const eggP=d=>{const p=se(.5,.62,.5,2)(d);const k=1-.17*smooth(-.1,.62,p.y);p.x*=k;p.z*=k;return p};
export class Egg{constructor(A){this.A=A;const c=this.c=document.createElement('canvas');c.width=1024;c.height=512;this.x=c.getContext('2d');this.tex=new THREE.CanvasTexture(c);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=4;this.x.fillStyle='#fffaf0';this.x.fillRect(0,0,1024,512);for(let i=0;i<70;i++){this.x.fillStyle='rgba(230,205,170,.35)';this.x.beginPath();this.x.arc(rand(1024),rand(60,450),rand(2,5),0,TAU);this.x.fill()}
    const g=this.g=new THREE.Group();g.position.set(0,0,.42);this.m=mesh(surface(eggP,64,44),new THREE.MeshStandardMaterial({map:this.tex,color:'#fff4e2',roughness:.4,envMapIntensity:.7}),0,.78,0);this.m.geometry.rotateY(-Math.PI/2);this.body=new THREE.Group();this.body.position.y=.12;this.m.position.y=.64;this.body.add(this.m);g.add(this.body);
    const n=[];for(let i=0;i<46;i++){const t=rand(TAU),r=rand(.42,.6);n.push([new THREE.CylinderGeometry(.018,.022,rand(.45,.75),6),['#d9a45f','#c98f4c','#e8bd7c'][i%3],Math.sin(t)*r,rand(.05,.2),Math.cos(t)*r,Math.PI/2+rand(-.2,.2),t+Math.PI/2+rand(-.4,.4),0])}g.add(mesh(fuse([[new THREE.TorusGeometry(.5,.14,10,30),'#c99350',0,.1,0,1.57],...n]),matte));A.scene.add(g);
    this.sp=new Spring(160,7);this.sq=new Spring(190,10);this.used={};this.dots=0;this.lines=0;this.cr=0;this.last=null;this.t=0;this.wig=2}
  // u,v on the shell
  spot(x,y){this.A.cast(x,y);const h=this.A.rays.intersectObject(this.m)[0];return h?h.uv:null}
  paint(x,y,col,down){const u=this.spot(x,y);if(!u){this.last=null;return false}const X=u.x*1024,Y=(1-u.y)*512,c=this.x,k=1/Math.max(.35,Math.sin(clamp(u.y,.06,.94)*Math.PI));c.fillStyle=c.strokeStyle=col;const dot=(px,py,r)=>{for(const o of[-1024,0,1024]){c.beginPath();c.ellipse(px+o,py,r*k,r,0,0,TAU);c.fill()}};
    if(down||!this.last){dot(X,Y,30);if(down){for(let i=0;i<5;i++)dot(X+rand(-58,58)*k,Y+rand(-46,46),rand(4,10));this.dots++}}else{const[a,b]=this.last;let dx=X-a;if(Math.abs(dx)<500){const n=Math.ceil(Math.hypot(dx,Y-b)/9);for(let i=1;i<=n;i++)dot(lerp(a,X,i/n),lerp(b,Y,i/n),25);this.lines+=Math.hypot(dx,Y-b)/300}}
    this.last=[X,Y];this.used[col]=(this.used[col]||0)+(down?1.2:.12);this.tex.needsUpdate=true;return true}
  up(){this.last=null}
  poke(){this.sp.v+=(Math.random()<.5?-1:1)*3.2;this.sq.v-=2.5}
  crack(){this.cr++;this.sp.v+=(this.cr%2?1:-1)*5;this.sq.v-=4;const c=this.x;c.strokeStyle='#5a3b46';c.lineWidth=5;c.lineJoin='round';c.beginPath();const y=215,n=26,to=this.cr*n/4;for(const s of[1,-1]){c.moveTo(512,y);for(let i=1;i<=to;i++)c.lineTo(512+s*i*512/n,y+(i%2?-24:20)+rand(-7,7))}c.stroke();if(this.cr>1){c.lineWidth=3.5;c.beginPath();for(let i=0;i<this.cr*2;i++){let X=512+rand(-260,260),Y=y;c.moveTo(X,Y);for(let j=0;j<3;j++){X+=rand(-26,26);Y+=rand(12,30)*(i%2?1:-1);c.lineTo(X,Y)}}c.stroke()}this.tex.needsUpdate=true;return this.cr}
  // breaks into a cap, which stays on the head, and pieces that fly
  burst(){const A=this.A;this.m.visible=false;this.open=1;const col=Object.keys(this.used).length?Object.entries(this.used).sort((a,b)=>b[1]-a[1]).map(e=>e[0]):['#fffaf0'];A.fx('sq',new V3(0,.8,.5),26,{c:['#fffaf0',...col],s:.15,v:2.4,up:3,g:7,l:1.3,sp:.3});A.fx('star',new V3(0,1,.45),16,{s:.14,v:2.4,up:2.4,c:['#fff','#ffe98a',...col]});
    const lid=mesh(surface(d=>{const p=se(.47,.3,.45,2)(d),a=Math.atan2(p.x,p.z);if(p.y<-.02){p.y=-.03-.07*Math.abs(Math.sin(a*4.5))}return p},54,28),this.m.material.clone());lid.material.side=THREE.DoubleSide;this.lid=lid;return lid}
  step(dt){this.t+=dt;if(this.t>this.wig){this.wig=this.t+rand(2.2,4.5);if(!this.open){this.poke();this.onwig?.()}}this.body.rotation.z=this.sp.step(0,dt)*.5;const q=this.sq.step(0,dt);this.body.scale.set(1-q*.4,1+q,1-q*.4)}
  end(){this.A.scene.remove(this.g);this.tex.dispose()}}
