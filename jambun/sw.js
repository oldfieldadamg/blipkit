// Lets the game open from the Home Screen even without an internet connection.
// Our own files: always ask for the newest, and fall back to the saved copy. Libraries and fonts have
// fixed versions, so the saved copy is always right.
const KEEP='jambun-files-1',FIXED=/cdn\.jsdelivr\.net|fonts\.gstatic\.com|fonts\.googleapis\.com/;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jambun-files')&&k!==KEEP)await caches.delete(k);await self.clients.claim()})()));
const save=async(q,r)=>{if(r&&(r.ok||r.type==='opaque')&&r.status!==206)await (await caches.open(KEEP)).put(q,r.clone());return r};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!/^https?:$/.test(u.protocol))return;
  if(FIXED.test(u.host)){e.respondWith((async()=>await caches.match(q)||save(q,await fetch(q)))());return}
  if(u.origin!==location.origin)return;
  // pictures and sounds: straight from the saved copy, and freshened up behind the scenes
  if(/\/(icons|sound)\//.test(u.pathname)){e.respondWith((async()=>{const old=await caches.match(q,{ignoreSearch:true}),net=fetch(q,{cache:'no-cache'}).then(r=>save(q,r));if(!old)return net;e.waitUntil(net.catch(()=>{}));return old})());return}
  e.respondWith((async()=>{const old=()=>caches.match(q,{ignoreSearch:true}),wait=new Promise(r=>setTimeout(r,6000));
    const net=fetch(q.mode==='navigate'?q.url.split('#')[0]:q,{cache:'no-cache'}).then(r=>r.ok?save(q,r):r);
    // a very slow connection gets the saved copy too
    const first=await Promise.race([net.catch(()=>null),wait]);if(first)return first;return await old()||net})())});
// the page tells us what it loaded before we were listening
self.addEventListener('message',e=>{if(Array.isArray(e.data))e.waitUntil((async()=>{const c=await caches.open(KEEP);for(const u of e.data)try{if(!await c.match(u))await save(u,await fetch(u,FIXED.test(u)&&/googleapis/.test(u)?{mode:'no-cors'}:{}))}catch{}})())});
