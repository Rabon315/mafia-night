(()=>{
const root=document.getElementById('fr-root');
const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e;};
const call=async(a,friend)=>{const r=await fetch((window.API_URL||'')+'api.php',{method:'POST',body:JSON.stringify({a,friend,token:localStorage.getItem('t')||sessionStorage.getItem('t')})});
  const d=await r.json();if(!r.ok||d.error)throw new Error(d.error||'خطا');return d;};
async function load(a='friends',name){
  try{draw(await call(a,name));}catch(e){msg.textContent=e.message;}
}
const form=el('form','','dx-row'),input=el('input'),add=el('button','➕ افزودن دوست','dx-btn pri'),msg=el('p'),list=el('div');
input.placeholder='نام کاربری دوستت';input.maxLength=16;input.style.cssText='flex:1;min-width:0;padding:12px;background:#0b0b0b;color:#fff;border:1px solid #333;border-radius:10px';
form.style.gap='8px';form.append(input,add);form.onsubmit=e=>{e.preventDefault();msg.textContent='';if(input.value.trim())load('friend_add',input.value.trim());};
root.append(form,msg,list);
function group(title,items,buttons){
  const card=el('article','','dx-card');card.style.marginTop='12px';card.append(el('h3',title));
  if(!items.length)card.append(el('p','هنوز موردی نیست.'));
  for(const name of items){const row=el('div','','dx-row');row.style.cssText='gap:8px;align-items:center;padding:8px 0;border-top:1px solid #222';
    const n=el('b',name);n.style.flex='1';row.append(n);
    for(const [t,a,c] of buttons){const b=el('button',t,'dx-btn '+(c||''));b.type='button';b.onclick=()=>load(a,name);row.append(b);}card.append(row);}
  return card;
}
function draw(d){
  input.value='';const of=s=>d.friends.filter(f=>f.state===s).map(f=>f.name);
  list.replaceChildren(
    group('درخواست‌های دوستی',of('request'),[['قبول','friend_add','pri'],['رد','friend_remove']]),
    group('دوستان من',of('friend'),[['حذف','friend_remove']]),
    group('پیشنهاد دوستان',d.suggestions,[['افزودن','friend_add','pri']]),
    group('در انتظار تأیید',of('sent'),[['لغو','friend_remove']]));
}
const check=()=>{if(location.hash==='#friends')load();};
addEventListener('hashchange',check);check();
})();
