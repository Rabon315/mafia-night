/* MAFIA ACADEMY — character creator (portrait renderer + dark-souls-style UI) + photo helper.
   Fields match cleanAvatar() in api.php. */
(function(){
const OPT={
 face:['شکل صورت',[['oval','بیضی'],['square','مربعی'],['round','گرد'],['long','کشیده']]],
 hairStyle:['مدل مو',[['short','کوتاه'],['slick','به‌عقب'],['buzz','تراشیده'],['curly','فرفری'],['long','بلند'],['bob','باب'],['ponytail','دم‌اسبی'],['bald','کچل']]],
 brow:['ابرو',[['normal','معمولی'],['thin','باریک'],['thick','پرپشت']]],
 nose:['بینی',[['medium','متوسط'],['small','کوچک'],['large','درشت']]],
 mouth:['لب و دهان',[['neutral','خنثی'],['smile','لبخند'],['stern','جدی']]],
 beard:['ریش و سبیل',[['none','بدون'],['stubble','ته‌ریش'],['mustache','سبیل'],['short','کوتاه'],['full','پرپشت']]],
 mark:['نشانه‌ی صورت',[['none','ندارد'],['scar','زخم'],['mole','خال'],['freckles','کک‌مک']]],
 acc:['اکسسوری',[['none','ندارد'],['glasses','عینک'],['sunglasses','عینک آفتابی'],['monocle','تک‌عینک'],['earrings','گوشواره']]],
 hat:['کلاه',[['none','بدون'],['fedora','کلاه کلاسیک'],['flatcap','کلاه تخت']]],
 style:['پوشش',[['classic','کت‌وشلوار'],['formal','رسمی'],['hood','هودی']]],
 build:['هیکل',[['slim','لاغر'],['normal','متوسط'],['broad','چهارشانه']]]
};
const COL={
 skin:['رنگ پوست',['#f1d3b8','#e8b996','#d39d77','#b87d58','#93603f','#6f4429','#4d2f1d']],
 eyes:['رنگ چشم',['#3a2a1a','#5b3a1e','#3f6a8a','#4f7a4a','#6b6b72','#2a2a2a']],
 hair:['رنگ مو',['#0e0b0a','#171026','#3a2417','#6b422d','#9a6b3a','#c5a35b','#8b8b98','#c9c3b8']],
 outfit:['رنگ لباس',['#28252d','#1f2a3a','#3a1d22','#2f2a22','#3d3f44','#16222a','#4a3b2a','#6a1f2a']]
};
const DEF={gender:'male',face:'oval',hairStyle:'short',brow:'normal',nose:'medium',mouth:'neutral',beard:'none',mark:'none',acc:'none',hat:'none',style:'classic',build:'normal',skin:'#e8b996',hair:'#0e0b0a',outfit:'#28252d',eyes:'#3a2a1a'};
window.AV_DEF=DEF;window.AV_OPTS=OPT;window.AV_COLORS=COL;
let uid=0;
function sh(h,f){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);
  r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
const FACE={
 oval:'M120 38C158 38 172 70 170 106C168 150 150 188 120 192C90 188 72 150 70 106C68 70 82 38 120 38Z',
 square:'M120 40C160 40 172 68 171 108L168 152C166 178 148 192 120 193C92 192 74 178 72 152L69 108C68 68 80 40 120 40Z',
 round:'M120 40C164 40 178 74 176 112C174 160 152 192 120 193C88 192 66 160 64 112C62 74 76 40 120 40Z',
 long:'M120 34C156 34 168 68 166 108C164 156 148 198 120 204C92 198 76 156 74 108C72 68 84 34 120 34Z'
};
window.avatarSvg=function(a){
  a=Object.assign({},DEF,a||{});const F=a.gender==='female',I='av'+(++uid)+'_';
  const skin=a.skin,skD=sh(skin,-.38),skM=sh(skin,-.18),skL=sh(skin,.22),hair=a.hair,hD=sh(hair,-.5),hL=sh(hair,.38),cl=a.outfit,clD=sh(cl,-.5),clL=sh(cl,.22);
  const bw={slim:.9,normal:1,broad:1.1}[a.build]||1,sw=112*bw,face=FACE[a.face]||FACE.oval,chin=a.face==='long'?204:193;
  const fs=F?'translate(120 0) scale(.93 1) translate(-120 0)':'';
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" preserveAspectRatio="xMidYMin slice" role="img" aria-label="پرتره شخصیت">
<defs>
<radialGradient id="${I}bg" cx=".3" cy=".2" r=".95"><stop offset="0" stop-color="#4a3319"/><stop offset=".5" stop-color="#1b130c"/><stop offset="1" stop-color="#050403"/></radialGradient>
<linearGradient id="${I}sk" x1="0" x2="1"><stop offset="0" stop-color="${skL}"/><stop offset=".45" stop-color="${skin}"/><stop offset="1" stop-color="${skD}"/></linearGradient>
<linearGradient id="${I}nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sh(skin,-.62)}"/><stop offset="1" stop-color="${skM}"/></linearGradient>
<linearGradient id="${I}cl" x1="0" x2="1"><stop offset="0" stop-color="${clL}"/><stop offset=".5" stop-color="${cl}"/><stop offset="1" stop-color="${clD}"/></linearGradient>
<linearGradient id="${I}hr" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${hL}"/><stop offset=".5" stop-color="${hair}"/><stop offset="1" stop-color="${hD}"/></linearGradient>
<linearGradient id="${I}rim" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
<radialGradient id="${I}glow" cx=".28" cy=".25" r=".6"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
<radialGradient id="${I}vg" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
<linearGradient id="${I}hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".36"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<clipPath id="${I}fc"><path d="${face}"/></clipPath>
</defs>
<rect width="240" height="300" fill="url(#${I}bg)"/>`;
  // hood behind
  if(a.style==='hood')s+=`<path d="M120 18C170 18 196 56 194 112C192 160 200 200 214 236L26 236C40 200 48 160 46 112C44 56 70 18 120 18Z" fill="url(#${I}cl)"/><path d="M120 30C160 30 182 62 180 110C178 150 184 180 192 206L48 206C56 180 62 150 60 110C58 62 80 30 120 30Z" fill="${sh(cl,-.72)}"/>`;
  // back hair
  const back={long:`<path d="M62 92C48 150 52 230 70 268L110 252L130 252L170 268C188 230 192 150 178 92C174 36 66 36 62 92Z" fill="url(#${I}hr)"/>`,
   bob:`<path d="M62 96C54 140 58 182 78 202L108 192L132 192L162 202C182 182 186 140 178 96C174 40 66 40 62 96Z" fill="url(#${I}hr)"/>`,
   ponytail:`<path d="M166 84C206 92 214 150 194 206C186 160 178 128 166 112Z" fill="url(#${I}hr)"/>`}[a.hairStyle];
  if(back)s+=back;
  // body
  s+=`<g>
<path d="M${120-sw} 300C${120-sw} 252 ${120-sw+12} 228 ${120-64} 216L${120-30} 204L120 238L${120+30} 204L${120+64} 216C${120+sw-12} 228 ${120+sw} 252 ${120+sw} 300Z" fill="url(#${I}cl)"/>`;
  // neck
  s+=`<path d="M98 168C98 196 96 206 90 214C104 232 136 232 150 214C144 206 142 196 142 168Z" fill="url(#${I}nk)"/>`;
  if(F){ // neckline skin + collar
    s+=`<path d="M${120-64} 216L${120-30} 204L120 244L${120+30} 204L${120+64} 216C${120+40} 236 ${120-40} 236 ${120-64} 216Z" fill="${skM}"/><path d="M${120-30} 204L120 244L${120+30} 204" fill="none" stroke="${clD}" stroke-width="3"/>`;
    if(a.acc==='earrings')s+=`<path d="M92 214Q120 240 148 214" fill="none" stroke="#e9d7a8" stroke-width="2" stroke-dasharray="1.5 3.4" stroke-linecap="round"/>`;
  }else{
    s+=`<path d="M96 206L120 300L144 206L132 200L120 216L108 200Z" fill="#e9e1d1"/><path d="M96 206L120 300L120 216L108 200Z" fill="#cfc6b4" opacity=".6"/>`;
    if(a.style==='formal')s+=`<path d="M92 216L120 300L148 216L120 240Z" fill="${sh(cl,-.6)}" opacity=".9"/><path d="M104 214L120 230L136 214L136 226L120 236L104 226Z" fill="#e9e1d1"/><path d="M120 222L102 212L102 232ZM120 222L138 212L138 232Z" fill="#101010"/><circle cx="120" cy="222" r="4" fill="#161616"/>`;
    else if(a.style!=='hood')s+=`<path d="M118 214L106 212L112 226L120 296L128 226L134 212L122 214Z" fill="#7a1f2b"/><path d="M114 212L126 212L128 224L112 224Z" fill="#5d1621"/>`;
    s+=`<path d="M${120-64} 216L96 204L120 262L${120-58} 262Z" fill="${clL}" opacity=".5"/><path d="M${120+64} 216L144 204L120 262L${120+58} 262Z" fill="${clD}" opacity=".6"/>`;
  }
  s+=`<path d="M${120-sw+6} 300C${120-sw+6} 262 ${120-sw+18} 240 ${120-64} 226" fill="none" stroke="#ffd9a0" stroke-opacity=".12" stroke-width="3"/></g>`;
  // ears
  s+=`<g fill="${skM}"><ellipse cx="${F?73:68}" cy="120" rx="8" ry="15"/><ellipse cx="${F?167:172}" cy="120" rx="8" ry="15"/></g>`;
  if(a.acc==='earrings')s+=`<g fill="#e6c66b"><circle cx="${F?73:68}" cy="137" r="3.2"/><circle cx="${F?167:172}" cy="137" r="3.2"/><path d="M${F?73:68} 139v9" stroke="#e6c66b" stroke-width="1.6"/><path d="M${F?167:172} 139v9" stroke="#e6c66b" stroke-width="1.6"/></g>`;
  // face
  s+=`<g transform="${fs}"><path d="${face}" fill="url(#${I}sk)"/>
<g clip-path="url(#${I}fc)"><rect width="240" height="300" fill="url(#${I}rim)"/><ellipse cx="96" cy="120" rx="46" ry="70" fill="url(#${I}glow)"/>
<ellipse cx="120" cy="${chin-8}" rx="48" ry="16" fill="${skD}" opacity=".25"/><ellipse cx="86" cy="140" rx="12" ry="18" fill="${skD}" opacity=".1"/><ellipse cx="154" cy="140" rx="12" ry="18" fill="${skD}" opacity=".16"/></g></g>`;
  // beard (males)
  const bc=hair;
  if(!F){
    if(a.beard==='stubble')s+=`<g transform="${fs}"><path d="M72 116C70 160 86 190 120 194C154 190 170 160 168 116C160 136 150 146 138 152Q120 146 102 152C90 146 80 136 72 116Z" fill="${hD}" opacity=".34"/></g>`;
    if(a.beard==='short')s+=`<g transform="${fs}"><path d="M71 112C68 160 86 192 120 196C154 192 172 160 169 112C162 134 152 146 138 152Q120 144 102 152C88 146 78 134 71 112Z" fill="url(#${I}hr)" opacity=".94"/></g>`;
    if(a.beard==='full')s+=`<g transform="${fs}"><path d="M70 110C64 168 84 216 120 224C156 216 176 168 170 110C162 134 152 146 138 152Q120 142 102 152C88 146 78 134 70 110Z" fill="url(#${I}hr)"/><path d="M92 190Q120 206 148 190" fill="none" stroke="${hL}" stroke-opacity=".25" stroke-width="2"/></g>`;
    if(a.beard==='mustache')s+=`<path d="M98 162Q108 150 120 156Q132 150 142 162Q132 158 120 161Q108 158 98 162Z" fill="url(#${I}hr)"/>`;
  }
  // mouth
  const lip=F?'#a3283c':'#8a3a36';
  const M={neutral:{u:'M104 166Q112 161 120 163Q128 161 136 166',l:'M105 167Q120 178 135 167Q120 170 105 167Z'},
   smile:{u:'M102 164Q112 162 120 164Q128 162 138 164',l:'M104 166Q120 182 136 166Q120 172 104 166Z'},
   stern:{u:'M105 167Q112 163 120 165Q128 163 135 167',l:'M107 168Q120 174 133 168Q120 170 107 168Z'}}[a.mouth]||{};
  s+=`<g transform="${fs}"><path d="${M.l}" fill="${lip}" opacity="${F?.85:.55}"/><path d="${M.u}" fill="none" stroke="${F?'#7d1c2c':sh(skin,-.62)}" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="120" cy="${a.mouth==='smile'?184:180}" rx="10" ry="3" fill="${skD}" opacity=".18"/></g>`;
  if(F&&a.mouth!=='stern')s+=''; 
  // nose
  const ns={small:.85,medium:1,large:1.18}[a.nose]||1;
  s+=`<g transform="${fs} translate(120 146) scale(${ns}) translate(-120 -146)"><path d="M118 108C116 126 112 138 108 146Q120 156 132 146C128 138 124 126 122 108" fill="none" stroke="${skD}" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/><path d="M124 120C126 132 130 140 134 146" fill="none" stroke="${skD}" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/><ellipse cx="112.5" cy="148" rx="3.2" ry="2" fill="${sh(skin,-.7)}" opacity=".75"/><ellipse cx="127.5" cy="148" rx="3.2" ry="2" fill="${sh(skin,-.7)}" opacity=".75"/><path d="M116 106Q120 104 124 106" stroke="${skL}" stroke-opacity=".5" stroke-width="3" fill="none"/></g>`;
  // eyes + brows
  const bt={thin:1.7,normal:2.9,thick:4.8}[a.brow]||2.9,by=F?93:96;
  const eye=(x,m)=>`<g transform="translate(${x} 110) scale(${m} 1)"><ellipse cx="0" cy="-5" rx="17" ry="7" fill="${skD}" opacity=".3"/><path d="M-12 0Q0 -9 12 0Q0 8 -12 0Z" fill="#efe9df"/><circle cx="0" cy="-.5" r="5.4" fill="${a.eyes}"/><circle cx="0" cy="-.5" r="5.4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/><circle cx="0" cy="-.5" r="2.4" fill="#050505"/><circle cx="-1.8" cy="-2.4" r="1.3" fill="#fff" opacity=".9"/><path d="M-13 .4Q0 -10 13 .4" fill="none" stroke="${F?'#0a0706':hD}" stroke-width="${F?2.4:1.8}" stroke-linecap="round"/>${F?'<path d="M11 -2l4 -3M8 -4l3 -4" stroke="#0a0706" stroke-width="1.4" stroke-linecap="round"/>':''}<path d="M-10 3.5Q0 8.5 10 3.5" fill="none" stroke="${skD}" stroke-opacity=".5" stroke-width="1.2"/></g>`;
  const brow=(x,m)=>`<path transform="translate(${x} ${by}) scale(${m} 1)" d="M-14 4Q-2 ${F?-7:-5} 14 ${F?2:0}" fill="none" stroke="${hD}" stroke-width="${bt}" stroke-linecap="round"/>`;
  s+=`<g transform="${fs}">${eye(94,1)}${eye(146,-1)}${brow(94,1)}${brow(146,-1)}</g>`;
  // marks
  if(a.mark==='scar')s+=`<g transform="${fs}"><path d="M142 96L154 144" stroke="#c98a8a" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M142 96L154 144" stroke="${skD}" stroke-width="1" opacity=".6"/><g stroke="#c98a8a" stroke-width="1.2" opacity=".8"><path d="M139 108l7 1M141 118l7 1M144 128l7 1M146 137l7 1"/></g></g>`;
  if(a.mark==='mole')s+=`<circle cx="${F?142:147}" cy="150" r="2.3" fill="${sh(skin,-.7)}"/>`;
  if(a.mark==='freckles'){let d='';[[100,128],[106,132],[112,127],[128,127],[134,132],[140,128],[96,134],[144,134],[108,137],[132,137],[102,124],[138,124]].forEach(p=>d+=`<circle cx="${p[0]}" cy="${p[1]}" r="1.1"/>`);s+=`<g transform="${fs}" fill="${sh(skin,-.55)}" opacity=".55">${d}</g>`;}
  // front hair
  const H={
   short:`<path d="M68 112C58 58 88 28 124 28C160 28 180 58 172 112C170 88 162 74 148 66C130 76 102 74 88 62C78 74 70 92 68 112Z" fill="url(#${I}hr)"/><path d="M96 42Q124 30 150 44" stroke="${hL}" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`,
   slick:`<path d="M70 108C62 58 92 30 126 30C162 30 178 62 170 108C168 82 154 62 122 58C92 60 74 80 70 108Z" fill="url(#${I}hr)"/><path d="M86 56Q118 40 156 52M92 66Q124 50 162 64" stroke="${hL}" stroke-opacity=".5" stroke-width="2" fill="none"/>`,
   buzz:`<path d="M72 104C68 58 94 38 122 38C150 38 172 58 168 104C164 82 148 68 122 68C96 68 76 82 72 104Z" fill="${hair}" opacity=".78"/>`,
   curly:[ [74,92],[82,66],[100,48],[122,42],[144,48],[162,66],[170,92],[96,66],[122,60],[148,66] ].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${p[1]>80?13:17}" fill="url(#${I}hr)"/>`).join('')+`<path d="M84 76C98 70 146 70 160 76L160 90C140 80 100 80 84 90Z" fill="url(#${I}hr)"/>`,
   long:`<path d="M62 120C52 58 84 28 122 28C160 28 188 58 178 120C176 86 160 66 138 60C118 78 88 82 76 70C68 84 64 100 62 120Z" fill="url(#${I}hr)"/><path d="M90 44Q122 30 150 46" stroke="${hL}" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`,
   bob:`<path d="M60 122C52 56 86 28 124 28C160 28 190 56 180 122C178 88 162 68 134 62C112 80 86 82 74 70C66 84 62 102 60 122Z" fill="url(#${I}hr)"/>`,
   ponytail:`<path d="M70 108C62 58 92 30 126 30C162 30 178 62 170 108C168 82 154 62 122 58C92 60 74 80 70 108Z" fill="url(#${I}hr)"/><path d="M86 56Q118 40 156 52" stroke="${hL}" stroke-opacity=".5" stroke-width="2" fill="none"/>`
  }[a.hairStyle]||'';
  if(a.hairStyle!=='bald')s+=H;
  // eyewear
  const g=(x,r)=>`<rect x="${x-15}" y="${r}" width="30" height="21" rx="7"`;
  if(a.acc==='glasses')s+=`<g transform="${fs}" fill="#fff" fill-opacity=".07" stroke="#1a1410" stroke-width="2.4">${g(94,100)}/>${g(146,100)}/><path d="M109 108q11 -5 22 0" fill="none"/><path d="M79 108L70 106M161 108L170 106" fill="none"/></g>`;
  if(a.acc==='sunglasses')s+=`<g transform="${fs}"><rect x="78" y="99" width="32" height="23" rx="8" fill="#0b0b0d" stroke="#050505" stroke-width="2.4"/><rect x="130" y="99" width="32" height="23" rx="8" fill="#0b0b0d" stroke="#050505" stroke-width="2.4"/><path d="M110 106q10 -5 20 0" fill="none" stroke="#050505" stroke-width="2.4"/><path d="M78 106L70 104M162 106L170 104" stroke="#050505" stroke-width="2.4"/><path d="M84 104l9 -2M136 104l9 -2" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/></g>`;
  if(a.acc==='monocle')s+=`<g transform="${fs}"><circle cx="146" cy="110" r="15" fill="#fff" fill-opacity=".06" stroke="#d6b45f" stroke-width="2.4"/><path d="M158 120Q176 170 168 230" fill="none" stroke="#d6b45f" stroke-width="1.4" stroke-dasharray="2 2.2"/></g>`;
  // hats
  if(a.hat==='fedora'){const hc=sh(cl,-.62);s+=`<ellipse cx="120" cy="74" rx="108" ry="24" fill="${sh(hc,-.2)}"/><ellipse cx="120" cy="70" rx="108" ry="22" fill="${hc}"/><path d="M70 70C68 24 92 6 120 10C148 6 172 24 170 70C150 78 90 78 70 70Z" fill="${hc}"/><path d="M70 70C90 78 150 78 170 70L169 58C148 66 92 66 71 58Z" fill="${sh(cl,.0)}" opacity=".9"/><path d="M96 22Q120 14 144 22" stroke="${sh(hc,.3)}" stroke-width="3" fill="none" opacity=".6"/><path d="M120 10L120 22" stroke="${sh(hc,-.4)}" stroke-width="3" opacity=".6"/><rect x="40" y="82" width="160" height="44" fill="url(#${I}hs)" clip-path="url(#${I}fc)" opacity="0"/><ellipse cx="120" cy="100" rx="52" ry="30" fill="url(#${I}hs)" clip-path="url(#${I}fc)"/>`;}
  if(a.hat==='flatcap'){const hc=sh(cl,-.55);s+=`<path d="M62 76C64 34 96 24 128 28C162 32 178 52 176 78C150 70 100 66 62 76Z" fill="${hc}"/><path d="M62 76Q40 86 62 92Q110 80 176 82L176 78C150 70 100 66 62 76Z" fill="${sh(hc,-.25)}"/><path d="M98 36Q130 30 156 40" stroke="${sh(hc,.3)}" stroke-width="2" fill="none" opacity=".5"/><ellipse cx="120" cy="100" rx="52" ry="26" fill="url(#${I}hs)" clip-path="url(#${I}fc)" opacity=".8"/>`;}
  s+=`<rect width="240" height="300" fill="url(#${I}vg)"/></svg>`;
  return s;
};

/* ---------- UI (injected CSS, shared by index.html and login.html) ---------- */
const css=`.avb{direction:rtl;text-align:right}.avb-g{display:flex;gap:8px;margin-bottom:10px}.avb-g button{flex:1;padding:9px;border-radius:9px;border:1px solid #5a4526;background:#120d09;color:#cdbfa6;font:700 15px inherit;cursor:pointer}
.avb-g button.on{background:linear-gradient(#f0d48f,#b8893f);color:#1b1208;border-color:#f4dba0}.avb-t{display:flex;gap:6px;margin-bottom:8px;border-bottom:1px solid #3a2b17}.avb-t button{flex:1;padding:7px 4px;border:0;background:none;color:#a99a80;font:700 13px inherit;cursor:pointer;border-bottom:2px solid transparent}.avb-t button.on{color:#f4dba0;border-bottom-color:#d9b46a}
.avb-p{max-height:300px;overflow:auto;padding-inline-end:4px}.avb-r{margin-bottom:10px}.avb-r>b{display:block;font-size:12px;color:#b9ab92;font-weight:700;margin-bottom:4px}.avb-c{display:flex;flex-wrap:wrap;gap:5px}
.avb-c button{padding:4px 10px;border-radius:7px;border:1px solid #4a3a22;background:#120d09;color:#cdbfa6;font:inherit;font-size:13px;cursor:pointer}.avb-c button.on{border-color:#d9b46a;color:#f4dba0;background:#2a1d0f}
.avb-c .sw{width:28px;height:28px;padding:0;border-radius:50%;border:2px solid #3a2b17}.avb-c .sw.on{border-color:#f4dba0;box-shadow:0 0 0 2px #0a0706,0 0 0 4px #d9b46a}
.av-presets{margin:0 0 12px}.av-presets-title{display:block;color:#f4dba0;font-size:13px;margin:0 0 7px}.av-presets-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.av-preset{min-width:0;padding:5px 4px 6px;border:1px solid #4a3a22;border-radius:9px;background:#100b08;color:#cdbfa6;cursor:pointer;font:inherit;font-size:10px;line-height:1.4}.av-preset svg{display:block;width:100%;height:66px;object-fit:cover;border-radius:5px;margin-bottom:4px}.av-preset span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.av-preset:hover,.av-preset.on{border-color:#e4c47d;background:#2a1d0f;color:#f4dba0;box-shadow:0 0 0 1px #d9b46a55}@media(max-width:560px){.av-presets-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.av-preset svg{height:78px}}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);
const TABS=[['صورت',['face','brow','nose','mouth','mark','skin','eyes']],['مو و ریش',['hairStyle','beard','hair','hat','acc']],['پوشش',['style','build','outfit']]];
// Original preset designs inspired by classic mafia cinema aesthetics (not film character likenesses).
const PRESETS=[
 {id:'don',name:'دونِ کلاسیک',av:{gender:'male',face:'square',hairStyle:'slick',brow:'thick',nose:'large',mouth:'stern',beard:'mustache',mark:'none',acc:'none',hat:'fedora',style:'formal',build:'broad',skin:'#d39d77',hair:'#171026',outfit:'#171719',eyes:'#3a2a1a'}},
 {id:'heir',name:'وارث خانواده',av:{gender:'male',face:'oval',hairStyle:'short',brow:'normal',nose:'medium',mouth:'stern',beard:'none',mark:'none',acc:'none',hat:'none',style:'classic',build:'normal',skin:'#e8b996',hair:'#0e0b0a',outfit:'#24232a',eyes:'#3a2a1a'}},
 {id:'consigliere',name:'مشاور',av:{gender:'male',face:'long',hairStyle:'slick',brow:'thin',nose:'medium',mouth:'neutral',beard:'mustache',mark:'none',acc:'glasses',hat:'fedora',style:'formal',build:'slim',skin:'#b87d58',hair:'#3a2417',outfit:'#29251f',eyes:'#5b3a1e'}},
 {id:'capo',name:'کاپیتان',av:{gender:'male',face:'square',hairStyle:'buzz',brow:'thick',nose:'large',mouth:'stern',beard:'stubble',mark:'scar',acc:'none',hat:'flatcap',style:'classic',build:'broad',skin:'#93603f',hair:'#0e0b0a',outfit:'#20242a',eyes:'#2a2a2a'}},
 {id:'lady',name:'بانوی خانواده',av:{gender:'female',face:'oval',hairStyle:'bob',brow:'normal',nose:'small',mouth:'neutral',beard:'none',mark:'none',acc:'earrings',hat:'none',style:'formal',build:'normal',skin:'#e8b996',hair:'#171026',outfit:'#3a1d22',eyes:'#3a2a1a'}}
];
window.buildAvatarFields=function(box,cur,onchange){
  const v=Object.assign({},DEF,cur||{});box.replaceChildren();box.className='avb';
  const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
  const presets=mk('div','av-presets'),presetTitle=mk('b','av-presets-title','پروفایل‌های آماده آکادمی');
  const presetGrid=mk('div','av-presets-grid');
  PRESETS.forEach(p=>{const b=mk('button','av-preset','');b.type='button';b.setAttribute('aria-label',p.name);b.innerHTML=avatarSvg(p.av)+`<span>${p.name}</span>`;b.onclick=()=>{Object.assign(v,DEF,p.av);draw();fire();presetGrid.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));};presetGrid.append(b);});
  presets.append(presetTitle,presetGrid);
  const gen=mk('div','avb-g'),tabs=mk('div','avb-t'),pane=mk('div','avb-p');
  const get=()=>Object.assign({},v);const fire=()=>onchange&&onchange(get());
  let tab=0;
  function draw(){
    gen.replaceChildren();[['male','مرد'],['female','زن']].forEach(([k,t])=>{const b=mk('button',v.gender===k?'on':'',t);b.type='button';b.onclick=()=>{if(v.gender===k)return;v.gender=k;if(k==='female'){v.beard='none';if(['short','buzz','slick','curly'].includes(v.hairStyle))v.hairStyle='long';}else if(['long','bob','ponytail'].includes(v.hairStyle))v.hairStyle='short';draw();fire();};gen.append(b);});
    tabs.replaceChildren();TABS.forEach(([t],i)=>{const b=mk('button',i===tab?'on':'',t);b.type='button';b.onclick=()=>{tab=i;draw();};tabs.append(b);});
    pane.replaceChildren();
    for(const k of TABS[tab][1]){
      if(k==='beard'&&v.gender==='female')continue;
      const row=mk('div','avb-r'),ch=mk('div','avb-c');
      if(OPT[k]){row.append(mk('b','',OPT[k][0]));for(const [val,lab] of OPT[k][1]){const b=mk('button',v[k]===val?'on':'',lab);b.type='button';b.onclick=()=>{v[k]=val;draw();fire();};ch.append(b);}}
      else{row.append(mk('b','',COL[k][0]));for(const c of COL[k][1]){const b=mk('button','sw'+(v[k]===c?' on':''));b.type='button';b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>{v[k]=c;draw();fire();};ch.append(b);}}
      row.append(ch);pane.append(row);
    }
  }
  draw();box.append(presets,gen,tabs,pane);
  return get;
};

/* ---------- profile photo: crop square, shrink, JPEG base64 (<~52KB) ---------- */
window.photoFromFile=function(file){
  return new Promise((res,rej)=>{
    if(!file||!/^image\//.test(file.type))return rej(new Error('فقط فایل عکس انتخاب کن'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      try{const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),m=Math.min(img.width,img.height);
        x.fillStyle='#111';x.fillRect(0,0,S,S);x.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,S,S);
        let q=.88,b64='';do{b64=c.toDataURL('image/jpeg',q).split(',')[1];q-=.1;}while(b64.length>66000&&q>.2);
        URL.revokeObjectURL(url);b64.length>69000?rej(new Error('عکس خیلی سنگین است')):res(b64);}catch(e){rej(e);}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('عکس خوانده نشد'));};img.src=url;
  });
};
})();
