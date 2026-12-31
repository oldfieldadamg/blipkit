// Most players cannot read yet, so a message is a row of pictures: a cat's face, a thing from the game (icons/), or one of these signs.
const s=(c,p)=>`<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`,H='M24 42C-10 20 8-6 24 9 40-6 58 20 24 42Z';
export const HEART=n=>`<svg viewBox="0 0 48 44" aria-hidden="true"><path fill="#ff5f7e" d="${H}"/>${n?`<text x="24" y="29" text-anchor="middle" font-size="21" font-weight="700" fill="#fff">${n}</text>`:''}</svg>`;
export const SIGN={
  hand:'<svg viewBox="0 0 48 56" fill="#fff" stroke="#6d1534" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="M17 4c3 0 5 2 5 5v15l2-.5c3-1 5 .5 5.600 2.500 3-1 5.200.5 5.800 3 3-.6 5.600 1.400 5.600 5V40c0 8-5 13-13 13-6 0-10-2-13-7L6 34c-1.600-2.600-.6-5 1.400-6s4 0 5 1.600V9c0-3 1.600-5 4.600-5Z"/></svg>',
  no:s('#e8425f','<circle cx="24" cy="24" r="18"/><path d="M11.500 36.500l25-25"/>'),
  move:s('#6d1534','<path d="M24 6v36M6 24h36M18 11l6-6 6 6M18 37l6 6 6-6M11 18l-6 6 6 6M37 18l6 6-6 6"/>'),
  box:s('#b9773f','<path d="M8 18h32v22H8zM5 9h38v9H5zM19 26h10"/>'),
  moon:'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#7d6be0" d="M41 29A18 18 0 0 1 19 7a18 18 0 1 0 22 22Z"/><path fill="#ffd166" d="m35 6 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/></svg>',
  sun:'<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#ffb347" stroke-width="5" stroke-linecap="round"><path d="M24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.500 3.500M35.500 35.500 39 39M39 9l-3.500 3.500M12.500 35.500 9 39"/></g><circle cx="24" cy="24" r="11" fill="#ffd166"/></svg>',
  shake:s('#6d1534','<rect x="16" y="8" width="16" height="32" rx="4"/><path d="M9 15q-4 9 0 18M39 15q4 9 0 18"/>')};
