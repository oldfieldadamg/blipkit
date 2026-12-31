// One player, five pets. A player is a place on this device (0 to 5): the kitten's save there is the one Jambun has always had, and
// Blipkit, the lab pet, the pet they made themselves, the dino, the shelf of treasures and the player's own picture are kept under the same number. With a family code all of it goes online, next to the
// kitten's entry and under the same name, so the household's list of games (jambun/house.js) is the list of players too.
import {MOST,keyOf,json,load,begun,ALSO} from './jambun/saves.js';import {getDoc,putDoc,good,CLOUD} from './jambun/sync.js';
export const ROOT='jambun-1',[BLIP,DUCK,WHO,MINE,SHELF,DINO]=ALSO;
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:null;
export const now=()=>{let w=0;try{w=+localStorage.getItem(ROOT+'-who')|0}catch{}return Math.min(MOST-1,Math.max(0,w))},keyFor=(k,i=now())=>keyOf(k,i);
export const read=(k,i)=>obj(json(keyOf(k,i))),write=(k,i,o)=>{try{localStorage.setItem(keyOf(k,i),JSON.stringify(o))}catch{}};
// friendship and presents never go down, everything else comes from whoever played last
const num=v=>Number.isFinite(v)?v:0,join=(a,b)=>{a=obj(a);b=obj(b);if(!a||!b)return a||b;const[n,o]=num(a.at)>=num(b.at)?[a,b]:[b,a],r={...n};for(const k of['xp','got'])if(k in n||k in o)r[k]=Math.max(num(n[k]),num(o[k]));if(n.met||o.met)r.met=true;/* treasures from both devices stay */for(const k of['has','day'])if(obj(n[k])||obj(o[k]))r[k]={...obj(o[k]),...obj(n[k])};return r};
// a place that is in use has a kitten's save, even before the kitten was met: that is what the household counts
export function settle(){for(let i=0;i<MOST;i++){const s=load(keyOf(ROOT,i)),more=ALSO.some(k=>k===WHO?read(k,i):read(k,i)?.met);if(!s&&more)write(ROOT,i,{name:'Jambun',kits:[],at:Date.now(),met:false,pal:1});else if(s&&!s.pal&&(s.met||more))write(ROOT,i,{...s,pal:1})}}
export const players=()=>Array.from({length:MOST},(_,i)=>i).filter(i=>begun(load(keyOf(ROOT,i))));
const link=i=>{const d=json(keyOf(ROOT,i)+'-share');return CLOUD.at&&good(d?.code||'')&&!d.off?d:null},docOf=g=>!g||g==='0'?'pals':'pals-'+g,J=JSON.stringify,seen={};
// take: also write down here what is newer online (the start page does; a pet that is being played with only sends). last: the page is closing
export async function share(i,{take=false,last=false}={}){const d=link(i);if(!d)return false;for(let n=0;n<3;n++){
    const c=last&&seen[i]||(await getDoc(d.code,docOf(d.g),9000,last))||{o:{},v:0},out={...c.o};for(const k of ALSO){const mine=read(k,i),q=join(mine,c.o[k]);if(!q)continue;out[k]=q;if(take&&J(q)!==J(mine)&&link(i)?.g===d.g)write(k,i,q)}
    if(!Object.keys(out).length)return true;if(J(out)===J(c.o)){seen[i]=c;return true}const v=await putDoc(d.code,docOf(d.g),out,c.v,last);if(v){seen[i]={o:out,v};return true}delete seen[i]}return false}
export const shareAll=()=>Promise.all(players().map(i=>share(i,{take:true}).catch(()=>false)));
// for the page of one pet: up every minute, and once more when it is put away
export function keepOnline(store){const i=now(),up=last=>{store();share(i,{last}).catch(()=>{})};setTimeout(()=>up(),8000);setInterval(()=>{if(!document.hidden)up()},60000);addEventListener('pagehide',()=>up(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)up(true)})}
