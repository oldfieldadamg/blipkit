// Mama and her babies: washing, carrying, cuddling and playing together, the way real cats do.
// In a scene everybody has a mark, measured from mama (x to her side, z in front of her, and which way to look).
// First everyone walks to her mark, then the scene plays. As soon as one of them is wanted for something else, all are let go.
import {TAU,V3,clamp,lerp,smooth,damp,rand,pick,angDiff} from './util.js';
import {height,inside,bedH,place} from './world.js';
import {sfx} from './audio.js';
const a=new V3(),b=new V3(),PI=Math.PI;
const wave=(t,at,len)=>Math.sin(PI*clamp((t-at)/len)),hump=(t,on,off,ease=.4)=>smooth(on,on+ease,t)*smooth(off,off-ease,t);
// licking: three or four strokes, then a little rest. 0 is the tongue away, 1 the middle of a stroke
const lick=t=>{const q=t%3.1;return q>2.3?0:Math.max(0,Math.sin(q*8.4))};
const ground=(G,x,z)=>height(x,z)+bedH(x,z)+G.deco.step(x,z);
// free, level, and far enough from the edge
const clear=(G,L,x,z,r,y)=>inside(x,z,r+.2)&&Math.abs(ground(G,x,z)-y)<.09&&L.every(c=>Math.hypot(c.x-x,c.z-z)>c.r+r);
// can somebody walk from here to there in a straight line, taking up this much room?
const open=(G,L,x0,z0,x1,z1,r,y)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.4);for(let i=0;i<=n;i++){const e=i/n;if(!clear(G,L,lerp(x0,x1,e),lerp(z0,z1,e),r,y))return false}return true};
const SIDE=[[2.1,-.5],[-2.1,-.5],[2.5,.5],[-2.5,.5],[1.5,-1.7],[-1.5,-1.7],[3,-.4],[-3,-.4],[0,-2.5]];

// yaw: how mama may stand, seen from the camera (0 is face to face with you). marks: where the kitties go. min, max: how many can join in
// mama and kitty say what each of them does u seconds in; they run once a frame, for every cat in the scene
export const SCENE={
  // she holds the little one still with a paw and washes her face. It tickles
  wash:{max:1,len:8.6,yaw:[.62,-.62],marks:S=>[[.16*Math.sign(S.o),1.33,-1.7*S.o]],say:(m,k)=>pick([`${m} is washing ${k}'s face.`,`Behind the ears too, ${k}!`,`Hold still, ${k}! Nearly clean.`]),
    mama(S,o,p,T,u){const k=S.kits[0].pet,on=u<7.2,s=on?lick(u):0;p.look=k.headPos(b);T.pitch=.2;T.stretch=.4;T.hx=on?.2-s*.17:.05;T.hz=Math.sin(u*1.1)*.12;T.blep=s>.1?1:0;T.wag=.5;p.mood=on?'closed':'love';o.purr=.6;p.hand.copy(k.pos);p.hand.y=k.pos.y+.5;/* the paw rests on her back */const f=.12;p.hand.x+=Math.sin(S.yaw)*f+Math.cos(S.yaw)*.13;p.hand.z+=Math.cos(S.yaw)*f-Math.sin(S.yaw)*.13;T.hold=on?hump(u,.3,4.6,.4)+hump(u,5.6,7.2,.3):0;
      const n=Math.floor(u*8.4/TAU);if(on&&s>.7&&n!==S.f.n){S.f.n=n;sfx.lick()}},
    kitty(S,o,p,T,u){const G=S.G,s=lick(u),on=u<7.2;T.sit=1;T.wag=.6;o.purr=.35;const q=hump(u,4.6,5.7,.2);T.hz=on?(Math.sin(u*1.1)*.16+s*.13)*(1-q)+q*Math.sin(u*19)*.2:Math.sin(u*34)*.24*smooth(8,7.2,u);T.hx=on?.05+s*.12:-.18;T.roll=q*Math.sin(u*15)*.09;T.ear=on?.6:0;T.cheek=1;p.mood=on?(q>.4?'squish':u%3.1>2.4?'happy':'closed'):'star';
      if(q>.5&&S.once('sq'))sfx.mew(p.pitch);if(u>7.2&&S.once('hi')){p.sq.v+=4;G.fx.emit('heart',p.headPos(a),5,{spread:.25});sfx.chirp(p.pitch)}}},
  // the everyday hello of cats
  nose:{max:1,len:3,yaw:[.95,-.95],then:['wash','rub','tickle'],/* not quite head on, so that you see both faces */marks:S=>{const q=Math.sign(S.o)*(PI-.75);return[[.52*Math.sin(q),1.1-.52*Math.cos(q),-q]]},say:(m,k)=>`${m} and ${k} say hello, nose to nose.`,
    mama(S,o,p,T,u){const q=hump(u,.1,2.2,.6);T.pitch=.2*q;T.stretch=.4*q;T.hx=.42*q;T.ear=-.25*q;T.wag=1.4;p.mood=u>.8&&u<1.7?'closed':'love';if(u>1&&S.once('h')){sfx.boop();S.G.fx.emit('heart',S.kits[0].pet.headPos(a),4,{spread:.12,size:.22})}},
    kitty(S,o,p,T,u){const q=hump(u,.1,2.2,.5);T.hx=-.5*q;T.stretch=.4*q;T.mast=1;T.wag=1.6;p.mood=u>.8&&u<1.7?'closed':'happy';if(u>1.9&&S.once('m'))sfx.mew(p.pitch)}},
  // along her chest and under her chin, tail up, and once more the other way
  rub:{max:1,len:6.4,yaw:[.5,-.5],marks:()=>[[-1.25,1.12,PI/2]],room:[[1.25,1.12],[0,1.2]],say:(m,k)=>pick([`${k} loves her mama!`,`${k} gives ${m} a big rub.`]),
    mama(S,o,p,T,u){T.sit=1;const k=S.kits[0].pet;S.to(p,k,.75,T);T.hx=.2;T.cheek=1;T.wag=.8;p.mood=u<.6?'happy':'closed';o.purr=.6;T.hz=-T.hy*.2;if(u>5.6)p.mood='love'},
    kitty(S,o,p,T,u,dt){const e=u<2.7?smooth(.1,2.7,u):u<3.3?1:1-smooth(3.3,5.9,u),back=u>3,x=lerp(-1.25,1.1,e);S.slip(p,[x,1.12+.1*Math.abs(e-.5),back?-PI/2:PI/2],dt,1.25);const c=smooth(1,.25,Math.abs(x));T.mast=1;T.wag=.6;T.hx=-.32*c;T.roll=(back?1:-1)*-.1*c;T.hz=(back?1:-1)*.28*c;T.cheek=c;p.mood=c>.3?'closed':'happy';o.purr=.45;for(const at of[1.4,4.6])if(u>at&&S.once(at)){S.G.fx.emit('heart',p.headPos(a),3,{spread:.2,size:.24});p.sq.v+=2;if(at<2)sfx.chirp(p.pitch)}}},
  // by the scruff of the neck, all limp, to a better spot
  carry:{max:1,len:99,yaw:[1.1,-1.1],moves:1,marks:S=>[[0,1.4,-PI/2*Math.sign(S.o)]],plan(S,L){const G=S.G,y=ground(G,S.x,S.z);let best=null;/* across the picture rather than away from you */const A=[1.15,.9,1.4,.65,1.65,.4];for(let i=0;i<36;i++){const an=S.yaw-S.o+Math.sign(S.o)*A[i%6]*(i>17?-1:1),r=[3,2.3,1.7][(i/6|0)%3],x=S.x+Math.sin(an)*r,z=S.z+Math.cos(an)*r;if(open(G,L,S.x+Math.sin(an)*.4,S.z+Math.cos(an)*.4,x+Math.sin(an)*1.4,z+Math.cos(an)*1.4,.62,y)){best={x,z};break}}S.goal=best;return!!best},
    say:(m,k)=>pick([`${m} is carrying ${k}. Up we go!`,`${k} rides the mama taxi!`,`Come along, ${k}! ${m} knows a nicer spot.`]),
    mama(S,o,p,T,u,dt,go){const f=S.f,k=S.kits[0].pet;f.at??=0;T.wag=.5;p.mood='happy';
      if(f.at===0){const q=smooth(0,.6,u);S.lift=0;T.pitch=.22*q;T.stretch=.3*q;T.hx=.42*q;T.jaw=.35*smooth(.5,.8,u);p.mood='closed';if(u>.95){f.at=1;f.t=u;sfx.squeak(k.pitch*.6)}}
      else if(f.at===1){const e=clamp((u-f.t)/.6);S.lift=smooth(0,1,e);T.hx=lerp(.42,.1,e);T.pitch=.22*(1-e);T.jaw=.3;if(e>=1){f.at=2;f.t=u}}
      else if(f.at===2){S.lift=1;T.jaw=.3;T.hx=.1;T.mast=.5;if(go(S.goal.x,S.goal.z,1.15,.2)||u-f.t>7){f.at=3;f.t=u}}
      else if(f.at===3){const e=clamp((u-f.t)/.6);S.lift=1-smooth(0,1,e);T.hx=lerp(.1,.42,e);T.pitch=.22*e;T.stretch=.3*e;T.jaw=.3*(1-e);p.mood='closed';if(e>=1){f.at=4;f.t=u;S.G.fx.emit('puff',a.copy(k.pos).setY(k.pos.y+.05),3,{size:.2,out:.6,up:.2,life:.5})}}
      else{const q=u-f.t,s=q<1.7?lick(q):0;p.look=k.headPos(b);T.pitch=.2;T.stretch=.4;T.hx=.2-s*.17;T.blep=s>.1?1:0;p.mood=q<1.7?'closed':'love';o.purr=.5;if(s>.7&&S.once('l'+Math.floor(q*8.4/TAU)))sfx.lick();if(q>3)S.end(true)}
      S.x=p.pos.x;S.z=p.pos.z;S.yaw=p.yaw},
    kitty(S,o,p,T,u,dt){const f=S.f,L=S.lift||0,m=S.mum.pet;if(f.at===4){const q=u-f.t;T.sit=smooth(.2,.5,q);p.y=0;T.hz=q>1.8?Math.sin(q*34)*.24*smooth(2.6,1.8,q):0;p.mood=q<1.8?'closed':'star';T.cheek=1;if(q>1.8&&S.once('sh')){sfx.mew(p.pitch);S.G.fx.emit('heart',p.headPos(a),4,{spread:.2})}return}
      S.mark(p,0,dt,14);p.y=.3*L;p.vy=0;p.air=false;T.limp=L;T.wag=.05;T.hx=.3*L+.1;T.ear=.7*L;T.roll=L*Math.sin(m.phase-.5)*.07*clamp(m.speed);p.mood=L>.2?'closed':'open';T.cheek=L}},
  // everybody piles up against her warm tummy
  pile:{max:4,len:17,soft:1,yaw:S=>[.6*S.mum.pet.side,.35*S.mum.pet.side],/* two under her chin looking out, two at her tummy */marks:S=>{const s=-S.mum.pet.side;return[[.44*s,1.3,.32*s],[1.08*s,.12,-PI/2*s],[-.44*s,1.34,-.3*s],[1.08*s,-.62,-PI/2*s]]},say:(m,k,n)=>n>1?pick(['Cuddle pile!',`Everybody snuggles up to ${m}.`]):`${k} snuggles up to ${m}.`,
    mama(S,o,p,T,u){const n=S.kits.length,i=Math.floor(u/2.6)%n,k=S.kits[i].pet,see=u<n*2.6&&u>.8;T.lie=1;T.wag=.25;T.cheek=1;o.purr=.75;if(see){S.to(p,k,.95,T);T.hx=.16;const s=u%2.6>1?lick(u%2.6-1):0;T.hx-=s*.1;T.blep=s>.1?1:0;p.mood=u%2.6<.9?'love':'closed'}else{T.hx=.2;T.hz=.16*-p.side;p.mood=S.joy>0?'love':'closed'}T.ear=.4},
    kitty(S,o,p,T,u,dt,go,i){const G=S.G,q=u-i*.45;T.lie=smooth(.1,.6,q);T.wag=.2;T.cheek=1;o.purr=.4;T.knead=hump(q,.8,6+i*.7,.4);T.hx=.12+.1*smooth(6,7,q);T.ear=.5;p.mood=S.joy>0?'love':q<1.4?'happy':'closed';if(q>7+i){T.hz=(i%2?1:-1)*.2;if(q-(o.z0||0)>3.2||q<(o.z0||0)){o.z0=q;G.fx.emit('z',p.headPos(b).add(a.set(.1,.25,0)),1,{size:.18,up:.35,out:.15,life:2,spread:.04})}}
      /* now and then one of them wriggles a bit closer */if(q%5.5<.5&&q>4){T.roll=Math.sin(q*18)*.08}if(q>.6&&S.once('m'+i))sfx.mew(p.pitch)}},
  // only the tip of mama's tail moves. Who could resist?
  tail:{max:1,len:12,yaw:S=>[-.65*S.mum.pet.side,-.3*S.mum.pet.side],marks:S=>[[1.78*S.mum.pet.side,-.5,-PI/2*S.mum.pet.side]],say:(m,k)=>pick([`${k} is hunting ${m}'s tail!`,`Shh… ${k} is sneaking up on that tail.`]),
    mama(S,o,p,T,u){const f=S.f,k=S.kits[0].pet,tip=p.tip||(p.tip=new V3()),away=smooth(.22,0,u-(f.hop??-9)),got=f.n>=3;T.lie=1;T.wag=.05;const w=got?0:Math.max(0,Math.sin(u*3.1))**3;tip.set((-.2*away+.05*w)*p.side,.12*w+.5*away,.2*away-.06*w);if(got){S.to(p,k,1.05,T);T.hx=.05;p.mood=u-f.got<1?'happy':'love';T.cheek=1}else{T.hx=-.05;p.mood=u%4<2.6?'closed':'happy';T.ear=.1}},
    done(S){S.mum.pet.tip=null},
    kitty(S,o,p,T,u,dt){const f=S.f,s=S.mum.pet.side,c=S.mum.pet.chain[6],G=S.G;f.n??=0;f.w??=0;p.look=c;if(f.n>=3){T.sit=.6;T.hx+=.1;T.paw=smooth(.4,0,(u-f.got)%1.1);T.wag=2.4;p.mood='star';if(u-f.got>1.2&&S.once('y')){sfx.giggle(p.pitch);G.fx.emit('star',p.headPos(a),6,{out:.9,size:.18})}if(u-f.got>3.6)S.end(true);return}
      if(p.air){S.slip(p,[1.5*s,-.44,-PI/2*s],dt,1.6);return}
      f.w+=dt;const back=f.w<.7;S.slip(p,[(back||f.w<.8?1.78:1.7)*s,-.5,-PI/2*s],dt,1.1);if(!back){const c=smooth(.7,1,f.w);T.pitch=.2*c;T.y=-.05*c;T.roll=Math.sin(u*24)*.09*c*(f.w%.6<.4?1:.1);T.ear=-.2;T.wag=2.4;p.mood='focus'}else p.mood=f.n?'wow':'focus';
      if(f.w>2.1){f.w=0;f.n++;p.jump(2.5);sfx.yip(p.pitch);if(f.n<3)f.hop=u+.12;else{f.got=u+.25;G.fx.emit('star',c,4,{out:.8,size:.18})}}}},
  // round the garden in a line, tails up
  parade:{max:5,line:1,len:17,yaw:[1.2,-1.2],moves:1,marks:(S,n)=>Array.from({length:n},(_,i)=>[0,-1.55-.84*i,0]),plan(S,L){const G=S.G,y=ground(G,S.x,S.z),P=[],B=Array.from({length:S.kits.length+2},(_,i)=>S.at(0,-.84*(S.kits.length+1-i)));/* across in front of you and round */S.turn=-Math.sign(S.o);let x=S.x,z=S.z,an=S.yaw;for(let j=0;j<7;j++){let hit=null;const c=angDiff(S.yaw-S.o,an);if(Math.abs(c)>.9)S.turn=-Math.sign(c);for(let i=0;i<30&&!hit;i++){const q=an+(i%2?1:-1)*((i+1)>>1)*.2+S.turn*.42,r=i<15?1.7:1.35,X=x+Math.sin(q)*r,Z=z+Math.cos(q)*r;/* never straight away from you, and not a sharp turn */if(Math.abs(angDiff(S.yaw-S.o,q))>1.8||Math.abs(angDiff(an,q))>1.05)continue;/* not right up to your nose, if there is another way */if(i<15&&(X-S.x)*Math.sin(S.yaw-S.o)+(Z-S.z)*Math.cos(S.yaw-S.o)>1.1)continue;/* and never through her own line */if(B.some((w,k)=>k<B.length-2&&Math.hypot(w.x-X,w.z-Z)<1.7))continue;if(open(G,L,x,z,X,Z,.45,y)){hit={x:X,z:Z};an=q}}if(!hit)break;P.push(hit);B.push(hit);x=hit.x;z=hit.z}S.way=P;/* the line behind her, for the first steps */S.trail=Array.from({length:36},(_,i)=>S.at(0,(i-36)*.17));return P.length>2},
    say:(m,k,n)=>n>1?pick(['Follow the leader!',`Follow ${m}, everybody!`]):`${k} follows her mama everywhere.`,
    mama(S,o,p,T,u,dt,go){const f=S.f,W=S.way;f.i??=0;T.mast=1;T.wag=.6;p.mood='happy';const tr=S.trail,l=tr.at(-1);if(!l||Math.hypot(l.x-p.pos.x,l.z-p.pos.z)>.1)tr.push({x:p.pos.x,z:p.pos.z});
      if(f.i<W.length&&!f.stop){const w=W[f.i];/* she looks round and waits for whoever is late */const late=Math.max(0,...S.kits.map((k,i)=>Math.hypot(k.pet.pos.x-p.pos.x,k.pet.pos.z-p.pos.z)-1.5-.84*i)),v=1.25*clamp(1.9-late,.3,1);if(v<.7){T.hy=.8*(S.turn||1);p.mood='love'}/* near enough is good enough: turning round for the last few steps would take her into her babies */const n=Math.hypot(w.x-p.pos.x,w.z-p.pos.z);if(go(w.x,w.z,v,.5)||n<1&&n>(f.n??9)+.01){f.i++;f.n=9}else f.n=n;if(u>13.5)f.i=W.length}else{f.stop??=u;const q=u-f.stop;T.mast=0;T.sit=smooth(.3,.8,q);T.hy=q<2?.95*(S.turn||1):0;if(q>2)p.look=S.G.camera.position;p.mood=q<1.6?'love':'happy';if(q>.7&&S.once('ask'))sfx.ask(p.pitch);if(q>3.2)S.end(true)}S.x=p.pos.x;S.z=p.pos.z;S.yaw=p.yaw},
    kitty(S,o,p,T,u,dt,go,i){const f=S.f,tr=S.trail;T.mast=1;T.wag=1.4;p.mood='happy';let want=1.5+.84*i,x=S.mum.pet.pos.x,z=S.mum.pet.pos.z,hit=null;for(let j=tr.length-1;j>=0&&!hit;j--){const d=Math.hypot(tr[j].x-x,tr[j].z-z);if(d>=want)hit={x:lerp(x,tr[j].x,want/d),z:lerp(z,tr[j].z,want/d)};want-=d;x=tr[j].x;z=tr[j].z}
      const m=S.mum.pet,q=f.stop!=null?u-f.stop:-1;if(!hit){const n=S.at(0,-1.5-.84*i);hit=n}const d=Math.hypot(hit.x-p.pos.x,hit.z-p.pos.z);if(d>.1&&!(q>1.2))S.run(p,hit.x,hit.z,dt,Math.min(2.3,.5+d*3));else{p.speed=damp(p.speed,0,12,dt);if(q>=0){T.mast=0;p.look=q<2?m.headPos(o._l||(o._l=new V3())):S.G.camera.position;T.sit=smooth(.4+.2*i,.8+.2*i,q);p.mood=q<1.2&&i?'wow':'star';if(q>.4&&i&&S.once('b'+i)){p.sq.v-=5;sfx.squeak(p.pitch*.7)}if(q>1.6&&S.once('c'+i))sfx.chirp(p.pitch)}}}},
  // mama shows how to wash. They try. It is harder than it looks
  copy:{max:3,len:9.5,yaw:[0,.25,-.25],marks:(S,n)=>[[1.32,.42,-.22],[-1.32,.42,.22],[.15,1.5,.05]].slice(0,n),say:(m,k)=>pick([`${k} is learning to wash.`,`Lick, wipe, lick! ${m} shows how it is done.`]),
    mama(S,o,p,T,u){washing(T,p,u<7?u:0,1);if(u>7){S.to(p,S.kits[0].pet,.9,T);p.mood='love';T.cheek=1}else if(lick(u)>.7&&S.once('l'+Math.floor(u*8.4/TAU)))sfx.lick();o.purr=.3},
    kitty(S,o,p,T,u,dt,go,i){const G=S.G,at=1.6+i*.5,fall=5.4+i*.45;T.sit=1;T.wag=1.2;if(u<at){p.look=S.mum.pet.headPos(b);p.mood='wow'}else if(u<fall){washing(T,p,(u-at)*1.15,.8);T.roll=Math.sin(u*3+i)*.1*smooth(at+1,fall,u)}else if(i===0){/* over she goes */T.belly=hump(u,fall,fall+2,.25);T.sit=1-T.belly;p.mood=u<fall+1.3?'dizzy':'happy';if(S.once('f')){sfx.squish(p.pitch);p.sq.v-=5}if(u>fall+1.3&&S.once('g'))sfx.giggle(p.pitch)}else{p.look=u<fall+1.6?S.kits[0].pet.headPos(b):G.camera.position;p.mood=u<fall+1.6?'wow':'happy'}if(u>8.4&&S.once('h'+i))G.fx.emit('heart',p.headPos(a),2,{spread:.2})}},
  // she hops up sideways, gets a pat on the head, flops over, and then it is tickle time
  tickle:{max:1,len:9.5,yaw:[1,-1],marks:S=>{const q=-Math.sign(S.o);return[[-.33*q,2.05,1.35*q]]},room:[[.1,1.46]],say:(m,k)=>pick([`Tickle, tickle, ${k}!`,`${m} found the ticklish spot!`]),
    mama(S,o,p,T,u){const k=S.kits[0].pet,tk=u>3.3&&u<8&&u%1.9<1.35;p.look=k.headPos(b);if(u<1.5){T.sit=1;T.hz=.2*Math.sin(u*2);p.mood='happy'}else if(u<2.5){T.sit=1;p.hand.copy(k.headPos(a));p.hand.y+=.24-.1*Math.abs(Math.sin((u-1.5)*9));T.hold=hump(u,1.5,2.5,.25);p.mood='happy'}else{p.look=k.bodyPos(b);T.pitch=.24;T.stretch=.45;T.hx=.2+(tk?Math.sin(u*21)*.07:-.25);T.hz=tk?Math.sin(u*13)*.1:0;T.wag=2;p.mood=tk?'closed':'happy';if(u>8){T.hx=0;p.mood='love'}}
      if(u>1.9&&S.once('pat')){sfx.boop();k.sq.v-=4}},
    kitty(S,o,p,T,u,dt){const G=S.G,sg=-Math.sign(S.o),tk=u>3.3&&u<8&&u%1.9<1.35;if(u<1.5){const n=Math.floor(u/.42);T.mast=1;T.wag=2.4;T.ear=-.2;p.mood='star';S.slip(p,[lerp(-.33,-.02,smooth(0,1.4,u))*sg,lerp(2.05,1.48,smooth(0,1.4,u)),1.35*sg],dt,1.4,1);if(!p.air&&n<3&&S.once('n'+n)){p.jump(1.7);if(n===0)sfx.yip(p.pitch)}return}
      S.slip(p,[-.02*sg,1.48,1.35*sg],dt,1,1);if(u<2.5){T.sit=1;p.mood='squish';T.ear=.6;return}T.belly=smooth(2.5,2.8,u)*smooth(8.9,8.5,u);T.sit=1-T.belly;T.wag=2;T.cheek=1;T.blep=tk?1:0;T.hy=Math.sin(u*2.1)*.2;T.roll=tk?Math.sin(u*24)*.07*T.belly:0;p.mood=tk?'squish':u>8?'love':'happy';if(tk){const n=Math.floor(u/1.9);if(S.once('t'+n)){sfx.giggle(p.pitch);p.sq.v+=4;G.fx.emit('heart',p.bodyPos(a),2,{spread:.25,size:.22})}}if(u>8.5&&S.once('z')){p.sq.v+=4;sfx.love(p.pitch)}}},
  // crouch, wiggle, pounce! Everybody has a go
  lesson:{max:3,slim:2,len:13,yaw:[.5,-.5,.3,-.3,.8,-.8],marks:(S,n)=>[[1.35,.15,0],[-1.35,.15,0],[2.4,.05,0]].slice(0,n),room:[[0,1.6],[1.35,1.5],[-1.35,1.5]],say:(m,k)=>pick([`Pouncing lesson! Watch ${m}.`,`Crouch… wiggle… pounce! ${k} is next.`]),
    mama(S,o,p,T,u,dt){const f=S.f;pounce(S,p,T,u-.3,[0,0,0],1.5,dt,1);if(u>2.6){/* round to face the class */S.slip(p,[0,1.5,1.9*(S.o>0?-1:1)],dt,1,1);T.sit=smooth(3.3,3.9,u);const i=clamp(Math.floor((u-3.4)/2.4),0,S.kits.length-1),k=S.kits[i].pet;S.to(p,k,.65,T);p.mood=k.air?'wow':'love';T.wag=1.4}},
    kitty(S,o,p,T,u,dt,go,i){const at=3.5+i*2.4,x=S.M[i],G=S.G;if(u<at){p.look=S.mum.pet.headPos(b);T.sit=1;p.mood=S.mum.pet.air?'wow':'open';S.slip(p,x,dt,1);return}pounce(S,p,T,u-at,x,1.35,dt,.62);const q=u-at;if(q>2.6){const last=i===S.kits.length-1;if(last){T.belly=hump(q,2.6,5,.25);p.mood=q<4?'dizzy':'happy';if(S.once('f')){sfx.squish(p.pitch);p.sq.v-=5}if(q>4&&S.once('g'))sfx.giggle(p.pitch)}else{T.sit=1;p.look=G.camera.position;p.mood='star'}if(S.once('s'+i))G.fx.emit('star',p.headPos(a),5,{out:.9,size:.18})}}},
  // two of them roll about while mama keeps an eye on it
  wrestle:{max:2,min:2,len:10.5,yaw:[.35,-.35],marks:()=>[[-.95,1.75,PI/2],[.55,1.75,-PI/2]],say:(m,k,n,l)=>pick([`${k} and ${l} are play fighting.`,`Gentle, ${k}! Gentle, ${l}!`]),
    mama(S,o,p,T,u){T.lie=.85;T.wag=.6;const A=S.kits[u<5.4?0:1].pet;S.to(p,A,.7,T);T.hx=.18;p.mood=u%4<2.6?'happy':u%4<3.2?'closed':'love';o.purr=.25},
    kitty(S,o,p,T,u,dt,go,i){const G=S.G,flip=u>5.2,q=flip?u-5.2:u,top=(i===0)!==flip,sx=i?1:-1,e=S.kits[1-i].pet;p.look=e.headPos(o._l||(o._l=new V3()));const near=u>1.5?.56:sx<0?.95:.55;S.slip(p,[near*sx,1.75,-PI/2*sx],dt,1.5,1);T.wag=2.2;
      if(q<1.4&&top&&!flip){const c=smooth(0,.3,q);T.pitch=.2*c;T.y=-.05*c;T.roll=Math.sin(u*24)*.09*c;T.ear=-.2;p.mood='focus';return}if(q>=1.4&&top&&!flip&&S.once('j')){p.jump(2.2);sfx.yip(p.pitch)}
      if(top){p.mood='star';T.sit=.6;T.paw=Math.max(0,Math.sin(q*8));T.hx+=.12;if(q>1.6&&S.once('b'+flip+Math.floor(q*8/TAU))){e.sq.v+=2.5;if(Math.random()<.5)G.fx.emit('star',e.bodyPos(a),2,{out:.7,size:.15})}}
      else{T.belly=smooth(flip?.1:1.5,flip?.5:1.9,q)*(u>10?0:1);T.sit=.8*(1-T.belly);T.blep=.6;T.cheek=1;T.roll=Math.sin(u*17)*.05*T.belly;p.mood=u%1.6<1?'squish':'happy';if(q>1.7&&S.once('g'+flip))sfx.giggle(p.pitch)}},
    done(S,ok){if(ok&&Math.random()<.7){const[x,y]=S.kits;y.go('zoom');x.go('tag',{to:y})}}}};
// how a cat washes: lick the paw, push the face down into it, and round behind the ear
function washing(T,p,t,k){const q=t%3.4,s=q<1.6?Math.max(0,Math.sin(q*8.4)):0,w=q>1.6?Math.sin((q-1.6)*3.5):0;T.sit=1;T.paw=smooth(0,.4,t);T.blep=s>.1?1:0;T.hz=.3+Math.max(0,w)*.18;T.hx=.14+s*.09*k+Math.max(0,w)*.14;T.hy=.1+.22*Math.max(0,w);T.ear=.35*Math.max(0,w);T.wag=.5;p.mood=q<1.6?'happy':'closed'}
// crouch low, wiggle in bursts, and leap f forward
function pounce(S,p,T,t,m,f,dt,k){if(t<0)return;const e=smooth(1.55,2.05,t);if(t<1.5){const c=smooth(0,.4,t);T.pitch=.2*c;T.y=-.05*c;T.roll=t>.4?Math.sin(t*23)*.085*(t%.6<.4?1:.1):0;T.ear=-.2;T.wag=2.6;p.mood='focus';T.hx=-.1;return}if(S.once('p'+p.pitch+m[0])){p.jump(k>.8?3.9:2.7);sfx.yip(p.pitch)}S.slip(p,[m[0],m[1]+f*e,m[2]],dt,99,1);p.speed=0;if(t>2.1&&S.once('q'+p.pitch+m[0]))S.G.fx.emit('puff',a.copy(p.pos).setY(p.pos.y+.08),4,{size:.26*k+.06,out:.9,up:.25,life:.5});p.mood='star'}

const LIKES={cuddle:['wash','pile','nose','rub'],zoomy:['parade','lesson','tail','tickle'],sassy:['copy','wash','carry'],sleepy:['pile','tail','wrestle'],goof:['tickle','tail','copy','lesson']};
const FREE=/^(idle|antic|wander|follow|nuzzle|tag|zoom|butterfly|tail|ball|giggle|come)$/;
const free=(G,k)=>FREE.test(k.s)&&!k.away&&!k.holding&&!k.d.item?.carried&&!k.pet.air&&!k.pet.hidden&&(k!==G.star||G.t-(k.touch??-9)>5);

class Scene{
  constructor(G,n,kits){this.G=G;this.n=n;this.K=SCENE[n];this.mum=G.brain;this.kits=kits;this.all=[this.mum,...kits];this.f={};this.did=new Set();this.t=0;this.u=0;this.play=false;this.over=false;this.joy=0;this.turn=Math.random()<.5?-1:1;this.here=new Set();this.last=new Set()}
  once(k){return!this.did.has(k)&&!!this.did.add(k)}
  // a mark as a place in the world
  at(x,z){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);return{x:this.x+x*c+z*s,z:this.z-x*s+z*c}}
  // somewhere near by where everybody has room, turned so that you can see it well
  find(){const G=this.G,L=G.solids(true),m=this.mum.pet.pos,cam=G.camera.position,n=this.kits.length,k=this.kits[0].pet.pos;const D=[[0,0]];for(const r of[.8,1.5,2.3,3.1,4])for(let i=0;i<8;i++){const q=i*TAU/8+r;D.push([Math.cos(q)*r,Math.sin(q)*r])}
    for(const[dx,dz]of D){const x=m.x+dx,z=m.z+dz;if(!clear(G,L,x,z,.62,ground(G,x,z)))continue;/* they could not get there a moment ago */const no=G.noGo;if(no&&G.t-no.t<20&&Math.hypot(no.x-x,no.z-z)<.7)continue;const y=ground(G,x,z),cy=Math.atan2(cam.x-x,cam.z-z),me=G.star;
      // never between you and somebody you are playing with
      if(!this.all.includes(me)){const s=me.pet.pos,ux=cam.x-s.x,uz=cam.z-s.z,l=Math.hypot(ux,uz)||1,q=((x-s.x)*ux+(z-s.z)*uz)/l;if(q>-.6&&Math.abs((x-s.x)*uz-(z-s.z)*ux)/l<1.5)continue}
      const Y=[...typeof this.K.yaw==='function'?this.K.yaw(this):this.K.yaw].sort((p,q)=>Math.abs(angDiff(cy+p,Math.atan2(k.x-x,k.z-z)))-Math.abs(angDiff(cy+q,Math.atan2(k.x-x,k.z-z))));
      for(const o of Y){this.x=x;this.z=z;this.yaw=cy+o;this.o=o;/* room for her head, too */const hd=this.at(0,.62);if(!L.every(c=>(c.u?.def.tall??c.tall??1)<.72||Math.hypot(c.x-hd.x,c.z-hd.z)>c.r+.6))continue;const M=this.K.marks(this,n);if(![...M.slice(0,n),...this.K.room||[]].every(([p,q])=>{const w=this.at(p,q);return clear(G,L,w.x,w.z,.3,y)}))continue;this.M=M;if(this.K.plan&&!this.K.plan(this,L))continue;return true}}
    return false}
  start(){this.kits.forEach((k,i)=>{k.awake=Math.max(k.awake,20);k.go('mama',{S:this,i})});this.mum.awake=Math.max(this.mum.awake,20);this.mum.go('mama',{S:this,i:-1});/* mothers call their kittens with a little trill */sfx.ask(this.mum.pet.pitch);return true}
  // somebody is late. The others begin without her, and if nobody is there yet the way is kept free for them
  start2(){const L=this.kits.filter(k=>this.near(k)<.35),st=this.G.star;/* not without the one you play with */if(L.length<(this.K.min||1)||this.t<7.4&&this.kits.includes(st)&&!L.includes(st)){this.push=true;return false}if(L.length<this.kits.length){const late=this.kits.filter(k=>!L.includes(k));this.M=L.map(k=>this.M[k.d.i]);this.kits=L;L.forEach((k,i)=>k.d.i=i);this.all=[this.mum,...L];for(const k of late){k.d.S=null;k.s='idle';k.calm();k.d.wait=.3}}return true}
  // walk straight to a mark, for the last bit where the others are close. quiet: keep facing the way the mark says
  slip(p,[x,z,y],dt,v=1,quiet){const w=this.at(x,z),dx=w.x-p.pos.x,dz=w.z-p.pos.z,d=Math.hypot(dx,dz),far=!quiet&&d>.12,yaw=far?Math.atan2(dx,dz):this.yaw+y,q=angDiff(p.yaw,yaw),m=dt*(p.baby?6:4.4);p.yaw+=clamp(q*(1-Math.exp(-dt*9)),-m,m);const s=far?v*Math.max(.15,Math.cos(q)):v;if(d>.001){const g=Math.min(d,s*dt);p.pos.x+=dx/d*g;p.pos.z+=dz/d*g}p.speed=damp(p.speed,d>.03&&!quiet?s*.95:0,12,dt);return d<.08&&Math.abs(angDiff(p.yaw,this.yaw+y))<.2}
  // the way to a mark, round mama and not through her
  round(p,m){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),X=p.pos.x-this.x,Z=p.pos.z-this.z,x=X*c-Z*s,z=X*s+Z*c,dx=m[0]-x,dz=m[1]-z,l=Math.hypot(dx,dz);if(l<.4)return m;const e=clamp(-(x*dx+z*dz)/(l*l),0,1);if(e<=0||e>=1||Math.hypot(x+dx*e,z+dz*e)>1)return m;const q=Math.atan2(x,z),r=Math.max(1.35,Math.hypot(m[0],m[1])),D=this.dir||(this.dir=new Map()),sh=angDiff(q,Math.atan2(m[0],m[1]));/* the shorter way, or the other one if there is a bush. Neither: straight on */if(!D.has(p)){const L=this.G.solids(),y=p.y,ok=n=>{const g=n>0?(sh+TAU)%TAU:(sh-TAU)%TAU,k=Math.ceil(Math.abs(g)/.3);for(let i=1;i<=k;i++){const w=q+g*i/k,o=this.at(Math.sin(w)*r,Math.cos(w)*r);if(!clear(this.G,L,o.x,o.z,.2,ground(this.G,this.x,this.z)))return false}return true},n=Math.sign(sh)||1;D.set(p,ok(n)?n:ok(-n)?-n:0)}const n=D.get(p);if(!n||this.t>6.8)return m;const w=q+n*Math.min(.7,Math.abs(n>0?(sh+TAU)%TAU:(sh-TAU)%TAU));return[Math.sin(w)*r,Math.cos(w)*r,m[2]]}
  run(p,x,z,dt,v){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz)||.01,q=angDiff(p.yaw,Math.atan2(dx,dz));p.yaw+=clamp(q*(1-Math.exp(-dt*9)),-dt*6,dt*6);const s=v*Math.max(.1,Math.cos(q)),g=Math.min(d,s*dt);p.pos.x+=dx/d*g;p.pos.z+=dz/d*g;p.speed=damp(p.speed,s,10,dt)}
  // stay on the mark, also while mama walks
  mark(p,i,dt,k=9){const[x,z,y]=this.M[i],w=this.at(x,z),e=1-Math.exp(-dt*k);p.pos.x+=(w.x-p.pos.x)*e;p.pos.z+=(w.z-p.pos.z)*e;p.yaw+=angDiff(p.yaw,this.yaw+y)*e;p.speed=damp(p.speed,0,12,dt)}
  // turn her head towards somebody, as far as a neck goes
  to(p,q,max,T){T.hy=clamp(angDiff(p.yaw,Math.atan2(q.pos.x-p.pos.x,q.pos.z-p.pos.z)),-max,max)}
  step(o,dt,go){const G=this.G,p=o.pet,i=o.d.i,T=p.T,K=this.K;
    // the first of them to move each frame looks after the clock
    if(this.now!==G.t){this.now=G.t;if((this.tidy=(this.tidy??0)-dt)<0){this.tidy=.3;this.audience()}this.joy=Math.max(0,this.joy-dt);if(this.play){this.u+=dt;if(this.u>K.len+(this.more||0)){this.end(true);return}}else{this.t+=dt;if(this.here.size===this.all.length||this.K.line&&this.t>1.1&&this.here.has(this.mum)||this.t>4.5&&this.all.every(q=>this.near(q)<.35)){this.play=true;this.begin()}else if(this.t>5&&this.here.has(this.mum)&&this.start2()){this.play=true;this.begin()}else if(this.t>(this.asked?8.5:11)){G.noGo={x:this.x,z:this.z,t:G.t};this.end(false);if(this.asked&&!this.again)again(this.n);return}else if(this.t>4)this.push=this.push||!this.here.has(this.mum)}}
    if(!this.play){let rd;const mk=i<0?[0,0,0]:this.M[i],w=this.at(mk[0],mk[1]),d=Math.hypot(w.x-p.pos.x,w.z-p.pos.z),near=i<0?.4:.5;
      // round the others first, and the last step straight on to the mark
      const v=this.asked?1.25:1;if(this.push&&d<2.6)this.last.add(o);if(!this.here.has(o)&&d>near&&!this.last.has(o))go(w.x,w.z,v*(i<0?1.7:lerp(1.3,2.9,smooth(.8,2.6,d))),near*.8);else if(i>=0&&!this.here.has(o)&&(rd=this.round(p,mk))!==mk)this.slip(p,rd,dt,1.7);else if(this.slip(p,mk,dt,this.push?1.5:i<0?.9:.8,i<0&&(this.lin=(this.lin||0)+dt)>.7)||this.here.has(o)||i<0&&this.lin>1.8){/* mama cannot get any closer: then it is here */if(i<0&&!this.here.has(o)){this.x=p.pos.x;this.z=p.pos.z}this.here.add(o);T.sit=K.moves||i>=0&&/pile|rub|nose/.test(this.n)?0:1;if(i<0)this.to(p,this.kits[0].pet,.9,T);else p.look=this.mum.pet.headPos(o._l||(o._l=new V3()));T.wag=1.4}
      p.mood='happy';if(i>=0)T.mast=this.here.has(o)?0:.9;return}
    if(!K.moves&&i<0&&this.n!=='lesson')this.slip(p,[0,0,0],dt,1);else if(i>=0&&/^(wash|nose|pile|copy)$/.test(this.n))this.mark(p,i,dt);
    i<0?K.mama(this,o,p,T,this.u,dt,go):K.kitty(this,o,p,T,this.u,dt,go,i)}
  // the middle of the scene, from mama
  mid(){let x=0,z=0,n=this.kits.length;const m=this.mum.pet.pos;for(const k of this.kits){x+=k.pet.pos.x/n;z+=k.pet.pos.z/n}return{x:clamp((x-m.x)*.42,-1.4,1.4),z:clamp((z-m.z)*.42,-1.4,1.4)}}
  // for the camera: from the one it follows to the middle of everybody, and how many metres wide the picture has to be. most: as wide as it may get
  frame(o,most){const e=this.G.camera.matrixWorld.elements,l=Math.hypot(e[0],e[2])||1,ux=e[0]/l,uz=e[2]/l,p=o.pet.pos,q=this.far||(this.far={x:0,z:0,w:0}),go=this.play&&this.K.moves;let lo=9,hi=-9,sl=0,sh=0,f=0;
    this.all.forEach((k,i)=>{const M=i?this.M[i-1]:[0,0,0],w=this.play||go?k.pet.pos:i?this.at(M[0],M[1]):this,y=this.play||go?k.pet.yaw+(k.pet.P.hy||0)*.5:this.yaw+M[2],x=w.x-p.x,z=w.z-p.z,s=x*ux+z*uz,Z=k.pet.z,h=s+(Math.sin(y)*ux+Math.cos(y)*uz)*.72*Z,r=.82*Z,a0=Math.min(s,h)-r,a1=Math.max(s,h)+r;lo=Math.min(lo,a0);hi=Math.max(hi,a1);if(k===o){sl=a0;sh=a1}f+=(z*ux-x*uz)/this.all.length});/* everybody further back than the one you follow: she stands nearer to you and looks bigger */const g=1/(1-clamp(-f,0,2.5)/9);sl*=g;sh*=g;lo=Math.min(lo,sl);hi=Math.max(hi,sh);
    /* the one you play with never leaves the picture */const h=most/2,c=clamp((lo+hi)/2,Math.min(sl+h,sh-h),Math.max(sl+h,sh-h));f=clamp(f,-1.3,1.3);q.x=c*ux-f*uz;q.z=c*uz+f*ux;if(go){/* look where she is going */const m=this.mum.pet,v=m.speed*.55;q.x+=Math.sin(m.yaw)*v;q.z+=Math.cos(m.yaw)*v}q.w=Math.min(most,hi-lo);return q}
  // whoever is not in the scene trots out of the picture's way, sits down beside it and watches
  audience(){const G=this.G,m=this.mum.pet.pos,q=this.mid(),x=m.x+q.x,z=m.z+q.z,cam=G.camera.position,l=Math.hypot(cam.x-x,cam.z-z)||1,ux=(cam.x-x)/l,uz=(cam.z-z)/l;let L=null;const W=this.way&&[m,...this.way.slice(this.f.i??0)],on=(X,Z,r)=>!!W&&W.some((b,i)=>{if(!i)return false;const a=W[i-1],ex=b.x-a.x,ez=b.z-a.z,e=clamp(((X-a.x)*ex+(Z-a.z)*ez)/(ex*ex+ez*ez||1),0,1);return Math.hypot(a.x+ex*e-X,a.z+ez*e-Z)<r});for(const k of G.kits){if(this.all.includes(k)||k===G.star)continue;const p=k.pet.pos,way=on(p.x,p.z,1);if(!free(G,k)&&!(way&&k.s==='audience'&&k.k))continue;const dx=p.x-x,dz=p.z-z,f=dx*ux+dz*uz,s=dx*uz-dz*ux;if(!(way||Math.hypot(dx,dz)<1.75||f>-.4&&Math.abs(s)<1.6))continue;L??=G.solids(true);let best=null,far=1e9;for(const[S,F]of SIDE){const X=x+uz*S+ux*F,Z=z-ux*S+uz*F,d=Math.hypot(X-p.x,Z-p.z);if(d<far&&!on(X,Z,1.2)&&clear(G,L,X,Z,.3,ground(G,X,Z))&&!G.kits.some(o=>o!==k&&Math.hypot((o.s==='audience'?o.d.x:o.pet.pos.x)-X,(o.s==='audience'?o.d.z:o.pet.pos.z)-Z)<.75)){far=d;best={x:X,z:Z}}}if(best)k.go('audience',{S:this,...best})}}
  near(o){const m=o.d.i<0?[0,0]:this.M[o.d.i],w=this.at(m[0],m[1]);return Math.hypot(w.x-o.pet.pos.x,w.z-o.pet.pos.z)}
  begin(){const G=this.G,k=this.kits;if((this.asked||G.t-(G.mamaSaid??-99)>9)&&place.room?.id!=='shop'){G.mamaSaid=G.t;G.say(this.K.say(this.mum.me.name,k[0].me.name,k.length,k[1]?.me.name),2800)}}
  // stroking somebody in a cuddle pile makes it a longer and happier one
  pet(o){if(!this.play||!this.K.soft)return false;if(this.joy<=0||this.G.t-(this.hearts??-9)>1.1){this.hearts=this.G.t;this.G.fx.emit('heart',o.pet.headPos(a),2,{spread:.25*o.pet.z+.1});sfx.chirp(o.pet.pitch)}this.joy=1.2;this.more=clamp(this.u+3-this.K.len,this.more||0,14);return true}
  // a tap makes her happy and they carry on. Tapping on and on means: play with me!
  tap(o){const G=this.G;if(G.t-(this.tapT??-9)>2.2)this.taps=0;this.tapT=G.t;if((this.taps=(this.taps||0)+1)>3)return false;o.pet.sq.v+=4;G.fx.emit('heart',o.pet.headPos(a),3,{spread:.25*o.pet.z+.1,size:.24});o===this.mum?sfx.chirp(o.pet.pitch):sfx.mew(o.pet.pitch);G.gain(.6,{fun:1.5});if(this.K.soft)this.pet(o);return true}
  // back to normal, whatever she was in the middle of
  drop(o){const p=o.pet;if(o===this.mum)p.tip=null;if(p.y>.01&&!p.air){p.air=true;p.vy=0}}
  leave(o){this.drop(o);if(!this.over)this.end(false,o)}
  end(ok,by){if(this.over)return;this.over=true;const G=this.G,m=this.mum;this.K.done&&!ok&&m.pet&&(m.pet.tip=null);m.rest('mama',ok?rand(7,16):rand(4,9));for(const o of this.all)if(o!==by&&o.s==='mama'&&o.d.S===this){o.calm();if(o!==m)o.d.wait=rand(.8,2.4)}
    if(!ok)return;G.gain(2,{fun:4});this.K.done?.(this,true);if(this.K.then&&Math.random()<.55)together(G,pick(this.K.then),this.kits)}}

// can mama do something with her babies now? n and kits are only for somebody who knows what she wants
export function together(G,n,kits,far=6.5){const m=G.brain,R=place.room;if(m.away||m.pet.air||m.pet.hidden||m.holding||m.busy()||G.deco.sel||R?.id==='shop'||G.kits.some(k=>!k.away&&/ride|hop/.test(k.s)))return false;
  const p=m.pet.pos,L=(kits||G.kits).filter(k=>far>7?able(k):free(G,k)).sort((x,y)=>(far>7&&(y===G.star)-(x===G.star))||x.pet.pos.distanceTo(p)-y.pet.pos.distanceTo(p)).filter(k=>k.pet.pos.distanceTo(p)<far);if(!L.length)return false;
  const old=m.lately||(m.lately=[]),like=LIKES[m.me.pers]||[],W=(n?[n]:Object.keys(SCENE).filter(q=>!old.includes(q)&&(SCENE[q].min||1)<=L.length)).map(q=>({q,w:Math.random()**(1/((like.includes(q)?2:1)*(q==='nose'?.6:1)))})).sort((x,y)=>y.w-x.w);
  for(const{q}of W.slice(0,4)){const K=SCENE[q],c=Math.min(G.camera.aspect<.8&&K.slim||K.max,L.length);if(c<(K.min||1))continue;/* one at a time: not always the same one */let k=L.slice(0,c);if(K.max===1&&!kits)k=[pick(L.slice(0,3))];/* where it is narrow, fewer can join in */let s=new Scene(G,q,k);while(!s.find()){if(k.length<=(K.min||1)){s=null;break}k=k.slice(0,-1);s=new Scene(G,q,k)}if(!s)continue;old.push(q);if(old.length>4)old.shift();s.asked=far>7;s.again=again.on;return s.start()}
  return false}

// You ask for it: the pictures in the tray. Whoever is asleep wakes up, whoever sits on something climbs down, and then it starts
export const ASK={wash:'Wash',pile:'Snuggle',parade:'Parade',tickle:'Tickle',carry:'Carry',lesson:'Pounce'};
const able=k=>!k.away&&!k.holding&&!k.pet.hidden&&!k.pet.air&&!k.busy()&&!/^(house|ride|hop|born)$/.test(k.s);
let want=null;
// they did not manage to get together: once more, somewhere else
function again(n){if(!want)want={n,t:7,w:.1,again:true}}
export function please(G,n){const S=G.brain.s==='mama'&&G.brain.d.S;if(S&&!S.over&&S.n===n){want=null;for(const o of S.all)if(!S.pet(o)&&G.t-(S.hearts??-9)>.5)G.fx.emit('heart',o.pet.headPos(a),1,{spread:.25*o.pet.z+.1});S.hearts=G.t;return}want={n,t:9,w:0};sfx.ask(G.brain.pet.pitch);pleased(G,0)}
export function pleased(G,dt){const q=want;G.wanted=!!q;if(!q)return;if(G.brain.away||place.room?.id==='shop'){want=null;return}q.t-=dt;if((q.w-=dt)>0)return;q.w=.2;const m=G.brain,S=m.s==='mama'&&m.d.S;/* tapping through all the pictures: each one is there for a moment at least */if(S&&!S.over&&S.t+S.u<1.2)return;
  const L=G.kits.filter(k=>!k.away);for(const o of[m,...L]){o.awake=Math.max(o.awake,45);if(/^(sleep|toBed)$/.test(o.s))o.go('idle');/* off mama's head, off the sofa */else if(o.s==='ride'||(o===m||L.length<3||o===G.star))o.hurry()}
  /* the one you play with is on her way: wait for her */if(q.t>4.5&&G.star!==m&&!G.star.away&&!able(G.star))return;
  again.on=!!q.again;if(together(G,q.n,L,16)||q.t<5&&['pile','wash','copy','nose','rub'].some(n=>together(G,n,L,16))){want=null;return}if(q.t<0){want=null;sfx.aww();G.say('Not enough room here!',2000,['no'])}}
