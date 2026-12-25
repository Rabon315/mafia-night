/* Original role card art (inline SVG, nothing to license). roleCard(role, faceUp) -> button.pcard */
(function(){
const ROLES={
  mafia:['مافیا','شب یک نفر را حذف کن. روز، بی‌گناه باش.',
    '<circle cx="60" cy="58" r="46" fill="#8f1b27"/><path d="M22 74c6-30 16-44 38-44s32 14 38 44z" fill="#e8b996"/><path d="M28 56h64v10q-14 8-28-2h-8q-14 10-28 2z" fill="#140d08"/><path d="M34 46l5-26q9-8 21 0 12-8 21 0l5 26z" fill="#140d08"/><path d="M14 48q46-16 92 0-20 9-46 9t-46-9z" fill="#140d08"/><path d="M35 40q25 7 50 0v7q-25 7-50 0z" fill="#8f1b27"/><path d="M16 112q8-34 30-36l14 22 14-22q22 2 30 36z" fill="#140d08"/><path d="M46 76l14 22 14-22-8-3h-12z" fill="#f8f0da"/><path d="M57 82h6l4 26-7 6-7-6z" fill="#8f1b27"/>'],
  doctor:['دکتر','هر شب یک نفر را از مرگ نجات بده.',
    '<circle cx="60" cy="60" r="46" fill="#155c46"/><path d="M50 26h20v24h24v20H70v24H50V70H26V50h24z" fill="#f8f0da"/><path d="M36 14c-14 22 0 36 24 36s38-14 24-36" fill="none" stroke="#140d08" stroke-width="5" stroke-linecap="round"/><path d="M60 50v30q0 22 22 22t20-20" fill="none" stroke="#140d08" stroke-width="5"/><circle cx="102" cy="76" r="9" fill="#c6974a" stroke="#140d08" stroke-width="4"/>'],
  detective:['کارآگاه','هر شب هویت یک نفر را استعلام بگیر.',
    '<circle cx="52" cy="52" r="42" fill="#1c3652"/><circle cx="52" cy="52" r="34" fill="#cfe0ea"/><path d="M26 52q26-28 52 0-26 28-52 0z" fill="#f8f0da" stroke="#140d08" stroke-width="3"/><circle cx="52" cy="52" r="12" fill="#1c3652"/><circle cx="52" cy="52" r="5" fill="#140d08"/><circle cx="52" cy="52" r="42" fill="none" stroke="#c6974a" stroke-width="7"/><path d="M82 82l26 28" stroke="#140d08" stroke-width="13" stroke-linecap="round"/>'],
  citizen:['شهروند','گوش کن، شک کن، درست رأی بده.',
    '<circle cx="60" cy="56" r="46" fill="#1d4238"/><path d="M52 16h16l4 12H48z" fill="#140d08"/><path d="M40 28h40l-6 46H46z" fill="#f3d693" stroke="#140d08" stroke-width="4"/><path d="M60 40q13 14 0 26-13-12 0-26z" fill="#b02a37"/><path d="M46 74h28l5 10H41z" fill="#c6974a" stroke="#140d08" stroke-width="4"/><path d="M55 84h10v24H55zM40 108h40v8H40z" fill="#140d08"/>']
};
window.ROLES=ROLES;
window.roleCard=function(role,up){
  const r=ROLES[role]||ROLES.citizen,b=document.createElement('button');
  b.type='button';b.className='pcard '+role+(up?' up':'');b.setAttribute('aria-label','کارت '+r[0]);
  b.innerHTML='<span class="in"><span class="back"><i>MA</i></span><span class="face"><svg viewBox="0 0 120 120" aria-hidden="true">'+r[2]+'</svg><b>'+r[0]+'</b><span>'+r[1]+'</span></span></span>';
  b.onclick=()=>b.classList.toggle('up');
  return b;
};
})();
