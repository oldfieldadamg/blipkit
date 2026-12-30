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
export const sfx={
  chirp(){const f=r(780,980);tone(f,f*1.5,.09,.16,'triangle');tone(f*1.35,f*1.9,.11,.14,'triangle',.1)},
  yip(){const f=r(900,1150);tone(f,f*1.7,.1,.2,'triangle');tone(f*2,f*3.2,.08,.05,'square')},
  ask(){tone(620,760,.14,.14,'triangle');tone(760,1180,.2,.14,'triangle',.15)},
  hum(n=0){const m=[67,69,72,72,69,67,64,67,72][n%9];tone(hz(m)*.98,hz(m),.34,.15,'triangle');tone(hz(m)*2,hz(m)*2.01,.26,.03,'sine',.02)},
  aww(){tone(760,480,.32,.14,'triangle')},
  giggle(){for(let i=0;i<5;i++){const f=r(950,1300);tone(f,f*1.25,.06,.13,'triangle',i*.08)}},
  love(){[72,76,79,84].forEach((m,i)=>tone(hz(m),hz(m)*1.01,.28,.13,'triangle',i*.08))},
  purr(){for(let i=0;i<5;i++)hiss(.045,.22,130,2,i*.05)},
  munch(){hiss(.08,.4,900,1.2);hiss(.06,.3,1700,1.5,.05);tone(180,90,.08,.16)},
  gulp(){tone(240,120,.1,.2);tone(190,420,.12,.16,'sine',.1)},
  pop(){tone(r(500,900),1700,.07,.18)},
  bounce(v=1){tone(170+60*v,75,.13,.22*v)},
  rumble(k=1){hiss(.34,.3*k,95,1.1,0,60);tone(58,41,.3,.26*k,'triangle')},
  rustle(){for(let i=0;i<9;i++)hiss(.05,.14*Math.min(1,(10-i)/6),1300+i%2*500,1.1,i*.062)},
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
  sneeze(){tone(500,900,.16,.12,'triangle');hiss(.18,.3,2600,.7,.2)},
  ui(){tone(700,900,.05,.08,'triangle')},
  yawn(){tone(420,760,.35,.1,'triangle');tone(760,300,.6,.1,'triangle',.35)},
  splash(){hiss(.35,.25,1500,.7,0,500)},
  plip(){tone(r(700,900),1500,.06,.12);tone(1200,700,.07,.07,'sine',.05)},
  scratch(){hiss(.07,.2,r(1100,1900),1.1)},
  // finds go up the scale, one step each
  gem(n=0){const m=[72,74,76,79,81,84,86,88,91][n%9];tone(hz(m),hz(m),.35,.15,'triangle');tone(hz(m+12),hz(m+12),.5,.07,'sine',.06);tone(hz(m+19),hz(m+19),.4,.04,'sine',.12)},
  strike(){for(let i=0;i<9;i++){const f=r(420,900);tone(f,f*.75,.08,.15,'triangle',i*.028);hiss(.03,.13,r(1500,3000),3,i*.028)}},
  roll(){for(let i=0;i<5;i++){tone(150,95,.07,.16,'triangle',i*.12);hiss(.06,.1,420,1.2,i*.12)}},
  tada(){[67,72,76,79].forEach((m,i)=>{tone(hz(m),hz(m),.7-.1*i,.12,'triangle',i*.11);tone(hz(m+12),hz(m+12),.5,.04,'square',i*.11)});[84,88,91].forEach(m=>tone(hz(m),hz(m),.9,.07,'sine',.46))},
  grow(){tone(180,720,.55,.2,'triangle');tone(90,360,.6,.18);tone(720,1080,.18,.1,'triangle',.55)},
  shrink(){tone(1100,240,.5,.16,'triangle');tone(1600,2400,.09,.1,'triangle',.55)},
  knock(){for(const t of[0,.14])tone(210,120,.07,.32,'triangle',t),hiss(.03,.16,900,2,t)},
  beep(n=0){tone(1180+n*160,1180+n*160,.09,.1,'square');tone(1570+n*160,1570+n*160,.12,.08,'square',.11)},
  mini(n=0){const f=[1320,1480,1660,1980,1760][n%5]*r(.98,1.02);tone(f,f*1.35,.07,.09,'triangle')},
  hoot(){tone(430,360,.2,.22);tone(430,330,.42,.24,'sine',.32);tone(860,700,.3,.03,'triangle',.34)},
  whale(){tone(210,520,.7,.2);tone(520,260,.8,.18,'sine',.65);tone(420,1040,.7,.05,'triangle',.02)},
  spout(){hiss(1.5,.24,1400,.6,0,3400);hiss(.5,.2,500,.8)},
  ufo(){for(let i=0;i<14;i++)tone(i%2?520:700,i%2?700:520,.12,.09,'sine',i*.115)},
  beam(){tone(300,900,1.5,.09,'sine');tone(304,912,1.5,.09,'sine');tone(600,1800,1.5,.03,'triangle')},
  rain(){hiss(1.3,.09,3600,.5);hiss(1.3,.05,1500,.6)},
  shine(){[72,76,79,83,86,91].forEach((m,i)=>tone(hz(m),hz(m),1,.07,'sine',i*.13))},
  bell(){[96,91,100,96,103].forEach((m,i)=>tone(hz(m),hz(m),.5,.06,'sine',i*.1))},
  fall(){tone(2400,700,.55,.05,'sine');tone(3200,1100,.5,.025,'triangle',.05)},
  croak(){for(let i=0;i<2;i++)for(let j=0;j<5;j++){tone(r(170,190),130,.045,.2,'square',i*.3+j*.034);hiss(.03,.05,700,3,i*.3+j*.034)}},
  mew(){tone(720,1050,.12,.13,'triangle');tone(1050,640,.3,.14,'triangle',.11);tone(2100,1300,.28,.03,'sine',.12)},
  bleep(){[84,88,91,96,91].forEach((m,i)=>tone(hz(m),hz(m),.07,.07,'square',i*.075))},
  sniff(){for(let i=0;i<4;i++)hiss(.045,.13,3100,1.4,i*.11)},
  tiny(){for(let i=0;i<4;i++)tone(r(1500,2100),r(1900,2600),.05,.06,'triangle',i*.07)}};
// A gentle wandering tune; the music box plays a bouncy one the pet dances to.
const scale=[60,62,64,67,69,72,74,76,79,81],chords=[[48,55,64],[45,52,60],[41,48,57],[43,50,59]];let walk=4;
// four tunes over the same chords, two rounds each
const jigs=[[4,-1,5,7,5,4,2,-1, 3,-1,4,5,7,-1,5,-1, 4,-1,5,7,9,7,5,-1, 6,5,4,2,3,-1,5,-1],
  [5,-1,4,2,-1,2,4,-1, 5,-1,5,7,5,-1,-1,-1, 8,-1,7,5,-1,5,7,-1, 8,7,5,4,5,-1,-1,-1, 5,5,-1,8,-1,8,7,-1, 5,-1,4,5,-1,-1,2,-1, 6,-1,6,-1,4,6,8,-1, 6,4,3,1,3,-1,-1,-1],
  [2,2,4,-1,5,5,4,-1, 7,-1,5,-1,4,2,-1,-1, 0,0,2,-1,5,5,7,-1, 5,-1,4,-1,2,-1,-1,-1, 5,7,8,-1,8,7,5,-1, 8,-1,7,-1,5,-1,-1,-1, 6,6,8,-1,6,4,3,-1, 4,-1,6,-1,8,-1,-1,-1],
  [7,-1,-1,5,-1,-1,4,-1, 5,-1,7,-1,-1,-1,-1,-1, 5,-1,-1,4,-1,-1,2,-1, 4,-1,5,-1,-1,-1,-1,-1, 8,-1,-1,7,-1,-1,5,-1, 7,5,8,-1,-1,-1,7,-1, 6,-1,-1,4,-1,-1,3,-1, 4,6,8,-1,9,-1,-1,-1]];
function schedule(){if(!ac||ac.state!=='running')return;if(next<ac.currentTime-1)next=ac.currentTime+.05;
  while(next<ac.currentTime+.2){const t=next-ac.currentTime,bar=chords[Math.floor(step/16)%4],s=step%16;
    if(boxOn){const J=jigs[Math.floor(step/128)%jigs.length],n=J[step%J.length];if(n>=0)tone(hz(scale[n]+12),hz(scale[n]+12),.3,.17,'triangle',t,mus);
      if(s%4===0){tone(120,48,.16,.4,'sine',t,mus);beat.t=performance.now()/1000+t;beat.n++}if(s%4===2)hiss(.04,.08,7000,.8,t);
      if(s%8===4){hiss(.09,.16,1800,.7,t)}if(s%2===0)tone(hz(bar[s%4?1:0]),hz(bar[s%4?1:0]),.16,.2,'triangle',t,mus);next+=.125}
    else{if(s===0)bar.forEach((m,i)=>tone(hz(m+(night?-0:0)),hz(m),4.2,.05,'sine',t+i*.05,mus));
      if(s%2===0&&Math.random()<(night?.28:.5)){walk=Math.max(0,Math.min(9,walk+Math.round(r(-2.4,2.4))));tone(hz(scale[walk]+(night?0:12)),hz(scale[walk]+(night?0:12)),night?1.6:.8,.055,night?'sine':'triangle',t,mus)}
      next+=night?.3:.24}
    step++}}
