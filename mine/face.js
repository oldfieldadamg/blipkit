// The face is drawn on a thin film that lies on the head: eyes, cheeks and mouth can never slip into each other or into the fur.
import * as THREE from 'three';
import {TAU,V3,clamp,lerp} from '../util.js';
import {headP} from './parts.js';
export const EYES=[['#3d8bff','round'],['#2fbf71','round'],['#a05cf0','star'],['#ffab1f','cat'],['#2a1838','dot'],['#ff5b8d','heart'],['#ff8ad8','rainbow'],['#7a5230','round'],['#20c5c9','sparkle'],['#e0453a','round']];
const W=768,H=456,UW=.95,VH=.62,EL=-.12,INK='#2a1838';
const film=()=>{const nx=56,ny=36,P=[],N=[],T=[],I=[],f=(u,v)=>{const a=u*UW,e=EL+v*VH;return headP(new V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)))};
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/ny*2-1,p=f(u,v),n=f(u+.01,v).sub(p).cross(f(u,v+.01).sub(p)).normalize();p.addScaledVector(n,.0045);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);T.push(i/nx,j/ny)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;I.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g};let G=null;
const X=a=>W/2+a/UW*W/2,Y=e=>H/2-(e-EL)/VH*H/2;
export class Face{
  constructor(){this.c=document.createElement('canvas');this.c.width=W;this.c.height=H;this.x=this.c.getContext('2d');this.tex=new THREE.CanvasTexture(this.c);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=4;this.tex.generateMipmaps=true;
    this.mesh=new THREE.Mesh(G||(G=film()),new THREE.MeshStandardMaterial({map:this.tex,transparent:true,roughness:.38,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false}));this.mesh.receiveShadow=true;this.mesh.renderOrder=2;
    Object.assign(this,{mood:'open',mouth:'smile',open:0,blink:0,lx:0,ly:0,eyes:0,nose:'kitty',blush:'#ff7f9e',key:'',dirt:null,t:0,light:0})}
  // open: how far the mouth is open. dirt: spots on the teeth while they are being brushed
  draw(t){this.t=t;const live=/dizzy|star|cry/.test(this.mood)||EYES[this.eyes][1]==='sparkle'&&0,k=[this.mood,this.mouth,Math.round(this.open*14),Math.round(this.blink*7),Math.round(this.lx*9),Math.round(this.ly*7),this.eyes,this.nose,this.light,live?Math.floor(t*16):0,this.dirt?this.dirt.key:''].join();if(k===this.key)return;this.key=k;const x=this.x;x.clearRect(0,0,W,H);
    for(const s of[-1,1]){const g=x.createRadialGradient(0,0,2,0,0,46),a=/happy|love|yum|shy/.test(this.mood)?.95:.62;g.addColorStop(0,`rgba(255,96,130,${a})`);g.addColorStop(.55,`rgba(255,110,140,${a*.6})`);g.addColorStop(1,'rgba(255,120,150,0)');x.save();x.translate(X(s*.70),Y(-.29));x.scale(1,.66);x.fillStyle=g;x.fillRect(-48,-48,96,96);x.restore();this.eye(x,X(s*.42),Y(-.05),s)}
    this.lips(x);this.tex.needsUpdate=true}
  eye(x,cx,cy,s){const[iris,kind]=EYES[this.eyes]||EYES[0],m=this.mood,line=w=>{x.lineWidth=w;x.lineCap=x.lineJoin='round';x.strokeStyle=this.light?'#fff3ff':INK};x.save();x.translate(cx,cy);
    const arc=(up,w=13)=>{line(w);x.beginPath();x.moveTo(-47,up*20);x.quadraticCurveTo(0,-up*36,47,up*20);x.stroke()};
    if(m==='happy'||m==='yum'){arc(1);x.restore();return}
    if(m==='closed'){arc(-1,11);x.restore();return}
    if(m==='wink'&&s>0){arc(1);x.restore();return}
    if(m==='squeeze'){line(12);x.beginPath();x.moveTo(-s*34,-26);x.lineTo(s*26,0);x.lineTo(-s*34,26);x.stroke();x.restore();return}
    if(m==='love'){x.fillStyle='#ff4f7d';x.beginPath();x.moveTo(0,52);x.bezierCurveTo(-92,-8,-46,-76,0,-32);x.bezierCurveTo(46,-76,92,-8,0,52);x.fill();x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.ellipse(-26,-28,11,8,-.6,0,TAU);x.fill();x.restore();return}
    if(m==='star'){x.rotate(Math.sin(this.t*3)*.22);x.fillStyle='#ffc21a';x.strokeStyle='#e08a00';x.lineWidth=5;x.lineJoin='round';x.beginPath();for(let i=0;i<10;i++){const r=i%2?27:58,a=i/10*TAU;x[i?'lineTo':'moveTo'](Math.sin(a)*r,-Math.cos(a)*r)}x.closePath();x.fill();x.stroke();x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.ellipse(-12,-16,9,6,-.6,0,TAU);x.fill();x.restore();return}
    if(m==='dizzy'){line(9);x.beginPath();for(let i=0;i<60;i++){const a=i*.24+this.t*7*s,r=4+i*.72;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke();x.restore();return}
    const big=m==='wow'?1.1:1,b=clamp(this.blink),rx=(kind==='dot'?31:63)*big,ry0=(kind==='dot'?37:82)*big,ry=Math.max(5,ry0*(1-b)),lid=m==='sleepy'?.02:m==='sad'?-.62:-2;
    if(b>.86){arc(-1,11);x.restore();return}
    x.save();x.translate(this.lx*11,-this.ly*9);x.beginPath();x.ellipse(0,(ry0-ry)*.25,rx,ry,0,0,TAU);
    if(lid>-2){x.save();const cut=new Path2D();cut.rect(-90,lid*ry0,180,240);x.clip(cut);x.beginPath();x.ellipse(0,0,rx,ry,0,0,TAU)}
    x.fillStyle=INK;x.fill();if(this.light){x.lineWidth=4;x.strokeStyle='rgba(255,240,255,.75)';x.stroke()}x.save();x.clip();
    if(kind!=='dot'){const ix=this.lx*7,iy=-this.ly*6;let g;if(kind==='rainbow'){g=x.createLinearGradient(-rx,0,rx,ry);['#ff6f91','#ffc75f','#7ee081','#5cc8ff','#b28bff'].forEach((c,i)=>g.addColorStop(i/4,c))}else{g=x.createRadialGradient(ix,ry*.62+iy,6,ix,ry*.25+iy,ry*1.05);g.addColorStop(0,'#ffffff');g.addColorStop(.16,iris);g.addColorStop(.62,iris);g.addColorStop(1,INK)}
      x.globalAlpha=.96;x.fillStyle=g;x.beginPath();x.ellipse(ix,8+iy,rx*.84,ry*.84,0,0,TAU);x.fill();x.globalAlpha=1;
      // darker towards the lid, and the pupil
      const d=x.createLinearGradient(0,-ry,0,ry*.5);d.addColorStop(0,'rgba(30,14,46,.92)');d.addColorStop(1,'rgba(30,14,46,0)');x.fillStyle=d;x.fillRect(-rx,-ry,rx*2,ry*1.6);x.fillStyle='#1c0f28';const k=m==='wow'?.62:1;x.beginPath();
      if(kind==='cat')x.ellipse(ix,4+iy,10*k,ry*.6,0,0,TAU);else if(kind==='heart'){const q=.55*k;x.moveTo(ix,iy+34*q);x.bezierCurveTo(ix-62*q,iy-6*q,ix-30*q,iy-50*q,ix,iy-20*q);x.bezierCurveTo(ix+30*q,iy-50*q,ix+62*q,iy-6*q,ix,iy+34*q)}
      else if(kind==='star')for(let i=0;i<10;i++){const r=(i%2?11:25)*k,a=i/10*TAU;x[i?'lineTo':'moveTo'](ix+Math.sin(a)*r,4+iy-Math.cos(a)*r)}else x.ellipse(ix,2+iy,rx*.42*k,ry*.45*k,0,0,TAU);x.fill()}
    x.restore();const hi=(a,c,r,q=1)=>{x.fillStyle=`rgba(255,255,255,${q})`;x.beginPath();x.ellipse(a,c,r,r*1.12,0,0,TAU);x.fill()};const sc=ry/ry0;
    if(kind==='dot'){hi(-9,-13*sc,10);hi(11,12*sc,4,.8)}else{hi(-19+this.lx*2,-29*sc,19*Math.min(1,sc*1.3));hi(21+this.lx*2,24*sc,8.5,.92);if(kind==='sparkle'||m==='wow'){hi(20,-30*sc,6);hi(-24,20*sc,5,.85)}}
    if(m==='sad'||m==='cry'){hi(-4,46*sc,9,.8);hi(-28,34*sc,6,.7)}
    if(lid>-2)x.restore();x.restore();
    // the lash line, and brows that say how it feels
    line(kind==='dot'?0.01:9);if(kind!=='dot'){x.beginPath();if(lid>-2){x.moveTo(-rx+this.lx*11,lid*ry0+(m==='sad'?s*-14:0));x.quadraticCurveTo(this.lx*11,lid*ry0-5,rx+this.lx*11,lid*ry0+(m==='sad'?s*14:0))}else x.ellipse(this.lx*11,(ry0-ry)*.25-this.ly*9,rx,ry,0,Math.PI*1.12,Math.PI*1.88);x.stroke();x.lineWidth=6;x.beginPath();if(lid<=-2&&b<.4){const o=this.lx*11;x.moveTo(o+s*rx*.9,-ry*.48);x.lineTo(o+s*(rx+15),-ry*.68);x.stroke()}}
    if(m==='sad'||m==='cry'||m==='cross'){line(8);x.beginPath();const u=m==='cross'?-1:1;x.moveTo(-s*26,-ry0-14-u*8);x.lineTo(s*26,-ry0-14+u*10);x.stroke()}
    x.restore()}
  lips(x){const beak=this.nose==='beak',pig=this.nose==='pig',cx=W/2,cy=Y(pig?-.47:-.395),o=clamp(this.open);if(beak)return;const ink=this.light?'#fff0ff':'#5a2b45';x.save();x.translate(cx,cy);x.lineCap=x.lineJoin='round';x.strokeStyle=ink;x.lineWidth=8;
    if(this.dirt){this.teeth(x);x.restore();return}
    if(o>.07){const w=(this.mouth==='o'?24:this.mouth==='big'?66:44)*(.75+.25*o),h=(this.mouth==='o'?34:this.mouth==='big'?74:52)*o+7,q=new Path2D();if(this.mouth==='o')q.ellipse(0,h*.4,w,h*.8,0,0,TAU);else{q.moveTo(-w,-4);q.quadraticCurveTo(0,-1+8*o,w,-4);q.bezierCurveTo(w*.98,h*1.02,w*.4,h*1.2,0,h*1.2);q.bezierCurveTo(-w*.4,h*1.2,-w*.98,h*1.02,-w,-4)}
      x.fillStyle='#8e2443';x.fill(q);x.save();x.clip(q);x.fillStyle='#ff7c93';x.beginPath();x.ellipse(0,h*1.12,w*.72,h*.52,0,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.ellipse(-w*.2,h*.9,w*.16,h*.1,-.2,0,TAU);x.fill();if(this.nose==='bunny'||this.nose==='fang'){x.fillStyle='#fff';if(this.nose==='bunny'){x.beginPath();x.roundRect(-13,-10,12.5,24,5);x.roundRect(.5,-10,12.5,24,5);x.fill()}else for(const s of[-1,1]){x.beginPath();x.moveTo(s*w*.62-8,-8);x.lineTo(s*w*.62+8,-8);x.lineTo(s*w*.62,14);x.fill()}}x.restore();x.lineWidth=6;x.stroke(q);x.restore();return}
    x.beginPath();if(this.mouth==='frown'){x.moveTo(-26,12);x.quadraticCurveTo(0,-12,26,12)}else if(this.mouth==='o'){x.ellipse(0,6,9,11,0,0,TAU)}else if(this.mouth==='wavy'){x.moveTo(-32,2);x.quadraticCurveTo(-21,-10,-10,2);x.quadraticCurveTo(0,14,10,2);x.quadraticCurveTo(21,-10,32,2)}
    else if(this.nose==='dot'||this.nose==='pig'){x.moveTo(-32,-5);x.quadraticCurveTo(0,26,32,-5)}else{x.moveTo(0,-19);x.lineTo(0,-6);x.moveTo(-36,-9);x.quadraticCurveTo(-31,11,-15,9);x.quadraticCurveTo(-2,7,0,-6);x.quadraticCurveTo(2,7,15,9);x.quadraticCurveTo(31,11,36,-9)}x.stroke();
    if(this.nose==='bunny'&&this.mouth!=='frown'){x.fillStyle='#fff';x.lineWidth=4;x.beginPath();x.roundRect(-12,6,11.5,19,4);x.roundRect(.5,6,11.5,19,4);x.fill();x.stroke()}if(this.nose==='fang'&&this.mouth!=='frown'){x.fillStyle='#fff';x.lineWidth=4;for(const s of[-1,1]){x.beginPath();x.moveTo(s*24-6,8);x.lineTo(s*24+6,5);x.lineTo(s*24,21);x.closePath();x.fill();x.stroke()}}
    if(this.mood==='yum'){x.fillStyle='#ff7c93';x.lineWidth=5;x.beginPath();x.ellipse(18,14,12,14,-.25,-.2,Math.PI+.3);x.closePath();x.fill();x.stroke()}x.restore()}
  // the wide-open mouth for brushing: eight teeth, and what sits on them. dirt.spots: [x,y,size left 0..1,kind]
  teeth(x){const w=112,h=62,q=new Path2D();q.roundRect(-w,-30,w*2,h*1.5,44);x.fillStyle='#8e2443';x.fill(q);x.save();x.clip(q);x.fillStyle='#ff7c93';x.beginPath();x.ellipse(0,h*1.02,64,24,0,0,TAU);x.fill();const clean=this.dirt.clean||0;
    for(const[y,s]of[[-32,1],[h*1.5-36,-1]])for(let i=0;i<6;i++){const X0=-w+4+i*36.5;x.fillStyle=clean?'#ffffff':'#fff6dc';x.strokeStyle='#e8d6c8';x.lineWidth=3;x.beginPath();x.roundRect(X0,y+(s>0?0:0),34,38,[s>0?4:14,s>0?4:14,s>0?14:4,s>0?14:4]);x.fill();x.stroke()}
    for(const[a,b,k,c]of this.dirt.spots){if(k<=.02)continue;x.save();x.translate(a*w,b*h+18);x.scale(k,k);x.fillStyle=['#8fcf4d','#c08a3e','#b07ae0'][c%3];x.beginPath();for(let i=0;i<=16;i++){const t=i/16*TAU,r=17+3.5*Math.sin(t*5+c*2);x[i?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r*.92)}x.fill();x.fillStyle='#fff';for(const s of[-1,1]){x.beginPath();x.arc(s*6,-3,5,0,TAU);x.fill()}x.fillStyle=INK;for(const s of[-1,1]){x.beginPath();x.arc(s*6+1,-2,2.4,0,TAU);x.fill()}x.strokeStyle=INK;x.lineWidth=2.5;x.beginPath();x.arc(0,6,4,.2,Math.PI-.2);x.stroke();x.restore()}
    for(const[a,b,r]of this.dirt.foam||[]){x.fillStyle='rgba(255,255,255,.94)';x.beginPath();x.arc(a*w,b*h+18,r,0,TAU);x.fill();x.fillStyle='rgba(190,235,255,.5)';x.beginPath();x.arc(a*w+r*.25,b*h+18+r*.25,r*.5,0,TAU);x.fill()}
    x.restore();x.lineWidth=7;x.strokeStyle='#5a2b45';x.stroke(q)}}
