// Cinematic 3D meeting room for MAFIA ACADEMY.
// Seats are decided by the realtime server (sit = 0..10); this file spaces the occupied ones evenly around the table.
// API: createGame3D(host,{modelForSeat,sideInset}) -> {setSeats(list,me), setView('table'|'eye'), dispose()}
//   list: [{name,sit,voice:'off'|'on'|'talk',dead,offline}]
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const MAX=11,TR=2.8,CR=3.3,TABLE_Y=.8,SEAT_Y=.5,WALL=11,H=6.4;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createGame3D(host,{modelForSeat,sideInset=()=>0}){
  const small=Math.min(innerWidth,innerHeight)<600;
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.5:2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const el=renderer.domElement;el.style.touchAction='none';host.appendChild(el);
  const labels=document.createElement('div');labels.className='labels3d';host.appendChild(labels);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0503);scene.fog=new THREE.Fog(0x0a0503,19,42);
  const cam=new THREE.PerspectiveCamera(46,1,.1,60);

  // ---------- materials ----------
  const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
  const tex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;};
  const grain=(base,rx,ry,vertical)=>tex(512,512,(g)=>{g.fillStyle=base;g.fillRect(0,0,512,512);
    if(vertical){g.translate(512,0);g.rotate(Math.PI/2);}
    for(let i=0;i<320;i++){const y=rnd()*512;g.strokeStyle=rnd()<.75?'rgba(10,4,1,'+(.1+rnd()*.3)+')':'rgba(190,110,55,'+(.04+rnd()*.1)+')';
      g.lineWidth=.6+rnd()*3;g.beginPath();g.moveTo(-10,y);g.bezierCurveTo(150,y+rnd()*14-7,360,y+rnd()*14-7,522,y);g.stroke();}},rx,ry);
  const std=o=>new THREE.MeshStandardMaterial(o);
  const M={
    table:std({map:grain('#3a1c10',1,1),color:0xc9b8ad,roughness:.33,metalness:.06}),
    wood:std({map:grain('#3b1d0f',1,1,true),roughness:.45}),
    wall:std({map:grain('#331b0e',4,1,true),roughness:.65}),
    dark:std({color:0x140a06,roughness:.8}),
    leather:std({color:0x4a120e,roughness:.42}),
    felt:std({color:0x25130c,roughness:.75}),
    gold:std({color:0xc59a4c,metalness:.85,roughness:.32}),
    velvet:std({color:0x4d0b0d,roughness:.88,side:THREE.DoubleSide}),
    glass:std({color:0xffffff,transparent:true,opacity:.22,roughness:.05,metalness:.3}),
    liquor:std({color:0x8a3a08,emissive:0x2a0e00,roughness:.15}),
    paper:std({color:0xd8c49a,roughness:.9}),
    bulb:new THREE.MeshBasicMaterial({color:0xffdfa0}),
  };
  const add=(parent,geo,m,x=0,y=0,z=0,cast=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;};
  const box=(p,w,h,d,m,x,y,z,r=0,cast=true)=>add(p,r?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),m,x,y,z,cast);
  const cyl=(p,a,b,h,m,x,y,z,n=20,cast=true)=>add(p,new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,cast);
  const ring=(p,r,t,m,y,seg=96)=>{const o=add(p,new THREE.TorusGeometry(r,t,8,seg),m,0,y,0,false);o.rotation.x=Math.PI/2;return o;};

  // ---------- room ----------
  const floor=add(scene,new THREE.CircleGeometry(WALL+1,64),std({map:grain('#21100a',6,6),roughness:.35,metalness:.1}),0,0,0,false);floor.rotation.x=-Math.PI/2;
  const rug=add(scene,new THREE.CircleGeometry(5.3,64),std({map:tex(512,512,g=>{g.fillStyle='#35090b';g.fillRect(0,0,512,512);
    for(const [r,c,w] of [[248,'#a9803d',5],[232,'#1c0506',14],[214,'#a9803d',3],[150,'#7a5428',2],[96,'#a9803d',4]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(256,256,r,0,7);g.stroke();}
    g.fillStyle='rgba(190,145,75,.45)';for(let i=0;i<32;i++){g.save();g.translate(256,256);g.rotate(i*Math.PI/16);g.beginPath();g.moveTo(0,-206);g.lineTo(8,-182);g.lineTo(0,-158);g.lineTo(-8,-182);g.fill();g.restore();}}),roughness:.95}),0,.006,0,false);rug.rotation.x=-Math.PI/2;

  const painting=seed=>tex(256,320,g=>{const gr=g.createRadialGradient(128,110,10,128,160,220);gr.addColorStop(0,['#8a5a2a','#6d5a38','#7a3d22'][seed%3]);gr.addColorStop(1,'#120904');g.fillStyle=gr;g.fillRect(0,0,256,320);
    if(seed%2){g.fillStyle='#0d0705';g.beginPath();g.moveTo(40,320);g.quadraticCurveTo(62,200,128,196);g.quadraticCurveTo(196,200,216,320);g.fill();g.fillStyle='#9a6a44';g.beginPath();g.ellipse(128,148,34,46,0,0,7);g.fill();
      g.fillStyle='#160b06';g.fillRect(70,94,116,13);g.fillRect(94,60,68,38);g.fillStyle='#d8c49a';g.beginPath();g.moveTo(112,198);g.lineTo(144,198);g.lineTo(128,250);g.fill();}
    else{g.fillStyle='#160c07';for(let i=0;i<9;i++){const w=22+rnd()*26,h=50+rnd()*110;g.fillRect(i*30-6,240-h,w,h);}g.fillStyle='#e0b466';for(let i=0;i<60;i++)g.fillRect(rnd()*256,140+rnd()*95,2,3);g.fillStyle='#241208';g.fillRect(0,240,256,80);}
    for(let i=0;i<900;i++){g.fillStyle='rgba(255,220,160,'+rnd()*.07+')';g.fillRect(rnd()*256,rnd()*320,3,1);}});

  // eight wall bays; a bay is hidden while the camera is behind it so it never blocks the view
  const bays=[],SEG=2*WALL*Math.tan(Math.PI/8);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,g=new THREE.Group();g.position.set(Math.sin(a)*WALL,0,Math.cos(a)*WALL);g.rotation.y=a+Math.PI;scene.add(g);bays.push({g,a});
    box(g,SEG,H,.2,M.wall,0,H/2,-.1,0,false);
    box(g,SEG,.22,.16,M.wood,0,1.35,.06);box(g,SEG,.3,.14,M.wood,0,.15,.05);box(g,SEG,.34,.3,M.wood,0,H-.2,.1);box(g,SEG,.05,.34,M.gold,0,H-.42,.1,0,false);
    for(const x of [-SEG/2,SEG/2]){box(g,.4,H,.3,M.wood,x,H/2,.08);box(g,.54,.22,.42,M.gold,x,H-.55,.1);box(g,.54,.3,.42,M.wood,x,.15,.1);}
    for(let k=-1;k<=1;k++){const x=k*2.5;box(g,2,.9,.05,M.wood,x,.75,.03,.02,false);box(g,1.7,.64,.06,M.wall,x,.75,.05,.02,false);}
    if(i%2===0){ // window with heavy drapes
      const glow=add(g,new THREE.PlaneGeometry(2.3,3.6),new THREE.MeshBasicMaterial({map:tex(64,256,c=>{const gr=c.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#1a1d28');gr.addColorStop(.55,i===4?'#c4893f':'#4a3a35');gr.addColorStop(1,'#120a08');c.fillStyle=gr;c.fillRect(0,0,64,256);})}),0,3.4,.04,false);
      glow.receiveShadow=false;
      for(const x of [-1.15,0,1.15])box(g,.07,3.6,.06,M.dark,x,3.4,.08,0,false);for(const y of [2.6,3.9])box(g,2.3,.07,.06,M.dark,0,y,.08,0,false);
      for(const s of [-1,1]){const geo=new THREE.PlaneGeometry(1.55,4.6,40,24),p=geo.attributes.position;
        for(let v=0;v<p.count;v++){const x=p.getX(v),y=p.getY(v),waist=1-.42*Math.exp(-Math.pow((y+.5)/.7,2));p.setX(v,(x+s*.78)*waist-s*.78);p.setZ(v,Math.sin(x*17)*.1+Math.sin(x*7)*.04);}
        geo.computeVertexNormals();add(g,geo,M.velvet,s*1.55,3.3,.32);box(g,.5,.09,.1,M.gold,s*2.05,2.8,.46);}
      box(g,4.9,.55,.45,M.velvet,0,5.55,.3,.12);box(g,4.9,.05,.48,M.gold,0,5.27,.3,0,false);
    }else{ // portraits and sconces
      for(const [x,w,h,s] of [[-1.7,1.5,1.9,i],[1.7,1.5,1.9,i+1]]){box(g,w+.22,h+.22,.1,M.gold,x,3.25,.08,.04);box(g,w+.06,h+.06,.04,M.dark,x,3.25,.13);add(g,new THREE.PlaneGeometry(w-.06,h-.06),std({map:painting(s),roughness:.55}),x,3.25,.157,false);}
      for(const x of [-3.4,0,3.4]){box(g,.14,.4,.08,M.gold,x,3.3,.06);cyl(g,.11,.07,.2,M.bulb,x,3.6,.2,12,false);
        const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex(),blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55}));halo.position.set(x,3.65,.3);halo.scale.set(1.5,1.9,1);g.add(halo);}
    }
  }
  function haloTex(){return haloTex.t||(haloTex.t=tex(128,128,g=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,190,100,.9)');gr.addColorStop(.3,'rgba(255,150,60,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}));}

  // coffered ceiling + chandelier (hidden when the camera rises above them)
  const top=new THREE.Group();scene.add(top);
  const ceil=add(top,new THREE.PlaneGeometry(26,26),M.dark,0,H,0,false);ceil.rotation.x=Math.PI/2;
  for(let i=-4;i<=4;i++){box(top,26,.18,.16,M.wood,0,H-.09,i*2.6,0,false);box(top,.16,.18,26,M.wood,i*2.6,H-.09,0,0,false);}
  const chand=new THREE.Group();chand.position.y=3.85;scene.add(chand);
  cyl(chand,.02,.02,H-3.85,M.gold,0,(H-3.85)/2,0,8,false);ring(chand,.85,.035,M.gold,0);ring(chand,.45,.03,M.gold,.35);
  add(chand,new THREE.SphereGeometry(.62,32,12,0,Math.PI*2,Math.PI*.62,Math.PI*.38),std({color:0xffc877,emissive:0xd8862c,emissiveIntensity:.9,transparent:true,opacity:.92}),0,.36,0,false);
  for(let i=0;i<10;i++){const a=i*Math.PI/5,x=Math.cos(a)*.85,z=Math.sin(a)*.85;cyl(chand,.022,.022,.17,M.paper,x,.1,z,8,false);add(chand,new THREE.SphereGeometry(.04,8,8),M.bulb,x,.23,z,false).scale.y=1.6;
    add(chand,new THREE.OctahedronGeometry(.045),M.glass,x,-.14,z,false).scale.y=2;}

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xb08a66,0x22100a,1.15));
  const lamp=new THREE.SpotLight(0xffc47c,85,14,1.05,.55,1.6);lamp.position.set(0,4.6,0);lamp.castShadow=true;lamp.shadow.mapSize.setScalar(small?1024:2048);lamp.shadow.bias=-.0004;scene.add(lamp,lamp.target);
  const warm=new THREE.PointLight(0xffa550,22,20,1.6);warm.position.set(0,3.5,0);scene.add(warm);
  for(const [x,z,c,i] of [[-7,5,0xff9a4a,45],[7,-5,0xff9a4a,45],[-6,-7,0xffb060,40],[6,7,0x8aa0c8,24]]){const l=new THREE.PointLight(c,i,18,1.7);l.position.set(x,3.6,z);scene.add(l);}

  // ---------- table and props ----------
  const table=new THREE.Group();scene.add(table);
  cyl(table,TR,TR-.06,.09,M.table,0,TABLE_Y-.045,0,96);ring(table,TR,.035,M.wood,TABLE_Y-.02);ring(table,TR-.3,.012,M.gold,TABLE_Y+.002);
  cyl(table,TR-.25,TR-.3,.14,M.wood,0,TABLE_Y-.16,0,64);cyl(table,.55,.8,.5,M.wood,0,.32,0,12);cyl(table,1.25,1.35,.1,M.wood,0,.07,0,8);
  const felt=add(table,new THREE.CircleGeometry(.95,64),M.felt,0,TABLE_Y+.003,0,false);felt.rotation.x=-Math.PI/2;ring(table,.95,.012,M.gold,TABLE_Y+.006);
  const top_=TABLE_Y+.005;
  cyl(table,.13,.15,.3,M.liquor,.25,top_+.15,-.2,6);cyl(table,.16,.17,.38,M.glass,.25,top_+.19,-.2,6,false);add(table,new THREE.OctahedronGeometry(.09),M.glass,.25,top_+.47,-.2,false);
  cyl(table,.2,.17,.05,M.glass,-.3,top_+.025,.2,24);const cigar=cyl(table,.022,.022,.3,std({color:0x5a3418,roughness:.8}),-.26,top_+.07,.2,8);cigar.rotation.z=Math.PI/2;
  for(let i=0;i<4;i++)box(table,.55,.018,.38,M.paper,-.25+i*.012,top_+.01+i*.019,-.38,0).rotation.y=.35+i*.04;

  // ---------- chairs ----------
  const chair=()=>{const g=new THREE.Group();
    box(g,.72,.13,.66,M.leather,0,SEAT_Y-.04,0,.05);box(g,.78,.09,.72,M.wood,0,SEAT_Y-.13,0,.02);
    box(g,.66,.6,.13,M.leather,0,.86,-.37,.06);box(g,.76,.1,.16,M.wood,0,1.2,-.37,.045);
    for(const x of [-.39,.39]){box(g,.09,.86,.14,M.wood,x,.8,-.37,.035);add(g,new THREE.SphereGeometry(.055,16,12),M.gold,x,1.28,-.37);
      box(g,.11,.07,.55,M.wood,x,.73,-.05,.03);cyl(g,.035,.03,.28,M.wood,x,.57,.17,10);
      for(const z of [-.32,.3])cyl(g,.045,.028,SEAT_Y-.14,M.wood,x*.92,(SEAT_Y-.14)/2,z,10);}
    for(let r=0;r<3;r++)for(let c=-1;c<=1;c++)add(g,new THREE.SphereGeometry(.018,8,6),M.gold,c*.18+(r%2)*.09,.76+r*.15,-.3,false);
    return g;};

  // ---------- characters ----------
  const loader=new GLTFLoader(),cache=new Map();
  const load=def=>{if(!cache.has(def.glb))cache.set(def.glb,loader.loadAsync(def.glb).then(g=>prepare(g.scene,def),e=>{console.error('[game3d] model failed',def.glb,e);cache.delete(def.glb);return null;}));return cache.get(def.glb);};
  // turn a bone so that the direction to its child points along dir (model space: +Z is forward)
  function aim(root,bone,child,dir){
    if(!bone||!child)return;root.updateMatrixWorld(true);
    const from=child.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(from,dir.clone().normalize());
    const world=bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(q),parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(parent.invert().multiply(world));
  }
  function prepare(model,def){
    const root=new THREE.Group();root.add(model);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
    root.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(model);model.scale.multiplyScalar(1.78/(bb.max.y-bb.min.y));
    const b=n=>model.getObjectByName('Bip01_'+n);
    for(const [s,x] of [['L',1],['R',-1]]){
      const side=b(s+'_UpperArm')?Math.sign(b(s+'_UpperArm').getWorldPosition(V()).x)||x:x;
      aim(root,b(s+'_Thigh'),b(s+'_Calf'),V(side*.12,-.02,1));
      aim(root,b(s+'_Calf'),b(s+'_Foot'),V(0,-1,.04));
      aim(root,b(s+'_Foot'),b(s+'_Toe0'),V(0,-.45,1));
      aim(root,b(s+'_UpperArm'),b(s+'_Forearm'),V(side*.2,-.86,.34));
      aim(root,b(s+'_Forearm'),b(s+'_Hand'),V(-side*.27,.02,1));
      aim(root,b(s+'_Hand'),b(s+'_Finger2'),V(-side*.15,-.12,1));
    }
    root.updateMatrixWorld(true);
    const pelvis=b('Pelvis'),head=b('Head');
    if(pelvis){const p=pelvis.getWorldPosition(V());model.position.y+=SEAT_Y+.13-p.y;model.position.z+=-.14-p.z;}
    root.updateMatrixWorld(true);
    if(def.hat!==null&&head){const hat=new THREE.Group(),m=std({color:def.hat,roughness:.75});
      cyl(hat,.205,.205,.016,m,0,0,0,32);cyl(hat,.11,.128,.13,m,0,.068,0,32);cyl(hat,.131,.131,.032,M.dark,0,.026,0,32);
      const hp=head.getWorldPosition(V());hat.position.set(hp.x,hp.y+.165,hp.z+.015);hat.rotation.x=.06;root.add(hat);root.updateMatrixWorld(true);head.attach(hat);}
    root.userData={head,spine:b('Spine1')};
    root.userData.base={head:head&&head.quaternion.clone(),spine:root.userData.spine&&root.userData.spine.quaternion.clone()};
    return root;
  }

  // ---------- players ----------
  const seats=new Map(); // server seat index -> entry
  let spots=[],mine=null,dead=false;
  function makeEntry(sit){
    const g=chair();scene.add(g);
    const glow=add(g,new THREE.RingGeometry(.2,.27,32),new THREE.MeshBasicMaterial({color:0xffcf6a,transparent:true,opacity:0,depthWrite:false}),0,TABLE_Y+.012,CR-TR+.38,false);glow.rotation.x=-Math.PI/2;
    cyl(g,.055,.045,.13,M.glass,.3,TABLE_Y+.07,CR-TR+.3,16,false);cyl(g,.047,.04,.055,M.liquor,.3,TABLE_Y+.035,CR-TR+.3,16,false);
    const lab=document.createElement('div');lab.className='tag';const nm=document.createElement('b'),st=document.createElement('small');lab.append(nm,st);labels.append(lab);
    const e={sit,g,glow,lab,nm,st,body:null,a:null,target:0,voice:'off'};
    load(modelForSeat(sit)).then(m=>{if(m&&!dead&&seats.get(sit)===e){e.body=m;g.add(m);}});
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
      const isMe=p.name===me;if(isMe)mine=e;
      e.voice=p.voice||'off';
      e.nm.textContent=p.name+(isMe?' (تو)':'');
      e.st.textContent=p.dead?'✝ حذف شده':p.offline?'⚠ قطع اتصال':e.voice==='talk'?'🔊 در حال صحبت':e.voice==='on'?'🎙 میکروفون روشن':'🔇 میکروفون خاموش';
      e.lab.className='tag v-'+e.voice+(isMe?' me':'')+(p.dead?' dead':'');
    });
    // nobody (or one player) yet: keep a few empty chairs so the table is never bare
    while(spots.length){const s=spots.pop();scene.remove(s);s.traverse(o=>o.geometry&&o.geometry.dispose());}
    if(order.length<2)for(let k=order.length;k<6;k++){const s=chair(),a=k*Math.PI/3;s.position.set(Math.sin(a)*CR,0,Math.cos(a)*CR);s.rotation.y=a+Math.PI;scene.add(s);spots.push(s);}
  }

  // ---------- camera ----------
  let view='table',az=0,elv=0,zoom=1,taz=0,tel=0,tzoom=1,homeAz=null,W=1,Hh=1;
  const pointers=new Map();let pinch=0;
  const down=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId);}catch{}pinch=0;};
  const move=e=>{const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)tzoom=clamp(tzoom*pinch/d,.55,1.35);pinch=d;return;}
    taz-=dx*.006*(view==='eye'?-.6:1);tel=clamp(tel+dy*.004,-.45,.55);if(view==='eye')taz=clamp(taz,-1.3,1.3);};
  const up=e=>{pointers.delete(e.pointerId);pinch=0;};
  const wheel=e=>{e.preventDefault();tzoom=clamp(tzoom*(1+Math.sign(e.deltaY)*.08),.55,1.35);};
  const reset=()=>{taz=0;tel=0;tzoom=1;};
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',wheel,{passive:false});el.addEventListener('dblclick',reset);
  function setView(v){view=v==='eye'?'eye':'table';reset();az=0;elv=0;}
  function placeCamera(){
    const mineA=mine?mine.a:0;
    if(view==='eye'&&mine){
      const x=Math.sin(mineA),z=Math.cos(mineA);cam.fov=(W<Hh?82:66);cam.position.set(x*(CR-.12),1.56,z*(CR-.12));
      const yaw=mineA+Math.PI+az;cam.lookAt(cam.position.x+Math.sin(yaw),cam.position.y-.2-elv,cam.position.z+Math.cos(yaw));
      mine.g.visible=false;cam.updateProjectionMatrix();return;
    }
    if(mine)mine.g.visible=true;
    const free=Math.max(W*.45,W-sideInset()),aspect=free/Hh,portrait=aspect<1;
    cam.fov=portrait?54:42;
    const t=Math.tan(cam.fov*Math.PI/360),R=CR+.85;
    const pitch=clamp((portrait?.78:.4)+elv,.2,1.15);
    const dist=clamp(Math.max(R/(t*aspect)+R*.25,R*(Math.sin(pitch)+.22)/t),7,19)*zoom;
    const a=(homeAz??mineA)+az+(mine?1.3:0),h=Math.cos(pitch)*dist;
    cam.position.set(Math.sin(a)*h,1.05+Math.sin(pitch)*dist,Math.cos(a)*h);cam.lookAt(0,portrait?.7:.85,0);cam.updateProjectionMatrix();
  }

  const proj=V();
  function placeLabels(){
    const list=[];
    for(const e of seats.values()){
      proj.set(0,e.body?(modelForSeat(e.sit).hat!==null?2.02:1.93):1.7,-.15);e.g.localToWorld(proj).project(cam);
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
  const resize=()=>{W=host.clientWidth||innerWidth;Hh=host.clientHeight||innerHeight;renderer.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix();labels.classList.toggle('compact',W<560);};
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const q=new THREE.Quaternion(),X=V(1,0,0);
  const loop=now=>{
    raf=requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000),k=1-Math.exp(-dt*9),t=now/1000;last=now;
    az+=(taz-az)*k;elv+=(tel-elv)*k;zoom+=(tzoom-zoom)*k;
    for(const e of seats.values()){
      let d=e.target-e.a;d=Math.atan2(Math.sin(d),Math.cos(d));e.a+=d*(1-Math.exp(-dt*4));
      e.g.position.set(Math.sin(e.a)*CR,0,Math.cos(e.a)*CR);e.g.rotation.y=e.a+Math.PI;
      const talk=e.voice==='talk';e.glow.material.opacity=talk?.6+Math.sin(t*8)*.3:0;
      const u=e.body&&e.body.userData;
      if(u&&u.spine){u.spine.quaternion.copy(u.base.spine).multiply(q.setFromAxisAngle(X,Math.sin(t*1.4+e.sit)*.006));}
      if(u&&u.head){u.head.quaternion.copy(u.base.head).multiply(q.setFromAxisAngle(X,Math.sin(t*.6+e.sit*2)*.035+(talk?Math.sin(t*9)*.05:0)));}
    }
    placeCamera();
    top.visible=cam.position.y<H-.3;chand.visible=cam.position.y<4.3||view==='eye';
    for(const b of bays)b.g.visible=cam.position.x*Math.sin(b.a)+cam.position.z*Math.cos(b.a)<WALL-.7;
    lamp.intensity=85+Math.sin(t*3)*2;
    scene.updateMatrixWorld();cam.updateMatrixWorld();placeLabels();
    renderer.render(scene,cam);
  };
  raf=requestAnimationFrame(loop);
  function dispose(){
    dead=true;cancelAnimationFrame(raf);ro.disconnect();
    el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('wheel',wheel);el.removeEventListener('dblclick',reset);
    for(const e of seats.values())removeEntry(e);seats.clear();
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});renderer.dispose();el.remove();labels.remove();
  }
  return {setSeats,setView,dispose,
    get view(){return view;},
    // used by the automated tests and by the offline hero-image render
    debug:{scene,camera:cam,renderer,seats,loaded:()=>[...seats.values()].every(e=>e.body),freeze(){cancelAnimationFrame(raf);},setHome(a){homeAz=a;}}};
}
