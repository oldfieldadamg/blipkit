// Keeps the game smooth. When pictures come too slowly, they are drawn with fewer dots (sharp.js makes them crisp again), one small step at a
// time. If that does not help, the dots were not the problem (or the phone is saving its battery): then all is put back as it was.
export const DOTS=[1,.87,.77,.67,.59];
const SLOW=.0195,FAST=.0174,LOOK=45,SKIP=10;
export class Pace{
  // set(i): use DOTS[i]
  constructor(set){this.set=set;this.i=this.min=0;this.rest()}
  // from where it may start, and no finer than that
  from(i){this.min=i;this.i=i;this.quiet=0;this.pause=0;this.from0=null;this.cap=i;this.capT=0;this.rest();this.set(i)}
  // something big has just happened (a new place, back from another app): look again from the start
  rest(){this.n=-SKIP*2;this.sum=0;this.good=0}
  go(i){this.i=i;this.n=-SKIP;this.sum=0;this.good=0;this.set(i)}
  // nothing more to be had here
  get done(){return this.quiet>0||this.i===DOTS.length-1&&!this.from0}
  tick(dt){if(!(dt>0)||dt>.25){this.rest();return}if(this.quiet>0)this.quiet-=dt;if(this.capT>0&&(this.capT-=dt)<=0)this.cap=this.min;
    if(++this.n<=0)return;this.sum+=dt;if(this.n<LOOK)return;const m=this.sum/this.n;this.n=0;this.sum=0;
    if(m>SLOW){this.good=0;if(this.up){/* the finer picture was too much: not again for a while */this.up=0;this.cap=this.i+1;this.capT=240}
      // the screen shows pictures in fixed beats, so one step alone may seem to do nothing: go on to the last one before giving up
      if(this.quiet>0)return;if(!this.from0)this.from0=[this.i,m];if(this.i<DOTS.length-1){this.go(this.i+1);return}
      const[i,m0]=this.from0;this.from0=null;if(m>m0*.94){this.quiet=this.pause=Math.min(3600,(this.pause||45)*2);if(i!==this.i)this.go(i)}return}
    this.from0=null;
    if(m<FAST){this.good+=m*LOOK;if(this.good>(this.up?6:20)){this.up=0;if(this.i>Math.max(this.min,this.cap)){this.go(this.i-1);this.up=1}}}else this.good=0}}
