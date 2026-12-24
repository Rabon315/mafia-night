// Cinematic title cards and a synthesized noir soundtrack (no audio files, nothing to license).
(()=>{
let ac,out,on=localStorage.getItem('snd')!=='0',night=false,timer;
function tone(f,dur,vol,type='sine',when=0,to){if(!ac||!on)return;const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.08,dur/4));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(out);o.start(t);o.stop(t+dur+.05);}
// Slow minor-key bass and strings by day; a heartbeat and low drone by night.
let bar=0;function loop(){
  if(night){for(const d of [0,.32,1.6,1.92])tone(58,.22,.5,'sine',d,38);tone(73,3.4,.09,'sawtooth');}
  else{const r=[110,98,87.3,82.4][bar%4];tone(r,1.5,.22,'triangle');tone(r*1.5,1.2,.12,'triangle',1.6);for(const k of [2,2.4,3])tone(r*k,3.2,.025,'sawtooth');}
  bar++;}
function start(){if(ac)return ac.resume();ac=new (window.AudioContext||window.webkitAudioContext)();const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;out=ac.createGain();out.gain.value=.35;out.connect(lp).connect(ac.destination);loop();timer=setInterval(loop,3400);}
addEventListener('pointerdown',start);
const b=Object.assign(document.createElement('button'),{id:'snd',type:'button',className:'round'});(document.getElementById('hudEnd')||document.body).append(b);
const paint=()=>{b.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/>'+(on?'<path d="M17 8q3 4 0 8"/>':'<path d="M17 9l5 6M22 9l-5 6"/>')+'</svg>';b.setAttribute('aria-label',on?'قطع صدای بازی':'پخش صدای بازی');};paint();
b.onclick=()=>{on=!on;localStorage.setItem('snd',on?'1':'0');paint();if(ac)out.gain.value=on?.35:0;};
function card(title,sub,kill){const show=()=>{if(document.getElementById('role-card'))return setTimeout(show,500);document.getElementById('cine')?.remove();
  const c=Object.assign(document.createElement('div'),{id:'cine',className:kill?'kill':''});c.append(Object.assign(document.createElement('b'),{textContent:title}),Object.assign(document.createElement('span'),{textContent:sub||''}));document.body.append(c);setTimeout(()=>c.remove(),3300);
  if(kill){tone(140,1.4,.9,'square',0,30);tone(55,2.2,.7,'sawtooth',.05,30);}else{tone(196,2,.18,'sawtooth');tone(233,2,.14,'sawtooth',.25);tone(147,2.6,.2,'sawtooth',.6);}};show();}
let key=null,chosen=null;
addEventListener('mn-room',e=>{
  const g=e.detail.room.game,k=g?g.phase+g.day:'lobby';
  if(g&&g.chosen&&g.chosen!==chosen)tone(520,.18,.3,'square',0,260);chosen=g&&g.chosen;
  if(k===key)return;const first=key===null;key=k;night=!!g&&g.phase==='night';
  if(first||!g)return;
  if(g.winner)card(g.winner==='town'?'شهر پیروز شد':'مافیا پیروز شد','پایان بازی',g.winner==='mafia');
  else if(g.phase==='night')card('شب فرا رسید',g.lastDeath?g.lastDeath+' از بازی خارج شد':'شهر به خواب می‌رود');
  else if(g.phase==='day')card(g.lastDeath?g.lastDeath+' کشته شد':'صبح شد',g.lastDeath?'شهر با یک جنازه بیدار شد':'دیشب کسی کشته نشد',!!g.lastDeath);
  else card('رأی‌گیری','انگشت اتهام را نشانه بگیر');
});
})();
