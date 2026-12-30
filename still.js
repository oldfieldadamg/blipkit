// The page itself must never grow under two fingers or a double tap. An iPhone allows that whatever the page asks for, and small children
// cannot get it small again. Zooming inside a game's own picture is the game's business and still works.
const no=e=>{if(e.cancelable)e.preventDefault()},o={passive:false};
for(const t of['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(t,no,o);
document.addEventListener('touchmove',e=>{if(e.touches.length>1)no(e)},o);
document.addEventListener('wheel',e=>{if(e.ctrlKey)no(e)},o);
// small hands hit everything. The way out of a pet takes a second tap: after the first the button glows for a few seconds. Drumming on it does not count, only a tap after a short pause. (A copy of this is in jambun/main.js)
export function twice(b,go,first){let at=-1e5,t=0;b.addEventListener('click',e=>{/* when the finger tapped, not when a busy device got round to it */const d=e.timeStamp-at;if(d>=700&&d<2500){go();return}at=e.timeStamp;b.classList.add('sure');clearTimeout(t);t=setTimeout(()=>b.classList.remove('sure'),2500);if(d>=700)first?.()})}
// one tap opens it, and so does a finger that stays down (some devices then send no tap). (A copy of this is in jambun/main.js)
export function press(b,go){b.addEventListener('click',go);b.addEventListener('contextmenu',e=>{e.preventDefault();go()})}
// the name at the top: a tap on the pencil opens the card where it is changed. A tap on the name says it aloud and makes the pencil glow, and the second one opens the card, too. Small fingers land there all the time. (A copy of this is in jambun/main.js)
export function called(b,ok,say,go){let at=-1e5,t=0;const tap=e=>{if(!ok())return;const n=performance.now(),d=n-at,r=b.getBoundingClientRect(),pencil=e?.clientX>r.right-30&&e.clientY>r.bottom-28;if(pencil||d>=350&&d<4000){at=-1e5;b.classList.remove('sure');go();return}if(d<350)return;at=n;b.classList.add('sure');clearTimeout(t);t=setTimeout(()=>b.classList.remove('sure'),4000);say()};b.addEventListener('click',tap);b.addEventListener('contextmenu',e=>{e.preventDefault();at=performance.now()-1000;tap()})}
// whoever opened the name card by accident gets rid of it by tapping the picture, too. since(): when it was opened, or 0 at the very start. The first moment does not count, nor the name itself. (A copy of this is in jambun/main.js)
export function beside(card,tag,since){card.addEventListener('click',e=>{const r=tag.getBoundingClientRect(),t=since();if(e.target===card&&t&&performance.now()-t>700&&!(e.clientX<r.right+12&&e.clientY<r.bottom+12))card.requestSubmit()})}
// the buttons grown-ups need now and then sit behind one: they come out when it is tapped and go away by themselves
export function more(dots,box){let t=0;const show=on=>{clearTimeout(t);box.classList.toggle('open',on);dots.setAttribute('aria-expanded',on);if(on)t=setTimeout(show,7000,false)};dots.addEventListener('click',()=>show(!box.classList.contains('open')));box.addEventListener('click',()=>{clearTimeout(t);t=setTimeout(show,700,false)});document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!dots.contains(e.target))show(false)},true)}
