// Writes the list of game files with their fingerprints into jambun/files.json for jambun/sw.js, and into sw.js for Blipkit.
// Run it before every publish:
//   node tools/stamp.mjs [folder of the game]
import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';import {createHash} from 'node:crypto';import {join,relative,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const dir=process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'../jambun'),skip=/^(sw\.js|files\.json|database\.rules\.json)$|\.md$|\.txt$|(^|\/)\./,L=[];
(function walk(d){for(const n of readdirSync(d).sort()){const f=join(d,n),p=relative(dir,f);if(statSync(f).isDirectory())walk(f);else if(!skip.test(p))L.push([p,createHash('sha256').update(readFileSync(f)).digest('hex').slice(0,16),statSync(f).size])}})(dir);
const f=join(dir,'files.json'),now=JSON.stringify(Object.fromEntries(L.map(q=>q.slice(0,2)))).replaceAll('","','",\n"')+'\n';let old='';try{old=readFileSync(f,'utf8')}catch{}if(now!==old)writeFileSync(f,now);
console.log(`${now===old?'unchanged':'stamped'}: ${L.length} files, ${(L.reduce((n,q)=>n+q[2],0)/1e6).toFixed(1)} MB`);

// Blipkit: the files in the main folder, its library and font, and the picture on the link to Jambun
if(!process.argv[2]){const root=join(dir,'..'),B=['index.html','style.css',...readdirSync(root).filter(n=>/\.js$/.test(n)&&n!=='sw.js'),...readdirSync(join(root,'lib')).filter(n=>/\.(js|woff2)$/.test(n)).map(n=>'lib/'+n),'jambun/icons/app-192.png'],o={};let size=0;
  for(const n of B.sort()){const b=readFileSync(join(root,n));size+=b.length;o[n]=createHash('sha256').update(b).digest('hex').slice(0,16)}const f=join(root,'sw.js'),s=readFileSync(f,'utf8'),t=s.replace(/^const FILES=.*$/m,'const FILES='+JSON.stringify(o)+';');if(t!==s)writeFileSync(f,t);console.log(`Blipkit ${t===s?'unchanged':'stamped'}: ${B.length} files, ${(size/1e6).toFixed(1)} MB`)}
