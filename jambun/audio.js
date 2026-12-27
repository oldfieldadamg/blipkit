// Every sound is synthesised here, so there are no audio files to load.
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
  next=ac.currentTime+.1;setInterval(schedule,60)}
export function setOn(v){on=v;if(out)out.gain.setTargetAtTime(v?.7:0,ac.currentTime,.05)}
export function setNight(v){night=v}
export function setBox(v){boxOn=v;step=0;if(ac)next=ac.currentTime+.05}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
function tone(f0,f1,len,vol=.2,type='sine',t=0,dest){if(!ac)return;t+=ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,len*.2));g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(dest||out);o.start(t);o.stop(t+len+.02)}
function hiss(len,vol,freq,q=1,t=0,f1,type='bandpass'){if(!ac)return;t+=ac.currentTime;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+len);f.Q.value=q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+len+.02)}
const r=(a,b)=>a+Math.random()*(b-a);
// a meow: a buzzy voice shaped by two moving mouth sounds (mm-ee-ow). p raises the pitch, so babies sound tiny
function meow([a,b,c],len,vol,p=1,open=1,t=0){if(!ac)return;t+=ac.currentTime;len*=p>1.3?.72:1;vol*=1.8;const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();o.type='sawtooth';o2.type='triangle';const env=(q,x,y,z)=>{q.setValueAtTime(x,t);q.exponentialRampToValueAtTime(y,t+len*.38);q.exponentialRampToValueAtTime(z,t+len)};env(o.frequency,a*p,b*p,c*p);env(o2.frequency,a*p,b*p,c*p);lfo.frequency.value=6.5;lg.gain.value=b*p*.012;lfo.connect(lg);lg.connect(o.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+len*.2);g.gain.linearRampToValueAtTime(vol*.75,t+len*.6);g.gain.exponentialRampToValueAtTime(.0008,t+len);const k=p**.55;
  for(const[f0,f1,f2,q,v]of[[480,1050*open,520,3.2,1.5],[1500,2350,1150,4.5,.8]]){const f=ac.createBiquadFilter(),w=ac.createGain();f.type='bandpass';f.Q.value=q;env(f.frequency,f0*k,f1*k,f2*k);w.gain.value=v;o.connect(f);f.connect(w);w.connect(g)}const w=ac.createGain();w.gain.value=.35;o2.connect(w);w.connect(g);g.connect(out);for(const x of[o,o2,lfo]){x.start(t);x.stop(t+len+.03)}}
// mrrrp: a rolling question
function trill(a,b,len,vol,p=1){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),m=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(a*p,t);o.frequency.exponentialRampToValueAtTime(b*p,t+len);f.type='bandpass';f.frequency.value=1100*p**.5;f.Q.value=1.2;l.type='sine';l.frequency.value=26;lg.gain.value=.45;m.gain.value=.55;l.connect(lg);lg.connect(m.gain);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*2.6,t+.05);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(f);f.connect(m);m.connect(g);g.connect(out);for(const x of[o,l]){x.start(t);x.stop(t+len+.03)}}
// one long purr that swells while somebody is happy
let pg=null,pv=0;export function purring(v){if(!ac||v===pv)return;pv=v;if(!pg){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),m=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),b=ac.createOscillator(),bg=ac.createGain(),br=ac.createOscillator(),brg=ac.createGain();pg=ac.createGain();pg.gain.value=0;s.buffer=noiseBuf;s.loop=true;f.type='lowpass';f.frequency.value=420;f2.type='highpass';f2.frequency.value=70;l.type='sawtooth';l.frequency.value=25;lg.gain.value=.5;m.gain.value=.4;l.connect(lg);lg.connect(m.gain);b.type='triangle';b.frequency.value=92;bg.gain.value=.4;br.frequency.value=.55;brg.gain.value=.16;br.connect(brg);brg.connect(m.gain);s.connect(f);f.connect(f2);f2.connect(m);b.connect(bg);bg.connect(m);m.connect(pg);pg.connect(out);for(const x of[s,l,b,br])x.start()}pg.gain.setTargetAtTime(v*.3,ac.currentTime,.18)}
export const sfx={
  chirp(p=1){meow([420,640,600],.2,.16,p)},
  yip(p=1){meow([560,860,700],.17,.2,p)},
  ask(p=1){trill(330,620,.34,.16,p)},
  aww(p=1){meow([600,520,300],.6,.18,p,.8)},
  mew(p=1){const k=r(.94,1.08);meow([470*k,730*k,430*k],r(.34,.5),.2,p)},
  giggle(p=1){for(let i=0;i<3;i++)meow([560,820+i*50,700],.1,.15,p,1,i*.12)},
  love(p=1){trill(360,560,.42,.14,p);[72,76,79,84].forEach((m,i)=>tone(hz(m),hz(m)*1.01,.28,.08,'triangle',i*.08))},
  purr(){for(let i=0;i<5;i++)hiss(.045,.14,150,2,i*.045)},
  squish(p=1){tone(230*p,430*p,.13,.3);hiss(.1,.1,700,.8,0,1500)},
  squeak(p=1){tone(880*p,1500*p,.09,.22,'triangle')},
  jelly(){tone(190,420,.16,.16);tone(420,210,.18,.12,'sine',.13);tone(230,360,.14,.08,'sine',.28)},
  sing(p=1){[0,4,7,9,7,4,2,0].forEach((n,i)=>meow([430,470,450].map(f=>f*2**(n/12)),.24,.15,p,1,i*.27))},
  plip(){tone(r(500,760),r(300,420),.06,.12)},
  pick(){tone(640,1100,.09,.14);tone(960,1500,.12,.1,'triangle',.07)},
  build(){for(let i=0;i<6;i++){hiss(.04,.16,1800+i*200,2,i*.1);tone(260+i*50,220+i*50,.07,.14,'triangle',i*.1)}[72,76,79,84].forEach((m,i)=>tone(hz(m),hz(m),.4,.12,'triangle',.65+i*.09))},
  hatch(){for(let i=0;i<12;i++)tone(hz(72+[0,2,4,7,9,12][i%6]+(i>5?12:0)),hz(72+[0,2,4,7,9,12][i%6]+(i>5?12:0)),.22,.08,'sine',i*.055)},
  hic(p=1){meow([500,980,620],.09,.18,p)},
  munch(){hiss(.08,.32,900,1.2);hiss(.06,.24,1700,1.5,.05);tone(180,90,.08,.14)},
  gulp(){tone(240,120,.1,.2);tone(190,420,.12,.16,'sine',.1)},
  pop(){tone(r(500,900),1700,.07,.18)},
  bounce(v=1){tone(170+60*v,75,.13,.22*v)},
  boing(){tone(140,520,.32,.22,'triangle');tone(145,300,.4,.08,'square')},
  whoosh(){hiss(.32,.2,400,.8,0,1800)},
  step(){hiss(.035,.045,2300,.7)},
  crash(){for(let i=0;i<8;i++){const f=r(300,700);tone(f,f*.7,.09,.13,'triangle',i*.045);hiss(.03,.12,r(1200,2600),3,i*.045)}},
  clack(){tone(r(420,560),300,.06,.14,'triangle');hiss(.02,.12,2000,3)},
  star(){[84,88,91,96].forEach((m,i)=>tone(hz(m),hz(m),.22,.08,'sine',i*.05))},
  level(){[67,72,76,79,84,88].forEach((m,i)=>tone(hz(m),hz(m),.4,.13,'triangle',i*.09))},
  whistle(){tone(1500,2300,.16,.13);tone(1900,2700,.24,.13,'sine',.2)},
  snore(){hiss(.8,.05,220,2,0,420);tone(330,250,.5,.03,'sine',.9)},
  fizz(){hiss(.9,.09,5200,.6);for(let i=0;i<8;i++)tone(r(600,1500),r(1500,2400),.05,.07,'sine',i*.1)},
  brr(){for(let i=0;i<7;i++)tone(900+i%2*120,980,.045,.09,'triangle',i*.06)},
  fire(){hiss(.7,.26,500,.6,0,1400)},
  glitch(){for(let i=0;i<14;i++)tone(r(200,2600),r(200,2600),.035,.07,'square',i*.035)},
  sneeze(p=1){meow([500,900,800],.18,.14,p);hiss(.18,.3,2600,.7,.2)},
  ui(){tone(700,900,.05,.08,'triangle')},
  yawn(p=1){meow([420,760,260],1,.16,p,.9)},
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
