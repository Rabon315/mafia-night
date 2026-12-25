/* invite links: index.html?join=CODE, and a share button at the table */
(()=>{
const get=k=>{try{return localStorage.getItem(k)||''}catch{return ''}},set=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
const ok=c=>/^[A-Za-z0-9]{6}$/.test(c);
const end=document.getElementById('hudEnd');
if(end){ /* game room */
 const room=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
 if(ok(room)&&!get('t'))set('inv',room+'|'+Date.now()+'|go'); /* guest: keep the code through sign-in */
 const b=document.createElement('button');b.type='button';b.id='inviteBtn';b.className='round';b.title='دعوت دوست';b.setAttribute('aria-label','دعوت دوست');
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c1-7 13-7 14 0M19 8v6M16 11h6"/></svg>';end.append(b);
 const say=t=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;top:92px;left:50%;translate:-50%;z-index:60;background:#22070cf2;border:1px solid #c11f36;color:#fff;padding:10px 18px;border-radius:6px;max-width:90vw;overflow-wrap:anywhere;user-select:text';document.body.append(d);setTimeout(()=>d.remove(),6000)};
 b.onclick=async()=>{const code=(new URLSearchParams(location.search).get('room')||get('c')).toUpperCase();if(!ok(code))return;const url=new URL('game.html?room='+code,location.href).href;
  if(navigator.share){try{await navigator.share({title:'MAFIA ACADEMY',text:'بیا سر میز! کد اتاق: '+code,url});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);say('لینک دعوت کپی شد. برای رفیقت بفرست.')}catch{say(url)}};
 return}
const [code,at,go]=get('inv').split('|');
if(!ok(code||'')||Date.now()-at>18e5){set('inv','');return}
if(!get('t')){if(go){set('inv',code+'|'+at);location.href='login.html'}return}
set('inv','');addEventListener('load',()=>setTimeout(()=>window.tx&&tx('join',{code}),600));
})();
