// Keeps one complete copy of the game on the phone or tablet, so it opens and plays without internet.
// files.json names every file with a fingerprint of what is in it (tools/stamp.mjs writes it before publishing).
// A new version is fetched next to the one in use and checked file by file. Only when all of it is here is it put down as
// 'next', and 'next' becomes 'now' at the moment the game is opened again. So nobody ever plays with a mixture of old and
// new files, however bad the connection is, and nothing changes in the middle of a game.
const KEEP='jambun-kept',HOME=new URL('./',self.location.href),at=(p,h)=>new URL(p+'?v='+h,HOME).href,slot=n=>new URL('kept-'+n,HOME).href;
const box=()=>caches.open(KEEP),same=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
const read=async n=>{const r=await (await box()).match(slot(n));return r?r.json():null},write=async(n,o)=>(await box()).put(slot(n),new Response(JSON.stringify(o),{headers:{'content-type':'application/json'}})),drop=async n=>(await box()).delete(slot(n));
const print=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b)).slice(0,8)].map(n=>n.toString(16).padStart(2,'0')).join(''),keys=async()=>new Set((await (await box()).keys()).map(r=>r.url));
// 'no-store': the browser must not answer from its own memory with a file of the version before
const give=(b,r)=>new Response(b,{status:r.status,headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','cache-control':'no-store'}});
let now,busy=null;const current=async()=>now||(now=await read('now'));
async function bring(p,h){const k=at(p,h);for(let t=0;;t++)try{const r=await fetch(k,{cache:'no-cache',signal:AbortSignal.timeout(45000)});if(!r.ok)throw new Error(p+' '+r.status);const b=await r.arrayBuffer();if(await print(b)!==h)throw new Error(p+' is not the version we want');
  await (await box()).put(k,give(b,r));return}catch(e){if(t>=3)throw e;await new Promise(r=>setTimeout(r,700*2**t))}}
const tell=async m=>{for(const w of await self.clients.matchAll({includeUncontrolled:true}))w.postMessage(m)};
// is there a new version? Fetch what is missing of it. What came in before a connection broke is kept, and the next try goes on from there
async function check(){const have=await current();let want=null;try{const r=await fetch(new URL('files.json',HOME),{cache:'no-store',signal:AbortSignal.timeout(12000)});if(r.ok)want=await r.json()}catch{}
  if(!want)want=have;if(!want)return tell({kept:'no'});const K=await keys(),L=Object.entries(want).filter(([p,h])=>!K.has(at(p,h))),all=Object.keys(want).length;let n=all-L.length;
  const more=async()=>{while(L.length){await bring(...L.shift());n++;if(n%4===0)tell({kept:'part',n:n/all,update:!!have})}};
  const bad=(await Promise.allSettled([1,2,3,4,5,6].map(more))).some(r=>r.status==='rejected');if(bad)return tell({kept:have&&await whole(have)?'yes':'no'});
  if(!have){await write('now',want);now=want}else if(!same(want,have)){await write('next',want);return tell({kept:'next'})}else await drop('next');await tidy();return tell({kept:'yes'})}
const whole=async o=>{const K=await keys();return Object.entries(o).every(([p,h])=>K.has(at(p,h)))};
async function tidy(){const c=await box(),want=new Set([slot('now'),slot('next')]);for(const o of[await read('now'),await read('next')])for(const[p,h]of Object.entries(o||{}))want.add(at(p,h));for(const r of await c.keys())if(!want.has(r.url))await c.delete(r);for(const k of await caches.keys())if(k.startsWith('jambun-files'))await caches.delete(k)}
// the game is being opened
async function open(){const o=await read('next');if(o){if(await whole(o)){await write('now',o);now=o}await drop('next')}}
self.addEventListener('install',()=>self.skipWaiting());
const look=()=>busy=busy||check().catch(()=>tell({kept:'no'})).finally(()=>{busy=null});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim().then(()=>{look()})));
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(look())});
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==HOME.origin||!u.pathname.startsWith(HOME.pathname))return;
  const p=decodeURIComponent(u.pathname.slice(HOME.pathname.length))||'index.html';if(p==='files.json'||p==='sw.js')return;
  e.respondWith((async()=>{try{if(q.mode==='navigate')await open();const o=await current(),h=o&&Object.hasOwn(o,p)&&o[p];if(h){const c=await box(),k=at(p,h),r=await c.match(k);if(r)return r;
    // the browser has thrown this file away: fetch it again
    await bring(p,h);const again=await c.match(k);if(again)return again}}catch{}
    // nothing kept yet: straight from the internet, or from what the helper before this one had saved
    try{const r=await fetch(q.mode==='navigate'?q.url.split('#')[0]:q,{cache:'no-cache'});return r.status===200?give(r.body,r):r}catch(e){const old=await caches.match(q,{ignoreSearch:true});if(old)return old;throw e}})())});
