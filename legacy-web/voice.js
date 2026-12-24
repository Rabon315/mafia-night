// Real WebRTC voice: mesh of RTCPeerConnections inside one room, signaling over the realtime WebSocket.
// Rule: whoever enters voice LATER sends the offers to everyone already in voice (so there is never a duplicate/glare).
const $=id=>document.getElementById(id);
const net=()=>window.academyNet;
if(!$('voiceDock')){console.warn('Voice dock missing; voice UI not mounted');}
const pcs=new Map(),members=new Map();
let stream=null,track=null,joined=false,muted=false,ptt=matchMedia('(pointer:fine)').matches,held=false,roomCode='',ctx=null,stopLocal=null;
let locked='';
let ice=[{urls:'stun:stun.l.google.com:19302'}];
const mk=(tag,text,p={})=>Object.assign(document.createElement(tag),{textContent:text,...p});

const box=mk('section','',{id:'voice'});
box.innerHTML='<div class="vtitle"><b>گفت‌وگوی صوتی</b><span id="vstat">خاموش</span></div><div id="vbtns"></div><div id="vlist"></div><div id="verr"></div><div id="vaudio" hidden></div>';
const dock=$('voiceDock')||document.body;dock.append(box);
const btn=(id,text,fn)=>{const b=mk('button',text,{id});b.onclick=fn;$('vbtns').append(b);return b;};
const touch=matchMedia('(pointer:coarse)').matches;
const bJoin=btn('vjoin','ورود به ویس',()=>{if(!joined)return join(false);if(touch&&track){muted=!muted;apply();}else leave();});
const bLeave=btn('vleave','خروج از ویس',()=>leave());bLeave.hidden=true;
const bSound=btn('vsound','🔊 فعال‌کردن صدا',()=>unlock());bSound.hidden=true;
function unlock(){ctx?.resume();for(const r of pcs.values())r.audio?.play().then(()=>bSound.hidden=true).catch(()=>{});}
addEventListener('pointerdown',unlock);
const bMute=btn('vmute','قطع میکروفون',()=>{muted=!muted;apply();});
const bListen=btn('vlisten','فقط شنیدن',()=>join(true));bListen.hidden=true;
const lblPtt=mk('label','');lblPtt.style.margin='0 6px';
const cPtt=mk('input','',{type:'checkbox',id:'vptt',checked:ptt});cPtt.onchange=()=>{ptt=cPtt.checked;held=false;apply();};
lblPtt.append(cPtt,' Push-to-Talk (نگه‌داشتن B)');$('vbtns').append(lblPtt);
const bHold=btn('vhold','نگه دار و صحبت کن',()=>{});bHold.hidden=true;bHold.style.touchAction='none';
const setHeld=v=>{if(held===v)return;held=v;apply();};
bHold.addEventListener('pointerdown',e=>{bHold.setPointerCapture(e.pointerId);setHeld(true);});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>bHold.addEventListener(ev,()=>setHeld(false)));
addEventListener('keydown',e=>{if(e.code==='KeyB'&&ptt&&joined&&!e.repeat&&!document.activeElement?.matches('input:not([type=checkbox]),textarea,select,[contenteditable=true]'))setHeld(true);});
addEventListener('keyup',e=>{if(e.code==='KeyB')setHeld(false);});
addEventListener('blur',()=>setHeld(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden)setHeld(false);});
addEventListener('pagehide',()=>stopMedia());

const err=t=>$('verr').textContent=t||'';
function render(){
  $('vstat').textContent=locked?locked:!joined?'خاموش':(net()?.ready()?'متصل':'قطع شد؛ در حال اتصال مجدد…');
  bJoin.textContent=!joined?(touch?'🎙 روشن‌کردن میکروفون':'ورود به ویس'):touch&&track?(muted?'🎙 روشن‌کردن میکروفون':'🔇 خاموش‌کردن میکروفون'):'خروج از ویس';
  bLeave.hidden=!(joined&&touch&&track);
  bMute.hidden=!joined||!track||touch;bMute.textContent=muted?'روشن‌کردن میکروفون':'قطع میکروفون';
  bHold.hidden=!(joined&&track&&ptt);bHold.style.background=held?'var(--blood)':'';
  const rows=[];const me=net()?.name();
  const row=(n,m,st)=>{const d=mk('div',(m.speaking?'🟢 ':'⚪ ')+n+(n===me?' (تو)':'')+(m.muted?' 🔇 میکروفون خاموش':'')+(m.ptt?' | PTT'+(m.held?' (در حال صحبت)':''):'')+(st?' | '+st:''));
    if(n!==me){const a=pcs.get(n)?.audio;if(a){const b=mk('button',a.muted?'باز‌کردن صدا':'بی‌صدا',{onclick:()=>{a.muted=!a.muted;render();}});b.style.cssText='padding:0 8px;margin:0 8px';d.append(b);}}
    return d;};
  if(joined)rows.push(row(me,{...members.get(me),muted:muted||!track,ptt,held,speaking:members.get(me)?.speaking},track?'':'فقط شنونده'));
  for(const [n,m] of members)if(n!==me&&m.on)rows.push(row(n,m,pcs.get(n)?.state||'در انتظار'));
  $('vlist').replaceChildren(...rows);
}
const faultText=e=>!navigator.mediaDevices?'مرورگر به HTTPS نیاز دارد (یا از localhost باز کن).':
  e.name==='NotAllowedError'||e.name==='SecurityError'?'دسترسی میکروفون داده نشد. مجوز را در تنظیمات مرورگر فعال کن.':
  e.name==='NotFoundError'?'میکروفونی پیدا نشد.':e.name==='NotReadableError'?'میکروفون در برنامه‌ی دیگری در حال استفاده است.':'خطای میکروفون: '+e.name;

function watch(s,cb){
  ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
  const an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(s).connect(an);
  const buf=new Uint8Array(an.fftSize);let on=false,quiet=0;
  const t=setInterval(()=>{an.getByteTimeDomainData(buf);let sum=0;for(const v of buf)sum+=(v-128)**2;
    const loud=Math.sqrt(sum/buf.length)>5;quiet=loud?0:quiet+1;const v=loud||(on&&quiet<4);if(v!==on){on=v;cb(on);}},100);
  return ()=>{clearInterval(t);if(on)cb(false);};
}
const speaking=(n,on)=>{const m=members.get(n)||{};m.speaking=on;members.set(n,m);net()?.speaking(n,on);render();};
const sig=(to,data)=>net()?.send({t:'sig',to,data});
const pushState=()=>net()?.send({t:'voice',on:true,muted:muted||!track||!!locked,ptt});

function apply(){ // the ONLY place that decides whether the microphone sends anything
  if(track)track.enabled=joined&&!locked&&!muted&&(!ptt||held);
  if(joined)pushState();
  net()?.send({t:'spk',on:!!(ptt&&held&&!locked)});
  render();
}
async function join(listenOnly){
  err('');
  if(joined)return;
  if(!net()?.ready()){
    const online=navigator.onLine;
    return err(online
      ? 'اتصال سرور بلادرنگ بازی برقرار نیست. آدرس RT_URL و سرویس Realtime در Render باید بررسی و Deploy شوند.'
      : 'اتصال اینترنت دستگاه قطع است. بعد از وصل‌شدن اینترنت دوباره تلاش کن.');
  }
  if(!listenOnly){
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
    catch(e){err(faultText(e));bListen.hidden=false;return;}
    track=stream.getAudioTracks()[0];track.enabled=false;track.onended=()=>leave();
    stopLocal=watch(stream,on=>{speaking(net().name(),on);net()?.send({t:'spk',on});});
  }
  bListen.hidden=true;joined=true;roomCode=roomCode||'';
  if(ctx?.state==='suspended')ctx.resume();
  apply();
}
function stopMedia(){
  stopLocal?.();stopLocal=null;
  stream?.getTracks().forEach(t=>t.stop());stream=track=null;
}
function leave(){
  const was=joined;joined=false;held=false;
  for(const n of [...pcs.keys()])close(n);
  stopMedia();members.delete(net()?.name());
  if(was)net()?.send({t:'voice',on:false});
  net()?.send({t:'spk',on:false});
  render();
}
function close(n){
  const r=pcs.get(n);if(!r)return;pcs.delete(n);
  clearTimeout(r.dt);r.stop?.();r.audio?.remove();r.pc.onicecandidate=r.pc.ontrack=r.pc.oniceconnectionstatechange=null;r.pc.close();
  speaking(n,false);
}
async function connect(n,initiator,retry=0){
  close(n);
  const pc=new RTCPeerConnection({iceServers:ice});
  const r={pc,initiator,retry,pending:[],ready:false,audio:null,state:'connecting'};pcs.set(n,r);
  if(track)pc.addTrack(track,stream);else if(initiator)pc.addTransceiver('audio',{direction:'recvonly'});
  pc.onicecandidate=e=>e.candidate&&sig(n,{k:'ice',c:e.candidate.toJSON()});
  pc.ontrack=e=>{
    const s=e.streams[0]||new MediaStream([e.track]);
    const a=mk('audio','',{autoplay:true,playsInline:true});a.srcObject=s;$('vaudio').append(a);r.audio=a;a.play?.().catch(()=>{bSound.hidden=false;});
    r.stop=watch(s,on=>speaking(n,on));render();
  };
  pc.oniceconnectionstatechange=()=>{
    const st=r.state=pc.iceConnectionState;clearTimeout(r.dt);render();
    if(st==='connected'||st==='completed')r.retry=0;
    if(st==='failed')fail(n);
    if(st==='disconnected')r.dt=setTimeout(()=>pcs.get(n)===r&&pc.iceConnectionState==='disconnected'&&fail(n),5000);
  };
  if(initiator){await pc.setLocalDescription(await pc.createOffer());sig(n,{k:'offer',sdp:pc.localDescription.sdp});}
  return r;
}
function fail(n){
  const r=pcs.get(n);if(!r||!joined)return;
  const {initiator,retry}=r;close(n);
  if(!ice.some(s=>String(s.urls).includes('turn')))err('اتصال صوتی مستقیم برقرار نشد. روی این شبکه به سرور TURN نیاز است.');
  if(initiator){if(retry<5)setTimeout(()=>joined&&members.get(n)?.on&&!pcs.has(n)&&connect(n,true,retry+1),1000*2**retry);}
  else sig(n,{k:'retry'}); // the offerer owns reconnection
}
async function onSig(from,d){
  if(!joined)return;
  try{
    if(d.k==='offer'){
      const r=await connect(from,false);
      await r.pc.setRemoteDescription({type:'offer',sdp:d.sdp});r.ready=true;
      for(const c of r.pending)await r.pc.addIceCandidate(c);r.pending=[];
      await r.pc.setLocalDescription(await r.pc.createAnswer());sig(from,{k:'answer',sdp:r.pc.localDescription.sdp});
    }else{
      const r=pcs.get(from);if(!r)return;
      if(d.k==='answer'&&r.initiator&&!r.ready){await r.pc.setRemoteDescription({type:'answer',sdp:d.sdp});r.ready=true;for(const c of r.pending)await r.pc.addIceCandidate(c);r.pending=[];}
      else if(d.k==='ice'){r.ready?await r.pc.addIceCandidate(d.c):r.pending.push(d.c);}
      else if(d.k==='retry'&&r.initiator){close(from);connect(from,true,r.retry+1);}
    }
  }catch(e){console.warn('voice signaling',e);}
}
addEventListener('mn-rt',async e=>{
  const m=e.detail;
  if(m.t==='init'){
    members.clear();for(const p of m.peers)if(p.voice)members.set(p.name,p.voice);
    for(const n of [...pcs.keys()])close(n);
    if(joined)pushState(); // reconnect: rejoin voice, the server then lists who to call
    render();
  }else if(m.t==='closed'){for(const n of [...pcs.keys()])close(n);render();}
  else if(m.t==='vok'){
    if(m.on&&joined){ice=m.ice||ice;for(const n of m.peers)if(!pcs.has(n))connect(n,true).catch(console.warn);}
    render();
  }else if(m.t==='v'){
    const old=members.get(m.name)||{};members.set(m.name,{...old,on:m.on,muted:m.muted,ptt:m.ptt});
    if(!m.on||old.on!==m.on)close(m.name); // fresh entry: they will offer to us
    render();
  }else if(m.t==='spk'){const o=members.get(m.name)||{};members.set(m.name,{...o,held:m.on});render();}
  else if(m.t==='leave'){close(m.name);members.delete(m.name);render();}
  else if(m.t==='sig')onSig(m.from,m.data);
});
addEventListener('mn-room',e=>{const g=e.detail.room?.game,l=!g||g.winner?'':!g.alive?'تو حذف شده‌ای':g.phase==='night'?'شب است؛ میکروفون‌ها بسته‌اند':'';
  if(l!==locked){locked=l;apply();}
  const r=e.detail.room;const c=r?r.code:'';if(roomCode&&c!==roomCode&&joined)leave();roomCode=c;});
window.voiceDebug={joined:()=>joined,peers:()=>[...pcs.keys()],states:()=>Object.fromEntries([...pcs].map(([n,r])=>[n,r.pc.iceConnectionState])),
  track:()=>track&&{enabled:track.enabled,state:track.readyState},ice:()=>ice,
  async stats(){const o={};for(const [n,r] of pcs){let rx=0,en=0;(await r.pc.getStats()).forEach(s=>{if(s.type==='inbound-rtp'&&s.kind==='audio'){rx=s.bytesReceived;en=s.totalAudioEnergy||0;}});o[n]={bytes:rx,energy:en};}return o;},
  listenOnlyJoin:()=>join(true)};
render();
