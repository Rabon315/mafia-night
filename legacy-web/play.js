// Game layer: phase dial, narrator, role card, target tray and the end-of-game reveal.
const $=id=>document.getElementById(id);
const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e;};
const SECS={night:60,day:120,vote:45};
const ICON={
  lobby:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="10" rx="9" ry="4.500"/><path d="M12 14.500V20M8 20h8"/></svg>',
  night:'<svg viewBox="0 0 24 24"><path d="M19 15A8 8 0 019 5a8 8 0 1010 10z"/></svg>',
  day:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  vote:'<svg viewBox="0 0 24 24"><path d="M5 11h14v9H5zM9 11l3-7 5 2-2 5"/></svg>',
  ended:'<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 01-10 0zM5 5H3v2a3 3 0 003 3M19 5h2v2a3 3 0 01-3 3M12 14v4M8 20h8"/></svg>'
};

/** Same rules the server enforces in api.php (act). */
export function canTarget(room,me,name){
  const g=room&&room.game;if(!g||g.winner||!g.alive)return false;
  const p=g.players.find(x=>x.id===name);if(!p||!p.alive)return false;
  if(g.phase==='vote')return name!==me;
  if(g.phase!=='night'||g.role==='citizen')return false;
  if(g.role==='mafia')return p.role!=='mafia';
  if(g.role==='detective')return name!==me;
  return true;
}

const seen=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k)||'';sessionStorage.setItem(k,v);}catch{return '';}};
let lastTray='',lastRole=null;

function overlay(id,...kids){
  $(id)?.remove();const o=el('div','','overlay');o.id=id;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
  o.append(...kids);document.body.append(o);return o;
}
function showRole(role){
  const card=roleCard(role,false),ok=el('button','روی کارت بزن','btn pri lg');ok.type='button';
  card.style.setProperty('--w','min(260px,66vw)');
  ok.onclick=()=>{if(!card.classList.contains('up')){card.classList.add('up');ok.textContent='فهمیدم';}else $('role-card').remove();};
  card.onclick=()=>{card.classList.toggle('up');ok.textContent=card.classList.contains('up')?'فهمیدم':'روی کارت بزن';};
  overlay('role-card',el('h2','کارت تو. کسی نبیند.'),card,ok);
}
function showResult(room,me,tx){
  const g=room.game,town=g.winner==='town',won=(g.role==='mafia')!==town;
  const head=el('h2',town?'شهر نفس کشید':'مافیا شهر را گرفت','win '+g.winner);
  const sub=el('p',(won?'تو بردی':'تو باختی')+' · '+(won?'۱۰۰':'۴۰')+' امتیاز گرفتی');
  const grid=el('div','','reveal');
  g.players.forEach((p,i)=>{const w=el('figure'),c=roleCard(p.role,false);w.append(c,el('figcaption',p.id+(p.id===me?' (تو)':'')+(p.alive?'':' · حذف شده')));
    grid.append(w);setTimeout(()=>c.classList.add('up'),3400+i*260);});
  const row=el('div','','row-btns'),close=el('button','دیدن میز','btn');close.type='button';close.onclick=()=>$('result').remove();row.append(close);
  if(room.host===me){const again=el('button','دست بعدی','btn pri');again.type='button';again.onclick=()=>{$('result').remove();tx('again');};row.append(again);}
  overlay('result',head,sub,grid,row);
}

function portrait(m){
  if(m.profile&&/^[a-z]+$/.test(m.profile))return Object.assign(el('img'),{src:'assets/profiles/'+m.profile+'.jpg',alt:''});
  const s=el('span','','ava');s.innerHTML=avatarSvg(m.avatar||{});return s;
}

function narration(r,me){
  const g=r.game;
  if(!g){
    const waiting=r.members.filter(m=>m.name!==r.host&&!m.ready).length;
    if(r.members.length<2)return 'کد اتاق را برای دوستانت بفرست؛ حداقل دو نفر لازم است.';
    if(waiting)return waiting+' نفر هنوز آماده نیستند.';
    return r.host===me?'همه آماده‌اند. دست را شروع کن.':'منتظر میزبان بمان.';
  }
  if(g.winner)return 'کارت‌ها رو شد.';
  if(!g.alive)return 'تو از میز بلند شده‌ای. ساکت تماشا کن.';
  if(g.phase==='night'){
    const job={mafia:'قربانی امشب را انتخاب کن.',doctor:'امشب جان چه کسی را نجات می‌دهی؟',detective:'استعلام چه کسی را می‌خواهی؟',citizen:'چشم‌هایت را ببند. تا صبح صبر کن.'};
    return job[g.role];
  }
  if(g.phase==='day')return (g.lastDeath?'دیشب '+g.lastDeath+' کشته شد. ':'دیشب کسی کشته نشد. ')+'حرف بزنید.';
  const alive=g.players.filter(p=>p.alive).length;
  return 'به چه کسی رأی می‌دهی؟ '+(g.voted||0)+' از '+alive+' رأی ثبت شده.';
}

function paint({room:r,me,left,act,tx}){
  const g=r.game,phase=!g?'lobby':g.winner?'ended':g.phase;
  document.body.dataset.phase=phase;
  $('phase').textContent={lobby:'پیش از بازی',night:'شب',day:'روز',vote:'رأی‌گیری',ended:'پایان'}[phase]+(g&&!g.winner?' '+g.day:'');
  $('narr').textContent=narration(r,me);
  if($('icon').dataset.p!==phase){$('icon').innerHTML=ICON[phase];$('icon').dataset.p=phase;}
  const timed=!!SECS[phase];
  $('timer').hidden=!timed;
  $('arc').style.strokeDashoffset=timed?100-Math.min(100,left/SECS[phase]*100):0;
  $('dial').classList.toggle('hurry',timed&&left<=10);

  // detective results stay visible under the narrator line
  if(g&&g.checks&&g.checks.length&&!g.winner)$('narr').textContent+=' | استعلام‌ها: '+g.checks.map(c=>c.id+(c.mafia?' مافیاست':' پاک است')).join('، ');

  // target tray
  const targets=r.members.filter(m=>canTarget(r,me,m.name));
  const sig=JSON.stringify([phase,targets.map(m=>m.name),g&&g.chosen]);
  if(sig!==lastTray){
    lastTray=sig;
    const kind=phase==='vote'?'رأی':g&&({mafia:'هدف',doctor:'نجات',detective:'استعلام'})[g.role];
    $('choose').replaceChildren(...targets.map(m=>{const b=el('button','','target'+(g.chosen===m.name?' on':''));b.type='button';b.setAttribute('aria-pressed',g.chosen===m.name);
      b.append(portrait(m),el('b',m.name));if(g.chosen===m.name)b.append(el('i',kind));b.onclick=()=>act(m.name);return b;}));
  }

  // role card
  $('peek').hidden=!g;lastRole=g&&g.role;
  if(!g){seen('mn_role_'+r.code,'');seen('mn_result_'+r.code,'');$('role-card')?.remove();$('result')?.remove();return;}
  if(!g.winner){
    $('result')?.remove();seen('mn_result_'+r.code,'');
    if(seen('mn_role_'+r.code)!==g.role){seen('mn_role_'+r.code,g.role);showRole(g.role);}
  }else{
    seen('mn_role_'+r.code,'');$('role-card')?.remove();
    if(!seen('mn_result_'+r.code)){seen('mn_result_'+r.code,'1');showResult(r,me,tx);}
  }
}
addEventListener('mn-room',e=>{if(e.detail.me)paint(e.detail);});
$('peek')?.addEventListener('click',()=>lastRole&&showRole(lastRole));
