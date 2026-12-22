import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const host=document.getElementById('academy3d');
const CH=12,CR=4.6,BOUND=13,SPEED=6.2;
const chairPos=i=>{const a=i*Math.PI*2/CH;return{x:Math.sin(a)*CR,z:Math.cos(a)*CR,a};};
const peers=new Map(),keys={},joy={x:0,y:0},obstacles=[];
let renderer,scene,camera,hemi,lamp,me=null,ws=null,wsRoom='',token='',user='',roomData=null,retry=0,status='',yaw=0,pitch=.18,zoom=13,sit=-1,lastSent='',joined=false;
const low=(navigator.hardwareConcurrency||4)<=4||matchMedia('(pointer:coarse)').matches;
const setStatus=s=>{status=s;const h=document.getElementById('movehelp');if(h)h.textContent=s;};
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});

function label(text){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='bold 34px Vazirmatn,Tahoma,sans-serif';x.textAlign='center';x.fillStyle='rgba(16,11,28,.7)';x.fillRect(0,8,256,48);
  x.fillStyle='#eee6d8';x.fillText(text,128,45,240);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));
  s.scale.set(2.2,.55,1);s.position.y=2.9;s.renderOrder=5;return s;
}
function buildAvatar(a,name){
  const g=new THREE.Group(),outfit=mat(a.outfit||'#3d7e69'),skin=mat(a.skin||'#e8b996'),hair=mat(a.hair||'#171026'),dark=mat(0x171026);
  const part=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
  part(new THREE.CapsuleGeometry(.46,.8,5,10),outfit,0,1.15,0);
  part(new THREE.SphereGeometry(.37,20,16),skin,0,2.05,0);
  part(new THREE.SphereGeometry(.05,8,8),dark,-.13,2.1,.34);part(new THREE.SphereGeometry(.05,8,8),dark,.13,2.1,.34);
  if(a.style==='hood'){const h=part(new THREE.SphereGeometry(.46,18,12,0,Math.PI*2,0,Math.PI*.62),outfit,0,2.05,-.06);h.rotation.x=-.25;}
  else{part(new THREE.SphereGeometry(.39,16,10,0,Math.PI*2,0,Math.PI*.5),hair,0,2.07,0);
    if(a.presentation==='b')part(new THREE.BoxGeometry(.7,.85,.25),hair,0,1.85,-.28);}
  if(a.style==='formal'){part(new THREE.BoxGeometry(.12,.55,.05),mat(0xeee6d8),0,1.5,.46);part(new THREE.BoxGeometry(1,.1,.55),outfit,0,1.72,0);}
  const legs=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*.2,.8,0);
    const l=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.8),mat(0x28252d));l.position.y=-.4;l.castShadow=true;p.add(l);
    const f=new THREE.Mesh(new THREE.BoxGeometry(.26,.12,.4),dark);f.position.set(0,-.82,.08);p.add(f);g.add(p);return p;});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.05,8,32),mat(0x56d68a,{emissive:0x56d68a,emissiveIntensity:1.2}));ring.rotation.x=Math.PI/2;ring.position.y=.06;ring.visible=false;g.add(ring);
  g.add(label(name));return {g,legs,ph:0,ring};
}
function addPeer(p,isMe){
  const n=buildAvatar(p.avatar||{},p.name);scene.add(n.g);n.g.position.set(p.x,0,p.z);n.g.rotation.y=p.ry;
  const r={name:p.name,n,x:p.x,z:p.z,ry:p.ry,tx:p.x,tz:p.z,try:p.ry,sit:p.sit??-1,moving:false};
  if(isMe)me=r;else peers.set(p.name,r);return r;
}
function clearAll(){for(const r of [...peers.values(),me])if(r)scene.remove(r.n.g);peers.clear();me=null;sit=-1;joined=false;}

// ---- network ----
const wsUrl=()=>window.RT_URL||((location.protocol==='https:'?'wss://':'ws://')+location.hostname+':8081');
function connect(){
  if(!wsRoom)return;
  setStatus('در حال اتصال به سرور بازی…');
  const sock=ws=new WebSocket(wsUrl());
  sock.onopen=()=>{retry=0;sock.send(JSON.stringify({t:'join',token,code:wsRoom}));};
  sock.onmessage=e=>handle(JSON.parse(e.data));
  sock.onclose=e=>{if(sock!==ws)return;clearAll();window.dispatchEvent(new CustomEvent('mn-rt',{detail:{t:'closed'}}));
    if(e.code===4001||e.code===4003){setStatus('دسترسی به این اتاق نداری');return;}
    if(wsRoom){setStatus('ارتباط قطع شد؛ اتصال مجدد…');setTimeout(connect,Math.min(5000,500*2**retry++));}};
}
const tx=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
function handle(m){
  window.dispatchEvent(new CustomEvent('mn-rt',{detail:m}));
  if(m.t==='init'){clearAll();joined=true;addPeer(m.me,true);m.peers.forEach(p=>addPeer(p));setStatus('متصل | حرکت: WASD یا جوی‌استیک | دوربین: کشیدن | زوم: اسکرول');}
  else if(m.t==='join'){peers.get(m.peer.name)||addPeer(m.peer);}
  else if(m.t==='leave'){const r=peers.get(m.name);if(r){scene.remove(r.n.g);peers.delete(m.name);}}
  else if(m.t==='p')for(const [n,x,z,ry,mv] of m.p){const r=peers.get(n);if(r){r.tx=x;r.tz=z;r.try=ry;r.moving=!!mv;}}
  else if(m.t==='s'){
    const r=m.name===me?.name?me:peers.get(m.name);if(!r)return;
    r.sit=m.sit;r.tx=m.x;r.tz=m.z;r.try=m.ry;r.moving=false;
    if(r===me){sit=m.sit;r.x=m.x;r.z=m.z;r.ry=m.ry;}else{r.x=m.x;r.z=m.z;}
  }else if(m.t==='fix'&&me){me.x=m.x;me.z=m.z;}
  else if(m.t==='err'&&m.error==='sit')setStatus('این صندلی پر است یا خیلی دور است');
}
addEventListener('mn-room',e=>{
  const {room,token:t,name}=e.detail;token=t;user=name;roomData=room;
  if(!room){wsRoom='';const s=ws;ws=null;s?.close();clearAll();return;}
  if(wsRoom!==room.code){wsRoom=room.code;const s=ws;ws=null;s?.close();clearAll();retry=0;connect();}
});

// ---- scene ----
function build(){
  scene=new THREE.Scene();scene.background=new THREE.Color(0x100b1c);scene.fog=new THREE.Fog(0x100b1c,18,40);
  camera=new THREE.PerspectiveCamera(55,1,.1,100);
  renderer=new THREE.WebGLRenderer({antialias:!low});renderer.setPixelRatio(low?1:Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.prepend(renderer.domElement);
  renderer.domElement.style.touchAction='none';
  hemi=new THREE.HemisphereLight(0xc9b8ff,0x21172c,2);scene.add(hemi);
  lamp=new THREE.PointLight(0xffc56a,85,26);lamp.position.set(0,7,0);lamp.castShadow=!low;scene.add(lamp);
  const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o;};
  add(new THREE.CircleGeometry(17,64),mat(0x211a2d,{roughness:.9}),0,-.12,0).rotation.x=-Math.PI/2;
  add(new THREE.CircleGeometry(6.8,48),mat(0x3a1f35),0,-.1,0).rotation.x=-Math.PI/2;
  add(new THREE.CylinderGeometry(3.2,3.35,.35,64),mat(0x572c3b,{roughness:.45}),0,1,0);
  add(new THREE.CylinderGeometry(.45,.7,1,24),mat(0x302033),0,.35,0);
  add(new THREE.TorusGeometry(3.23,.07,12,64),mat(0xe6b75a,{metalness:.65}),0,1.18,0).rotation.x=Math.PI/2;
  add(new THREE.SphereGeometry(.35,16,12),mat(0xffd98a,{emissive:0xffc56a,emissiveIntensity:1.5}),0,7,0);
  add(new THREE.CylinderGeometry(.03,.03,3,6),mat(0x888888),0,8.5,0);
  obstacles.push({x:0,z:0,r:3.85});
  for(let i=0;i<CH;i++){const c=chairPos(i);const m=add(new THREE.BoxGeometry(1,.35,.9),mat(0x563044),c.x,.35,c.z);m.rotation.y=c.a;
    const back=add(new THREE.BoxGeometry(1,.9,.12),mat(0x563044),c.x+Math.sin(c.a)*.42,.85,c.z+Math.cos(c.a)*.42);back.rotation.y=c.a;obstacles.push({x:c.x,z:c.z,r:.55,chair:i});}
  for(let i=0;i<10;i++){const a=i*Math.PI/5,x=Math.sin(a)*15.5,z=Math.cos(a)*15.5;
    add(new THREE.CylinderGeometry(.4,.45,6,16),mat(0x3b2f4d),x,3,z);
    const s=add(new THREE.BoxGeometry(3.2,2.6,.6),mat(0x4a2f2a),Math.sin(a+.31)*16.3,1.3,Math.cos(a+.31)*16.3);s.rotation.y=a+.31;
    const w=add(new THREE.BoxGeometry(2,2.4,.1),mat(0x23406a,{emissive:0x1d3f7a,emissiveIntensity:.8}),Math.sin(a+.31)*16.6,4.6,Math.cos(a+.31)*16.6);w.rotation.y=a+.31;}
  add(new THREE.TorusGeometry(15.5,.25,8,64),mat(0xe6b75a,{metalness:.5}),0,6,0).rotation.x=Math.PI/2;
}
function resolve(r){
  r.x=Math.max(-BOUND,Math.min(BOUND,r.x));r.z=Math.max(-BOUND,Math.min(BOUND,r.z));
  const list=[...obstacles,...[...peers.values()].filter(p=>p.sit<0).map(p=>({x:p.x,z:p.z,r:.5}))];
  for(const o of list){const d=Math.hypot(r.x-o.x,r.z-o.z),min=o.r+.45;
    if(d<min&&d>1e-4){r.x=o.x+(r.x-o.x)/d*min;r.z=o.z+(r.z-o.z)/d*min;}}
}
const lerpA=(a,b,t)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;};
function pose(r,dt){
  const n=r.n;n.g.position.x=r.x;n.g.position.z=r.z;n.g.rotation.y=r.ry;
  if(r.sit>=0){n.g.position.y=-.25;n.legs.forEach(l=>l.rotation.x=-1.45);return;}
  n.g.position.y=0;
  if(r.moving){n.ph+=dt*9;const s=Math.sin(n.ph)*.7;n.legs[0].rotation.x=s;n.legs[1].rotation.x=-s;n.g.position.y=Math.abs(Math.sin(n.ph))*.06;}
  else n.legs.forEach(l=>l.rotation.x*=.8);
}
const night=()=>roomData?.game?.phase==='night';
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(me){
    const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y,rt=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
    let vx=fx*f+rx*rt,vz=fz*f+rz*rt;const len=Math.hypot(vx,vz);
    if(len>.08&&sit>=0)tx({t:'stand'});
    me.moving=len>.08&&sit<0&&joined;
    if(me.moving){const k=Math.min(1,len);vx/=len;vz/=len;me.x+=vx*SPEED*k*dt;me.z+=vz*SPEED*k*dt;resolve(me);me.ry=lerpA(me.ry,Math.atan2(vx,vz),.25);}
    const s=sit<0&&joined?[me.x.toFixed(2),me.z.toFixed(2),me.ry.toFixed(2),me.moving].join():'';
    me.sit=sit;pose(me,dt);
    if(s&&(s!==lastSent||me.moving)){lastSent=s;}
  }
  for(const r of peers.values()){const k=1-Math.pow(.001,dt);const px=r.x,pz=r.z;r.x+=(r.tx-r.x)*k;r.z+=(r.tz-r.z)*k;r.ry=lerpA(r.ry,r.try,k);
    r.moving=r.sit<0&&Math.hypot(r.x-px,r.z-pz)/Math.max(dt,.001)>.6;pose(r,dt);}
  const nt=night(),tl=nt?14:85,th=nt?.45:2,k=.04;
  lamp.intensity+=(tl-lamp.intensity)*k;hemi.intensity+=(th-hemi.intensity)*k;
  scene.background.lerp(new THREE.Color(nt?0x04030a:0x100b1c),k);scene.fog.color.copy(scene.background);
  const t=me?new THREE.Vector3(me.x,1.3,me.z):new THREE.Vector3(0,1.3,8);
  camera.position.copy(t).add(new THREE.Vector3(Math.sin(yaw)*zoom,zoom*.38+pitch*5,Math.cos(yaw)*zoom));{const c=camera.position,h=Math.hypot(c.x,c.z);if(h>14.2){c.x*=14.2/h;c.z*=14.2/h;}}camera.lookAt(t);
  renderer.render(scene,camera);
}
// send position at ~15 Hz while moving
setInterval(()=>{if(me&&joined&&sit<0&&(me.moving||me._wasMoving)){tx({t:'pos',x:me.x,z:me.z,ry:me.ry,mv:me.moving});}if(me)me._wasMoving=me.moving;},66);

// ---- input ----
function input(){
  addEventListener('keydown',e=>{if(document.activeElement?.matches('input:not([type=checkbox]),textarea,select'))return;keys[e.key.toLowerCase()]=true;});
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  const el=renderer.domElement,ptr=new Map();let pinch=0;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});});
  el.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;
    if(ptr.size===2){const [a,b]=[...ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoom=Math.max(7,Math.min(20,zoom-(d-pinch)*.03));pinch=d;}
    else{yaw-=(e.clientX-p.x)*.006;pitch=Math.max(-.1,Math.min(.8,pitch+(e.clientY-p.y)*.003));}
    p.x=e.clientX;p.y=e.clientY;});
  const up=e=>{ptr.delete(e.pointerId);pinch=0;};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(7,Math.min(20,zoom+e.deltaY*.012));},{passive:false});
  host.style.position='relative';const hp=document.getElementById('movehelp');if(hp)hp.style.cssText='position:absolute;top:6px;left:8px;right:8px;font-size:12px;text-align:center;pointer-events:none;z-index:2';
  const ui=document.createElement('div');
  ui.innerHTML='<div id="joy" style="position:absolute;left:14px;bottom:14px;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.25);touch-action:none;display:none"><div id="knob" style="position:absolute;left:36px;top:36px;width:40px;height:40px;border-radius:50%;background:rgba(242,184,75,.85)"></div></div><button id="sitbtn" style="position:absolute;right:14px;bottom:14px">نشستن / بلند شدن</button>';
  host.append(ui);
  const jb=document.getElementById('joy'),kn=document.getElementById('knob');
  if(matchMedia('(pointer:coarse)').matches)jb.style.display='block';
  let jid=null;const jm=e=>{const r=jb.getBoundingClientRect(),dx=e.clientX-(r.left+56),dy=e.clientY-(r.top+56),l=Math.min(1,Math.hypot(dx,dy)/48),a=Math.atan2(dy,dx);
    joy.x=Math.cos(a)*l;joy.y=-Math.sin(a)*l;kn.style.transform='translate('+Math.cos(a)*l*40+'px,'+Math.sin(a)*l*40+'px)';};
  jb.addEventListener('pointerdown',e=>{jid=e.pointerId;jb.setPointerCapture(jid);jm(e);});
  jb.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e);});
  const jend=e=>{if(e.pointerId!==jid)return;jid=null;joy.x=joy.y=0;kn.style.transform='';};jb.addEventListener('pointerup',jend);jb.addEventListener('pointercancel',jend);
  document.getElementById('sitbtn').onclick=()=>{
    if(!me||!joined)return;
    if(sit>=0)return tx({t:'stand'});
    const taken=new Set([...peers.values()].map(p=>p.sit));let best=-1,bd=7;
    for(let i=0;i<CH;i++){if(taken.has(i))continue;const c=chairPos(i),d=Math.hypot(c.x-me.x,c.z-me.z);if(d<bd){bd=d;best=i;}}
    best<0?setStatus('به یک صندلی خالی نزدیک شو'):tx({t:'sit',chair:best});
  };
  new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}).observe(host);
}
try{build();input();requestAnimationFrame(frame);
  if(window.__mnRoom)dispatchEvent(new CustomEvent('mn-room',{detail:window.__mnRoom}));
  window.academyNet={send:tx,ready:()=>joined&&!!ws&&ws.readyState===1,name:()=>me?.name,speaking:(n,on)=>{const r=n===me?.name?me:peers.get(n);if(r)r.n.ring.visible=!!on;}};
  window.academyDebug={dropWs:()=>ws&&ws.close(),peers:()=>[...peers.keys()],me:()=>me&&{x:me.x,z:me.z,sit},status:()=>status,pos:(x,z)=>{if(me){me.x=x;me.z=z;}}};
}catch(err){host.insertAdjacentHTML('beforeend','<p style="padding:20px">برای نمایش محیط سه‌بعدی، اتصال اینترنت و پشتیبانی WebGL لازم است.</p>');console.error(err);}
