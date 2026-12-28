// Writes the list of game files with their fingerprints into jambun/files.json, for sw.js. Run it before every publish:
//   node tools/stamp.mjs [folder of the game]
import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';import {createHash} from 'node:crypto';import {join,relative,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const dir=process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'../jambun'),skip=/^(sw\.js|files\.json|database\.rules\.json)$|\.md$|\.txt$|(^|\/)\./,L=[];
(function walk(d){for(const n of readdirSync(d).sort()){const f=join(d,n),p=relative(dir,f);if(statSync(f).isDirectory())walk(f);else if(!skip.test(p))L.push([p,createHash('sha256').update(readFileSync(f)).digest('hex').slice(0,16),statSync(f).size])}})(dir);
const f=join(dir,'files.json'),now=JSON.stringify(Object.fromEntries(L.map(q=>q.slice(0,2)))).replaceAll('","','",\n"')+'\n';let old='';try{old=readFileSync(f,'utf8')}catch{}if(now!==old)writeFileSync(f,now);
console.log(`${now===old?'unchanged':'stamped'}: ${L.length} files, ${(L.reduce((n,q)=>n+q[2],0)/1e6).toFixed(1)} MB`);
