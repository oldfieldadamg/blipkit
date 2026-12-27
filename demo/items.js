import * as THREE from 'three';
import {TAU,V3,clamp,lerp,rand,pick,smooth,se,surface,mat,mesh,canvasTex} from './util.js';
import {height,inside} from './world.js';
import {sfx} from './audio.js';
import {bubbleMat} from './gfx.js';
const C=h=>new THREE.Color(h);
const once=f=>{let v;return()=>v||(v=f())};
const leafM=once(()=>mat({color:'#4fb866',side:THREE.DoubleSide,roughness:.7},.3)),stemM=once(()=>mat({color:'#7a5038',roughness:.9},.1));
const leaf=(x,y,z,s,rz)=>{const m=mesh(surface(d=>{const p=se(1,.12,.5,2)(d);p.x+=1;p.y-=p.x*p.x*.12;p.z*=1-.35*p.x*.5;return p},18,8),leafM(),x,y,z);m.scale.setScalar(s);m.rotation.z=rz;return m};
const stem=(y,h)=>mesh(new THREE.CylinderGeometry(.014,.02,h,8),stemM(),0,y,0);

// ---------- fruit, all home-grown on Blipkit's island
export const FRUIT={
  sunplum:{name:'Sunplum',food:20,fun:6,note:'Sweet as sunshine! Happy sparkles!',make(g){g.add(mesh(surface(d=>{const p=se(.2,.19,.2,2.1)(d),a=Math.atan2(d.x,d.z);p.multiplyScalar(1-.09*Math.exp(-((a/.22)**2)));p.y-=.05*Math.exp(-((p.x**2+p.z**2)/.004))*(p.y>0?1:0);return p},36,26,(p,n,c)=>c.set('#ffd23f').lerp(C('#ff7d3b'),smooth(-.05,.2,p.y+p.x*.4))),mat({vertexColors:true,roughness:.35},.45)),stem(.2,.1),leaf(0,.21,0,.075,.5))}},
  fizzgrape:{name:'Fizzgrape',food:16,fun:12,note:'So fizzy it floats away!',make(g){const m=mat({color:'#8d5cf0',roughness:.2},.55),q=mat({color:'#a97bff',roughness:.2},.55);[[0,.1,.05,.09],[.1,.09,-.02,.085],[-.1,.09,-.02,.085],[0,.09,-.1,.08],[.055,-.02,.06,.085],[-.06,-.01,.05,.085],[0,-.02,-.05,.085],[0,-.13,.02,.075]].forEach(([x,y,z,r],i)=>g.add(mesh(new THREE.SphereGeometry(r,20,16),i%2?m:q,x,y,z)));g.add(stem(.22,.12),leaf(0,.2,0,.09,.3))}},
  frostfig:{name:'Frostfig',food:18,fun:6,note:'Brrr! Snowy breath!',make(g){g.add(mesh(surface(d=>{const p=se(.19,.2,.19,2.2)(d);const k=1-.55*smooth(-.02,.22,p.y);p.x*=k;p.z*=k;if(p.y>0)p.y*=1.25;return p.multiplyScalar(1+.025*Math.cos(Math.atan2(d.z,d.x)*8))},40,28,(p,n,c)=>c.set('#4aa7ee').lerp(C('#f4fcff'),smooth(.03,.12,p.y+Math.sin(Math.atan2(p.z,p.x)*5)*.025))),mat({vertexColors:true,roughness:.3},.6)),stem(.27,.08))}},
  cinderpepper:{name:'Emberpep',food:15,fun:14,note:'HOT! Zoom zoom zoom!',make(g){g.add(mesh(surface(d=>{const p=se(.12,.22,.12,2.1)(d),t=(p.y+.22)/.44,k=lerp(.35,1.3,Math.sqrt(t));p.x=p.x*k+.12*(1-t)**2;p.z*=k;return p},32,26,(p,n,c)=>c.set('#e8283c').lerp(C('#ff9a3c'),smooth(-.05,-.22,p.y))),mat({vertexColors:true,roughness:.2},.5)),mesh(surface(d=>se(.12,.035,.12,2)(d).multiplyScalar(1+.2*Math.cos(Math.atan2(d.z,d.x)*5)),30,10),leafM(),0,.205,0),stem(.26,.1))}},
  moonpear:{name:'Moonpear',food:17,fun:3,rest:35,note:'Mmm… soooo sleepy…',make(g){g.add(mesh(surface(d=>{const p=se(.18,.23,.18,2.1)(d),t=(p.y+.23)/.46,k=lerp(1.12,.5,smooth(.35,.9,t));p.x=p.x*k+.05*t*t;p.z*=k;return p},36,28,(p,n,c)=>c.set('#ffe88a').lerp(C('#8c98ff'),smooth(.02,-.22,p.y))),mat({vertexColors:true,roughness:.4,emissive:'#fff3a8',emissiveIntensity:.08},.5)),leaf(.05,.24,0,.07,.5));const s=stem(.26,.1);s.position.x=.05;g.add(s)}},
  prismelon:{name:'Prismelon',food:26,fun:10,note:'Every colour at once!',make(g){const cs=['#ff5f6d','#ffa63d','#ffe04a','#5fd873','#4cc3f5','#a477f2'].map(C);g.add(mesh(surface(d=>se(.24,.2,.22,2.3)(d).multiplyScalar(1+.025*Math.cos(Math.atan2(d.z,d.x)*12)),72,28,(p,n,c)=>c.copy(cs[Math.floor(((Math.atan2(p.z,p.x)/TAU+1)%1)*6)])),mat({vertexColors:true,roughness:.28},.5)),stem(.21,.08),leaf(0,.2,0,.08,.4))}}};

// ---------- toys
const blockC=['#ff6f61','#ffc13d','#36b3b6','#8d5cf0','#57bd72','#ff9db0'],glyph=['0110111111110110','0100111001000100','1111100110011111','1001011001101001','0010010011101000','0110100110010110'];
export const TOY={
  ball:{name:'Bouncy ball',make(g){g.add(mesh(surface(se(.23,.23,.23,2),48,30,(p,n,c)=>{const a=((Math.atan2(p.z,p.x)/TAU+1)%1)*6;c.set(Math.abs(p.y)>.19?'#ffc13d':Math.floor(a)%2?'#fff4df':'#ff6f61')}),mat({vertexColors:true,roughness:.35},.4)))}},
  disc:{name:'Flying disc',make(g){g.add(mesh(new THREE.LatheGeometry([[0,.045],[.14,.045],[.2,.035],[.27,-.005],[.29,-.035],[.27,-.045],[.25,-.02],[.18,.012],[0,.018]].map(p=>new THREE.Vector2(...p)),44),mat({color:'#36b3b6',roughness:.35,side:THREE.DoubleSide},.4)),mesh(new THREE.TorusGeometry(.15,.014,8,40).rotateX(Math.PI/2),mat({color:'#ffc13d'},.3),0,.045,0),mesh(new THREE.TorusGeometry(.07,.012,8,30).rotateX(Math.PI/2),mat({color:'#fff4df'},.3),0,.048,0))}},
  bubbles:{name:'Bubble wand',make(g){const m=mat({color:'#8d5cf0',roughness:.3},.4);g.add(mesh(new THREE.TorusGeometry(.13,.024,10,32),m,0,.13,0),mesh(new THREE.CylinderGeometry(.022,.028,.3,10),m,0,-.15,0),mesh(new THREE.CircleGeometry(.12,28),new THREE.MeshStandardMaterial({color:'#9beeff',transparent:true,opacity:.6,roughness:.05,side:THREE.DoubleSide}),0,.13,0,false));const s=bubble();s.scale.setScalar(.075);s.position.set(.18,.23,.05);g.add(s);g.rotation.z=-.3}},
  dominoes:{name:'Dominoes',make(g){for(let i=0;i<5;i++){const d=domino(i*3);d.position.set((i-2)*.17,0,(i-2)*-.05);d.rotation.set(0,Math.PI/2-.35,0);if(i<2){d.rotation.z=(2-i)*.28;d.position.y=-.03*(2-i)}g.add(d)}}},
  blocks:{name:'Block castle',make(g){[[-.13,-.1,0,0],[.13,-.1,0,1],[0,.14,0,2]].forEach(([x,y,z,i])=>{const b=block(i);b.scale.setScalar(.7);b.position.set(x,y,z);b.rotation.y=i*.3-.2;g.add(b)})}},
  tramp:{name:'Trampoline',make(g){const t=trampoline();t.scale.setScalar(.32);t.position.y=-.08;g.add(t)}},
  music:{name:'Music box',make(g){const t=musicBox();t.scale.setScalar(.48);t.position.y=-.2;g.add(t)}}};
const blockGeo=once(()=>surface(se(.17*1.06,.17*1.06,.17*1.06,9),18,14)),glyphGeo=once(()=>{const P=[],N=[],T=[],q=new THREE.PlaneGeometry(.2,.2).toNonIndexed(),o=new THREE.Object3D();for(const[x,y,z]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){o.position.set(x,y,z).multiplyScalar(.1812);o.lookAt(x*2,y*2,z*2);o.updateMatrix();const g=q.clone().applyMatrix4(o.matrix);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);T.push(...g.attributes.uv.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));return g}),blockM=[];
export function block(i){i%=6;const m=blockM[i]||(blockM[i]=[mat({color:blockC[i],roughness:.5},.3),new THREE.MeshLambertMaterial({map:canvasTex(64,64,x=>{x.fillStyle='#fff4df';for(let k=0;k<16;k++)if(glyph[i][k]==='1')x.fillRect((k%4)*14+4,(k>>2)*14+4,12,12)}),transparent:true})]),g=new THREE.Group();g.add(mesh(blockGeo(),m[0]),mesh(glyphGeo(),m[1],0,0,0,false));return g}
// dominoes light up once they fall
const domGeo=once(()=>surface(se(.14,.25,.035,8),16,14)),domM=[];const domHue=i=>new THREE.Color().setHSL((i%16)/16,.85,.6);
export function domino(i){i%=16;const m=domM[i]||(domM[i]=[mat({color:domHue(i),roughness:.35},.35),mat({color:domHue(i),emissive:domHue(i),emissiveIntensity:.95,roughness:.35},.35)]),o=mesh(domGeo(),m[0]);o.userData.lit=()=>{o.material=m[1]};return o}
export function trampoline(){const g=new THREE.Group(),l=mat({color:'#4b2f78'},.3);g.add(mesh(new THREE.TorusGeometry(.92,.1,14,48).rotateX(Math.PI/2),mat({color:'#ff6f61',roughness:.5},.35),0,.36,0));const net=mesh(surface(se(.88,.03,.88,2.1),40,8),mat({color:'#36b3b6',roughness:.7},.2),0,.35,0);g.add(net);g.userData.net=net;
  for(let i=0;i<5;i++){const a=i/5*TAU;g.add(mesh(new THREE.CylinderGeometry(.06,.07,.38,10),l,Math.cos(a)*.88,.17,Math.sin(a)*.88))}for(let i=0;i<8;i++){const a=i/8*TAU,b=mesh(new THREE.BoxGeometry(.22,.215,.1),mat({color:'#fff1d6'},.2),Math.sin(a)*.92,.36,Math.cos(a)*.92);b.rotation.y=a+Math.PI/2;g.add(b)}return g}
export function musicBox(){const g=new THREE.Group(),b=new THREE.Group();b.position.y=.42;g.add(b);b.add(mesh(surface(se(.44,.38,.32,5),36,24),mat({color:'#8d5cf0',roughness:.45},.35)));
  const cr=mat({color:'#fff1d6',roughness:.6},.2),cones=[];for(const s of[-1,1]){b.add(mesh(new THREE.TorusGeometry(.13,.03,10,28),cr,s*.19,-.02,.31));const c=mesh(new THREE.SphereGeometry(.11,20,14),mat({color:'#2b1a4a',roughness:.4},.4),s*.19,-.02,.28);c.scale.z=.5;b.add(c);cones.push(c)}
  ['#ff6f61','#ffc13d','#5ff0ea'].forEach((c,i)=>b.add(mesh(surface(se(.045,.045,.03,4),12,8),mat({color:c,emissive:c,emissiveIntensity:.3},.3),(i-1)*.13,.22,.31)));
  const horn=mesh(new THREE.LatheGeometry([[.03,0],[.04,.12],[.07,.22],[.15,.31],[.24,.36],[.225,.37],[.13,.33]].map(p=>new THREE.Vector2(...p)),30),mat({color:'#ffc13d',roughness:.3,metalness:.25,side:THREE.DoubleSide},.4),.12,.34,0);horn.rotation.set(.45,0,-.25);b.add(horn);g.add(mesh(new THREE.CylinderGeometry(.36,.4,.08,28),mat({color:'#4b2f78'},.3),0,.04,0));g.userData={b,cones};return g}
const bubM=once(bubbleMat);
const bubG=once(()=>new THREE.SphereGeometry(1,22,16));
export function bubble(){return new THREE.Mesh(bubG(),bubM())}

// ---------- hats
export const HAT={
  none:{name:'No hat',lv:1,make(){}},
  daisy:{name:'Daisy',lv:1,make(g){const w=mat({color:'#ffffff'},.2);for(let i=0;i<8;i++){const a=i/8*TAU,p=mesh(surface(se(.09,.025,.055,2),14,8),w,Math.cos(a)*.11,.03,Math.sin(a)*.11);p.rotation.y=-a;g.add(p)}g.add(mesh(surface(se(.065,.045,.065,2),16,10),mat({color:'#ffc13d'},.3),0,.045,0));g.children.forEach(c=>c.position.x+=.26);g.rotation.z=-.32}},
  party:{name:'Party hat',lv:1,make(g){g.add(mesh(new THREE.ConeGeometry(.22,.46,32,12),mat({vertexColors:true,roughness:.5},.3),0,.2,0));const q=g.children[0].geometry,p=q.attributes.position,c=C('#fff'),a=[];for(let i=0;i<p.count;i++){c.set(Math.floor((p.getY(i)+.23)/.077)%2?'#fff1d6':'#36b3b6');a.push(c.r,c.g,c.b)}q.setAttribute('color',new THREE.Float32BufferAttribute(a,3));g.add(mesh(new THREE.IcosahedronGeometry(.075,1),mat({color:'#ff6f61',flatShading:true},.3),0,.45,0))}},
  phones:{name:'Headphones',lv:1,make(g){g.add(mesh(new THREE.TorusGeometry(.63,.045,12,40,Math.PI),mat({color:'#8d5cf0',roughness:.35},.4),0,-.5,0));g.children[0].scale.y=.92;for(const s of[-1,1])g.add(mesh(surface(se(.09,.17,.17,3),20,14),mat({color:'#36b3b6',roughness:.4},.4),s*.66,-.5,0))}},
  crown:{name:'Star crown',lv:1,make(g){const m=mat({color:'#ffc93d',roughness:.22,metalness:.55},.4);g.add(mesh(new THREE.CylinderGeometry(.27,.24,.13,40,1,true),m,0,.05,0));m.side=THREE.DoubleSide;for(let i=0;i<6;i++){const a=i/6*TAU;g.add(mesh(new THREE.ConeGeometry(.075,.19,5),m,Math.sin(a)*.265,.19,Math.cos(a)*.265),mesh(new THREE.SphereGeometry(.035,12,10),mat({color:['#ff6f61','#5ff0ea'][i%2],roughness:.15},.5),Math.sin(a)*.265,.3,Math.cos(a)*.265))}}},
  prop:{name:'Propeller cap',lv:1,make(g){const cs=['#ff6f61','#ffc13d','#36b3b6','#8d5cf0'].map(C);g.add(mesh(surface(d=>{const p=se(.36,.26,.36,2)(d);if(p.y<0)p.y*=.15;return p},48,24,(p,n,c)=>c.copy(cs[Math.floor(((Math.atan2(p.z,p.x)/TAU+1)%1)*8)%4])),mat({vertexColors:true,roughness:.6},.3),0,-.02,0),mesh(new THREE.CylinderGeometry(.018,.018,.14,8),stemM(),0,.29,0));const b=new THREE.Group();b.position.y=.36;for(const s of[-1,1]){const w=mesh(surface(se(.17,.016,.055,2.2),16,8),mat({color:'#ffc13d'},.3),s*.15,0,0);w.rotation.x=s*.4;b.add(w)}g.add(b);g.userData.prop=b}}};

export function make(kind,type){const g=new THREE.Group();kind[type].make(g);return g}

// ---------- effects: a fixed pool of sprites plus pixel cubes
const tx=(draw,s=96)=>canvasTex(s,s,x=>{x.translate(s/2,s/2);x.scale(s/96,s/96);draw(x)});
export class FX{constructor(scene){this.scene=scene;this.p=[];const M=(d,o={})=>new THREE.SpriteMaterial({map:tx(d),transparent:true,depthWrite:false,fog:false,...o});
    const heart=c=>x=>{x.fillStyle=c;x.beginPath();x.moveTo(0,36);x.bezierCurveTo(-62,-6,-30,-52,0,-20);x.bezierCurveTo(30,-52,62,-6,0,36);x.fill();x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.ellipse(-16,-14,7,5,-.6,0,7);x.fill()};
    const star=c=>x=>{x.fillStyle=c;x.beginPath();for(let i=0;i<8;i++){const r=i%2?11:42,a=i/8*TAU;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()};
    const txt=(s,c)=>x=>{x.font='700 76px Fredoka,"Arial Rounded MT Bold",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=12;x.strokeStyle='#46296f';x.lineJoin='round';x.strokeText(s,0,4);x.fillStyle=c;x.fillText(s,0,4)};
    const puff=c=>x=>{const g=x.createRadialGradient(0,0,4,0,0,44);g.addColorStop(0,c);g.addColorStop(.3,c);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-48,-48,96,96)};
    const note=c=>x=>{x.fillStyle=x.strokeStyle=c;x.lineWidth=9;x.beginPath();x.ellipse(-14,26,15,11,-.4,0,7);x.fill();x.beginPath();x.moveTo(-2,24);x.lineTo(-2,-34);x.quadraticCurveTo(24,-24,24,0);x.stroke()};
    this.m={heart:M(heart('#ff5f7e')),star:M(star('#ffe066')),spark:M(star('#bffcff')),z:M(txt('z','#ffffff')),ask:M(txt('?','#ffd84d')),bang:M(txt('!','#ffd84d')),puff:M(puff('rgba(255,250,238,.85)')),smoke:M(puff('rgba(120,105,130,.6)')),fire:M(x=>{const g=x.createRadialGradient(0,8,2,0,0,44);g.addColorStop(0,'#fff6b0');g.addColorStop(.35,'#ffc233');g.addColorStop(.7,'rgba(255,96,40,.75)');g.addColorStop(1,'rgba(255,60,40,0)');x.fillStyle=g;x.fillRect(-48,-48,96,96)}),snow:M(puff('rgba(235,250,255,.95)')),note1:M(note('#fff1d6')),note2:M(note('#5ff0ea')),note3:M(note('#ff9db0')),crumb:M(puff('rgba(255,190,80,1)')),drop:M(puff('rgba(170,240,255,.95)'))};
    for(let i=0;i<90;i++){const s=new THREE.Sprite(this.m.heart);s.visible=false;s.userData={life:0,v:new V3()};scene.add(s);this.p.push(s)}
}
  emit(type,pos,n=1,o={}){for(let i=0;i<n;i++){const s=this.p.find(s=>!s.visible);if(!s)return;const u=s.userData,sp=o.spread??.25;s.material=this.m[type];s.visible=true;s.position.set(pos.x+rand(-sp,sp),pos.y+rand(-sp,sp)*.6,pos.z+rand(-sp,sp));u.v.set(rand(-1,1)*(o.out??.4),(o.up??.9)*rand(.7,1.2),rand(-1,1)*(o.out??.4));if(o.vel)u.v.add(o.vel);u.g=o.g??0;u.max=u.life=(o.life??1.3)*rand(.8,1.2);u.size=(o.size??.26)*rand(.75,1.2);u.grow=o.grow??0;u.w=rand(TAU);s.scale.setScalar(.001)}}
  update(dt){for(const s of this.p){if(!s.visible)continue;const u=s.userData;u.life-=dt;if(u.life<=0){s.visible=false;continue}u.v.y-=u.g*dt;s.position.addScaledVector(u.v,dt);s.position.x+=Math.sin(u.life*5+u.w)*dt*.2;const k=1-u.life/u.max;s.scale.setScalar(u.size*(1+u.grow*k)*Math.min(1,k*8)*Math.min(1,(1-k)*3.5)+.001)}}

}

// ---------- bubbles
export class Bubble{constructor(G,p,v){this.G=G;this.o=bubble();this.p=p;this.v=v;this.r=rand(.13,.27);this.age=0;this.life=rand(8,14);this.w=rand(TAU);G.scene.add(this.o);G.bubs.push(this)}
  pop(){if(!this.G.bubs.includes(this))return;this.G.bubs=this.G.bubs.filter(b=>b!==this);this.G.scene.remove(this.o);sfx.pop();this.G.fx.emit('spark',this.p,5,{size:.16,out:1.2,up:.3,life:.5,spread:.1})}
  update(dt){this.age+=dt;const v=this.v;v.x=v.x*(1-1.1*dt)+Math.sin(this.age*.9+this.w)*.35*dt;v.z=v.z*(1-1.1*dt)+Math.cos(this.age*.7+this.w)*.35*dt;v.y=lerp(v.y,Math.sin(this.age*.8+this.w)*.18-(this.p.y-height(this.p.x,this.p.z)>1.9?.25:-.05),1-Math.exp(-dt*2));this.p.addScaledVector(v,dt);const k=Math.min(1,this.age*4),w=Math.sin(this.age*4+this.w)*.05;this.o.position.copy(this.p);this.o.scale.set(this.r*k*(1+w),this.r*k*(1-w),this.r*k*(1+w));if(this.age>this.life||!inside(this.p.x,this.p.z,-1.5))this.pop()}}
