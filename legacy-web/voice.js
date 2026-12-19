/* MAFIA ACADEMY — upgraded WebRTC voice client.
 * Keeps the existing room-authenticated WebSocket signaling protocol.
 * Mesh is retained for compatibility; an SFU is required for larger rooms.
 */
const $=id=>document.getElementById(id);
const net=()=>window.academyNet;
const pcs=new Map(),members=new Map(),levels=new Map();
let stream=null,track=null,joined=false,muted=false,ptt=false,held=false,roomCode='',ctx=null,stopLocal=null;
let ice=[{urls:'stun:stun.l.google.com:19302'}],statsTimer=null,devices=[],selectedInput='',selectedOutput='';
const mk=(tag,text,p={})=>Object.assign(document.createElement(tag),{textContent:text,...p});
const box=mk('section','',{id:'voice'});
box.style.cssText='margin:14px 0;padding:16px;border:1px solid #8066a8;border-radius:18px;background:linear-gradient(145deg,#241a3a,#100c19);color:#f4edf9;box-shadow:0 12px 32px #0005';
box.innerHTML=`<style>
#voice .vhead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}#voice .vtitle{font-size:1.12rem;font-weight:800}#voice .vstatus{font-size:.82rem;color:#cbb8e8}#voice .vcontrols{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#voice button,#voice select{font:inherit;border:1px solid #8066a8;border-radius:10px;padding:8px 11px;background:#302342;color:#fff}#voice button:disabled{opacity:.5}#voice button.primary{background:#65428b}#voice button.danger{background:#702e48}#voice .vgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px}#voice .vcard{padding:10px;border:1px solid #59476e;border-radius:12px;background:#ffffff09;min-width:0}#voice .vcard.speaking{border-color:#57d69a;box-shadow:0 0 0 1px #57d69a55}#voice .vmeta{font-size:.78rem;color:#cbb8e8;margin-top:5px;line-height:1.7}#voice .vsettings{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:12px;padding:12px;border:1px solid #59476e;border-radius:12px}#voice .vsettings label{display:grid;gap:5px;font-size:.84rem;color:#e5d9f1}#voice select{width:100%;min-width:0}#voice input[type=range]{width:100%}#voice .vnotice{color:#ffd58b;font-size:.84rem;margin-top:8px;white-space:pre-wrap}#voice .vsmall{font-size:.76rem;color:#b9a9cb}#voice .vbar{height:5px;border-radius:5px;background:#ffffff18;overflow:hidden;margin-top:7px}#voice .vbar i{display:block;height:100%;width:0;background:#57d69a;transition:width .12s}
</style>
<div class="vhead"><div><div class="vtitle">🎙 اتاق گفت‌وگوی صوتی</div><div class="vstatus" id="vstat">آماده اتصال</div></div><div class="vsmall" id="vsummary">کیفیت صدا و وضعیت شبکه پس از اتصال نمایش داده می‌شود.</div></div>
<div class="vcontrols" id="vbtns"></div>
<div class="vsettings" id="vsettings" hidden>
<label>🎤 ورودی میکروفون<select id="vinput"><option value="">میکروفون پیش‌فرض</option></select></label>
<label>🔊 خروجی صدا<select id="voutput"><option value="">خروجی پیش‌فرض</option></select></label>
<label>حساسیت نمایش فعالیت صدا<input id="vsensitivity" type="range" min="2" max="18" value="5"><span class="vsmall">فقط برای نشانگر صحبت‌کردن</span></label>
<label>بلندی صدای دریافتی<input id="vvolume" type="range" min="0" max="100" value="100"></label>
<div><label><input id="vecho" type="checkbox" checked> حذف اکو</label><label><input id="vnoise" type="checkbox" checked> کاهش نویز</label><label><input id="vgain" type="checkbox" checked> تنظیم خودکار بلندی میکروفون</label></div>
<div><button id="vrefresh" type="button">بازخوانی دستگاه‌ها</button> <button id="vmictest" type="button">آزمایش میکروفون</button></div>
</div>
<div class="vgrid" id="vlist"></div><div class="vnotice" id="verr" role="status" aria-live="polite"></div><div id="vaudio" hidden></div>`;
const anchor=$('academy3d');if(anchor)anchor.after(box);else document.body.append(box);
const controls=$('vbtns');
const btn=(id,text,fn,cls='')=>{const b=mk('button',text,{id,type:'button'});if(cls)b.className=cls;b.onclick=fn;controls.append(b);return b;};
const bJoin=btn('vjoin','ورود به ویس',()=>joined?leave():join(false),'primary');
const bListen=btn('vlisten','فقط شنیدن',()=>join(true));
const bMute=btn('vmute','قطع میکروفون',()=>{muted=!muted;apply();});
const bSettings=btn('vsettingsbtn','تنظیمات صدا ⚙',()=>{const p=$('vsettings');p.hidden=!p.hidden;if(!p.hidden)refreshDevices();});
const bHold=btn('vhold','نگه دار و صحبت کن',()=>{});bHold.hidden=true;bHold.style.touchAction='none';
const lblPtt=mk('label','');const cPtt=mk('input','',{type:'checkbox',id:'vptt'});cPtt.onchange=()=>{ptt=cPtt.checked;held=false;apply();};lblPtt.append(cPtt,' Push-to-Talk');controls.append(lblPtt);
const setHeld=v=>{if(held===v)return;held=v;apply();};
bHold.addEventListener('pointerdown',e=>{e.preventDefault();bHold.setPointerCapture(e.pointerId);setHeld(true);});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>bHold.addEventListener(ev,()=>setHeld(false)));
addEventListener('keydown',e=>{if(e.code==='KeyV'&&ptt&&joined&&!e.repeat&&!document.activeElement?.matches('input:not([type=checkbox]),textarea,select,button'))setHeld(true);});
addEventListener('keyup',e=>{if(e.code==='KeyV')setHeld(false);});
addEventListener('blur',()=>setHeld(false));
$('vinput').onchange=()=>changeInput($('vinput').value);
$('voutput').onchange=()=>changeOutput($('voutput').value);
$('vvolume').oninput=()=>{const v=Number($('vvolume').value)/100;for(const r of pcs.values())if(r.audio)r.audio.volume=v;};
$('vrefresh').onclick=refreshDevices;
$('vmictest').onclick=async()=>{if(!stream)return err('برای آزمایش میکروفون ابتدا وارد ویس شو.');if(ctx?.state==='suspended')await ctx.resume();err('میکروفون فعال است؛ نشانگر سبز کنار نام خودت باید با صحبت‌کردن حرکت کند.');};
const err=t=>$('verr').textContent=t||'';
const faultText=e=>!navigator.mediaDevices?'برای دسترسی به میکروفون، صفحه باید روی HTTPS یا localhost باز شود.':
  e.name==='NotAllowedError'||e.name==='SecurityError'?'دسترسی میکروفون داده نشد. مجوز سایت را در تنظیمات مرورگر فعال کن.':
  e.name==='NotFoundError'?'میکروفونی پیدا نشد.':e.name==='NotReadableError'?'میکروفون در برنامه‌ی دیگری در حال استفاده است.':'خطای میکروفون: '+e.name;
function quality(r){const s=r.stats||{};if(r.state!=='connected'&&r.state!=='completed')return r.state||'در انتظار';if(s.loss!=null&&s.rtt!=null){if(s.loss>8||s.rtt>350)return 'ضعیف';if(s.loss>3||s.rtt>180)return 'متوسط';return 'خوب';}return 'متصل';}
function render(){
 $('vstat').textContent=!joined?'خاموش':(net()?.ready()?'متصل به اتاق':'ارتباط بازی قطع شد؛ تلاش برای اتصال مجدد');
 bJoin.textContent=joined?'خروج از ویس':'ورود به ویس';bMute.hidden=!joined||!track;bMute.textContent=muted?'روشن‌کردن میکروفون':'قطع میکروفون';bHold.hidden=!(joined&&track&&ptt);bHold.className=held?'danger':'';bListen.hidden=joined;
 const rows=[],me=net()?.name();
 const row=(n,m,r)=>{const d=mk('article','',{className:'vcard'+(m.speaking?' speaking':'')});const top=mk('div',(m.speaking?'🟢 ':'⚪ ')+n+(n===me?' (تو)':''));top.style.fontWeight='700';d.append(top);
  const meta=mk('div','',{className:'vmeta'});meta.textContent=(m.muted?'🔇 میکروفون خاموش':'🎙 میکروفون '+(m.on?'فعال':'خاموش'))+(m.ptt?' · Push-to-talk':'')+(r?' · '+quality(r):'');d.append(meta);
  if(r?.stats){const s=r.stats;const details=mk('div',`RTT ${s.rtt??'—'} ms · Jitter ${s.jitter??'—'} ms · افت بسته ${s.loss??'—'}%` ,{className:'vsmall'});d.append(details);}
  if(n!==me&&r?.audio){const line=mk('div','',{className:'vcontrols'});const b=mk('button',r.audio.muted?'فعال‌کردن صدا':'بی‌صدا');b.onclick=()=>{r.audio.muted=!r.audio.muted;render();};line.append(b);const vol=mk('input','',{type:'range',min:'0',max:'100',value:String(Math.round(r.audio.volume*100)),title:'بلندی صدای این بازیکن'});vol.oninput=()=>r.audio.volume=Number(vol.value)/100;line.append(vol);d.append(line);}
  const bar=mk('div','',{className:'vbar'}),fill=mk('i','');fill.style.width=(m.speaking?'100%':'0');bar.append(fill);d.append(bar);return d;};
 if(joined)rows.push(row(me,{...members.get(me),muted:muted||!track,ptt,held,speaking:members.get(me)?.speaking,on:true},null));
 for(const [n,m] of members)if(n!==me&&m.on)rows.push(row(n,m,pcs.get(n)));
 $('vlist').replaceChildren(...rows);$('vsummary').textContent=joined?`${pcs.size} اتصال صوتی · Mesh P2P · آمار زنده`:'برای شروع، ورود به ویس را انتخاب کن.';
}
function watch(s,cb){
 try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();const an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(s).connect(an);const buf=new Uint8Array(an.fftSize);let on=false,quiet=0;
  const t=setInterval(()=>{an.getByteTimeDomainData(buf);let sum=0;for(const v of buf)sum+=(v-128)**2;const loud=Math.sqrt(sum/buf.length)>Number($('vsensitivity')?.value||5);quiet=loud?0:quiet+1;const v=loud||(on&&quiet<4);if(v!==on){on=v;cb(on);}},100);
  return ()=>{clearInterval(t);if(on)cb(false);};
 }catch{return ()=>{};}
}
const speaking=(n,on)=>{const m=members.get(n)||{};m.speaking=on;members.set(n,m);net()?.speaking(n,on);render();};
const sig=(to,data)=>net()?.send({t:'sig',to,data});
const pushState=()=>net()?.send({t:'voice',on:true,muted:muted||!track,ptt});
function apply(){if(track)track.enabled=joined&&!muted&&(!ptt||held);if(joined)pushState();net()?.send({t:'spk',on:!!(ptt&&held)});render();}
async function audioConstraints(deviceId){return {echoCancellation:$('vecho').checked,noiseSuppression:$('vnoise').checked,autoGainControl:$('vgain').checked,channelCount:1,sampleRate:48000,...(deviceId?{deviceId:{exact:deviceId}}:{})};}
async function join(listenOnly){
 err('');if(joined)return;if(!net()?.ready())return err('به سرور بازی وصل نیستی.');
 if(!listenOnly){try{stream=await navigator.mediaDevices.getUserMedia({audio:await audioConstraints(selectedInput)});}catch(e){err(faultText(e));return;}
  track=stream.getAudioTracks()[0];track.enabled=false;track.onended=()=>leave();stopLocal=watch(stream,on=>speaking(net().name(),on));
 }
 joined=true;if(ctx?.state==='suspended')await ctx.resume().catch(()=>{});await refreshDevices();apply();startStats();
}
async function changeInput(id){selectedInput=id;if(!joined||!track)return;try{const next=await navigator.mediaDevices.getUserMedia({audio:await audioConstraints(id)});const nt=next.getAudioTracks()[0];nt.enabled=track.enabled;for(const r of pcs.values()){const sender=r.pc.getSenders().find(s=>s.track?.kind==='audio');if(sender)await sender.replaceTrack(nt);}stopLocal?.();stream.getTracks().forEach(t=>t.stop());stream=next;track=nt;track.onended=()=>leave();stopLocal=watch(stream,on=>speaking(net().name(),on));apply();err('میکروفون تغییر کرد.');}catch(e){err(faultText(e));}}
async function changeOutput(id){selectedOutput=id;for(const r of pcs.values())if(r.audio&&typeof r.audio.setSinkId==='function'){try{await r.audio.setSinkId(id||'default');}catch(e){err('تغییر خروجی صدا در این مرورگر پشتیبانی نشد.');}}}
async function refreshDevices(){if(!navigator.mediaDevices?.enumerateDevices)return;try{devices=await navigator.mediaDevices.enumerateDevices();const fill=(id,kind,selected)=>{const el=$(id),old=selected||el.value;el.replaceChildren(mk('option',kind==='audioinput'?'میکروفون پیش‌فرض':'خروجی پیش‌فرض',{value:''}));devices.filter(d=>d.kind===kind).forEach((d,i)=>el.append(mk('option',d.label||`${kind==='audioinput'?'میکروفون':'خروجی'} ${i+1}`,{value:d.deviceId})));if([...el.options].some(o=>o.value===old))el.value=old;};fill('vinput','audioinput',selectedInput);fill('voutput','audiooutput',selectedOutput);}catch{}}
function stopMedia(){stopLocal?.();stopLocal=null;stream?.getTracks().forEach(t=>t.stop());stream=track=null;}
function leave(){const was=joined;joined=false;held=false;stopStats();for(const n of [...pcs.keys()])close(n);stopMedia();members.delete(net()?.name());if(was)net()?.send({t:'voice',on:false});net()?.send({t:'spk',on:false});render();}
function close(n){const r=pcs.get(n);if(!r)return;pcs.delete(n);clearTimeout(r.dt);r.stop?.();r.audio?.remove();r.pc.onicecandidate=r.pc.ontrack=r.pc.oniceconnectionstatechange=null;r.pc.close();speaking(n,false);}
function tuneOpus(sdp){const ids=[...sdp.matchAll(/^a=rtpmap:(\d+) opus\/48000(?:\/2)?$/gmi)].map(m=>m[1]);for(const id of ids){const re=new RegExp('^a=fmtp:'+id+' ([^\\r\\n]*)$','mi');const m=sdp.match(re);const add=p=>{if(!/useinbandfec=/.test(p))p+=';useinbandfec=1';if(!/maxaveragebitrate=/.test(p))p+=';maxaveragebitrate=48000';if(!/usedtx=/.test(p))p+=';usedtx=1';return p;};sdp=m?sdp.replace(re,'a=fmtp:'+id+' '+add(m[1])):sdp.replace(new RegExp('^(a=rtpmap:'+id+' opus\\/48000[^\\r\\n]*)$','mi'),'$1\r\na=fmtp:'+id+' '+add(''));}return sdp;}
async function limitSender(pc){for(const s of pc.getSenders()){if(s.track?.kind!=='audio')continue;try{const p=s.getParameters();p.encodings=p.encodings?.length?p.encodings:[{}];p.encodings[0].maxBitrate=48000;p.encodings[0].priority='high';p.encodings[0].networkPriority='high';await s.setParameters(p);}catch{}}}
async function connect(n,initiator,retry=0){
 close(n);const pc=new RTCPeerConnection({iceServers:ice,bundlePolicy:'max-bundle'});const r={pc,initiator,retry,pending:[],ready:false,audio:null,state:'connecting',stats:null};pcs.set(n,r);
 if(track)pc.addTrack(track,stream);else if(initiator)pc.addTransceiver('audio',{direction:'recvonly'});
 pc.onicecandidate=e=>e.candidate&&sig(n,{k:'ice',c:e.candidate.toJSON()});
 pc.ontrack=e=>{const s=e.streams[0]||new MediaStream([e.track]);const a=mk('audio','',{autoplay:true,playsInline:true});a.srcObject=s;a.volume=Number($('vvolume').value)/100;$('vaudio').append(a);r.audio=a;if(selectedOutput&&a.setSinkId)a.setSinkId(selectedOutput).catch(()=>{});a.play?.().catch(()=>err('برای شنیدن صدا، یک‌بار روی صفحه لمس یا کلیک کن.'));r.stop=watch(s,on=>speaking(n,on));render();};
 pc.oniceconnectionstatechange=()=>{const st=r.state=pc.iceConnectionState;clearTimeout(r.dt);render();if(st==='connected'||st==='completed')r.retry=0;if(st==='failed')fail(n);if(st==='disconnected')r.dt=setTimeout(()=>pcs.get(n)===r&&pc.iceConnectionState==='disconnected'&&fail(n),4500);};
 if(initiator){const offer=await pc.createOffer();offer.sdp=tuneOpus(offer.sdp);await pc.setLocalDescription(offer);await limitSender(pc);sig(n,{k:'offer',sdp:pc.localDescription.sdp});}
 return r;
}
function fail(n){const r=pcs.get(n);if(!r||!joined)return;const {initiator,retry}=r;close(n);if(initiator){if(retry<5)setTimeout(()=>joined&&members.get(n)?.on&&!pcs.has(n)&&connect(n,true,retry+1).catch(console.warn),Math.min(12000,800*2**retry));}else sig(n,{k:'retry'});}
async function onSig(from,d){if(!joined)return;try{
 if(d.k==='offer'){const r=await connect(from,false);await r.pc.setRemoteDescription({type:'offer',sdp:d.sdp});r.ready=true;for(const c of r.pending)await r.pc.addIceCandidate(c);r.pending=[];const answer=await r.pc.createAnswer();answer.sdp=tuneOpus(answer.sdp);await r.pc.setLocalDescription(answer);await limitSender(r.pc);sig(from,{k:'answer',sdp:r.pc.localDescription.sdp});}
 else{const r=pcs.get(from);if(!r)return;if(d.k==='answer'&&r.initiator&&!r.ready){await r.pc.setRemoteDescription({type:'answer',sdp:d.sdp});r.ready=true;for(const c of r.pending)await r.pc.addIceCandidate(c);r.pending=[];}else if(d.k==='ice'){r.ready?await r.pc.addIceCandidate(d.c):r.pending.push(d.c);}else if(d.k==='retry'&&r.initiator){close(from);connect(from,true,r.retry+1).catch(console.warn);}}
 }catch(e){console.warn('voice signaling',e);}}
async function collectStats(){for(const [n,r] of pcs){try{const report=await r.pc.getStats();let inbound=null,candidate=null,remote=null;report.forEach(s=>{if(s.type==='inbound-rtp'&&s.kind==='audio'&&!s.isRemote)inbound=s;if(s.type==='candidate-pair'&&s.state==='succeeded'&&s.nominated)candidate=s;if(s.type==='remote-inbound-rtp'&&s.kind==='audio')remote=s;});const pair=candidate;const rtt=pair?.currentRoundTripTime??remote?.roundTripTime;const jitter=inbound?.jitter;const lost=inbound?.packetsLost,received=inbound?.packetsReceived;const loss=Number.isFinite(lost)&&Number.isFinite(received)&&lost+received>0?Math.max(0,lost)/(lost+received)*100:null;r.stats={rtt:Number.isFinite(rtt)?Math.round(rtt*1000):null,jitter:Number.isFinite(jitter)?Math.round(jitter*1000):null,loss:loss==null?null:Math.round(loss*10)/10};}catch{}}render();}
function startStats(){stopStats();statsTimer=setInterval(collectStats,3000);collectStats();}
function stopStats(){if(statsTimer)clearInterval(statsTimer);statsTimer=null;}
addEventListener('mn-rt',async e=>{const m=e.detail;if(m.t==='init'){members.clear();for(const p of m.peers)if(p.voice)members.set(p.name,p.voice);for(const n of [...pcs.keys()])close(n);if(joined)pushState();render();}
 else if(m.t==='closed'){for(const n of [...pcs.keys()])close(n);render();}
 else if(m.t==='vok'){if(m.on&&joined){ice=m.ice||ice;for(const n of m.peers)if(!pcs.has(n))connect(n,true).catch(console.warn);}render();}
 else if(m.t==='v'){const old=members.get(m.name)||{};members.set(m.name,{...old,on:m.on,muted:m.muted,ptt:m.ptt});if(!m.on||old.on!==m.on)close(m.name);render();}
 else if(m.t==='spk'){const o=members.get(m.name)||{};members.set(m.name,{...o,held:m.on});render();}
 else if(m.t==='leave'){close(m.name);members.delete(m.name);render();}
 else if(m.t==='sig')onSig(m.from,m.data);
});
addEventListener('mn-room',e=>{const r=e.detail.room,c=r?r.code:'';if(roomCode&&c!==roomCode&&joined)leave();roomCode=c;});
addEventListener('pagehide',()=>{stopStats();stopMedia();});
if(navigator.mediaDevices?.addEventListener)navigator.mediaDevices.addEventListener('devicechange',refreshDevices);
window.voiceDebug={joined:()=>joined,peers:()=>[...pcs.keys()],states:()=>Object.fromEntries([...pcs].map(([n,r])=>[n,r.pc.iceConnectionState])),track:()=>track&&{enabled:track.enabled,state:track.readyState},ice:()=>ice,stats:async()=>{const o={};for(const [n,r] of pcs){const x=await r.pc.getStats();let v={};x.forEach(s=>{if(s.type==='inbound-rtp'&&s.kind==='audio')v={bytes:s.bytesReceived,energy:s.totalAudioEnergy};});o[n]={...v,network:r.stats};}return o;},listenOnlyJoin:()=>join(true),leave};
render();
