(()=>{
const css=document.createElement('style');css.textContent=`
#fx-veil{position:fixed;inset:0;pointer-events:none;z-index:1;transition:background 1.2s;background:radial-gradient(ellipse at 50% 55%,transparent 45%,#000c)}
body.p-night #fx-veil{background:radial-gradient(ellipse at 50% 55%,transparent 45%,#01040fa8)}
body.p-vote #fx-veil{background:radial-gradient(ellipse at 50% 55%,transparent 45%,#4a040c99)}
#fx-dust{position:fixed;inset:0;pointer-events:none;z-index:1}
#fx-title{position:fixed;left:0;right:0;top:38%;z-index:30;pointer-events:none;text-align:center;padding:14px;font:400 clamp(34px,7vw,72px)/1.6 Lalezar,sans-serif;color:#f3d693;text-shadow:0 5px 0 #000;background:linear-gradient(90deg,transparent,#07130fee 25% 75%,transparent);border-block:1px solid #c6974a88;opacity:0}`;
document.head.append(css);
const el=(t,id)=>{const e=document.createElement(t);e.id=id;document.body.append(e);return e};
el('div','fx-veil');const title=el('div','fx-title'),c=el('canvas','fx-dust'),x=c.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dots=Array.from({length:45},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,s:Math.random()*.0005+.0001}));
if(!calm)(function draw(t){if(c.width!==innerWidth){c.width=innerWidth;c.height=innerHeight}x.clearRect(0,0,c.width,c.height);x.fillStyle='#f3d693';
 for(const d of dots){d.y=(d.y-d.s+1)%1;x.globalAlpha=.15+.2*Math.sin(t/900+d.x*9)**2;x.beginPath();x.arc(d.x*c.width+Math.sin(t/1500+d.y*8)*14,d.y*c.height,d.r,0,7);x.fill()}
 requestAnimationFrame(draw)})(0);
const T={night:'شب شد… شهر می‌خوابد',day:'صبح شد. شهر بیدار شد',vote:'وقت رأی‌گیری'};
let last;setInterval(()=>{const q=document.querySelector('.say');if(!q)return;const t=q.textContent.trim(),p=t.startsWith('شب')?'night':t.startsWith('روز')?'day':t.startsWith('رأی')?'vote':'other';
 if(p===last)return;last=p;document.body.classList.remove('p-night','p-day','p-vote');document.body.classList.add('p-'+p);
 if(T[p]){title.textContent=T[p];title.animate([{opacity:0,scale:1.2},{opacity:1,scale:1,offset:.2},{opacity:1,offset:.8},{opacity:0}],{duration:2600})}},300);
})();
/* finale: rain in the winner's color, cards dealt one by one */
(()=>{let done=false;setInterval(()=>{
 const q=document.querySelector('.say'),end=!!q&&q.textContent.trim().startsWith('پایان');
 if(!end){done=false;return}
 const cards=[...document.querySelectorAll('.pcard')].filter(c=>c.offsetParent!==null||c.getClientRects().length);
 if(done||!cards.length)return;done=true;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 cards.forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(-60px) rotateY(180deg)'},{opacity:1,transform:'none'}],{duration:650,delay:300+i*220,fill:'backwards',easing:'cubic-bezier(.2,1.3,.4,1)'}));
 const mafia=[...document.querySelectorAll('h1,h2')].some(h=>h.textContent.includes('مافیا'));
 const col=mafia?['#9b1c2c','#d2475a','#f2f2f2']:['#e8c36a','#fff1c4','#f2f2f2'];
 navigator.vibrate&&navigator.vibrate([60,80,160]);
 for(let i=0;i<110;i++){const s=document.createElement('i');
  s.style.cssText=`position:fixed;top:-20px;left:${Math.random()*100}vw;width:${5+Math.random()*5}px;height:${9+Math.random()*9}px;background:${col[i%3]};z-index:9998;pointer-events:none`;
  (cards[0].closest("dialog")||document.body).append(s);
  s.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${Math.random()*160-80}px,108vh) rotate(${Math.random()*900}deg) rotateX(${Math.random()*720}deg)`}],{duration:2400+Math.random()*2200,delay:Math.random()*1500,fill:'backwards'}).onfinish=()=>s.remove();}
},300)})();
/* focus mode and a chat box that folds away */
(()=>{
 const end=document.getElementById('hudEnd'),f=document.createElement('button');
 f.id='focus';f.type='button';f.className='round';f.title='حالت تمرکز (H)';f.setAttribute('aria-label','حالت تمرکز');f.setAttribute('aria-pressed','false');
 f.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';end.append(f);
 const flip=()=>f.setAttribute('aria-pressed',document.body.classList.toggle('focus'));f.onclick=flip;
 addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))flip()});
 const tabs=document.getElementById('tabs'),chat=tabs.querySelector('[data-t=chat]');
 tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||innerWidth<=900)return;
  if(b.getAttribute('aria-selected')==='true')document.body.classList.toggle('chat-min');else document.body.classList.remove('chat-min');chat.classList.remove('new')},true);
 let n=0;new MutationObserver(()=>{const c=document.querySelectorAll('#log>*').length;if(c>n&&n&&(document.body.classList.contains('chat-min')||document.body.dataset.tab!=='chat'))chat.classList.add('new');n=c}).observe(document.getElementById('log'),{childList:true});
})();
/* film look: grade, grain, anamorphic edges */
(()=>{const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,st=document.createElement('style');
st.textContent=`#stage canvas{filter:contrast(1.14) saturate(1.12) sepia(.14) brightness(1.24)}
#fx-film{position:fixed;inset:0;z-index:2;pointer-events:none;background:linear-gradient(#000b,#0000 16% 80%,#000c),linear-gradient(90deg,#08304222,#0000 30% 70%,#4a1c0822)}
#fx-grain{position:fixed;inset:-100px;z-index:2;pointer-events:none;opacity:.09;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");${calm?'':'animation:grain .6s steps(4) infinite'}}
@keyframes grain{25%{translate:-40px 22px}50%{translate:30px -36px}75%{translate:-18px -20px}}`;
document.head.append(st);for(const id of ['fx-film','fx-grain']){const d=document.createElement('div');d.id=id;document.body.append(d)}})();
