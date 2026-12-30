// all sounds are worked out here, the way 16-bit consoles did it: simple FM voices, note steps 60 times a second, a short echo
export const SR=32000;const T=Math.PI*2,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,N=n=>440*2**((n-69)/12);
const VOW={u:[380,900],o:[520,1000],a:[850,1500],e:[560,2100],i:[360,2700]};
const make=s=>new Float32Array(Math.ceil(s*SR));let seed=7;const rn=()=>(seed=seed*16807%2147483647)/2147483647*2-1;
// one voice: slides from f[0] through f[..], the mouth moves through the vowels
function say(b,t0,d,f,{v='u',amp=.5,idx=1.1,ratio=1,vib=0,att=.008,rel=.05,dry=.45,step=1}={}){const n=Math.floor(d*SR),o=Math.floor(t0*SR);let p=0,m=0,fr=f[0],z=[0,0,0,0],c=[0,0,0,0];const V=[...v].map(k=>VOW[k]);
  for(let i=0;i<n&&o+i<b.length;i++){const t=i/SR,u=t/d;if(i%Math.floor(SR/60)===0){const q=u*(f.length-1),k=Math.min(f.length-2,Math.floor(q)),w=f.length>1?f[k]*(f[k+1]/f[k])**(q-k):f[0];fr=step?N(Math.round((69+12*Math.log2(w/440))*2)/2):w;if(vib)fr*=1+vib*Math.sin(T*11*t);
      const g=u*(V.length-1),h=Math.min(Math.max(V.length-2,0),Math.floor(g)),A=V[h],B=V[h+1]||A;[0,1].forEach(j=>{const F=Math.min(mix(A[j],B[j],g-h)*1.25,9000),r=Math.exp(-Math.PI*(j?260:160)/SR);c[j*2]=2*r*Math.cos(T*F/SR);c[j*2+1]=-r*r})}
    p+=fr/SR;m+=fr*ratio/SR;const e=cl(t/att)*cl((d-t)/rel),x=Math.sin(T*p+idx*(.4+.6*e)*Math.sin(T*m))+.28*Math.sin(T*2*p)+.12*Math.sin(T*3*p);
    const y=x*.10+c[0]*z[0]+c[1]*z[1];z[1]=z[0];z[0]=y;const w=x*.13+c[2]*z[2]+c[3]*z[3];z[3]=z[2];z[2]=w;b[o+i]+=(x*dry+(y+w*.7)*(1-dry)*.6)*e*amp}}
// a struck note: bells, clinks, blips
function hit(b,t0,f,{d=.25,amp=.4,idx=2,ratio=2,dec=9,bend=0}={}){const n=Math.floor(d*SR),o=Math.floor(t0*SR);let p=0,m=0;for(let i=0;i<n&&o+i<b.length;i++){const t=i/SR,F=f*2**(bend*Math.min(1,t/d)),e=Math.exp(-dec*t)*cl(t/.002)*cl((d-t)/.01);p+=F/SR;m+=F*ratio/SR;b[o+i]+=Math.sin(T*p+idx*Math.exp(-dec*1.8*t)*Math.sin(T*m))*e*amp}}
// filtered noise, for crunches and crackle
function hiss(b,t0,d,f0,f1,{amp=.3,q=.5,dec=0,gate=0}={}){const n=Math.floor(d*SR),o=Math.floor(t0*SR);let l=0,h=0,g=1;for(let i=0;i<n&&o+i<b.length;i++){const t=i/SR;if(gate&&i%Math.floor(SR/gate)===0)g=rn()>.1?Math.abs(rn()):0;const f=2*Math.sin(Math.PI*Math.min(mix(f0,f1,t/d),7000)/SR);const x=rn();h+=f*(x-l-q*h);l+=f*h;b[o+i]+=h*amp*g*Math.exp(-dec*t)*cl(t/.002)*cl((d-t)/.02)}}
function echo(b,d=.105,fb=.36,wet=.3){const D=Math.floor(d*SR);let l=0;const e=new Float32Array(b.length);for(let i=D;i<b.length;i++){l+=.42*((b[i-D]+e[i-D]*fb/.6*.6)-l);e[i]=l}for(let i=0;i<b.length;i++)b[i]+=e[i]*wet;return b}
function fin(b,peak=.6){let l=0,m=0;for(let i=0;i<b.length;i++){l+=.72*(b[i]-l);b[i]=l;m=Math.max(m,Math.abs(l))}const k=peak/(m||1),n=Math.floor(.012*SR);for(let i=0;i<b.length;i++){b[i]=Math.round(b[i]*k*32767)/32767;if(i>b.length-n)b[i]*=(b.length-i)/n}return b}
const arp=(b,t,ns,st,o)=>ns.forEach((n,i)=>hit(b,t+i*st,N(n),o));
export const S={
 hello(){const b=make(1.0);say(b,0,.16,[620,1080],{v:'ue'});say(b,.19,.34,[900,1420,1180],{v:'uia',vib:.02});return fin(echo(b),.62)},
 happy(){const b=make(1.1);[[0,.09,[1050,1320]],[.11,.09,[1180,1480]],[.22,.09,[1320,1660]],[.34,.3,[1240,1980,1580]]].forEach(([t,d,f])=>say(b,t,d,f,{v:'iei',vib:d>.2?.025:0}));arp(b,.36,[84,88,91,96],.05,{amp:.13,d:.3,dec:11});return fin(echo(b),.6)},
 giggle(){const b=make(1.0);for(let i=0;i<6;i++)say(b,i*.095,.07,[1500-i*70,1150-i*50],{v:'ie',amp:.5-.03*i});return fin(echo(b),.55)},
 wow(){const b=make(1.2);say(b,0,.3,[520,900,1750],{v:'uoi',vib:.01});hiss(b,.28,.1,2600,900,{amp:.35,dec:24});arp(b,.3,[79,86,91,98,103],.035,{amp:.24,d:.35,dec:10});return fin(echo(b,.12,.4,.36),.6)},
 // everything loose at once, and a voice that wobbles through it
 panic(){const b=make(1.5);say(b,0,1.05,[900,1700,1100,1900,1200,1750,1050,700],{v:'uiuiuiao',vib:.05,amp:.5});for(let i=0;i<16;i++)hit(b,i*.062,N([84,95,78,91,81,98,76,88][i%8]),{amp:.15,d:.11,dec:16,idx:2.4,ratio:2.76});hiss(b,0,.5,3400,900,{amp:.14,gate:70,dec:3});return fin(echo(b,.09,.35,.3),.6)},
 clonk(){const b=make(.3);hit(b,0,N(62),{amp:.4,d:.16,dec:20,idx:1.8,ratio:1.41,bend:-.5});hit(b,.004,N(86),{amp:.16,d:.09,dec:30,idx:2,ratio:3.5});return fin(echo(b,.07,.25,.2),.42)},
 oops(){const b=make(.95);say(b,0,.17,[820,1010],{v:'uo'});say(b,.24,.36,[880,610,500],{v:'ou',vib:.015});return fin(echo(b),.55)},
 scramble(){const b=make(1.0);[79,72,84,76,88,74,91,83,96].forEach((n,i)=>hit(b,i*.05,N(n),{amp:.24,d:.16,dec:13,idx:1.6,ratio:2,bend:i%2?.25:-.25}));say(b,.08,.4,[700,1250,900,1500],{v:'uiui',amp:.3});return fin(echo(b),.55)},
 open(){const b=make(.4);say(b,0,.16,[760,1180],{v:'ua'});return fin(echo(b,.09,.25,.2),.45)},
 nom(){const b=make(.34);say(b,0,.11,[560,360],{v:'ao',amp:.6});hiss(b,0,.06,1500,700,{amp:.28,dec:30});return fin(b,.5)},
 crunch(){const b=make(.4);hiss(b,0,.12,3200,1500,{amp:.45,dec:18,gate:210});hit(b,0,N(88),{ratio:3.53,idx:2.4,amp:.22,d:.16,dec:20});hit(b,.045,N(93),{ratio:2.76,idx:2,amp:.16,d:.14,dec:24});say(b,.01,.09,[520,380],{v:'ao',amp:.35});return fin(b,.5)},
 spark(){const b=make(.45);hiss(b,0,.2,4200,2400,{amp:.34,dec:8,gate:95});say(b,0,.14,[880,1760,1175],{v:'ii',amp:.3,idx:2.4,ratio:2});return fin(echo(b,.07,.3,.25),.46)},
 power(){const b=make(1.6);[60,64,67,72,76,79,84,88,91,96].forEach((n,i)=>hit(b,i*.052,N(n+12),{amp:.2+.012*i,d:.3,dec:8,idx:1.8,ratio:1}));say(b,.55,.42,[1050,1580,2100],{v:'uei',vib:.03,amp:.42});arp(b,.62,[96,100,103,108],.06,{amp:.14,d:.4,dec:8});return fin(echo(b,.12,.42,.36),.6)},
 yum(){const b=make(1.0);say(b,0,.22,[700,820,700],{v:'uo'});say(b,.25,.34,[980,1400,1240],{v:'oei',vib:.025});return fin(echo(b),.55)},
 zapin(){const b=make(1.0);[103,98,100,95,96,91,93,88,89,84,81,76].forEach((n,i)=>hit(b,i*.042,N(n),{amp:.26,d:.12,dec:15,idx:1.6,ratio:1}));say(b,0,.5,[1500,1100,420],{v:'iu',amp:.34,idx:2});hiss(b,.02,.45,3600,700,{amp:.13,gate:60});return fin(echo(b,.09,.35,.3),.55)},
 wire(){const b=make(.95);for(let i=0;i<13;i++)hit(b,i*.062,N([72,79,84,76,83,88][i%6]+(i/6|0)*2),{amp:.24*(1-Math.abs(i-6)/14),d:.12,dec:18,idx:1.2,ratio:2});say(b,0,.85,[330,520,680],{v:'uu',amp:.16,vib:.04});return fin(echo(b,.08,.35,.3),.4)},
 inside(){const b=make(1.5);arp(b,0,[76,79,84,79,83,86,91],.085,{amp:.26,d:.24,dec:11,idx:1.4,ratio:2});say(b,.66,.2,[1250,1650],{v:'ei',amp:.34,idx:2.2,ratio:2});say(b,.88,.26,[1500,2000,1700],{v:'ie',amp:.34,idx:2.2,ratio:2,vib:.03});return fin(echo(b,.1,.4,.36),.5)},
 popout(){const b=make(1.2);[76,81,84,88,91,96,100].forEach((n,i)=>hit(b,i*.036,N(n),{amp:.24,d:.18,dec:12,idx:1.5,ratio:1}));hiss(b,.24,.1,1800,3800,{amp:.26,dec:20});say(b,.27,.36,[840,1760,1480],{v:'uai',vib:.03,amp:.5});return fin(echo(b),.6)},
 bubble(){const b=make(.8);[0,.09,.16,.27,.34,.45].forEach((t,i)=>hit(b,t,380+i*70,{amp:.32,d:.1,dec:16,idx:.3,ratio:1,bend:1.1}));return fin(echo(b,.09,.3,.25),.45)},
 plasma(){const b=make(1.2);[84,91,87,94,89,96].forEach((n,i)=>hit(b,i*.075,N(n),{amp:.22,d:.45,dec:6,idx:3,ratio:3.01}));hiss(b,0,.6,2200,4400,{amp:.12,gate:45,dec:3});return fin(echo(b,.11,.42,.36),.45)},
 swap(){const b=make(1.1);arp(b,0,[72,76,79,83,84,88,91,95,96],.04,{amp:.24,d:.3,dec:9,idx:1.5,ratio:2});say(b,.36,.26,[1100,1560],{v:'ui',vib:.02,amp:.4});return fin(echo(b),.55)},
 // the new games: a switch, the lamp, a rush of air, something small and soft, pouring, and what comes after drinking
 tick(){const b=make(.2);hit(b,0,N(91),{amp:.4,d:.07,dec:34,idx:1.6,ratio:1.5});hit(b,.045,N(98),{amp:.24,d:.07,dec:36,idx:1.2,ratio:2});return fin(b,.42)},
 lamp(){const b=make(.9);hit(b,0,N(79),{amp:.35,d:.08,dec:30,idx:2,ratio:1.4});arp(b,.06,[88,84,79,72],.09,{amp:.2,d:.3,dec:8,idx:.8,ratio:1});say(b,.36,.3,[700,520],{v:'uu',amp:.25});return fin(echo(b),.42)},
 whoosh(){const b=make(.8);hiss(b,0,.55,700,3600,{amp:.4,dec:3.2,q:.8});arp(b,.04,[84,88,91,96,100],.04,{amp:.2,d:.25,dec:10,idx:1.2,ratio:2});return fin(echo(b,.09,.35,.3),.5)},
 squeak(){const b=make(.45);say(b,0,.08,[1500,2200],{v:'ii',amp:.5});say(b,.11,.14,[2300,1500],{v:'ie',amp:.5});return fin(echo(b,.07,.2,.2),.45)},
 pour(){const b=make(.75);for(let i=0;i<9;i++)hit(b,i*.055+.012*(i%3),330+i*62+40*(i%2),{amp:.26,d:.09,dec:17,idx:.25,ratio:1,bend:.9});hiss(b,0,.5,900,1700,{amp:.10,dec:2});return fin(b,.42)},
 burp(){const b=make(.9);say(b,0,.42,[250,300,215,185],{v:'oaou',amp:.7,idx:2.6,ratio:.5,vib:.06});hiss(b,.02,.3,420,260,{amp:.22,gate:44});hit(b,.44,700,{amp:.3,d:.12,dec:15,idx:.3,ratio:1,bend:1.2});hit(b,.53,950,{amp:.26,d:.12,dec:15,idx:.3,ratio:1,bend:1.2});return fin(echo(b),.55)},
 // the surprises: visitors, a yawn, breath, a copier, no gravity, and a nose that tickles
 meow(){const b=make(.95);say(b,0,.5,[620,980,1120,900,700],{v:'ieau',vib:.018,amp:.55,att:.03,rel:.12,step:0,idx:.8});return fin(echo(b),.5)},
 yip(){const b=make(.8);say(b,0,.1,[900,1500,1200],{v:'iae',amp:.5});say(b,.16,.17,[1050,1900,1450],{v:'iau',vib:.02,amp:.55});arp(b,.17,[91,96],.05,{amp:.1,d:.2,dec:12});return fin(echo(b),.5)},
 yawn(){const b=make(1.6);say(b,0,1.05,[520,700,840,760,560,380],{v:'uoaaou',vib:.012,amp:.5,att:.16,rel:.3,idx:.7});return fin(echo(b,.13,.35,.3),.45)},
 snore(){const b=make(1.5);say(b,0,.55,[210,250,235],{v:'uo',amp:.4,idx:1.8,ratio:.5,att:.2,rel:.2});say(b,.68,.6,[760,700,520],{v:'uu',amp:.3,att:.1,rel:.3,idx:.4});return fin(echo(b),.3)},
 scan(){const b=make(1.6);say(b,0,1.3,[300,900,420,1100,500],{v:'ueiu',amp:.22,idx:1.6,ratio:2,att:.08,rel:.2});for(let i=0;i<14;i++)hit(b,i*.09,N([84,88,91,95,98,95,91][i%7]),{amp:.15,d:.12,dec:16,idx:1.4,ratio:2});return fin(echo(b,.1,.35,.3),.42)},
 float(){const b=make(1.9);[60,64,67,71,74,78,81,86].forEach((n,i)=>hit(b,i*.11,N(n+12),{amp:.2,d:.7,dec:4,idx:.8,ratio:1,bend:.12}));say(b,.1,1.2,[380,560,820,1240],{v:'uuoi',amp:.26,vib:.03,att:.2,rel:.3});return fin(echo(b,.15,.45,.4),.48)},
 ah(){const b=make(.7);say(b,0,.42,[560,720,980],{v:'uaa',amp:.5,att:.05,rel:.05});hiss(b,0,.36,900,2200,{amp:.08});return fin(echo(b,.09,.2,.18),.48)},
 achoo(){const b=make(1.1);say(b,0,.1,[1100,1500],{v:'ai',amp:.4});hiss(b,.09,.42,5200,900,{amp:.6,dec:6});say(b,.1,.34,[1500,820,420],{v:'uuo',amp:.6,idx:1.8});[96,91,88,84,79].forEach((n,i)=>hit(b,.16+i*.05,N(n),{amp:.16,d:.2,dec:11,idx:1.8,ratio:2}));return fin(echo(b,.11,.4,.34),.62)},
 // C D E F G for the songs: a bell with its little voice on top
 ...Object.fromEntries([72,74,76,77,79].map((n,i)=>['n'+i,()=>{const b=make(.75);hit(b,0,N(n+12),{amp:.34,d:.45,dec:7,idx:1.4,ratio:2});say(b,.01,.26,[N(n),N(n)],{v:'ua',vib:.012,amp:.42,step:0});return fin(echo(b,.12,.3,.24),.5)}])),
 ...Object.fromEntries([72,74,76,79,81].map((n,i)=>['key'+i,()=>{const b=make(.5);hit(b,0,N(n+12),{amp:.4,d:.3,dec:9,idx:1.7,ratio:2});return fin(echo(b,.1,.3,.25),.42)}]))};
// a gentle eight bar loop for the lab, 112 beats a minute
export const BAR=60/112*4;const MEL=[[[0,79],[1,83],[1.5,84],[3,83],[4,79],[5.5,76],[8,76],[9,79],[9.5,81],[11,79],[12,76],[13.5,72],[16,77],[17,81],[17.5,84],[19,81],[20,77],[21.5,81],[24,79],[25,83],[25.5,86],[27,83],[28,79],[29.5,74],[30.5,76]],
  [[0,72],[1,76],[2,79],[3,76],[4,84],[6,79],[8,81],[9,84],[10,88],[11,84],[12,81],[14,76],[16,77],[17,81],[18,84],[19,81],[20,89],[22,84],[24,83],[25,86],[26,79],[27,83],[28,86],[30,79]],
  [[0,84],[3,83],[4,79],[8,81],[11,79],[12,76],[16,81],[19,77],[20,72],[24,74],[27,79],[28,83],[30,79]]];
export function tune(v=0){const L=BAR*8,b=make(L+1),q=60/112,ch=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]];for(let k=0;k<8;k++){const c=ch[k>>1],t=k*BAR;[0,1.5,2,3.5].forEach((s,i)=>hit(b,t+s*q,N(c[i===3?2:0]-12),{amp:.34,d:.3,dec:6,idx:.9,ratio:1}));for(let i=0;i<8;i++)hit(b,t+i*q/2,N(c[[[0,2,1,3,2,3,1,2],[0,1,2,3,2,1,2,1],[0,2,3,2,0,2,3,2]][v][i]]+12),{amp:.10+.03*(i%4===0),d:.35,dec:8,idx:1.2,ratio:2});for(let i=0;i<4;i++)hiss(b,t+(i+.5)*q,.04,5200,5200,{amp:.05,dec:60})}
  MEL[v].forEach(([s,n])=>hit(b,s*q,N(n),{amp:.17,d:.6,dec:5,idx:1.1,ratio:1}));echo(b,q/2,.4,.32);
  const n=Math.round(L*SR),o=b.slice(0,n);for(let i=n;i<b.length;i++)o[i-n]+=b[i];return fin(o,.5)}
