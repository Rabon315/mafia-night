(()=>{
let seen;try{seen=sessionStorage.getItem('intro')}catch{}
if(seen||location.hash||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
try{sessionStorage.setItem('intro','1')}catch{}
const o=document.createElement('div');o.id='intro';
o.innerHTML=`<style>
#intro{position:fixed;inset:0;z-index:10000;background:#000;overflow:hidden;display:grid;place-items:center;text-align:center;cursor:pointer;color:#f2f2f2;font-family:Vazirmatn,Tahoma,sans-serif;transition:opacity .8s}
#intro .ph{position:absolute;inset:0;background:url(assets/hero-poster.jpg) center 20%/cover;filter:grayscale(1);opacity:0;animation:ph 6s 1.6s forwards}
#intro i{position:absolute;left:0;right:0;height:11vh;background:#000;z-index:2;border-color:#9b1c2c;border-style:solid;border-width:0}
#intro i:first-of-type{top:0;border-bottom-width:2px}#intro i:last-of-type{bottom:0;border-top-width:2px}
#intro p,#intro h1{position:absolute;margin:0;opacity:0}
#intro p{font-size:clamp(20px,4vw,34px);animation:say 1.8s .2s}
#intro h1{bottom:17vh;width:100%;direction:ltr;font:400 clamp(46px,11vw,130px)/1 Limelight,serif;text-shadow:0 6px 30px #000,0 0 40px #9b1c2c;animation:slam .7s 3.2s cubic-bezier(.2,1.6,.4,1) forwards}
#intro small{position:absolute;bottom:3vh;z-index:3;color:#aaa}
@keyframes say{25%,75%{opacity:1;letter-spacing:0}}
@keyframes ph{25%{opacity:.85}from{scale:1.25}to{opacity:.8;scale:1}}
@keyframes slam{from{opacity:0;scale:2.6}to{opacity:1;scale:1}}
</style><div class="ph"></div><i></i><p>Rabon &amp; Amir تقدیم می‌کنند</p><h1>MAFIA<br>ACADEMY</h1><small>برای رد کردن بزن</small><i></i>`;
document.body.append(o);
const end=()=>{o.style.opacity=0;o.style.pointerEvents='none';setTimeout(()=>o.remove(),800)};
o.onclick=end;addEventListener('keydown',end,{once:true});setTimeout(end,6200);
})();
