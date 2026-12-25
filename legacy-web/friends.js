(()=>{
const root=document.getElementById('fr-root');
const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e;};
const call=async(a,friend)=>{const r=await fetch((window.API_URL||'')+'api.php',{method:'POST',body:JSON.stringify({a,friend,token:localStorage.getItem('t')||sessionStorage.getItem('t')})});
  const d=await r.json();if(!r.ok||d.error)throw new Error(d.error||'خطا');return d;};
async function load(a='friends',name){
  try{draw(await call(a,name));}catch(e){msg.textContent=e.message;}
}
const form=el('form','','dx-row'),input=el('input'),add=el('button','افزودن دوست','btn pri'),msg=el('p'),list=el('div');
input.placeholder='نام کاربری دوستت';input.maxLength=16;input.style.cssText='flex:1;min-width:0';
form.style.gap='8px';form.append(input,add);form.onsubmit=e=>{e.preventDefault();msg.textContent='';if(input.value.trim())load('friend_add',input.value.trim());};
root.append(form,msg,list);
const IDS=['vito','michael','sonny','fredo','kay','connie','gf_walk','gf_cigar','gf_chair','gf_rose','gf_crew','gf_cat'];let PF={};
function pic(name){const src=id=>'assets/profiles/'+id+'.jpg',i=el('img','','fr-pic');i.alt='';
  const stock=src(IDS[[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%IDS.length]);
  i.onerror=()=>{i.onerror=null;i.src=stock;};
  i.src=IDS.includes(PF[name])?src(PF[name]):(window.API_URL||'')+'api.php?photo='+encodeURIComponent(name);return i;}
function group(title,items,buttons){
  items=[...items].sort((a,b)=>a.localeCompare(b));
  const card=el('article','','dx-card fr-group');const h=el('h2',title);h.append(el('span',String(items.length),'fr-count'));card.append(h);
  if(!items.length)card.append(el('p','هنوز موردی نیست.','fr-empty'));
  const grid=el('div','','fr-grid');card.append(grid);
  for(const name of items){const row=el('div','','fr-card'),act=el('div','','fr-act');row.append(pic(name),el('b',name),act);
    for(const [t,a,c] of buttons){const b=el('button',t,'btn sm '+(c||''));b.type='button';b.onclick=()=>load(a,name);act.append(b);}grid.append(row);}
  return card;
}
function draw(d){PF=d.profiles||{};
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
