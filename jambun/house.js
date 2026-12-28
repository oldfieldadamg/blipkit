// One household, one family code, and all its games on every device. Every game is an entry of its own in the cloud
// (sync.js); one more entry, the list, says which games there are and which were thrown away. The first game of a
// household keeps the plain name, so that devices with an older version, and codes from before, still find it.
import {Share,pack,differs,good,newCode,getDoc,putDoc,usable} from './sync.js';
import {MOST,keyOf,load,wipe,get,json,begun} from './saves.js';
const gid=()=>newCode().slice(0,8).toLowerCase(),strs=L=>Array.isArray(L)?L.filter(g=>/^(0|[a-z0-9]{8})$/.test(g)):[];
export const docOf=(game,g)=>!g||g==='0'?game:`${game}-${g}`;
// a game nobody has really played yet
const bare=s=>!s.pal&&!s.kits?.length&&(s.xp||0)<25&&(s.home||1)<2;
// api: mine() is the game being played, playing(), send()
export class House{
  constructor(root,game,slot,share,api){Object.assign(this,{root,game,slot,share,api});this.full=false;this.at=0;this.h=json(root+'-home');
    if(!good(this.h?.code||'')){this.h=null;for(const i of[slot,...Array(MOST).keys()]){const d=this.link(i);if(d&&!d.off){this.h={code:d.code,gone:[]};this.keep();break}}}
    if(this.h)this.h.gone=strs(this.h.gone)}
  get code(){return Share.on&&this.h?.code||null}
  keep(){try{this.h?localStorage.setItem(this.root+'-home',JSON.stringify(this.h)):localStorage.removeItem(this.root+'-home')}catch{}}
  link(i){const d=i===this.slot&&this.share.d||json(keyOf(this.root,i)+'-share');return good(d?.code||'')?d:null}
  // this game belongs to the household from now on, under a name of its own
  join(i,g=gid()){const d={code:this.code,g,base:null,dev:newCode().slice(0,6),n:0};if(i===this.slot){this.share.d=d;this.share.cloud=null;this.share.keep()}else localStorage.setItem(keyOf(this.root,i)+'-share',JSON.stringify(d));return d}
  save(i){return i===this.slot?this.api.mine():load(keyOf(this.root,i))}
  put(i,s,g,code=this.code){const k=keyOf(this.root,i),o={...s};delete o.by;localStorage.setItem(k,JSON.stringify(o));localStorage.setItem(k+'-share',JSON.stringify({code,g,base:pack(o),dev:newCode().slice(0,6),n:0,ok:Date.now()}))}
  // thrown away here: everywhere, as soon as there is a connection
  forget(i){const d=this.link(i);if(!d||d.off||d.code!==this.code)return;this.h.gone.push(d.g||'0');this.keep();if(i===this.slot)this.share.drop()}
  async list(code){const q=await getDoc(code,this.game+'-all');if(q)return{games:strs(q.o.games),gone:strs(q.o.gone),v:q.v};const z=await getDoc(code,this.game);return z?{games:['0'],gone:[],v:0}:null}
  // the household and this device, side by side. Gives what changed here: news, or lost when the game on the screen is gone
  tend(){if(!this.code)return Promise.resolve({});return this.busy||(this.busy=this.round().finally(()=>{this.busy=null;this.at=Date.now()}))}
  async round(){const code=this.code,out={};for(let n=0;n<4;n++){
      const L=await this.list(code)||{games:[],gone:[],v:0};if(this.code!==code)return out;const told=[...this.h.gone],dead=new Set([...L.gone,...told]),live=L.games.filter(g=>!dead.has(g)),have=new Set(),was=JSON.stringify([L.games,L.gone]);this.full=false;
      for(let i=0;i<MOST;i++){const s=this.save(i);if(!begun(s))continue;let d=this.link(i),ours=d&&!d.off&&d.code===code;
        if(ours&&dead.has(d.g||'0')){
          // thrown away on another device: here too, unless somebody went on playing with it
          if(!(i===this.slot&&(this.api.ahead||this.api.playing()))&&d.base&&!differs(pack(s),d.base)){if(i===this.slot){out.lost=true;continue}wipe(this.root,i);out.news=true;continue}ours=false}
        if(!ours){if(live.length>=MOST){this.full=this.full||i===this.slot;continue}d=this.join(i)}
        const g=d.g||'0';if(i===this.slot){if(!d.ok)await this.api.send()}else if(!d.ok||!d.base||differs(pack(s),d.base))await new Share(keyOf(this.root,i),this.game).sync(pack(s));if(this.code!==code)return out;
        if(i===this.slot)this.api.ahead=false;have.add(g);if(!live.includes(g))live.push(g)}
      for(const g of live){if(have.has(g))continue;const i=this.room();if(i<0)break;const q=await getDoc(code,docOf(this.game,g));if(this.code!==code)return out;if(!q||!usable(q.o)||!begun(q.o)||begun(this.save(i)))continue;this.put(i,q.o,g,code);out.news=true}
      const o={games:live,gone:[...dead].slice(-60)};if(JSON.stringify([o.games,o.gone])===was&&L.v||await putDoc(code,this.game+'-all',o,L.v)){if(told.length&&this.h){this.h.gone=this.h.gone.filter(g=>!told.includes(g));this.keep()}return out}}
    return out}
  // the game on the screen is never written over
  room(any){for(let i=0;i<MOST;i++)if((any||i!==this.slot)&&!begun(load(keyOf(this.root,i))))return i;return-1}
  // a new household, with everything that is on this device
  async make(){const code=newCode();this.h={code,gone:[]};try{const L=[...Array(MOST).keys()].filter(i=>begun(this.save(i))),i=L.includes(this.slot)?this.slot:L[0];if(i==null){if(!await putDoc(code,this.game+'-all',{games:[],gone:[]},0))throw 0}else{this.join(i,'0');if(i===this.slot)await this.api.send();else await new Share(keyOf(this.root,i),this.game).sync(pack(this.save(i)))}this.keep();await this.tend()}
    catch(e){this.h=null;this.keep();for(let i=0;i<MOST;i++)if(this.link(i)?.code===code)localStorage.removeItem(keyOf(this.root,i)+'-share');if(this.share.d?.code===code)this.share.drop();throw e}}
  // who lives at this code? null: nobody ever did
  async look(code){const L=await this.list(code);if(!L)return null;const q=await Promise.all(L.games.filter(g=>!L.gone.includes(g)).map(async g=>{const d=await getDoc(code,docOf(this.game,g));return d&&usable(d.o)&&begun(d.o)?{g,save:d.o}:null}));return q.filter(Boolean)}
  // what happens to the games on this device when that household moves in: they join it, or make room when they are the same cats or were never really played
  plan(code,found){const stay=[],go=[];for(let i=0;i<MOST;i++){const s=this.save(i);if(!begun(s))continue;const d=this.link(i),q=d?.code===code&&found.find(q=>q.g===(d.g||'0'));if(q){stay.push({i,s,q});continue}
      const ids=new Set((s.kits||[]).map(k=>k.id).filter(Boolean));(found.some(q=>q.save.kits.some(k=>ids.has(k.id)))||found.length&&bare(s)?go:stay).push({i,s})}return{stay,go}}
  // the page has stopped saving by now, and opens again afterwards. Gives the place of the game to show
  move(code,found){const{stay,go}=this.plan(code,found),have=new Map();this.share.d=null;for(const{i,q}of stay){const k=keyOf(this.root,i)+'-share';if(q){const d=json(k);delete d.off;localStorage.setItem(k,JSON.stringify(d));have.set(q.g,i)}else localStorage.removeItem(k)}
    for(const{i}of go)wipe(this.root,i);this.h={code,gone:[]};this.keep();for(const q of found){if(have.has(q.g))continue;const i=this.room(true);if(i<0)break;this.put(i,q.save,q.g);have.set(q.g,i)}
    const last=[...found].filter(q=>have.has(q.g)).sort((a,b)=>(b.save.at||0)-(a.save.at||0))[0];return last?have.get(last.g):this.slot}
  // the cats stay here, and remember which ones they are in case the same household logs in again
  leave(){this.share.stop();for(let i=0;i<MOST;i++){if(i===this.slot)continue;const k=keyOf(this.root,i)+'-share',d=json(k);if(d)localStorage.setItem(k,JSON.stringify({...d,off:1}))}this.h=null;this.keep()}
}
