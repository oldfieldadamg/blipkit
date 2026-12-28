// The garden used to be smaller. Everything in it stands WIDE times further out than its old numbers say, so there is more lawn in between
export const WIDE=1.26;
// a piece of furniture from before the garden grew moves out with everything else. Each one carries a mark, so it happens once, on whatever device
export const roomy=o=>{if(!o||!Array.isArray(o.garden)||o.garden.every(d=>!d||d.w))return o;return{...o,garden:o.garden.map(d=>!d||d.w||!Number.isFinite(d.x)||!Number.isFinite(d.z)?d:{...d,x:+(d.x*WIDE).toFixed(3),z:+(d.z*WIDE).toFixed(3),w:1})}};
