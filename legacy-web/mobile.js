// Phones: the 3D game fills the screen; chat, players and voice open only on demand.
(()=>{
if(!matchMedia('(max-width:900px),(pointer:coarse)').matches)return;
const $=id=>document.getElementById(id),body=document.body,tabs=$('tabs'),log=$('log');
const P='html body';
document.head.append(Object.assign(document.createElement('style'),{textContent:`
${P}{overflow:hidden}
${P} #stage{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-height:none!important;border:0!important;border-radius:0!important}
${P} #players,${P} #chat,${P} #voiceDock,${P}>select{display:none!important}
${P}[data-tab=chat] #chat,${P}[data-tab=players] #players,${P}[data-tab=voice] #voiceDock{display:flex!important;flex-direction:column;position:fixed!important;left:6px!important;right:6px!important;top:auto!important;bottom:calc(var(--kb,0px) + 56px)!important;width:auto!important;max-width:none!important;height:auto!important;max-height:36dvh!important;overflow:auto;z-index:9!important;background:#000b!important;border-radius:14px!important;padding:8px!important;transform:none!important}
${P}[data-tab=chat] #chat h3{display:none}
${P} #log{flex:1 1 auto!important;min-height:60px!important;height:auto!important;overflow-y:auto}
${P} #say{font-size:16px}
${P}[data-tab=players]>select{display:block!important;top:auto!important;bottom:calc(36dvh + 64px)!important}
${P}[data-tab=players]>select:not(#gfx){left:150px!important}
${P} #tabs{display:flex!important;position:fixed!important;left:6px!important;right:6px!important;top:auto!important;bottom:calc(var(--kb,0px) + 6px)!important;height:44px!important;width:auto!important;z-index:10!important;gap:6px;background:none!important;border:0!important}
${P} #tabs button{flex:1;background:#000a;color:#fff;border:1px solid #333;border-radius:12px}
${P} #tabs button[aria-selected=true]{background:#7a1f2b}
${P} #actions{position:fixed!important;top:auto!important;bottom:58px!important;left:6px!important;right:6px!important;width:auto!important;height:auto!important;transform:none!important;justify-content:center;background:none!important;border:0!important}
${P} #pg{top:96px}
#toast{position:fixed;left:8px;right:8px;bottom:112px;z-index:4;pointer-events:none;color:#fff;font:13px Vazirmatn,sans-serif;text-shadow:0 1px 3px #000}
#toast div{background:#0009;border-radius:10px;padding:4px 10px;margin-top:4px;width:fit-content;max-width:100%}
body[data-tab=chat] #toast,body[data-tab=players] #toast,body[data-tab=voice] #toast{display:none}`}));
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
