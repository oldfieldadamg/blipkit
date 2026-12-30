// Children who cannot read yet hear the names of things. The phone's own voice, small and high; quiet when the sound is off, and gone where there is none.
let v=null,at=0;const S=globalThis.speechSynthesis;
const pickVoice=()=>{const L=S?.getVoices?.()||[],en=L.filter(q=>/^en/i.test(q.lang));v=en.find(q=>/Samantha|Google US English|Karen|Ava|Allison|Jenny|Aria/i.test(q.name))||en.find(q=>q.default)||en[0]||null};
if(S){pickVoice();S.addEventListener?.('voiceschanged',pickVoice)}
export function tell(t,{pitch=1.35,rate=.95,force}={}){if(!S||!v||!t||t==='???')return false;const n=performance.now();if(!force&&n-at<1500)return false;at=n;try{S.cancel();const u=new SpeechSynthesisUtterance(String(t));u.voice=v;u.lang=v.lang;u.pitch=pitch;u.rate=rate;u.volume=.9;S.speak(u);return true}catch{return false}}
export const hush=()=>{try{S?.cancel()}catch{}};
