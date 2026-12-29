// Jambun and her kittens speak with recordings of real cats (sound/cats.mp3, all public domain). Everything else is made here in code.
import {CLIPS,MUM,KIT} from './voices.js';
let ac,out,mus,noiseBuf,on=true,boxOn=false,step=0,next=0,night=0;
export const beat={t:0,n:0};
const hz=m=>440*2**((m-69)/12);
export function start(){if(ac){ac.resume();return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);
  out=ac.createGain();out.gain.value=on?.7:0;out.connect(comp);
  mus=ac.createGain();mus.gain.value=.5;
  const d=ac.createDelay(1),f=ac.createGain(),w=ac.createGain();d.delayTime.value=.32;f.gain.value=.35;w.gain.value=.3;mus.connect(out);mus.connect(d);d.connect(f);f.connect(d);d.connect(w);w.connect(out);
  noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=noiseBuf.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
  next=ac.currentTime+.1;setInterval(schedule,60);const c=ac;ready=file.then(b=>b&&c.decodeAudioData(b.slice(0))).then(b=>{if(b){cats=b;on0=CLIPS.map(onset)}}).catch(()=>{})}
export let ready=null;let cats=null,on0=[];
const file=fetch(new URL('./sound/cats.mp3',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
// players trim the start of an mp3 differently, so find where each call really begins
function onset([a]){const d=cats.getChannelData(0),R=cats.sampleRate;for(let i=Math.max(0,Math.floor((a-.05)*R)),e=Math.floor((a+.09)*R);i<e;i++)if(Math.abs(d[i])>.012)return Math.max(0,i/R-.006);return a}
export function setOn(v){on=v;if(out)out.gain.setTargetAtTime(v?.7:0,ac.currentTime,.05)}
export function setNight(v){night=v}
export function setBox(v){boxOn=v;step=0;if(ac)next=ac.currentTime+.05}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
function tone(f0,f1,len,vol=.2,type='sine',t=0,dest){if(!ac)return;t+=ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,len*.2));g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(dest||out);o.start(t);o.stop(t+len+.02)}
function hiss(len,vol,freq,q=1,t=0,f1,type='bandpass'){if(!ac)return;t+=ac.currentTime;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+len);f.Q.value=q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+len+.02)}
const r=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
// stand-in voice, only heard if the recordings haven't arrived yet: a buzzy voice shaped by two moving mouth sounds (mm-ee-ow). p raises the pitch, so babies sound tiny
function meow([a,b,c],len,vol,p=1,open=1,t=0){if(!ac)return;t+=ac.currentTime;len*=p>1.3?.72:1;vol*=1.8;const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();o.type='sawtooth';o2.type='triangle';const env=(q,x,y,z)=>{q.setValueAtTime(x,t);q.exponentialRampToValueAtTime(y,t+len*.38);q.exponentialRampToValueAtTime(z,t+len)};env(o.frequency,a*p,b*p,c*p);env(o2.frequency,a*p,b*p,c*p);lfo.frequency.value=6.5;lg.gain.value=b*p*.012;lfo.connect(lg);lg.connect(o.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+len*.2);g.gain.linearRampToValueAtTime(vol*.75,t+len*.6);g.gain.exponentialRampToValueAtTime(.0008,t+len);const k=p**.55;
  for(const[f0,f1,f2,q,v]of[[480,1050*open,520,3.2,1.5],[1500,2350,1150,4.5,.8]]){const f=ac.createBiquadFilter(),w=ac.createGain();f.type='bandpass';f.Q.value=q;env(f.frequency,f0*k,f1*k,f2*k);w.gain.value=v;o.connect(f);f.connect(w);w.connect(g)}const w=ac.createGain();w.gain.value=.35;o2.connect(w);w.connect(g);g.connect(out);for(const x of[o,o2,lfo]){x.start(t);x.stop(t+len+.03)}}
// One real call. p is who speaks: 1 is mum, kittens sit well above her. Each kitten leans on a few favourite calls of its own, so you can tell them apart.
const last=[];
function call(kind,p=1,vol=1,{t=0,note,rate=1,soft,max=9}={}){if(!ac)return 0;if(!cats)return void meow(kind==='ask'?[420,520,700]:kind==='aww'?[600,520,300]:[470,730,430],kind==='short'?.16:.42,.16*vol,p,1,t);
  const kid=p>1.3,all=(kid?KIT:MUM)[kind],mine=kid?all.filter((_,i)=>(i*7+Math.round(p*37))%3===0):all,from=Math.random()<.6&&mine.length?mine:all,fresh=from.filter(i=>!last.includes(i)),pick=fresh.length?fresh:from,i=note?(kid?38:19):pick[Math.floor(Math.random()*pick.length)];
  last.push(i);if(last.length>7)last.shift();const[,len,f]=CLIPS[i],home=kid?1290*(p/2)**.7:625;
  const k=(note?home*.86*note/f:Math.min(1.75,Math.max(.8,(home/f)**(kid?.8:.6)))*r(.96,1.05))*rate,s=ac.createBufferSource(),g=ac.createGain(),at=ac.currentTime+t,L=Math.min(len,(note?.3:max)*k),d=L/k;s.buffer=cats;s.playbackRate.value=k;
  const v=vol*(kid?.62:.8);g.gain.setValueAtTime(v,at);if(note||soft||max<9)g.gain.setTargetAtTime(0,at+d*(note?.75:.55),d*.12);let o=g;if(soft){const w=ac.createBiquadFilter();w.type='lowpass';w.frequency.setValueAtTime(3800,at);w.frequency.exponentialRampToValueAtTime(900,at+d);g.connect(w);o=w}s.connect(g);o.connect(out);s.start(at,on0[i],L+.02);return d}
// A purr is the throat fluttering about 30 times a second, a touch lower and louder breathing in than out. Build four breaths of it and loop them. Kittens play the same loop faster, so theirs is a tiny high purr.
let pg=null,pv=0,pk=1,ps;
// (made while the game loads: it takes a moment, and must not hold everything up at the first purr)
let purr=null;export const prepare=()=>{purr=purr||purrLoop()};
function purrLoop(){const R=48000,T=6.2,d=new Float32Array(Math.floor(R*T)),breath=T/4;let t=.01,lp=0,lp2=0;
  const wob=[1,.93,1.05,.98];while(t<T-.05){const n=Math.floor(t/breath),q=t/breath-n,inn=q<.46,u=inn?q/.46:(q-.46)/.54,hz0=(inn?28.5:32)*wob[n],a=Math.sin(Math.PI*Math.min(1,Math.max(0,u)))**.45*(inn?1:.72)*r(.85,1.1),i0=Math.floor(t*R),f1=(inn?138:160)*r(.97,1.03),f2=(inn?335:385)*r(.95,1.05),f3=r(640,800);
    for(let j=0;j<R*.045&&i0+j<d.length;j++){const x=j/R,e=Math.exp(-x*78)*Math.min(1,x*360),n1=Math.random()*2-1;lp+=(n1-lp)*.11;lp2+=(lp-lp2)*.11;d[i0+j]+=a*e*(.42*Math.sin(TAU*f1*x)+.42*Math.sin(TAU*f2*x+1)+.2*Math.sin(TAU*f3*x)+1.3*lp2)}
    t+=1/hz0*r(.95,1.05)}
  let br=0;for(let i=0;i<d.length;i++){const q=(i/R/breath)%1;br+=((Math.random()*2-1)-br)*.09;d[i]+=br*.09*Math.sin(Math.PI*q)**2}return d}
export function purring(v,p=1){if(!ac||(v===pv&&p===pk))return;pv=v;if(!pg){ps=ac.createBufferSource();const h=ac.createBiquadFilter();h.type='highshelf';h.frequency.value=240;h.gain.value=4;pg=ac.createGain();pg.gain.value=0;prepare();ps.buffer=ac.createBuffer(1,purr.length,48000);ps.buffer.getChannelData(0).set(purr);ps.loop=true;const w=ac.createBiquadFilter();w.type='lowpass';w.frequency.value=1500;w.Q.value=.4;ps.connect(h);h.connect(w);w.connect(pg);pg.connect(out);ps.start()}if(v&&p!==pk){pk=p;ps.playbackRate.setTargetAtTime(p>1.3?1.32+.12*(p-1.65):1,ac.currentTime,.08)}pg.gain.setTargetAtTime(v*.36,ac.currentTime,.25)}
export const sfx={
  chirp(p=1){call('short',p,.8)},
  yip(p=1){call('short',p,.95,{rate:1.08})},
  ask(p=1){call('ask',p,.85)},
  aww(p=1){call('aww',p,.75,{rate:.94})},
  mew(p=1){call('meow',p,.9)},
  giggle(p=1){for(let i=0;i<3;i++)call('short',p,.62,{t:i*.15,rate:1.06+i*.05})},
  love(p=1){call('ask',p,.7);[72,76,79,84].forEach((m,i)=>tone(hz(m),hz(m)*1.01,.28,.06,'triangle',i*.08))},
  purr(){for(let i=0;i<5;i++)hiss(.045,.14,150,2,i*.045)},
  squish(p=1){tone(230*p,430*p,.13,.3);hiss(.1,.1,700,.8,0,1500)},
  squeak(p=1){tone(880*p,1500*p,.09,.22,'triangle')},
  jelly(){tone(190,420,.16,.16);tone(420,210,.18,.12,'sine',.13);tone(230,360,.14,.08,'sine',.28)},
  sing(p=1){[0,4,7,9,7,4,2,0].forEach((n,i)=>call('meow',p,.7,{t:i*.27,note:2**(n/12)}))},
  plip(){tone(r(500,760),r(300,420),.06,.12)},
  pick(){tone(640,1100,.09,.14);tone(960,1500,.12,.1,'triangle',.07)},
  build(){for(let i=0;i<6;i++){hiss(.04,.16,1800+i*200,2,i*.1);tone(260+i*50,220+i*50,.07,.14,'triangle',i*.1)}[72,76,79,84].forEach((m,i)=>tone(hz(m),hz(m),.4,.12,'triangle',.65+i*.09))},
  hatch(){for(let i=0;i<12;i++)tone(hz(72+[0,2,4,7,9,12][i%6]+(i>5?12:0)),hz(72+[0,2,4,7,9,12][i%6]+(i>5?12:0)),.22,.08,'sine',i*.055)},
  hic(p=1){call('short',p,.7,{rate:1.25});tone(420*p**.5,900*p**.5,.05,.05)},
  munch(){hiss(.08,.32,900,1.2);hiss(.06,.24,1700,1.5,.05);tone(180,90,.08,.14)},
  gulp(){tone(240,120,.1,.2);tone(190,420,.12,.16,'sine',.1)},
  pop(){tone(r(500,900),1700,.07,.18)},
  lick(){hiss(.1,.085,r(1500,1900),1.1,0,800)},
  boop(){tone(330,250,.09,.22);tone(660,880,.12,.13,'sine',.07);hiss(.14,.05,900,.8,.05,1500)},
  bounce(v=1){tone(170+60*v,75,.13,.22*v)},
  boing(){tone(140,520,.32,.22,'triangle');tone(145,300,.4,.08,'square')},
  whoosh(){hiss(.32,.2,400,.8,0,1800)},
  step(){hiss(.035,.045,2300,.7)},
  crash(){for(let i=0;i<8;i++){const f=r(300,700);tone(f,f*.7,.09,.13,'triangle',i*.045);hiss(.03,.12,r(1200,2600),3,i*.045)}},
  clack(){tone(r(420,560),300,.06,.14,'triangle');hiss(.02,.12,2000,3)},
  star(){[84,88,91,96].forEach((m,i)=>tone(hz(m),hz(m),.22,.08,'sine',i*.05))},
  level(){[67,72,76,79,84,88].forEach((m,i)=>tone(hz(m),hz(m),.4,.13,'triangle',i*.09))},
  // down a slide: a happy call over a whistle that swoops up and away
  whee(p=1){call('ask',p,.75,{rate:1.12});tone(620,1500,.42,.055);tone(1500,700,.7,.045,'sine',.4);hiss(1,.045,1500,.5,0,3600)},
  whistle(){tone(1500,2300,.16,.13);tone(1900,2700,.24,.13,'sine',.2)},
  snore(){hiss(.85,.07,190,2.5,0,330);hiss(.8,.04,520,1.4,.95,260)},
  fizz(){hiss(.9,.09,5200,.6);for(let i=0;i<8;i++)tone(r(600,1500),r(1500,2400),.05,.07,'sine',i*.1)},
  brr(){for(let i=0;i<7;i++)tone(900+i%2*120,980,.045,.09,'triangle',i*.06)},
  rumble(k=1){hiss(.34,.3*k,95,1.1,0,60);tone(58,41,.3,.26*k,'triangle');if(Math.random()<.5)tone(r(300,520),r(240,300),.05,.07*k,'triangle',r(0,.12))},
  fluff(p=1){for(let i=0;i<9;i++)hiss(.05,.14*Math.min(1,(10-i)/6),(1100+i%2*500)*p**.5,1.1,i*.062)},
  fire(){hiss(.7,.26,500,.6,0,1400)},
  glitch(){for(let i=0;i<14;i++)tone(r(200,2600),r(200,2600),.035,.07,'square',i*.035)},
  sneeze(p=1){call('short',p,.35,{rate:1.15,max:.16});hiss(.05,.1,3400,.8,.13);hiss(.16,.34,p>1.3?4200:2900,.6,.2,1500)},
  ui(){tone(700,900,.05,.08,'triangle')},
  // a tiny toot: a wobbly little buzz that slides up at the end, squeakier for kittens
  toot(p=1){if(!ac)return;const k=p>1.3?1.75:1,t=ac.currentTime,n=Math.random(),len=(n<.3?.16:n<.7?.34:.55)/k**.4,o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),b=r(150,205)*k;o.type='sawtooth';l.type='square';l.frequency.setValueAtTime(r(24,34)*k**.5,t);l.frequency.linearRampToValueAtTime(r(38,52)*k**.5,t+len);lg.gain.value=.5;
    o.frequency.setValueAtTime(b,t);o.frequency.linearRampToValueAtTime(b*r(.82,.95),t+len*.55);o.frequency.exponentialRampToValueAtTime(b*r(1.5,2.3),t+len);f.type='lowpass';f.frequency.value=900*k;f.Q.value=3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.setValueAtTime(.15,t+len*.7);g.gain.linearRampToValueAtTime(0,t+len);const a=ac.createGain();a.gain.value=.55;l.connect(lg);lg.connect(a.gain);o.connect(f);f.connect(a);a.connect(g);g.connect(out);for(const x of[o,l]){x.start(t);x.stop(t+len+.03)}hiss(len*.8,.03,2400*k,.8,.02)},
  burp(p=1){tone(170*p**.6,95*p**.6,.2,.2,'sawtooth');tone(260*p**.6,150*p**.6,.18,.1)},
  dig(){for(let i=0;i<2;i++)hiss(.09,.13,r(1500,2300),.9,i*.11,900)},
  scratch(){for(let i=0;i<3;i++)hiss(.05,.12,r(2600,3600),1.6,i*.06,1700)},
  ding(){tone(hz(91),hz(91),.6,.16);tone(hz(98),hz(98),.5,.07,'sine',.02)},
  bell(){[96,91].forEach((m,i)=>{tone(hz(m),hz(m),.45,.12,'sine',i*.13);tone(hz(m+19),hz(m+19),.2,.03,'sine',i*.13)})},
  plop(){tone(320,130,.13,.26);hiss(.05,.08,900,1,.01)},
  squirt(){hiss(.34,.13,1300,1.4,0,2600);tone(300,520,.3,.05,'triangle')},
  sprinkle(){for(let i=0;i<7;i++)tone(r(1800,3200),r(1500,2400),.04,.05,'triangle',i*.035)},
  door(){tone(260,180,.09,.16,'triangle');hiss(.05,.1,900,2,.02);tone(330,420,.16,.08,'triangle',.12)},
  yawn(p=1){call('long',p,.5,{rate:.8,soft:true});hiss(.7,.035,1500,.7,.05,600)},
  note(i){const m=[60,62,64,67,69][i%5]+12*Math.floor((i%20)/5);tone(hz(m+12),hz(m+12),.35,.13,'triangle');tone(hz(m+24),hz(m+24),.2,.04)},
  swirl(){for(let i=0;i<30;i++){const m=[60,64,67,71,74][i%5]+12*Math.floor(i/10);tone(hz(m+12),hz(m+12.2),.3,.05,'sine',i*.11)}hiss(3.4,.09,500,.8,0,3400)},
  splash(){hiss(.35,.25,1500,.7,0,500)}};
// A gentle wandering tune; the music box plays a bouncy one the pet dances to.
const scale=[60,62,64,67,69,72,74,76,79,81],chords=[[48,55,64],[45,52,60],[41,48,57],[43,50,59]];let walk=4;
const jig=[4,-1,5,7,5,4,2,-1, 3,-1,4,5,7,-1,5,-1, 4,-1,5,7,9,7,5,-1, 6,5,4,2,3,-1,5,-1];
function schedule(){if(!ac||ac.state!=='running')return;if(next<ac.currentTime-1)next=ac.currentTime+.05;
  while(next<ac.currentTime+.2){const t=next-ac.currentTime,bar=chords[Math.floor(step/16)%4],s=step%16;
    if(boxOn){const n=jig[step%32];if(n>=0)tone(hz(scale[n]+12),hz(scale[n]+12),.3,.17,'triangle',t,mus);
      if(s%4===0){tone(120,48,.16,.4,'sine',t,mus);beat.t=performance.now()/1000+t;beat.n++}if(s%4===2)hiss(.04,.08,7000,.8,t);
      if(s%8===4){hiss(.09,.16,1800,.7,t)}if(s%2===0)tone(hz(bar[s%4?1:0]),hz(bar[s%4?1:0]),.16,.2,'triangle',t,mus);next+=.125}
    else{if(s===0)bar.forEach((m,i)=>tone(hz(m+(night?-0:0)),hz(m),4.2,.05,'sine',t+i*.05,mus));
      if(s%2===0&&Math.random()<(night?.28:.5)){walk=Math.max(0,Math.min(9,walk+Math.round(r(-2.4,2.4))));tone(hz(scale[walk]+(night?0:12)),hz(scale[walk]+(night?0:12)),night?1.6:.8,.055,night?'sine':'triangle',t,mus)}
      next+=night?.3:.24}
    step++}}
