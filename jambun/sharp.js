// Fewer dots, but still a crisp picture: the garden is drawn smaller, and then made larger along its edges and sharpened again.
// The method is AMD's FidelityFX Super Resolution 1 (EASU + RCAS), after the version in three.js (examples/jsm/tsl/display/FSR1Node.js).
// Copyright (c) 2021 Advanced Micro Devices, Inc. and Copyright (c) 2010-2026 three.js authors. Both under the MIT License:
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
// "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
// following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
// Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
// CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE
// OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import * as THREE from 'three';
import {Fn,float,vec2,vec3,vec4,ivec2,uv,floor,fract,abs,max,min,clamp,sqrt,select,textureLoad,renderOutput,uniform} from 'three/tsl';
const sat=x=>clamp(x,0,1),TINY=float(1/65536);

// larger: twelve dots around each new one, weighted along the edge that runs there
const larger=(tex,size)=>Fn(()=>{
  const pp=uv().mul(size).sub(.5).toConst(),fp=floor(pp).toConst(),f=fract(pp).toConst(),at=ivec2(fp).toConst(),end=ivec2(size).sub(1).toConst();
  const tap=(x,y)=>textureLoad(tex,clamp(at.add(ivec2(x,y)),ivec2(0),end)).toConst();
  const sB=tap(0,-1),sC=tap(1,-1),sE=tap(-1,0),sF=tap(0,0),sG=tap(1,0),sH=tap(2,0),sI=tap(-1,1),sJ=tap(0,1),sK=tap(1,1),sL=tap(2,1),sN=tap(0,2),sO=tap(1,2);
  const lum=s=>s.r.mul(.5).add(s.g).add(s.b.mul(.5)).toConst(),bL=lum(sB),cL=lum(sC),eL=lum(sE),fL=lum(sF),gL=lum(sG),hL=lum(sH),iL=lum(sI),jL=lum(sJ),kL=lum(sK),lL=lum(sL),nL=lum(sN),oL=lum(sO);
  const dir=vec2(0).toVar(),len=float(0).toVar();
  const edge=(w,a,b,c,d,e)=>{const dx=d.sub(b).toConst(),lx=sat(abs(dx).div(max(max(abs(d.sub(c)),abs(c.sub(b))),TINY))).toConst(),dy=e.sub(a).toConst(),ly=sat(abs(dy).div(max(max(abs(e.sub(c)),abs(c.sub(a))),TINY))).toConst();
    dir.addAssign(vec2(dx,dy).mul(w));len.addAssign(lx.mul(lx).add(ly.mul(ly)).mul(w))};
  const gx=float(1).sub(f.x).toConst(),gy=float(1).sub(f.y).toConst();
  edge(gx.mul(gy).toConst(),bL,eL,fL,gL,jL);edge(f.x.mul(gy).toConst(),cL,fL,gL,hL,kL);edge(gx.mul(f.y).toConst(),fL,iL,jL,kL,nL);edge(f.x.mul(f.y).toConst(),gL,jL,kL,lL,oL);
  const sq=dir.x.mul(dir.x).add(dir.y.mul(dir.y)).toConst(),none=sq.lessThan(1/32768).toConst();
  dir.assign(select(none,vec2(1,0),dir.div(sqrt(max(sq,float(1/32768))))));len.assign(len.mul(.5));len.mulAssign(len);
  const long=float(1).div(max(abs(dir.x),abs(dir.y))).toConst(),l2=vec2(float(1).add(long.sub(1).mul(len)),float(1).sub(len.mul(.5))).toConst(),lob=float(.5).add(len.mul(.25-.04-.5)).toConst(),clp=float(1).div(lob).toConst();
  const sum=vec3(0).toVar(),all=float(0).toVar();
  const add=(x,y,s)=>{const o=vec2(x,y).sub(f).toConst(),v=vec2(o.x.mul(dir.x).add(o.y.mul(dir.y)),o.y.mul(dir.x).sub(o.x.mul(dir.y))).mul(l2).toConst(),d2=min(v.x.mul(v.x).add(v.y.mul(v.y)),clp).toConst(),b=d2.mul(.4).sub(1).toConst(),a=d2.mul(lob).sub(1).toConst(),w=b.mul(b).mul(25/16).sub(25/16-1).mul(a.mul(a)).toConst();sum.addAssign(s.rgb.mul(w));all.addAssign(w)};
  add(0,-1,sB);add(1,-1,sC);add(-1,0,sE);add(0,0,sF);add(1,0,sG);add(2,0,sH);add(-1,1,sI);add(0,1,sJ);add(1,1,sK);add(2,1,sL);add(0,2,sN);add(1,2,sO);
  return vec4(clamp(sum.div(all),min(min(sF,sG),min(sJ,sK)).rgb,max(max(sF,sG),max(sJ,sK)).rgb),1)})();

// crisper: as much sharpening as every spot can take without turning harsh
const crisper=(tex,size,k)=>Fn(()=>{
  const p=ivec2(floor(uv().mul(size))).toConst(),end=ivec2(size).sub(1).toConst(),tap=(x,y)=>textureLoad(tex,clamp(p.add(ivec2(x,y)),ivec2(0),end)).rgb.toConst(),e=tap(0,0),b=tap(0,-1),d=tap(-1,0),f=tap(1,0),h=tap(0,1);
  const lo=min(min(b,d),min(f,h)).toConst(),hi=max(max(b,d),max(f,h)).toConst(),a=min(lo,e).div(max(hi.mul(4),TINY)).toConst(),c=vec3(1).sub(max(hi,e)).div(min(lo.mul(4).sub(4),TINY.negate())).toConst(),l=max(a.negate(),c).toConst();
  const lobe=max(float(-.1875),min(max(l.r,max(l.g,l.b)),0)).mul(k).toConst();return vec4(b.add(d).add(f).add(h).mul(lobe).add(e).div(lobe.mul(4).add(1)),1)})();

// scene: what paints the garden (a pass whose size can be set), look(): the finished colours
export function sharpener(renderer,scenePass){
  const T=()=>{const t=new THREE.RenderTarget(1,1,{depthBuffer:false});t.texture.generateMipmaps=false;return t},small=T(),big=T(),sS=uniform(new THREE.Vector2(1,1)),sB=uniform(new THREE.Vector2(1,1)),k=uniform(.5),v=new THREE.Vector2();
  const q=node=>{const m=new THREE.NodeMaterial();if(node)m.fragmentNode=node;return new THREE.QuadMesh(m)},first=q(),second=q(larger(small.texture,sS)),third=q(crisper(big.texture,sB,k));let scale=1,plain=null;
  return{get scale(){return scale},set scale(s){scale=s;scenePass.setResolution(s)},k,
    // the colours of the picture, when they change
    get look(){return plain},set look(n){plain=n;first.material.fragmentNode=renderOutput(n,renderer.toneMapping,renderer.outputColorSpace);first.material.needsUpdate=true},
    render(){renderer.getDrawingBufferSize(v);const w=Math.max(8,Math.round(v.x*scale)),h=Math.max(8,Math.round(v.y*scale)),tm=renderer.toneMapping,cs=renderer.outputColorSpace,was=renderer.getRenderTarget();small.setSize(w,h);big.setSize(v.x,v.y);sS.value.set(w,h);sB.value.copy(v);
      renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
      try{for(const[t,m]of[[small,first],[big,second],[was,third]]){renderer.setRenderTarget(t);m.render(renderer)}}finally{renderer.setRenderTarget(was);renderer.toneMapping=tm;renderer.outputColorSpace=cs}}}}
