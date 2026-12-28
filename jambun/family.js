// The family code card: make a code, or type one in, to have the same cats on every phone and tablet.
import {pretty,tidy,good,newCode,clean} from './sync.js';
const $=i=>document.getElementById(i),QR='https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.mjs';
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m===1?'a minute ago':m<60?`${m} minutes ago`:m<120?'an hour ago':m<1440?`${Math.round(m/60)} hours ago`:'more than a day ago'};
const list=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' and '+L.at(-1),names=o=>list([o.name,...(o.kits||[]).map(k=>k.name)]);
// api: share, save(), send(), face(coat), use(save,code), before() and restore(), sound(name)
export function familyCard(api){
  const {share}=api,el=$('kin'),box=$('kinbox');let turn=0;
  const put=(html,on={})=>{turn++;box.innerHTML=html;box.scrollTop=0;for(const[id,f]of Object.entries(on)){const b=$(id);if(b)b.onclick=f}return turn};
  const text=(id,t)=>{const e=$(id);if(e)e.textContent=t},shut=()=>{turn++;el.hidden=true;box.innerHTML=''};
  const offline=()=>text('kmsg','There is no connection just now. Check the internet and try again.');
  const wait=async(id,f)=>{const b=$(id),t=b.textContent,me=turn;b.disabled=true;b.textContent='One moment…';text('kmsg','');try{await f()}catch{if(me===turn)offline()}finally{if(me===turn){b.disabled=false;b.textContent=t}}};
  function home(){if(share.code)return mine();const old=api.before();
    put(`<h2>The same cats everywhere</h2><p>Play with the same cats on every phone and tablet. There is no login, just a family code.</p><p id="kmsg" role="alert"></p><button id="kmake" class="gold">Make a family code</button><button id="khave">I have a code</button>${old?'<button id="kold" class="plain"></button>':''}<button id="kdone" class="plain">Close</button>`,
      {kmake:()=>wait('kmake',async()=>{share.start(newCode(),null);try{if(!await api.send())throw 0}catch(e){share.stop();throw e}api.sound('chime');mine()}),khave:()=>enter(),kold:()=>api.restore(),kdone:shut});if(old)text('kold',`Bring back ${names(old)}`)}
  function mine(){const c=share.code,url=location.origin+location.pathname+'#f='+c;let sure=false;
    const me=put(`<div class="kq"><div id="kqr"></div><div><h2>Your family code</h2><p class="kcode">${pretty(c)}</p><p>On the other phone or tablet, open the game, tap <b>Family code</b> and type this in. Or point its camera at the picture.</p><p class="small" id="kmsg"></p><p class="small">Keep it in the family: anyone with this code can play with these cats.</p></div></div><button id="ksend" class="gold">Send the code</button><button id="kdone">Done</button><button id="kstop" class="plain">Stop using it on this device</button>`,
      {kdone:shut,ksend:async()=>{const t=`Play with our cats! The family code is ${pretty(c)}`;try{if(navigator.share)await navigator.share({title:'Jambun',text:t,url});else{await navigator.clipboard.writeText(`${t}\n${url}`);text('ksend','Copied!')}}catch(e){if(e.name!=='AbortError')text('ksend',pretty(c))}},
        kstop:()=>{if(!sure){sure=true;text('kstop','Tap again to stop. The cats stay on this device.');return}share.stop();home()}});
    const said=()=>me===turn&&text('kmsg',share.d?.ok?`Saved online ${ago(share.d.ok)}.`:'Not saved online yet. The game keeps trying.');said();api.send().then(said,said);
    import(QR).then(m=>{if(me!==turn)return;const q=m.default(0,'M');q.addData(url);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x)){let w=1;while(x+w<n&&q.isDark(y,x+w))w++;d+=`M${x} ${y}h${w}v1h-${w}z`;x+=w-1}
      $('kqr').innerHTML=`<svg viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="Picture to scan with the other device"><path fill="#5a0f2a" shape-rendering="crispEdges" d="${d}"/></svg>`}).catch(()=>{})}
  function enter(code='',go){put(`<h2>Type in the family code</h2><p>It is on the Family code card of the device that has your cats.</p><input id="kin1" aria-label="Family code" maxlength="17" placeholder="ABCD-EFGH-2345" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"><p id="kmsg" role="alert"></p><button id="kfind" class="gold">Find our cats</button><button id="kback">Back</button>`,
      {kback:home,kfind:()=>find()});const i=$('kin1');i.value=pretty(code);
    i.oninput=()=>{const end=i.selectionStart===i.value.length;const v=pretty(tidy(i.value));if(end||v.length<i.value.length){i.value=v;i.setSelectionRange(v.length,v.length)}text('kmsg','')};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find()}};
    const find=()=>{const c=tidy(i.value);if(!good(c)){text('kmsg',c.length<12?'A family code has 12 letters and numbers.':'That is not quite right. A code never has an I, L, O, 0 or 1 in it.');return}i.blur();
      wait('kfind',async()=>{const me=turn,q=await share.get(c);if(me!==turn)return;if(!q){text('kmsg','No cats live at this code. Check the letters and try again.');return}found(c,q.save)})};if(go)find();else if(matchMedia('(pointer:fine)').matches)i.focus()}
  function found(c,save){const S=api.save(),here=S.met&&share.code!==c;
    put(`<h2>Found them!</h2><div class="kfaces">${[save.out?.coat||'berry',...save.kits.map(k=>k.coat)].map(q=>`<span>${api.face(q)}</span>`).join('')}</div><p id="kwho"></p><p id="kold2" class="small"></p><button id="kuse" class="gold">Bring them here</button><button id="kdone">Not now</button>`,{kdone:shut,kuse:()=>api.use(save,c)});
    text('kwho',names(save)+'.');if(here)text('kold2',`${names(S)} will make room on this device. You can bring them back from this card.`);api.sound('mew')}
  el.onclick=e=>{if(e.target===el)shut()};addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
  return{open(code){el.hidden=false;code&&code!==share.code?enter(code,true):home()},shut}}
