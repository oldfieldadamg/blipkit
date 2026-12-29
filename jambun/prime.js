// The first time the graphics chip sees something, it has to learn how to draw it, and the whole game stands still while it does. So whenever a new
// place opens, everything in it is shown to the chip once behind the curtain, a few things at a time, also what is behind the camera or not there yet.
// Nothing is painted meanwhile: the chip learns all the looks at the same time in the background, and only then comes the first real picture.
// Things marked userData.always (the ground, the pond with its mirror) stay in every picture, because others show up in them.
import {slim} from './slim.js';
export function primer({renderer,scene,draw,real}){
  const mirrors={},known=new Set(),wait=ms=>new Promise(r=>setTimeout(r,ms)),beat=()=>Promise.race([new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))),wait(150)]);
  const drawn=o=>o.isMesh||o.isSprite||o.isPoints||o.isLine,look=o=>[o.material].flat().map(m=>m.customProgramCacheKey()+[m.type,m.transparent,m.side,!!m.map,m.alphaTest>0,m.vertexColors,m.metalness>0,m.roughness>0,m.blending,m.fog]).join()+Object.keys(o.geometry.attributes).sort()+o.receiveShadow+o.castShadow+(o.isInstancedMesh?o.uuid:o.count>1);
  const B=renderer.backend,paint=B.draw,learn=B.createRenderPipeline;
  // the chip works on its own: ask it now and then whether it is done, without making anybody wait
  const idle=async()=>{const end=performance.now()+3000;if(real)return Promise.race([B.device.queue.onSubmittedWorkDone().catch(()=>{}),wait(3000)]);const g=B.gl,f=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();while(performance.now()<end&&!document.hidden){await beat();const r=g.clientWaitSync(f,0,0);if(r!==g.TIMEOUT_EXPIRED)break}g.deleteSync(f)};
  const P={on:false,async run({most=6000,tell,mirror='',brisk=false}={}){/* brisk: nobody is waiting for a smooth picture yet, so take bigger bites */const[few,many]=brisk?[60,150]:[16,45];if(P.on||document.hidden)return 0;/* every pond has a mirror of its own, and all has to be learned for each of them */const seen=mirrors[mirror]||(mirrors[mirror]=new WeakSet());const todo=[],was=[],shut=[],t0=performance.now();
    scene.traverse(o=>{if(!drawn(o)||!o.geometry||!o.layers.mask)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible)v=false;const k=look(o),neu=!known.has(k);if(!seen.has(o)&&(v||neu)&&o.geometry.attributes.position?.count!==0){todo.push([o,neu]);if(!v)for(let p=o;p;p=p.parent)if(!p.visible)shut.push(p)}known.add(k)});
    if(!todo.length)return 0;P.on=true;for(const[o]of todo)if(o.castShadow&&o.isMesh)try{slim(o.geometry)}catch(e){console.warn('slim',e)}todo.sort((a,b)=>b[1]-a[1]);
    const asked=[],soon=[];try{B.draw=()=>{};B.createRenderPipeline=(o,q)=>{asked.push([o,o.pipeline]);learn.call(B,o,q||soon)};for(const p of new Set(shut)){p.visible=true;was.push(()=>p.visible=false)}
      scene.traverse(o=>{if(!drawn(o))return;const m=o.layers.mask,f=o.frustumCulled;was.push(()=>{o.layers.mask=m;o.frustumCulled=f});o._m=m;if(!o.userData.always)o.layers.mask=0;o.frustumCulled=false});
      for(let i=0,k=3;i<todo.length&&performance.now()-t0<most&&!document.hidden;){await beat();const L=todo.slice(i,i+k),t=performance.now();for(const[o]of L)o.layers.mask=o._m;draw();for(const[o]of L){seen.add(o);if(!o.userData.always)o.layers.mask=0}i+=k;const d=performance.now()-t;k=d<few?k*2:d>many?Math.max(1,k>>1):k;tell?.(.8*Math.min(1,i/todo.length))}
      await beat();draw();let n=0;for(const p of soon)p.then(()=>tell?.(.8+.2*++n/soon.length));await Promise.race([Promise.all(soon),wait(Math.max(300,most-(performance.now()-t0)))]);
    }catch(e){console.warn('prime',e)}finally{B.draw=paint;B.createRenderPipeline=learn;
      // one that is still not ready is finished on the spot, so that nothing is ever drawn half learned
      for(const[o,p]of asked)try{const d=B.get(p);if(real?!d.pipeline:d.fragmentShader){const now=o.pipeline;o.pipeline=p;real?learn.call(B,o,null):B._completeCompile(o,p);o.pipeline=now}}catch(e){console.warn('prime',e)}
      for(const f of was.reverse())f();P.on=false}
    // the whole picture once, and then wait until the chip is really done with it
    try{await beat();draw();await idle()}catch(e){console.warn('prime',e)}return todo.length}};
  return P}
