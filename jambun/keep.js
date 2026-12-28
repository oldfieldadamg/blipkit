// Playing without internet. sw.js keeps a complete copy of the game on the device; this side says on the start screen how
// far that is, and opens the game again when a new version has come in, but never while somebody is playing.
export function keeper({playing,show}){const sw=navigator.serviceWorker;let ok=false,left=false,at=0;
  const check=()=>{at=Date.now();sw.controller?.postMessage('check')};
  sw.addEventListener('controllerchange',check);
  sw.addEventListener('message',e=>{const k=e.data?.kept,n=e.data?.n;if(k==='yes'){ok=true;show('Works without internet',true)}else if(k==='part')show(`${e.data.update?'Getting the newest version':'Saving the game for trips without internet'}: ${Math.floor(n*100)}%`);
    else if(k==='no'){ok=false;show('Not saved for playing offline yet. Open it again with internet.')}else if(k==='next'){show('Works without internet',ok=true);if(!playing()&&!left){left=true;location.reload()}}});sw.startMessages?.();
  sw.register('sw.js',{updateViaCache:'none'}).then(check).catch(()=>{});
  // back after a while: go on where a broken connection stopped, and hear about new versions on a tablet that is never switched off
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-at>(ok?18e5:15e3))check()});addEventListener('online',()=>{if(!ok&&Date.now()-at>3000)check()})}
