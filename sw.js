// Keeps one complete copy of Blipkit on the phone or tablet, so it opens and plays without internet.
// tools/stamp.mjs writes the next line: every file with a fingerprint of what is in it.
const FILES={"audio.js":"dcff2107bda4a50c","brain.js":"ea8ed0bef912633d","index.html":"7293cbc50c5a61ed","items.js":"955a8f7352d78a9d","jambun/icons/app-192.png":"aebbdf168d9ddd68","lib/fredoka-ext.woff2":"337681f6b85d3ea2","lib/fredoka.woff2":"27d49d7c8362279b","lib/three.core.min.js":"61ba0df005b05991","lib/three.module.min.js":"e2b5ee6bccd38fd6","main.js":"64b2bde6c242ff84","pet.js":"882ea682f9031fa9","style.css":"c48c69b700b184f7","util.js":"3f8ea7df8f72e0d0","world.js":"cfe953ae90f51874"};
// All files of a version are fetched and checked before that version is used, and it takes over when the game has been closed.
// Only Blipkit's own files are touched: Jambun (jambun/) has a helper of its own.
const HOME=new URL('./',self.location.href),PRE='blipkit-kept-',KEEP=PRE+Object.values(FILES).reduce((h,s)=>{for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h},2166136261).toString(36),at=p=>new URL(p+'?v='+FILES[p],HOME).href;
const print=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b)).slice(0,8)].map(n=>n.toString(16).padStart(2,'0')).join('');
async function bring(c,p){for(let t=0;;t++)try{const r=await fetch(at(p),{cache:'no-cache',signal:AbortSignal.timeout(45000)});if(!r.ok)throw new Error(p+' '+r.status);const b=await r.arrayBuffer();if(await print(b)!==FILES[p])throw new Error(p+' is not the version we want');
  await c.put(at(p),new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','cache-control':'no-store'}}));return}catch(e){if(t>=3)throw e;await new Promise(r=>setTimeout(r,700*2**t))}}
// what came in before a connection broke is kept, and the next try goes on from there
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(KEEP),have=new Set((await c.keys()).map(r=>r.url));await Promise.all(Object.keys(FILES).filter(p=>!have.has(at(p))).map(p=>bring(c,p)))})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PRE)&&k!==KEEP)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==HOME.origin||!u.pathname.startsWith(HOME.pathname))return;
  const p=decodeURIComponent(u.pathname.slice(HOME.pathname.length))||'index.html';if(!Object.hasOwn(FILES,p))return;
  e.respondWith((async()=>{try{const c=await caches.open(KEEP),r=await c.match(at(p));if(r)return r;await bring(c,p);const again=await c.match(at(p));if(again)return again}catch{}return fetch(q)})())});
