// The same cats on every device. A family code names one small entry in the cloud (a Firebase Realtime
// Database, spoken to directly over its web address, so there is no library to load; its rules are in database.rules.json). There is no login: whoever has the code has the cats.
// Every device keeps its own save and stays playable without internet. It remembers the save as it was when it last
// spoke to the cloud (base), so it can send just what has changed since, and two devices never undo each other.
import {roomy} from './size.js';
export const CLOUD={at:'https://blipkit-1f618-default-rtdb.firebaseio.com',...window.DEMO_CLOUD};
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LONG=12;
export const tidy=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,LONG),pretty=c=>c.match(/.{1,4}/g)?.join('-')||'',good=c=>new RegExp(`^[${ABC}]{${LONG}}$`).test(c);
export const newCode=()=>{let s='';while(s.length<LONG)for(const n of crypto.getRandomValues(new Uint8Array(32)))if(n<ABC.length*8&&s.length<LONG)s+=ABC[n%ABC.length];return s};
const J=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v),same=(a,b)=>J(a)===J(b),plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);

// ---------- what goes up: not the sound switch or who is being played with (those belong to the device), and no pictures
const OWN=['sound','star'],MOOD=['food','fun','rest','at'];
export const pack=S=>{const o=JSON.parse(JSON.stringify(S));for(const k of[...OWN,'by'])delete o[k];for(const q of o.pantry||[])delete q.i;return o};
export const usable=o=>plain(o)&&typeof o.name==='string'&&Array.isArray(o.kits)&&o.kits.every(k=>plain(k)&&typeof k.name==='string');
// nothing that comes from outside may carry markup
export const clean=t=>JSON.parse(t.replace(/[<>]|\\u003[ce]/gi,''));
const still=o=>{const q={...o};for(const k of[...MOOD,'by'])delete q[k];return q};
export const differs=(a,b)=>!same(still(a),still(b));

// strawberries used to be money: what somebody had saved up became hearts, once, and the same on every device
export const hearts=o=>!o||o.hearts?o:{...o,hearts:1,berries:0,xp:(+o.xp||0)+Math.max(0,Math.min(600,Math.round((+o.berries||0)*2)))};
// ---------- three saves into one: base is what both sides started from
export function merge(base,mine,theirs){base=roomy(hearts(base));mine=roomy(hearts(mine));theirs=roomy(hearts(theirs));const b=base||{},late=(mine.at||0)>=(theirs.at||0);
  const three=(b,m,t)=>same(m,b)?t:same(t,b)||same(m,t)?m:plain(m)&&plain(t)?both(plain(b)?b:{},m,t):late?m:t;
  const both=(b,m,t)=>{const o={};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const v=three(b[k],m[k],t[k]);if(v!==undefined)o[k]=v}return o};
  const o=both(b,mine,theirs);
  // things that are counted add up
  for(const k of['berries','xp'])o[k]=Math.max(0,(theirs[k]||0)+(mine[k]||0)-(b[k]||0));
  for(const k of MOOD)o[k]=(late?mine:theirs)[k];
  o.home=Math.max(mine.home||1,theirs.home||1);for(const k of['met','flew','seen','foundFav'])if(mine[k]||theirs[k])o[k]=mine[k]||theirs[k];
  // every kitten that was born anywhere
  const at=(L,k)=>(L||[]).find(q=>q.id===k.id);o.kits=[...(theirs.kits||[]).map(k=>{const m=at(mine.kits,k);return m?three(at(b.kits,k),m,k):k}),...(mine.kits||[]).filter(k=>!at(theirs.kits,k))];
  if(theirs.by)o.by=theirs.by;
  return o}

// ---------- the cloud
const urlOf=(code,doc,q)=>`${CLOUD.at}/families/${code}/${doc}.json?${[CLOUD.q,q].filter(Boolean).join('&')}`;
// null when there is nothing; throws when there is no connection
export async function getDoc(code,doc,ms=9000,last){const r=await fetch(urlOf(code,doc),{cache:'no-store',keepalive:!!last,signal:AbortSignal.timeout(ms)});if(!r.ok)throw new Error('cloud '+r.status);const q=await r.json();if(!q)return null;const o=clean(q.save);if(!plain(o))throw new Error('odd entry');return{o,v:q.v}}
// v: the number of the entry this replaces, or nothing for the first one. The rules only take the next number, so the answer
// is false when somebody else was quicker. A plain POST, because the browser would ask first for anything else and that is too slow when the game is being closed
export async function putDoc(code,doc,o,v,last){const r=await fetch(urlOf(code,doc,'x-http-method-override=PUT&print=silent'),{method:'POST',keepalive:!!last,headers:{'content-type':'text/plain'},body:JSON.stringify({v:(v||0)+1,save:JSON.stringify(o)}),...(last?{}:{signal:AbortSignal.timeout(9000)})});
  if(r.ok)return(v||0)+1;if(r.status===401||r.status===403)return false;throw new Error('cloud '+r.status)}
export class Share{
  constructor(key,game){this.k=key+'-share';this.game=game;try{this.d=JSON.parse(localStorage.getItem(this.k))}catch{}if(!good(this.d?.code||'')||this.d.off)this.d=null;this.cloud=null;this.busy=null;this.seen=0}
  static get on(){return!!CLOUD.at}
  get code(){return Share.on&&this.d?.code||null}
  keep(){try{this.d?localStorage.setItem(this.k,JSON.stringify(this.d)):localStorage.removeItem(this.k)}catch{}}
  // g: which of the household's games this is (house.js)
  start(code,base,g='0'){this.d={code,g,base,dev:newCode().slice(0,6),n:0};this.cloud=null;this.keep()}
  // logged out: remembers which game it was
  stop(){const d=this.d;this.drop();if(d)try{localStorage.setItem(this.k,JSON.stringify({...d,off:1}))}catch{}}
  drop(){this.d=null;this.cloud=null;this.keep()}
  get doc(){const g=this.d?.g;return!g||g==='0'?this.game:`${this.game}-${g}`}
  async get(code=this.code,ms,last){const q=await getDoc(code,this.doc,ms,last);if(!q)return null;if(!usable(q.o))throw new Error('odd save');return{save:q.o,v:q.v}}
  put(code,save,v,last){return putDoc(code,this.doc,save,v,last)}
  // a send whose answer never came back (the game was closed): did it arrive?
  settle(){const p=this.d.wait;if(!p)return;if(this.cloud?.save.by?.[this.d.dev]===p.n)this.d.base=p.base;delete this.d.wait}
  // send what changed here and take in what changed elsewhere. Gives the joined save
  async swap(mine,{fetch=false,last=false,ms}={}){const d=this.d,code=d.code;if(fetch||!this.cloud){this.cloud=await this.get(code,ms);if(this.d!==d)return null;this.settle()}
    for(let i=0;i<4;i++){const c=this.cloud,out=c?merge(d.base,mine,c.save):{...mine};if(c&&!differs(out,c.save)&&!(last&&(mine.at||0)-(c.save.at||0)>6e4)&&!(mine.at-c.save.at>18e4)){d.base=mine;this.done();return c.save}
      const n=(d.n||0)+1;d.n=n;out.by={...c?.save.by,[d.dev]:n};d.wait={n,base:mine};this.keep();let v;try{v=await this.put(code,out,c?.v,last)}catch(e){this.cloud=null;throw e}if(this.d!==d)return null;
      if(v){d.base=mine;delete d.wait;this.cloud={save:out,v};this.done();return out}
      this.cloud=await this.get(code,ms,last);if(this.d!==d)return null;this.settle()}
    throw new Error('too busy')}
  // the joined save is what is being played from now on (always as a copy: the game changes its own save all the time)
  adopt(o){this.d.base=pack(o);this.keep()}
  done(){this.d.ok=this.seen=Date.now();this.keep()}
  // one at a time
  sync(mine,o){if(this.busy)return o?.last||o?.fetch?this.busy.catch(()=>{}).then(()=>this.sync(mine,o)):this.busy;return this.busy=this.swap(mine,o).finally(()=>this.busy=null)}
}
