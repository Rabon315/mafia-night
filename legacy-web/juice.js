(()=>{
const I={enter:'M15 3h5v18h-5M10 8l4 4-4 4M14 12H3',exit:'M9 3H4v18h5M15 8l4 4-4 4M19 12H9',plus:'M12 5v14M5 12h14',key:'M14 10a4 4 0 1 0-4 4 4 4 0 0 0 4-4ZM10 14v7h3M10 18h3',send:'M21 3 3 11l7 3 3 7ZM10 14 21 3',check:'M4 13l5 5L20 6',play:'M7 4l12 8-12 8Z',cards:'M4 7h10v14H4zM9 3h11v14h-3',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-8 15-8 16 0',x:'M6 6l12 12M18 6 6 18'};
const R=[[/خروج|ترک/,'exit'],[/ساخت|افزودن/,'plus'],[/کد/,'key'],[/ورود|پیوستن/,'enter'],[/بفرست|ارسال/,'send'],[/ذخیره|آماده|تأیید|قبول/,'check'],[/شروع/,'play'],[/اتاق/,'cards'],[/ثبت|پروفایل/,'user'],[/رد|لغو|حذف|بستن/,'x']];
const deco=()=>document.querySelectorAll('.btn').forEach(b=>{
 if(b.querySelector('svg,.chipmark,img'))return;
 const m=R.find(r=>r[0].test(b.textContent));
 if(m)b.insertAdjacentHTML('afterbegin',`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[m[1]]}"/></svg>`)});
deco();new MutationObserver(deco).observe(document.body,{childList:true,subtree:true});
const hit=e=>e.target.closest&&e.target.closest('.btn,.round,#tabs button,#voice button');
addEventListener('pointermove',e=>{const b=hit(e);if(!b)return;const r=b.getBoundingClientRect();
 b.style.setProperty('--mx',e.clientX-r.left+'px');b.style.setProperty('--my',e.clientY-r.top+'px')},{passive:true});
addEventListener('pointerdown',e=>{const b=hit(e);if(!b||b.disabled)return;
 if(e.pointerType==='touch'&&navigator.vibrate)navigator.vibrate(12);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 for(let i=0;i<10;i++){const s=document.createElement('i');s.className='spark';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';document.body.append(s);
  const a=i/10*6.283,d=28+Math.random()*30;
  s.animate([{opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) rotate(225deg) scale(0)`,opacity:0}],{duration:520,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>s.remove()}},true);
})();
document.querySelectorAll('input[type=password]').forEach(i=>{
 const w=document.createElement('span');w.className='pwrap';i.before(w);w.append(i);
 const b=document.createElement('button');b.type='button';b.className='eye';b.textContent='نمایش';w.append(b);
 b.onclick=()=>{const s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'پنهان':'نمایش'};
 const sync=()=>w.style.display=getComputedStyle(i).display==='none'?'none':'';
 sync();new MutationObserver(sync).observe(i,{attributes:true,attributeFilter:['style','class','hidden']});
});
if(!document.querySelector('#players, footer'))document.body.insertAdjacentHTML('beforeend','<p class="sign">ساخته شده توسط Rabon &amp; Amir</p>');
const tb=document.getElementById('lbBody');
if(tb){const build=()=>{document.getElementById('podium')?.remove();const rows=[...tb.rows].slice(0,3).filter(r=>r.querySelector('img'));if(!rows.length)return;
 const box=document.createElement('div');box.id='podium';
 rows.forEach((r,i)=>{const d=document.createElement('div');d.className='pod p'+(i+1);const img=r.querySelector('img').cloneNode(),n=document.createElement('b'),x=document.createElement('small'),s=document.createElement('span');
  n.textContent=r.cells[1].textContent;x.textContent=r.cells[4].textContent+' امتیاز';s.textContent=r.cells[0].textContent;d.append(img,n,x,s);box.append(d)});
 tb.closest('.dx-card').querySelector('h2').after(box)};
 new MutationObserver(build).observe(tb,{childList:true});build();}
/* the 3D-character editor folds away so the profile page shows one set of pictures */
(()=>{const fold=el=>{if(!el||el.closest('details.fold'))return;const d=document.createElement('details');d.className='fold';d.innerHTML='<summary>ظاهر کاراکتر سه‌بعدی سر میز (اختیاری)</summary>';el.before(d);d.append(el)};
const run=()=>{const f=document.getElementById('fields'),p=document.getElementById('preview');
 if(f&&p&&f.children.length){let c=f.parentElement;while(c&&!c.contains(p))c=c.parentElement;if(c&&c.tagName!=='FORM'&&c.tagName!=='MAIN'&&c!==document.body)fold(c)}
 const a=document.getElementById('pfAvatar');if(a&&a.children.length)fold(a)};
new MutationObserver(run).observe(document.body,{childList:true,subtree:true});run()})();
