(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const st=document.createElement('style');st.textContent=`
#smoke,#lamp{position:fixed;inset:0;pointer-events:none;z-index:2}#smoke{width:100%;height:100%;opacity:.5;mix-blend-mode:screen}
#lamp{mix-blend-mode:screen;background:radial-gradient(360px at var(--x,70%) var(--y,30%),#ffcf8a24,transparent 70%)}
#hero .h-art{animation:breathe 18s ease-in-out infinite alternate}@keyframes breathe{to{transform:scale(1.07)}}
.dx-hero{animation:drift 20s ease-in-out infinite alternate}@keyframes drift{to{background-position:left 32%}}
#mood{position:fixed;left:50%;translate:-50% 0;bottom:14px;z-index:50;border:1px solid #ffffff44;border-radius:30px;background:#000c;color:#eee;padding:9px 16px;font:700 13px Vazirmatn,Tahoma,sans-serif;cursor:pointer}
@media(max-width:900px){#mood{bottom:84px}}
#mood.on{border-color:#d2475a;box-shadow:0 0 18px #9b1c2caa}
@media(prefers-reduced-motion:reduce){#hero .h-art,.dx-hero{animation:none}}`;document.head.append(st);
const add=(t,id)=>{const e=document.createElement(t);e.id=id;document.body.append(e);return e};
add('div','lamp');addEventListener('pointermove',e=>{const s=document.getElementById('lamp').style;s.setProperty('--x',e.clientX+'px');s.setProperty('--y',e.clientY+'px')},{passive:true});
if(!calm){const c=add('canvas','smoke'),x=c.getContext('2d');c.width=480;c.height=300;
 const p=Array.from({length:16},()=>({x:Math.random()*480,y:Math.random()*360,r:40+Math.random()*60,v:.08+Math.random()*.16}));
 (function f(t){x.clearRect(0,0,480,300);for(const q of p){q.y-=q.v;if(q.y<-q.r)q.y=300+q.r;const X=q.x+Math.sin(t/4000+q.r)*30,g=x.createRadialGradient(X,q.y,0,X,q.y,q.r);g.addColorStop(0,'#aaa4a01c');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(X-q.r,q.y-q.r,q.r*2,q.r*2)}requestAnimationFrame(f)})(0);
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);e.target.animate([{opacity:0,translate:'0 34px'},{opacity:1,translate:'0 0'}],{duration:700,easing:'ease-out'})}));
 document.querySelectorAll('.dx-card,main section:not(#hero)').forEach(e=>io.observe(e));}
/* rain and a slow walking bass, made in the browser; off until the person turns it on */
let ac,timer;const b=add('button','mood');b.type='button';b.textContent='♪ صدای شهر';
b.onclick=()=>{if(ac){clearInterval(timer);ac.close();ac=null;b.classList.remove('on');return}
 ac=new (window.AudioContext||window.webkitAudioContext)();b.classList.add('on');
 const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;f.type='lowpass';f.frequency.value=1400;g.gain.value=.035;s.connect(f).connect(g).connect(ac.destination);s.start();
 const line=[55,65.4,73.4,82.4,87.3,82.4,73.4,65.4];let k=0;
 timer=setInterval(()=>{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.type='triangle';o.frequency.value=line[k++%8]*2;v.gain.setValueAtTime(.12,t);v.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+.7)},700)};
})();
(()=>{const b=document.createElement('div');b.id='progress';document.body.append(b);
 addEventListener('scroll',()=>{const h=document.documentElement.scrollHeight-innerHeight;b.style.transform=`scaleX(${h>0?scrollY/h:0})`},{passive:true})})();
