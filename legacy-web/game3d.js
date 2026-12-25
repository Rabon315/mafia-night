// Cinematic 3D meeting room for MAFIA ACADEMY.
// Seats are decided by the realtime server (sit = 0..10); this file spaces the occupied ones evenly around the table.
// API: createGame3D(host,{modelForSeat,sideInset}) -> {setSeats(list,me), setView('table'|'eye'), dispose()}
//   list: [{name,sit,voice:'off'|'on'|'talk',dead,offline}]
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {buildRoom} from './room.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {decorate} from './decor.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const MAX=11,TR=2.25,CR=2.72,TABLE_Y=.8,SEAT_Y=.5,WALL=7.6,H=6.4;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createGame3D(host,{modelForSeat,sideInset=()=>0}){
  const small=Math.min(innerWidth,innerHeight)<600;
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.5:2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const el=renderer.domElement;el.style.touchAction='none';host.appendChild(el);
  const labels=document.createElement('div');labels.className='labels3d';host.appendChild(labels);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x050403);scene.fog=new THREE.Fog(0x050403,19,42);
  const cam=new THREE.PerspectiveCamera(46,1,.1,60);

  // ---------- materials ----------
  const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
  const tex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;};
  const grain=(base,rx,ry,vertical)=>tex(512,512,(g)=>{g.fillStyle=base;g.fillRect(0,0,512,512);
    if(vertical){g.translate(512,0);g.rotate(Math.PI/2);}
    for(let i=0;i<320;i++){const y=rnd()*512;g.strokeStyle=rnd()<.75?'rgba(4,3,2,'+(.1+rnd()*.3)+')':'rgba(86,71,61,'+(.04+rnd()*.1)+')';
      g.lineWidth=.6+rnd()*3;g.beginPath();g.moveTo(-10,y);g.bezierCurveTo(150,y+rnd()*14-7,360,y+rnd()*14-7,522,y);g.stroke();}},rx,ry);
  const std=o=>new THREE.MeshStandardMaterial(o);
  const M={
    table:std({map:grain('#1a1512',1,1),color:0xbfbab7,roughness:.33,metalness:.06}),
    wood:std({map:grain('#1a1512',1,1,true),roughness:.45}),
    wall:std({map:grain('#171310',4,1,true),roughness:.65}),
    dark:std({color:0x090707,roughness:.8}),
    leather:std({color:0x370f14,roughness:.42}),
    felt:std({color:0x17493a,roughness:.92}),
    gold:std({color:0x5e5645,metalness:.85,roughness:.32}),
    velvet:std({color:0x370f14,roughness:.88,side:THREE.DoubleSide}),
    glass:std({color:0xffffff,transparent:true,opacity:.22,roughness:.05,metalness:.3}),
    liquor:std({color:0x372920,emissive:0x100b09,roughness:.15}),
    paper:std({color:0xc2bcb0,roughness:.9}),
    bulb:new THREE.MeshBasicMaterial({color:0xded4c1}),
  };
  const add=(parent,geo,m,x=0,y=0,z=0,cast=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;};
  const box=(p,w,h,d,m,x,y,z,r=0,cast=true)=>add(p,r?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),m,x,y,z,cast);
  const cyl=(p,a,b,h,m,x,y,z,n=20,cast=true)=>add(p,new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,cast);
  const ring=(p,r,t,m,y,seg=96)=>{const o=add(p,new THREE.TorusGeometry(r,t,8,seg),m,0,y,0,false);o.rotation.x=Math.PI/2;return o;};

  // ---------- room ----------
  const marble=(rx,ry)=>tex(1024,1024,g=>{g.fillStyle='#0c0b0c';g.fillRect(0,0,1024,1024);
    for(let i=0;i<46;i++){let x=rnd()*1024,y=rnd()*1024;const big=i<9;g.strokeStyle='rgba(205,200,196,'+(big?.32:.1)+')';g.lineWidth=big?1.8:.8;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<18;k++){x+=rnd()*60-18;y+=rnd()*60-30;g.lineTo(x,y);}g.stroke();}
    g.strokeStyle='#000';g.lineWidth=4;g.strokeRect(0,0,1024,1024);},rx,ry);
  M.wall.map=marble(2,2);M.wall.roughness=.34;M.wall.metalness=.15;
  const floor=add(scene,new THREE.CircleGeometry(WALL+1,64),std({map:marble(5,5),roughness:.12,metalness:.25}),0,0,0,false);floor.rotation.x=-Math.PI/2;
  const rug=add(scene,new THREE.CircleGeometry(5.3,64),std({map:tex(512,512,g=>{g.fillStyle='#270b0e';g.fillRect(0,0,512,512);
    for(const [r,c,w] of [[248,'#4f473b',5],[232,'#150608',14],[214,'#4f473b',3],[150,'#383129',2],[96,'#4f473b',4]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(256,256,r,0,7);g.stroke();}
    g.fillStyle='rgba(91,82,68,.45)';for(let i=0;i<32;i++){g.save();g.translate(256,256);g.rotate(i*Math.PI/16);g.beginPath();g.moveTo(0,-206);g.lineTo(8,-182);g.lineTo(0,-158);g.lineTo(-8,-182);g.fill();g.restore();}}),roughness:.95}),0,.006,0,false);rug.rotation.x=-Math.PI/2;

  const painting=seed=>tex(256,320,g=>{const gr=g.createRadialGradient(128,110,10,128,160,220);gr.addColorStop(0,['#3f362d','#36332d','#372c27'][seed%3]);gr.addColorStop(1,'#080605');g.fillStyle=gr;g.fillRect(0,0,256,320);
    if(seed%2){g.fillStyle='#060505';g.beginPath();g.moveTo(40,320);g.quadraticCurveTo(62,200,128,196);g.quadraticCurveTo(196,200,216,320);g.fill();g.fillStyle='#4a423b';g.beginPath();g.ellipse(128,148,34,46,0,0,7);g.fill();
      g.fillStyle='#0a0807';g.fillRect(70,94,116,13);g.fillRect(94,60,68,38);g.fillStyle='#c2bcb0';g.beginPath();g.moveTo(112,198);g.lineTo(144,198);g.lineTo(128,250);g.fill();}
    else{g.fillStyle='#0a0807';for(let i=0;i<9;i++){const w=22+rnd()*26,h=50+rnd()*110;g.fillRect(i*30-6,240-h,w,h);}g.fillStyle='#b5a891';for(let i=0;i<60;i++)g.fillRect(rnd()*256,140+rnd()*95,2,3);g.fillStyle='#100c0b';g.fillRect(0,240,256,80);}
    for(let i=0;i<900;i++){g.fillStyle='rgba(222,211,193,'+rnd()*.07+')';g.fillRect(rnd()*256,rnd()*320,3,1);}});

  const {bays,top,chand}=buildRoom({scene,M,std,add,box,cyl,rnd,WALL,H});

  function haloTex(){return haloTex.t||(haloTex.t=tex(128,128,g=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(201,181,154,.9)');gr.addColorStop(.3,'rgba(187,155,128,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}));}

  // ---------- lights ----------
  const hemi=new THREE.HemisphereLight(0x8a8079,0x181110,1.5);scene.add(hemi);
  { // soft studio reflections so wood, leather, glass and suits catch light
    const env=new THREE.Scene();env.background=new THREE.Color(0x0b0908);
    for(const [x,y,z,w,h,c] of [[0,5,0,5,5,0xfff1e0],[-6,2,2,2,4,0x8a6a55],[6,2,-2,2,4,0x56627a],[0,2,-7,6,2,0x4a1a1e]]){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);env.add(m);}
    const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;pm.dispose();
  }
  for(let i=0;i<4;i++){const t=i*Math.PI/2+.4,w=new THREE.PointLight(0xffb877,8,9,1.6);w.position.set(Math.sin(t)*6,3.6,Math.cos(t)*6);scene.add(w);} // wall wash
  const lamp=new THREE.SpotLight(0xffc98a,70,14,1.05,.55,1.6);lamp.position.set(0,4.6,0);lamp.castShadow=true;lamp.shadow.mapSize.setScalar(small?1024:2048);lamp.shadow.bias=-.0004;scene.add(lamp,lamp.target);
  const warm=new THREE.PointLight(0xffb070,14,20,1.6);warm.position.set(0,3.5,0);scene.add(warm);
  for(const [x,z,c,i] of [[-7,5,0xffaa66,45],[7,-5,0xffaa66,45],[-6,-7,0xffb677,40],[6,7,0x8aa0c8,24]]){const l=new THREE.PointLight(c,i,18,1.7);l.position.set(x,3.6,z);scene.add(l);}

  // ---------- table and props ----------
  const table=new THREE.Group();scene.add(table);
  cyl(table,TR,TR-.06,.09,M.table,0,TABLE_Y-.045,0,96);ring(table,TR,.035,M.wood,TABLE_Y-.02);ring(table,TR-.3,.012,M.gold,TABLE_Y+.002);
  cyl(table,TR-.25,TR-.3,.14,M.wood,0,TABLE_Y-.16,0,64);cyl(table,.55,.8,.5,M.wood,0,.32,0,12);cyl(table,1.25,1.35,.1,M.wood,0,.07,0,8);
  M.table.color.set(0xd9906a);M.table.roughness=.28;
  const felt=add(table,new THREE.CircleGeometry(.95,64),M.felt,0,TABLE_Y+.003,0,false);felt.rotation.x=-Math.PI/2;ring(table,.95,.012,M.gold,TABLE_Y+.006);
  const top_=TABLE_Y+.005;
  cyl(table,.2,.17,.05,M.glass,-.3,top_+.025,.2,24);const cigar=cyl(table,.022,.022,.3,std({color:0x28211c,roughness:.8}),-.26,top_+.07,.2,8);cigar.rotation.z=Math.PI/2;
  for(let i=0;i<4;i++)box(table,.55,.018,.38,M.paper,-.25+i*.012,top_+.01+i*.019,-.38,0).rotation.y=.35+i*.04;

  const decor=decorate({bays:[],table,M,std,tex,add,box,cyl,rnd,WALL,TABLE_Y,haloTex});

  // ---------- chairs ----------
  const chair=()=>{const g=new THREE.Group();
    box(g,.72,.13,.66,M.leather,0,SEAT_Y-.04,0,.05);box(g,.78,.09,.72,M.wood,0,SEAT_Y-.13,0,.02);
    box(g,.66,1,.15,M.leather,0,1.06,-.4,.07);box(g,.8,.13,.19,M.wood,0,1.6,-.4,.06);for(const x of [-.36,.36])box(g,.12,.55,.3,M.leather,x,1.25,-.28,.05);
    for(const x of [-.39,.39]){box(g,.09,.86,.14,M.wood,x,.8,-.37,.035);add(g,new THREE.SphereGeometry(.055,16,12),M.gold,x,1.28,-.37);
      box(g,.11,.07,.55,M.wood,x,.73,-.05,.03);cyl(g,.035,.03,.28,M.wood,x,.57,.17,10);
      for(const z of [-.32,.3])cyl(g,.045,.028,SEAT_Y-.14,M.wood,x*.92,(SEAT_Y-.14)/2,z,10);}
    for(let r=0;r<3;r++)for(let c=-1;c<=1;c++)add(g,new THREE.SphereGeometry(.018,8,6),M.gold,c*.18+(r%2)*.09,.76+r*.15,-.3,false);
    return g;};

  // ---------- characters ----------
  // Each player gets an own skinned copy of the chosen model, driven by the Rocketbox seated motion clips.
  const loader=new GLTFLoader(),cache=new Map();
  const load=def=>{if(!cache.has(def.glb))cache.set(def.glb,loader.loadAsync(def.glb).then(g=>g.scene,e=>{console.error('[game3d] model failed',def.glb,e);cache.delete(def.glb);return null;}));return cache.get(def.glb);};
  const clips=fetch('assets/characters/clips.json').then(r=>r.json()).then(j=>Object.fromEntries(Object.entries(j).map(([k,c])=>[k,THREE.AnimationClip.parse(c)]))).catch(e=>{console.error('[game3d] clips failed',e);return {};});
  async function character(id){
    const [src,C]=await Promise.all([load(modelForSeat(id)),clips]);if(!src)return null;
    const model=cloneSkinned(src),root=new THREE.Group();root.add(model);const female=id>=7,x=female?'f_':'m_';
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;if(o.material.map)o.material.map.anisotropy=8;}});
    root.updateMatrixWorld(true);
    const bone=n=>{let r=null;model.traverse(o=>{if(!r&&o.isBone&&o.name.replace(/[ _]/g,'').endsWith('Bip01'+n))r=o;});return r;};
    const head=bone('Head'),foot=bone('LFoot'),top=head.getWorldPosition(V()).y-foot.getWorldPosition(V()).y;
    model.scale.multiplyScalar((female?1.47:1.54)/top);
    const mixer=new THREE.AnimationMixer(model),act={};
    for(const k of ['idle','look','talk'])if(C[x+k])act[k]=mixer.clipAction(C[x+k]);
    act.idle?.play();mixer.update(0);root.updateMatrixWorld(true);
    const pelvis=bone('Pelvis').getWorldPosition(V());model.position.set(model.position.x-pelvis.x,model.position.y+SEAT_Y+.13-pelvis.y,model.position.z-.14-pelvis.z);
    mixer.update((id*1.7)%5);
    root.userData={mixer,act,now:'idle',next:4+id%5};return root;
  }
  function animate(u,dt,t,talk){
    let want=talk?'talk':u.now==='talk'?'idle':u.now;
    if(!talk&&t>u.next){want=u.now==='idle'?'look':'idle';u.next=t+(want==='look'?4:7)+Math.random()*4;}
    if(want!==u.now&&u.act[want]&&u.act[u.now]){u.act[want].reset().play().crossFadeFrom(u.act[u.now],.6,false);u.now=want;}
    u.mixer.update(dt);
  }

  // ---------- players ----------
  const seats=new Map(); // server seat index -> entry
  let spots=[],mine=null,dead=false;
  let game={night:false,targets:[],chosen:null,onPick:null},dark=0;
  const hemiDay=new THREE.Color(0x8a8079),hemiNight=new THREE.Color(0x3b55a0),lampDay=new THREE.Color(0xffc98a),lampNight=new THREE.Color(0x8fa6ff);
  function markLabels(){
    for(const e of seats.values()){
      const pick=game.targets.includes(e.name),ch=game.chosen===e.name;
      e.lab.classList.toggle('pick',pick);e.lab.classList.toggle('chosen',ch);
      e.lab.onclick=pick?()=>game.onPick&&game.onPick(e.name):null;
      e.aim.visible=ch;
    }
  }
  function setGame(next){game=Object.assign(game,next);markLabels();}
  function makeEntry(sit){
    const g=chair();scene.add(g);
    const glow=add(g,new THREE.RingGeometry(.2,.27,32),new THREE.MeshBasicMaterial({color:0xcbbc9e,transparent:true,opacity:0,depthWrite:false}),0,TABLE_Y+.012,CR-TR+.38,false);glow.rotation.x=-Math.PI/2;
    cyl(g,.055,.045,.13,M.glass,.3,TABLE_Y+.07,CR-TR+.3,16,false);cyl(g,.047,.04,.055,M.liquor,.3,TABLE_Y+.035,CR-TR+.3,16,false);
    const zz=CR-TR+.34;box(g,.3,.012,.4,M.leather,-.02,TABLE_Y+.008,zz+.04,0,false);box(g,.22,.006,.3,M.paper,-.02,TABLE_Y+.018,zz+.04,0,false).rotation.y=.12;
    cyl(g,.006,.006,.22,M.gold,.14,TABLE_Y+.024,zz+.04,8,false).rotation.x=Math.PI/2;
    const aim=add(g,new THREE.TorusGeometry(.34,.022,8,48),new THREE.MeshBasicMaterial({color:0xe0313f}),0,TABLE_Y+.03,CR-TR+.38,false);aim.rotation.x=Math.PI/2;aim.visible=false;
    const fallen=new THREE.Group();fallen.visible=false;g.add(fallen);
    box(fallen,.26,.012,.38,M.paper,0,TABLE_Y+.03,CR-TR+.42,0,false).rotation.y=.4;
    add(fallen,new THREE.SphereGeometry(.05,12,10),M.velvet,.1,TABLE_Y+.07,CR-TR+.36,false);
    const lab=document.createElement('div');lab.className='tag';const nm=document.createElement('b'),st=document.createElement('small');lab.append(nm,st);labels.append(lab);
    const e={sit,g,glow,aim,fallen,lab,nm,st,body:null,a:null,target:0,voice:'off'};
    return e;
  }
  function removeEntry(e){
    if(e.body)e.g.remove(e.body); // the posed model stays cached for the next player of this seat
    scene.remove(e.g);e.lab.remove();
    e.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();}});e.glow.material.dispose();
  }
  function setSeats(list,me){
    const want=new Map();
    for(const p of list)if(Number.isInteger(p.sit)&&p.sit>=0&&p.sit<MAX&&!want.has(p.sit))want.set(p.sit,p);
    for(const [sit,e] of seats)if(!want.has(sit)){removeEntry(e);seats.delete(sit);}
    const order=[...want.keys()].sort((a,b)=>a-b);
    mine=null;
    order.forEach((sit,k)=>{
      const p=want.get(sit);let e=seats.get(sit);
      if(!e){e=makeEntry(sit);seats.set(sit,e);}
      e.target=k*Math.PI*2/order.length;if(e.a===null)e.a=e.target;
      const isMe=p.name===me;e.name=p.name;e.out=!!p.dead;if(isMe)mine=e;
      e.voice=p.voice||'off';
      const id=Number.isInteger(p.model)&&p.model>=0&&p.model<MAX?p.model:sit;
      if(e.id!==id){e.id=id;character(id).then(m=>{if(m&&!dead&&seats.get(sit)===e&&e.id===id){if(e.body)e.g.remove(e.body);e.body=m;e.g.add(m);}});}
      e.nm.textContent=p.name+(isMe?' (تو)':'');
      e.st.textContent=p.dead?'حذف شده':p.offline?'⚠ قطع اتصال':e.voice==='talk'?'🔊 در حال صحبت':e.voice==='on'?'🎙 میکروفون روشن':'🔇 میکروفون خاموش';
      e.lab.className='tag v-'+e.voice+(isMe?' me':'')+(p.dead?' dead':'');
    });
    markLabels();
    // nobody (or one player) yet: keep a few empty chairs so the table is never bare
    while(spots.length){const s=spots.pop();scene.remove(s);s.traverse(o=>o.geometry&&o.geometry.dispose());}
    if(order.length<2)for(let k=order.length;k<6;k++){const s=chair(),a=k*Math.PI/3;s.position.set(Math.sin(a)*CR,0,Math.cos(a)*CR);s.rotation.y=a+Math.PI;scene.add(s);spots.push(s);}
  }

  // ---------- camera ----------
  let view='eye',az=0,elv=0,zoom=1,taz=0,tel=0,tzoom=1,homeAz=null,W=1,Hh=1;
  const pointers=new Map();let pinch=0;
  let vx=0,vy=0;
  const turn=(dx,dy)=>{if(view==='eye'){taz=clamp(taz-dx,-1.3,1.3);}else taz-=dx;tel=clamp(tel+dy,-.45,.55);};
  const down=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});vx=vy=0;if(e.pointerType!=='mouse')try{el.setPointerCapture(e.pointerId);}catch{}pinch=0;};
  const move=e=>{const p=pointers.get(e.pointerId);if(!p||e.pointerType==='mouse')return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)tzoom=clamp(tzoom*pinch/d,.55,1.35);pinch=d;return;}
    vx=dx*.0055;vy=dy*.0035;turn(vx,vy);};
  const up=e=>{pointers.delete(e.pointerId);pinch=0;};
  const hover=e=>{if(e.pointerType!=='mouse'||(e.target!==el&&e.target.closest&&e.target.closest('button,input,select,a,.overlay,#chat,#players')))return;
    const nx=e.clientX/innerWidth*2-1,ny=e.clientY/innerHeight*2-1;taz=clamp(nx*-1.15,-1.3,1.3);tel=clamp(ny*.34,-.45,.55);};
  addEventListener('pointermove',hover,{passive:true});
  const wheel=e=>{e.preventDefault();tzoom=clamp(tzoom*(1+Math.sign(e.deltaY)*.08),.55,1.35);};
  const reset=()=>{taz=0;tel=0;tzoom=1;};
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',wheel,{passive:false});el.addEventListener('dblclick',reset);
  function setView(v){view='eye';reset();az=0;elv=0;}
  let born=performance.now()/1000;
  function placeCamera(){
    const mineA=mine?mine.a:0;
    if(view==='eye'&&mine){
      const x=Math.sin(mineA),z=Math.cos(mineA);const t=performance.now()/1000,intro=Math.pow(Math.max(0,1-(t-born)/4),3);cam.fov=(W<Hh?86:66)*(.45+.55*zoom)+intro*16;cam.position.set(x*(CR+.3+intro*.9),1.62+intro*.7+Math.sin(t*.9)*.012,z*(CR+.3+intro*.9));
      const yaw=mineA+Math.PI+az+Math.sin(t*.37)*.012;cam.lookAt(cam.position.x+Math.sin(yaw)*3,cam.position.y-.2-elv*3,cam.position.z+Math.cos(yaw)*3);
      mine.g.visible=false;cam.updateProjectionMatrix();return;
    }
    if(mine)mine.g.visible=true;
    const free=Math.max(W*.45,W-sideInset()),aspect=free/Hh,portrait=aspect<1;
    cam.fov=portrait?56:44;
    const t=Math.tan(cam.fov*Math.PI/360),R=CR+.85;
    const pitch=clamp((portrait?.6:.2)+elv,.12,1.15);
    const dist=clamp(Math.max(R/(t*aspect)+R*.25,R*(Math.sin(pitch)+.22)/t),6.5,portrait?17:10.5)*zoom;
    const a=(homeAz??mineA)+az+(mine?1.3:0),h=Math.cos(pitch)*dist;
    cam.position.set(Math.sin(a)*h,1.05+Math.sin(pitch)*dist,Math.cos(a)*h);cam.lookAt(0,portrait?.9:1.35,0);cam.updateProjectionMatrix();
  }

  const proj=V();
  function placeLabels(){
    const list=[];
    for(const e of seats.values()){
      proj.set(0,e.body?1.95:1.7,-.15);e.g.localToWorld(proj).project(cam);
      if(proj.z>1||(view==='eye'&&(e===mine||Math.abs(proj.x)>1))){e.lab.style.display='none';continue;}
      e.lab.style.display='';list.push({e,x:(proj.x+1)/2*W,y:(1-proj.y)/2*Hh,w:e.lab.offsetWidth,h:e.lab.offsetHeight});
    }
    list.sort((a,b)=>b.y-a.y); // nearest first; push overlapping tags upwards
    const done=[];
    for(const l of list){
      const pad=sideInset()/2+l.w/2+2;l.x=clamp(l.x,pad,Math.max(pad,W-pad));
      for(let n=0;n<14;n++){const hit=done.find(o=>Math.abs(o.x-l.x)<(o.w+l.w)/2+2&&Math.abs(o.y-l.y)<(o.h+l.h)/2+2);if(!hit)break;l.y=hit.y-(hit.h+l.h)/2-3;}
      l.y=Math.max(l.h/2,l.y);done.push(l);l.e.lab.style.transform='translate('+(l.x-l.w/2).toFixed(1)+'px,'+(l.y-l.h/2).toFixed(1)+'px)';
    }
  }

  // ---------- loop ----------
  let raf=0,last=performance.now();
  function resize(){W=host.clientWidth||innerWidth;Hh=host.clientHeight||innerHeight;renderer.setSize(W,Hh,false);if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(W,Hh);}cam.aspect=W/Hh;cam.updateProjectionMatrix();labels.classList.toggle('compact',W<560);}
  const ro=new ResizeObserver(resize);
  const q=new THREE.Quaternion(),X=V(1,0,0);
  const loop=now=>{
    raf=requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000),k=1-Math.exp(-dt*9),t=now/1000;last=now;
    if(!pointers.size&&(Math.abs(vx)>.0004||Math.abs(vy)>.0004)){turn(vx,vy);const f=Math.exp(-dt*6);vx*=f;vy*=f;}
    az+=(taz-az)*k;elv+=(tel-elv)*k;zoom+=(tzoom-zoom)*k;
    for(const e of seats.values()){
      let d=e.target-e.a;d=Math.atan2(Math.sin(d),Math.cos(d));e.a+=d*(1-Math.exp(-dt*4));
      e.g.position.set(Math.sin(e.a)*CR,0,Math.cos(e.a)*CR);e.g.rotation.y=e.a+Math.PI;
      const talk=e.voice==='talk';e.glow.material.opacity=talk?.6+Math.sin(t*8)*.3:0;
      e.fallen.visible=!!e.out;if(e.body){e.body.visible=!e.out;animate(e.body.userData,dt,t,talk);}
      if(e.aim.visible)e.aim.scale.setScalar(1+Math.sin(t*5)*.08);
    }
    placeCamera();
    top.visible=cam.position.y<H-.3;chand.visible=cam.position.y<4.3||view==='eye';
    for(const b of bays)b.g.visible=cam.position.x*Math.sin(b.a)+cam.position.z*Math.cos(b.a)<WALL-.7;
    dark+=((game.night?1:0)-dark)*(1-Math.exp(-dt*1.6));
    lamp.intensity=(85+Math.sin(t*3)*2)*(1-.5*dark);lamp.color.lerpColors(lampDay,lampNight,dark);
    hemi.color.lerpColors(hemiDay,hemiNight,dark);warm.intensity=14*(1-.85*dark);renderer.toneMappingExposure=1.05-.3*dark;decor.update(t);
    scene.updateMatrixWorld();cam.updateMatrixWorld();placeLabels();
    if(composer)composer.render();else renderer.render(scene,cam);
  };
  raf=requestAnimationFrame(loop);
  const Q={low:{pr:1,shadow:0,fx:0},medium:{pr:1.25,shadow:1024,fx:0},high:{pr:1.5,shadow:2048,fx:1},ultra:{pr:2,shadow:4096,fx:1}};
  let composer=null,quality='';
  function freeFx(){if(!composer)return;composer.passes.forEach(p=>p.dispose&&p.dispose());composer.dispose();composer=null;}
  function setQuality(name){
    document.body.dataset.gfx=name;
    quality=Q[name]?name:'medium';const c=Q[quality];freeFx();
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,c.pr));renderer.shadowMap.enabled=!!c.shadow;
    if(c.shadow){lamp.shadow.mapSize.setScalar(c.shadow);lamp.shadow.map?.dispose();lamp.shadow.map=null;}
    scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});
    if(c.fx){
      composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4}));
      composer.addPass(new RenderPass(scene,cam));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(W,Hh),.16,.4,.95));
      composer.addPass(new OutputPass());
      composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'uniform sampler2D tDiffuse;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;c=mix(c,c*c*(3.-2.*c),.28);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.92);c*=mix(vec3(.94,.98,1.06),vec3(1.05,1.,.94),smoothstep(.1,.7,l));c*=1.-.55*smoothstep(.35,.85,distance(v,vec2(.5)));gl_FragColor=vec4(c,1.);}'}));
    }
    resize();
    try{localStorage.setItem('gfx',quality);}catch{}
  }
  const sel=document.createElement('select');sel.id='gfx';sel.setAttribute('aria-label','کیفیت گرافیک');
  for(const [v,t] of [['low','گرافیک: کم'],['medium','گرافیک: متوسط'],['high','گرافیک: زیاد'],['ultra','گرافیک: اولترا']])sel.add(new Option(t,v));
  (document.getElementById('settings')||document.body).append(sel);
  let saved='';try{saved=localStorage.getItem('gfx')||'';}catch{}
  setQuality(saved||(small?'medium':'high'));sel.value=quality;sel.onchange=()=>setQuality(sel.value);ro.observe(host);
  function dispose(){
    removeEventListener('pointermove',hover);
    freeFx();sel.remove();
    dead=true;cancelAnimationFrame(raf);ro.disconnect();
    el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('wheel',wheel);el.removeEventListener('dblclick',reset);
    for(const e of seats.values())removeEntry(e);seats.clear();
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});renderer.dispose();el.remove();labels.remove();
  }
  return {setSeats,setGame,setView,dispose,
    get view(){return view;},
    // used by the automated tests and by the offline hero-image render
    debug:{quality:()=>quality,scene,camera:cam,renderer,seats,loaded:()=>[...seats.values()].every(e=>e.body),freeze(){cancelAnimationFrame(raf);},setHome(a){homeAz=a;}}};
}
