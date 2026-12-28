// The light of the whole game in one place: where the sun stands, how deep the shade is, and how the picture is coloured.
import * as THREE from 'three';
import {Fn,uniform,uniformArray,vec2,vec3,vec4,float,mix,smoothstep,max,dot,pow,clamp,length,Loop,texture,reference,renderGroup,screenCoordinate,fract,sin,cos,positionWorld,output} from 'three/tsl';
const C=c=>new THREE.Color(c);
// sun: from where, colour, strength out/in. hemi: sky and ground colour, strength out/in. env: reflected sky out/in
export const LOOKS={
  now:{sun:[-7,12,6],sunC:'#ffe2b0',sunI:[3.1,2],sky:'#d8eeff',gnd:'#f3d2c4',hemI:[1.5,1.02],env:[.8,.5],fog:'#f3dcdc',exp:1.02,ray:.8,shaft:1.1,con:1,sat:1.07,shade:'#ffffff',lite:'#ffffff',glow:1,rim:0,rimC:'#ffffff',ao:0,soft:1,root:0,dome:[[1,.83,.85],[.62,.82,.96],[.3,.58,.9]]},
  // a warm afternoon with cool lilac shade, like a picture book
  story:{sun:[-8.5,10.5,5],sunC:'#ffeac8',sunI:[4.2,2.8],sky:'#c4d6ff',gnd:'#f3b9bd',hemI:[1.12,.86],env:[.5,.4],fog:'#f4d3dc',exp:1.04,ray:1.15,shaft:.8,con:1.13,sat:1.13,shade:'#e2d8f8',lite:'#fffaf0',glow:.92,rim:.6,rimC:'#ffe0b0',ao:.85,soft:3.4,root:.6},
  // a big soft lamp and strawberry milk in the shade, like a toy photographed in a studio
  milk:{sun:[-6,11,7.5],sunC:'#fff3e6',sunI:[3.5,2.45],sky:'#ffe4ee',gnd:'#ffb0c6',hemI:[1.2,.95],env:[.52,.43],fog:'#f8ccd8',exp:1.03,ray:1.2,shaft:.5,con:1.12,sat:1.12,shade:'#fbd6e2',lite:'#ffffff',glow:.7,rim:.5,rimC:'#ffeef2',ao:1,soft:5.5,root:.42,dome:[[1,.80,.835],[.95,.80,.90],[.46,.66,.93]]},
  // late sun, long shadows, glowing edges on every bit of fluff
  gold:{sun:[-11,6.6,3],sunC:'#ffd299',sunI:[4.7,3],sky:'#b9c6fa',gnd:'#efa3b4',hemI:[1.12,.84],env:[.46,.38],fog:'#f9cdbb',exp:1.08,ray:1.05,shaft:1.15,con:1.12,sat:1.12,shade:'#d8cbf5',lite:'#fff3dc',glow:.85,rim:1.1,rimC:'#ffc98a',ao:.8,soft:3,root:.6}};
export const L={...LOOKS.now};
const DOME=[[1,.83,.85],[.62,.82,.96],[.3,.58,.9]];
export const K={dome:DOME.map(c=>uniform(new THREE.Vector3(...c))),ray:uniform(.8),con:uniform(1),sat:uniform(1.07),shade:uniform(C('#fff')),lite:uniform(C('#fff')),glow:uniform(1),rim:uniform(0),rimC:uniform(C('#fff')),ao:uniform(0),root:uniform(0),back:uniform(new THREE.Vector3(-.55,.42,-.72).normalize())};
export function setLook(n){Object.assign(L,{dome:DOME},LOOKS[n]||LOOKS.milk);K.dome.forEach((u,i)=>u.value.set(...L.dome[i]));for(const k of['ray','con','sat','glow','rim','ao','root'])K[k].value=L[k];for(const k of['shade','lite','rimC'])K[k].value.set(L[k]);return L}

// ---- soft shade under whoever stands on the ground: each cat is three balls, and a ball hides a piece of sky
const MAX=12,ball=uniformArray(Array.from({length:MAX},()=>new THREE.Vector4(0,-99,0,0)),'vec4');
let n=0;export const shadeStart=()=>{n=0},shadeBall=(p,r)=>{if(n<MAX)ball.array[n++].set(p.x,p.y,p.z,r)},shadeEnd=()=>{for(;n<MAX;n++)ball.array[n].set(0,-99,0,0)};
// how much light is left at a point of the floor
export const floorAO=Fn(([p])=>{const o=float(1).toVar();Loop(MAX,({i})=>{const s=ball.element(i),d=s.xyz.sub(p),q=max(dot(d,d),.0004),c=max(d.y,0).div(q.sqrt()).mul(s.w.mul(s.w)).div(q);o.mulAssign(float(1).sub(clamp(c,0,.92).mul(K.ao).mul(.72)))});return o});
// shade with a colour in it, never plain grey
export const tintAO=a=>mix(K.shade.mul(a),vec3(1),a);

// ---- shadow edges as soft as we like: a few turned samples round every point
export const softShadow=Fn(({depthTexture,shadowCoord,shadow})=>{depthTexture.minFilter=depthTexture.magFilter=THREE.LinearFilter;
  const cmp=uv=>texture(depthTexture,uv).compare(shadowCoord.z),size=reference('mapSize','vec2',shadow).setGroup(renderGroup),rad=reference('radius','float',shadow).setGroup(renderGroup),px=vec2(1).div(size).mul(rad),phi=fract(fract(dot(screenCoordinate.xy,vec2(.06711056,.00583715))).mul(52.9829189)).mul(6.28318),N=7;
  let s=float(0);for(let i=0;i<N;i++)s=s.add(cmp(shadowCoord.xy.add(vec2(cos(phi.add(i*2.399963)),sin(phi.add(i*2.399963))).mul(Math.sqrt((i+.5)/N)).mul(px))));return s.div(N)});

// ---- the last step: depth in the middle tones, a colour for the shade and one for the light
export const grade=Fn(([c0])=>{const w=vec3(.3,.59,.11),l=max(dot(c0,w),.0001),k=pow(l.div(.32),K.con).mul(.32).div(l),c=c0.mul(mix(k,float(1),smoothstep(.9,1.6,l))).toVar(),t=smoothstep(.02,.75,l);
  c.mulAssign(mix(K.shade,K.lite,t));return max(mix(vec3(dot(c,w)),c,K.sat),0)});
// any material that is walked on: darker under the cats, and `more` for corners
export const floorMat=(m,more)=>{const a=floorAO(positionWorld);m.outputNode=vec4(output.rgb.mul(tintAO(more?a.mul(mix(float(1),more,K.ao)):a)),output.a);return m};
