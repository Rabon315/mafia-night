// On-screen game guide: what to do now, big target cards, role reveal and results.
const css=`#pg{position:fixed;left:50%;transform:translateX(-50%);top:70px;z-index:7;width:min(560px,calc(100% - 24px));text-align:center;color:#f4f4f4;font-family:Vazirmatn,sans-serif;pointer-events:none}
#pg .b{background:#000d;border:1px solid #681D25;border-radius:14px;padding:10px 14px}#pg h2{margin:0;font-size:18px}#pg p{margin:4px 0 0;font-size:13px;color:#bbb}
#pg .c{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}#pg button{pointer-events:auto;min-width:104px;padding:12px;background:#0b0b0b;color:#fff;border:1px solid #444;border-radius:12px;font:700 14px Vazirmatn,sans-serif;cursor:pointer}
#pg button.on{background:#681D25;border-color:#c0394b}#role-card{position:fixed;inset:0;z-index:20;display:grid;place-content:center;text-align:center;background:#000e;color:#fff;font-family:Vazirmatn,sans-serif}
#role-card b{font-size:52px;color:#c0394b}#role-card button{margin-top:24px;padding:12px 36px;border-radius:12px;border:0;font:700 16px Vazirmatn,sans-serif}#stage canvas{transition:filter 1.2s}body.night #stage canvas{filter:brightness(.55) saturate(.7) hue-rotate(-8deg)}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
const box=document.body.appendChild(Object.assign(document.createElement('div'),{id:'pg'}));
const h=(t,x,cls)=>{const e=document.createElement(t);if(x)e.textContent=x;if(cls)e.className=cls;return e;};
const NAME={mafia:'مافیا',citizen:'شهروند',doctor:'دکتر',detective:'کارآگاه'};
const JOB={mafia:'شب‌ها یک نفر را حذف کن و روز خودت را بی‌گناه نشان بده.',citizen:'حرف‌ها را گوش کن و با رأی‌ات مافیا را بیرون کن.',doctor:'هر شب یک نفر را نجات بده.',detective:'هر شب هویت یک نفر را بررسی کن.'};
let shown=false,last='';
addEventListener('mn-room',e=>{
  const r=e.detail.room,g=r.game;let title,hint,pick=false;
  document.body.classList.toggle('night',!!g&&g.phase==='night');
  if(!g){shown=false;title='منتظر بازیکن‌ها · کد اتاق '+r.code;hint=r.members.length+' نفر داخل‌اند. برای بازی بهتر حداقل ۴ نفر شوید، «آماده‌ام» را بزنید و میزبان شروع کند.';}
  else{
    if(!shown&&!g.winner&&g.role){shown=true;const c=h('div');c.id='role-card';const ok=h('button','فهمیدم');ok.onclick=()=>c.remove();c.append(h('div','نقش تو'),h('b',NAME[g.role]),h('p',JOB[g.role]),ok);document.body.append(c);}
    const out=g.last?' · حذف شد: '+g.last:'';
    if(g.winner){title=g.winner==='town'?'🏆 شهر برنده شد':'🩸 مافیا برنده شد';hint='میزبان می‌تواند دور جدید را شروع کند.';}
    else if(!g.alive){title='تو حذف شدی';hint='تا پایان بازی تماشا کن.';}
    else if(g.phase==='night'){pick=g.role!=='citizen';title='🌙 شب';hint=pick?JOB[g.role]+' روی یک نفر بزن.':'شهر خواب است. منتظر صبح بمان.';}
    else if(g.phase==='day'){title='☀️ روز؛ وقت بحث'+out;hint='با ویس یا چت بگو به چه کسی شک داری.';}
    else{pick=true;title='🗳 رأی‌گیری';hint='به کسی که فکر می‌کنی مافیاست رأی بده.';}
  }
  const targets=pick?r.members.map((m,i)=>({m,i,p:g.players.find(x=>x.id===m.name)})).filter(x=>x.p&&x.p.alive):[];
  const sig=JSON.stringify([title,hint,targets.map(x=>x.m.name),g&&g.chosen]);if(sig===last)return;last=sig;
  const b=h('div','','b');b.append(h('h2',title),h('p',hint));const c=h('div','','c');
  for(const {m,i} of targets){const k=h('button',m.name,g.chosen===m.name?'on':'');k.onclick=()=>document.querySelectorAll('#plist .pl')[i]?.click();c.append(k);}
  box.replaceChildren(b,c);
});
