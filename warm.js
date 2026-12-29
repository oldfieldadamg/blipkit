// Everything that can turn up in the game is made ready before "Play" lights up. The chip needs a moment for each new look, and would otherwise stand still in the middle of playing.
import * as THREE from 'three';
// things: what is not in the picture yet (treats, toys, hats). most: whatever happens, the game starts after this long
export async function warm(r,scene,cam,things,draw,most=6000){let late=false;const box=new THREE.Group(),wide=[],tick=()=>new Promise(f=>setTimeout(f,0));
  const go=async()=>{for(const f of things){box.add(f());await tick()}await r.compileAsync(scene,cam);await r.compileAsync(box,cam,scene);if(late)return;
    // one picture with everything in it, also what is behind the camera: that sends all the shapes and paints to the chip
    scene.traverse(o=>{if(o.frustumCulled&&(o.isMesh||o.isPoints||o.isSprite)){o.frustumCulled=false;wide.push(o)}});box.traverse(o=>{o.frustumCulled=false});box.position.y=-40;scene.add(box);try{draw()}finally{scene.remove(box);for(const o of wide)o.frustumCulled=true;box.traverse(o=>o.geometry?.dispose())}draw();await tick()};
  try{await Promise.race([go(),new Promise(f=>setTimeout(f,most))])}catch(e){console.warn('warm',e)}late=true}
