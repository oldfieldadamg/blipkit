// The page itself must never grow under two fingers or a double tap. An iPhone allows that whatever the page asks for, and small children
// cannot get it small again. Zooming inside a game's own picture is the game's business and still works.
const no=e=>{if(e.cancelable)e.preventDefault()},o={passive:false};
for(const t of['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(t,no,o);
document.addEventListener('touchmove',e=>{if(e.touches.length>1)no(e)},o);
document.addEventListener('wheel',e=>{if(e.ctrlKey)no(e)},o);
// small hands hit everything. The way out of a pet takes a second tap: after the first the button glows for a few seconds. Drumming on it does not count, only a tap after a short pause. (A copy of this is in jambun/main.js)
export function twice(b,go,first){let at=-1e5,t=0;b.addEventListener('click',e=>{/* when the finger tapped, not when a busy device got round to it */const d=e.timeStamp-at;if(d>=700&&d<2500){go();return}at=e.timeStamp;b.classList.add('sure');clearTimeout(t);t=setTimeout(()=>b.classList.remove('sure'),2500);if(d>=700)first?.()})}
// a name is changed with a long press, or a keyboard. A tap only says hello
export function held(T,open,tap){let hold=0,at=-1e5;const off=()=>{clearTimeout(hold);T.classList.remove('hold')};T.addEventListener('pointerdown',()=>{at=performance.now();off();void T.offsetWidth;T.classList.add('hold');hold=setTimeout(()=>{off();open()},1300)});
  for(const t of['pointerup','pointercancel','pointerleave'])T.addEventListener(t,off);T.addEventListener('contextmenu',e=>e.preventDefault());T.addEventListener('click',()=>performance.now()-at>4000?open():tap())}
// the buttons grown-ups need now and then sit behind one: they come out when it is tapped and go away by themselves
export function more(dots,box){let t=0;const show=on=>{clearTimeout(t);box.classList.toggle('open',on);dots.setAttribute('aria-expanded',on);if(on)t=setTimeout(show,7000,false)};dots.addEventListener('click',()=>show(!box.classList.contains('open')));box.addEventListener('click',()=>{clearTimeout(t);t=setTimeout(show,700,false)});document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!dots.contains(e.target))show(false)},true)}
