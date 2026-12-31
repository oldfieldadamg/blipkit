// Several games on one device, and starting over. Every game is a save of its own under a key of its own, and the page simply opens again with another key. A game that is thrown away can be brought back.
import {good} from './sync.js';
export const MOST=6;
export const get=k=>{try{return localStorage.getItem(k)}catch{return null}},obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:null,json=k=>{try{return JSON.parse(get(k))}catch{return null}};
export const keyOf=(root,i)=>i?`${root}-p${i+1}`:root;
// somebody lives here: the kitten was met, or this place belongs to a player of the start page (pals.js)
export const begun=s=>!!(s&&(s.met||s.pal));
// what the other pets, and the player, keep in the same place
export const ALSO=['blipkit-1','quack-1','player-1','mine-1','shelf-1','dino-1'];
export const load=k=>obj(json(k))||obj(json(k+'-safe'));
// the games somebody has really begun
export const games=root=>Array.from({length:MOST},(_,i)=>({i,s:load(keyOf(root,i))})).filter(g=>begun(g.s));
// nobody has chosen, begun or thrown away a game here yet: only then may a save that came along in the address be used
export const untouched=root=>get(root+'-who')==null;
export function which(root){const w=get(root+'-who'),i=Math.min(MOST-1,Math.max(0,+w|0)),L=games(root);let neu=null;try{neu=sessionStorage.getItem(root+'-new')}catch{}
  // a new game that was never begun does not hide the others the next time
  if(!L.length||L.some(g=>g.i===i)||neu===String(i))return i;const j=L.sort((a,b)=>(b.s.at||0)-(a.s.at||0))[0].i;try{localStorage.setItem(root+'-who',j)}catch{}return j}
export const bin=root=>{const L=json(root+'-bin');return Array.isArray(L)?L.filter(q=>obj(q)&&obj(q.s)):[]};
export const empty=k=>{for(const e of['','-safe','-lost','-share','-before'])localStorage.removeItem(k+e)};
export function wipe(root,i){const k=keyOf(root,i),s=load(k),also={};if(root==='jambun-1')for(const a of ALSO){const o=json(keyOf(a,i));if(o)also[a]=o;localStorage.removeItem(keyOf(a,i));localStorage.removeItem(keyOf(a,i)+'-pic')}empty(k);if(begun(s))toBin(root,s,also)}
// out of the bin again, into place i
export function unbin(root,n,i){const L=bin(root),q=L[n];if(!q)return;const k=keyOf(root,i);empty(k);L.splice(n,1);localStorage.setItem(root+'-bin',JSON.stringify(L));localStorage.setItem(k,JSON.stringify(q.s));for(const a of ALSO)if(obj(q.also?.[a]))localStorage.setItem(keyOf(a,i),JSON.stringify(q.also[a]))}
function toBin(root,s,also){const L=bin(root);for(const q of Array.isArray(s.pantry)?s.pantry:[])if(q)delete q.i;L.unshift({at:Date.now(),s,also});L.length=Math.min(L.length,4);while(L.length)try{localStorage.setItem(root+'-bin',JSON.stringify(L));return}catch{L.pop()}}
// cats that once made room for a family code were kept somewhere else
export function tidyUp(root){for(let i=0;i<MOST;i++){const k=keyOf(root,i)+'-before',s=json(k);if(!s)continue;try{localStorage.removeItem(k)}catch{}if(Array.isArray(s.kits)&&s.met)toBin(root,s)}}

const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[<>&"']/g,c=>`&#${c.charCodeAt(0)};`),list=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' and '+L.at(-1),names=s=>esc(list([s.name||'Jambun',...(s.kits||[]).map(k=>k?.name).filter(Boolean)]));
const when=t=>{const d=Math.floor((Date.now()-t)/864e5);return!t?'':d<1?'played today':d<2?'played yesterday':`played ${d} days ago`};
// api: root, slot, face(coat), keep() saves, leave() saves and then keeps this page from ever writing again, code() of the household, gone(i) before a game is thrown away and
// tend() after it, family() opens the family code card, sound(name)
export function gamesCard(api){
  const {root,slot}=api,el=$('kin'),box=$('kinbox');let gone=false;
  const put=(html,on)=>{box.innerHTML=html;box.scrollTop=0;for(const[id,f]of Object.entries(on)){const b=$(id);if(b)b.onclick=f}},shut=()=>{el.hidden=true;box.innerHTML=''};
  const go=(i,neu)=>{if(gone)return;gone=true;api.leave();try{localStorage.setItem(root+'-who',i);neu?sessionStorage.setItem(root+'-new',i):sessionStorage.removeItem(root+'-new')}catch{}$('wipe').classList.add('on');setTimeout(()=>location.reload(),350)};
  const room=()=>{const L=games(root);for(let i=0;i<MOST;i++)if(!L.some(g=>g.i===i))return i;return-1};
  const begin=()=>{const i=room();if(i<0)return;if(!games(root).some(g=>g.i===slot))return shut();empty(keyOf(root,i));api.sound('star');go(i,true)};
  const cat=s=>`<span class="gface">${api.face(s.out?.coat||'berry')}</span>`;
  function open(){api.keep();const L=games(root),old=bin(root),free=room()>=0;
    put(`<h2>Games on this device</h2>${L.map(({i,s})=>`<div class="game${i===slot?' now':''}">${cat(s)}<p><b>${esc(s.name||'Jambun')}</b><small>${s.kits?.length?`${s.kits.length} kitten${s.kits.length>1?'s':''}, `:''}${i===slot?'playing now':when(s.at)}</small></p>${i===slot?'':`<button data-go="${i}">Play</button>`}<button data-del="${i}" class="del">${i===slot?'Start over':'Delete'}</button></div>`).join('')}${free&&L.length?'<button id="gnew" class="gold">New game</button>':L.length?'<p class="small">All places are taken. Delete a game to begin another one.</p>':''}${old.length&&free?old.slice(0,3).map((q,n)=>`<button data-back="${n}" class="plain">Bring back ${names(q.s)}</button>`).join(''):''}${api.online&&L.length?`<button id="gfam" class="plain">${api.code()?'Show our family code':'Play them on our other devices too'}</button>`:''}<button id="gdone">Done</button>`,{gnew:begin,gdone:shut,gfam:()=>api.family()});
    for(const b of box.querySelectorAll('[data-go]'))b.onclick=()=>{api.sound('mew');go(+b.dataset.go)};for(const b of box.querySelectorAll('[data-del]'))b.onclick=()=>sure(+b.dataset.del);for(const b of box.querySelectorAll('[data-back]'))b.onclick=()=>back(+b.dataset.back);el.hidden=false}
  // the finger that held the button is still down when the card changes: letting go must not press what is there now
  const deaf=()=>{const no=e=>{e.stopImmediatePropagation();e.preventDefault()},hear=()=>{clearTimeout(t);el.removeEventListener('click',no,true);removeEventListener('pointerup',up,true);removeEventListener('pointerdown',hear,true)},up=()=>{clearTimeout(t);t=setTimeout(hear,350)};let t=setTimeout(hear,4000);el.addEventListener('click',no,true);addEventListener('pointerup',up,true);addEventListener('pointerdown',hear,true)};
  // a game goes only when a grown-up holds the button down for two seconds
  function sure(i){const s=load(keyOf(root,i)),me=i===slot;if(!s)return open();
    put(`<h2>${me?'Start over?':'Delete this game?'}</h2>${cat(s)}<p>${names(s)} will go${me?', and a brand-new game begins':''}.</p>${api.code()?'<p class="small">That goes for all your phones and tablets.</p>':''}<p class="small">Changed your mind later? You can bring them back from the Games card.</p><button id="gkeep" class="gold">Keep playing with them</button><button id="ghold" class="hold">${me?'Hold to start over':'Hold to delete'}</button>`,{gkeep:open});
    const b=$('ghold');let t=0,touch=-1e4;const off=()=>{clearTimeout(t);b.classList.remove('on')},yes=()=>{off();if(gone)return;if(me){api.leave();api.gone(i);wipe(root,i);go(i,true)}else{api.gone(i);wipe(root,i);api.tend();api.sound('star');open();deaf()}};
    b.onpointerdown=e=>{touch=performance.now();if(e.button)return;off();b.classList.add('on');t=setTimeout(yes,2000)};for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{touch=performance.now();off()});
    // with a keyboard there is nothing to hold down
    b.onclick=()=>{if(performance.now()-touch>1500)yes()}}
  function back(n){const L=bin(root),q=L[n],i=room();if(!q||i<0)return;const k=keyOf(root,i);api.leave();empty(k);L.splice(n,1);try{localStorage.setItem(root+'-bin',JSON.stringify(L));localStorage.setItem(k,JSON.stringify(q.code&&!api.code()?{...q.s,_f:q.code}:q.s));for(const a of ALSO)if(obj(q.also?.[a]))localStorage.setItem(keyOf(a,i),JSON.stringify(q.also[a]))}catch{}api.sound('mew');go(i)}
  // two children, two cats: tap your own on the first screen
  function strip(){const L=games(root),w=$('who');w.hidden=!(L.length>1||L.length&&!L.some(g=>g.i===slot));$('games').hidden=!L.length&&!bin(root).length;if(w.hidden){w.innerHTML='';return}
    w.innerHTML=L.map(({i,s})=>`<button type="button" data-i="${i}" aria-pressed="${i===slot}" aria-label="Play with ${esc(s.name||'Jambun')}"><i>${api.face(s.out?.coat||'berry')}</i><b>${esc(s.name||'Jambun')}</b></button>`).join('');for(const b of w.children)b.onclick=()=>{api.sound('mew');if(+b.dataset.i!==slot)go(+b.dataset.i)}}
  strip();new MutationObserver(()=>{if(el.hidden)strip()}).observe(el,{attributes:true,attributeFilter:['hidden']});return{open,go,fresh(){strip();if(!el.hidden&&box.querySelector('.game'))open()}}}
