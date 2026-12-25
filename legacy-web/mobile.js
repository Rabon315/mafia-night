// Phones: the 3D game fills the screen; chat, players and voice open only on demand.
(()=>{
if(!matchMedia('(max-width:900px),(pointer:coarse)').matches)return;
const $=id=>document.getElementById(id),body=document.body,tabs=$('tabs'),log=$('log');
const P='html body';
const mark=()=>{for(const b of tabs.children)b.setAttribute('aria-selected',b.dataset.t===body.dataset.tab);};
body.dataset.tab='';mark();
tabs.addEventListener('click',e=>{if(e.target.dataset.t&&e.target.dataset.t===body.dataset.tab){e.stopPropagation();body.dataset.tab='';mark();}},true);
$('stage').addEventListener('pointerdown',()=>{body.dataset.tab='';mark();$('say').blur();});
// New messages float over the game for a few seconds.
const toast=body.appendChild(Object.assign(document.createElement('div'),{id:'toast'}));let seen=null;
new MutationObserver(()=>{const all=[...log.children].map(x=>x.textContent),newest=all[all.length-1];log.scrollTop=log.scrollHeight;
  if(seen!==null&&newest&&newest!==seen){const d=document.createElement('div');d.textContent=newest;toast.append(d);while(toast.children.length>3)toast.firstChild.remove();setTimeout(()=>d.remove(),5000);}
  seen=newest||'';}).observe(log,{childList:true});
// Keep the chat box above the on-screen keyboard.
const v=window.visualViewport;if(v){const fit=()=>body.style.setProperty('--kb',Math.max(0,innerHeight-v.height-v.offsetTop)+'px');v.addEventListener('resize',fit);v.addEventListener('scroll',fit);}
// Browsers only allow full screen after a tap.
addEventListener('pointerup',()=>{document.documentElement.requestFullscreen?.().catch(()=>{});},{once:true});
})();
