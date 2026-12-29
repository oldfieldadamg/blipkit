// What the cats look like in small: the colours of their coats, and a drawn face for the buttons. (The start page borrows this too)
// fur colours; babies are born in one of these, mum can swap in the Style tab
export const COAT={
  berry:{name:'Strawberry',a:'#f0435d',b:'#d3264a',milk:'#ffd9d6',cream:'#fff3e6',seed:[1,.74,.24]},
  pink:{name:'Pink berry',a:'#ff8db0',b:'#f0668f',milk:'#ffe0e8',cream:'#fff6f2',seed:[1,.86,.45]},
  pine:{name:'Pineberry',a:'#ffece6',b:'#ffd3d0',milk:'#fff3ee',cream:'#fffaf4',seed:[.86,.12,.22]},
  gold:{name:'Golden berry',a:'#ffb347',b:'#f58a34',milk:'#ffe6c4',cream:'#fff6e2',seed:[1,.95,.62]},
  choc:{name:'Choc dipped',a:'#8a4a3a',b:'#643027',milk:'#ffd5cf',cream:'#fff0e2',seed:[1,.62,.7]},
  plum:{name:'Midnight',a:'#6d4bb0',b:'#4b3190',milk:'#e6dcff',cream:'#f8f2ff',seed:[1,.86,.4]}};
export const FACE=c=>{const o=COAT[c]||COAT.berry;return`<svg viewBox="0 0 48 48"><g fill="none" stroke="${c==='pine'?'#e58a99':o.b}" stroke-width="3" stroke-linejoin="round"><path d="M7 25C4 14 6 6 9 5c3 0 8 4 11 8h8c3-4 8-8 11-8 3 1 5 9 2 20Z"/><ellipse cx="24" cy="28" rx="19" ry="15"/></g><path fill="${o.a}" d="M7 25C4 14 6 6 9 5c3 0 8 4 11 8h8c3-4 8-8 11-8 3 1 5 9 2 20Z"/><ellipse cx="24" cy="28" rx="19" ry="15" fill="${o.cream}"/><path fill="${o.a}" d="M5 27C5 15 14 12 24 12s19 3 19 15c-3-6-9-7-14-6-2 0-4 4-5 5-1-1-3-5-5-5-5-1-11 0-14 6Z"/><path fill="#5cba5a" d="m24 15-7-2 4-3-2-5 5 3 5-3-2 5 4 3Z"/><g fill="#4a1d33"><ellipse cx="15.5" cy="29" rx="2.8" ry="3.7"/><ellipse cx="32.5" cy="29" rx="2.8" ry="3.7"/></g><circle cx="16.5" cy="27.5" r="1.1" fill="#fff"/><circle cx="33.5" cy="27.5" r="1.1" fill="#fff"/><path fill="#ff4f74" d="M22 32h4l-2 2.400z"/><path d="M20 36q2 2 4-.500 2 2.500 4 .500" fill="none" stroke="#4a1d33" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="10.5" cy="34" rx="2.8" ry="1.7" fill="#ff9db0" opacity=".8"/><ellipse cx="37.5" cy="34" rx="2.8" ry="1.7" fill="#ff9db0" opacity=".8"/></svg>`};
