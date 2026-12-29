// Shaking the phone. Tells a real shake from walking, a car ride, tapping or putting the phone down.
const now=()=>performance.now(),D=globalThis.DeviceMotionEvent,KEY='shake-1';
// there and back, there and back, quickly and strongly: only that is a shake. Times in ms, speeding up in m/s2 without gravity
export class Shakes{
  constructor(){this.T=[];this.p=null;this.at=-1e9;this.on=false;this.k=0;this.tap=-1e9}
  feed(x,y,z,t=now()){const m=Math.hypot(x,y,z);if(!(m<1e3))return;
    // a hard tap jolts the phone as well
    if(m>(t-this.tap<160?15:8.5)){const p=this.p;if(!p||t-this.at>480){this.T=[t];this.p=[x,y,z,m];this.at=t}else{const c=(x*p[0]+y*p[1]+z*p[2])/(m*p[3]);if(c<-.35){if(t-this.at>38){this.T.push(t);this.p=[x,y,z,m];this.at=t;this.k+=(Math.min(1,m/24)-this.k)*.4}}else if(m>p[3]){this.p=[x,y,z,m];if(t-this.at<160)this.at=t}}}
    while(this.T.length&&t-this.T[0]>1250)this.T.shift();if(this.T.length>4)this.on=true}
  // is somebody shaking at this moment?
  live(t=now()){if(this.on&&t-this.at>480){this.on=false;this.k=0}return this.on}
}
const S=new Shakes();let seen=false,grav=null,pretend=0;
const motion=e=>{let a=e.acceleration;if(a?.x!=null||e.accelerationIncludingGravity?.x!=null)seen=true;if(a?.x==null){/* no gyroscope: take gravity off ourselves */a=e.accelerationIncludingGravity;if(a?.x==null)return;const g=grav||(grav=[a.x,a.y,a.z]);g[0]+=(a.x-g[0])*.08;g[1]+=(a.y-g[1])*.08;g[2]+=(a.z-g[2])*.08;a={x:a.x-g[0],y:a.y-g[1],z:a.z-g[2]}}S.feed(a.x,a.y,a.z)};
const listen=()=>{removeEventListener('devicemotion',motion);addEventListener('devicemotion',motion)};
if(D){listen();addEventListener('pointerdown',()=>S.tap=now(),true)}
const kept=v=>{try{if(v===undefined)return localStorage[KEY];localStorage[KEY]=v}catch{}};
// iPhones ask before a page may feel the phone move, and only straight after a tap. Whoever said no is not asked again, unless they press the shake button (sure)
// (other phones tell without being asked: then there is nothing to do)
export function ask(sure){if(typeof D?.requestPermission!=='function'||seen)return;if(!sure&&kept()==='no')return;try{D.requestPermission().then(a=>{kept(a==='granted'?'yes':'no');if(a==='granted')listen();else if(sure)kept('')},()=>{})}catch{}}
// the shake button: as if somebody had shaken the phone
export const play=(s=1.9)=>{pretend=now()+s*1000};
export const shaking=()=>S.live()||now()<pretend;
export const felt=()=>S.on;
export const strength=()=>S.on?Math.max(.45,S.k):.8;
// An iPhone that is shaken after somebody typed a name offers to undo the typing. A frame that comes and goes makes it forget what was typed
export const forget=()=>{const f=document.createElement('iframe');f.hidden=true;f.tabIndex=-1;document.body.append(f);f.remove()};
if(D&&typeof D.requestPermission==='function')document.addEventListener('focusout',e=>{if(e.target.matches?.('input,textarea'))setTimeout(forget,60)});
