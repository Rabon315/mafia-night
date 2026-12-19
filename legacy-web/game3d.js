// First-person seated 3D room for MAFIA ACADEMY. Geometry matches realtime/server.js (12 chairs, radius 4.6).
// API: const g=createGame3D(hostEl,{modelFor}); g.setSeats([{name,sit,profile}],me); g.dispose();
import * as THREE from 'three';
const CH=12,CR=4.6,TR=3.85,GOLD='#f4dba0';
export function createGame3D(host,{modelFor}){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.outputColorSpace=THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);renderer.domElement.style.touchAction='none';
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x070403);scene.fog=new THREE.FogExp2(0x070403,.03);
  const cam=new THREE.PerspectiveCamera(68,1,.05,60);cam.rotation.order='YXZ';
  const own=[];const keep=o=>(own.push(o),o);
  const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=keep(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);return t;};
  const mat=(o)=>keep(new THREE.MeshStandardMaterial(o));
  const woodTex=(base,rep)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<240;i++){const y=Math.random()*h;g.strokeStyle='rgba('+(15+Math.random()*30|0)+',8,3,'+(.1+Math.random()*.22)+')';g.lineWidth=1+Math.random()*3;
      g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+Math.random()*16-8,w*.7,y+Math.random()*16-8,w,y);g.stroke();}},rep);
  const marble=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#0b0908';g.fillRect(0,0,w,h);
    for(let i=0;i<40;i++){g.strokeStyle='rgba(200,170,110,'+(.03+Math.random()*.08)+')';g.lineWidth=.6+Math.random()*1.4;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);
      for(let k=0;k<6;k++){x+=Math.random()*90-45;y+=Math.random()*90-45;g.lineTo(x,y);}g.stroke();}},[4,4]);
  const mesh=(geo,m,x=0,y=0,z=0,shadow=true)=>{keep(geo);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=shadow;return o;};
  const wood=mat({map:woodTex('#3a2113',[3,3]),roughness:.38,metalness:.05});
  const wall=mat({map:woodTex('#2a170d',[9,1.5]),roughness:.7,side:THREE.BackSide});
  const leather=mat({color:0x2a1410,roughness:.5});const gold=mat({color:0xc9a25a,metalness:.9,roughness:.3});
  // room
  const floor=mesh(new THREE.CircleGeometry(9.2,64),mat({map:marble,roughness:.25,metalness:.2}),0,0,0);floor.rotation.x=-Math.PI/2;scene.add(floor);
  scene.add(mesh(new THREE.CylinderGeometry(9.2,9.2,5.2,8,1,true),wall,0,2.6,0,false));
  const ceil=mesh(new THREE.CircleGeometry(9.2,32),mat({color:0x120b07,roughness:.9}),0,5.2,0,false);ceil.rotation.x=Math.PI/2;scene.add(ceil);
  // table
  scene.add(mesh(new THREE.CylinderGeometry(TR,TR,.1,72),wood,0,.74,0));
  scene.add(mesh(new THREE.CylinderGeometry(3.15,3.15,.02,72),mat({color:0x1a0f0b,roughness:.55}),0,.8,0,false));
  scene.add(mesh(new THREE.TorusGeometry(TR-.02,.03,8,96),gold,0,.79,0,false).rotateX(Math.PI/2));
  scene.add(mesh(new THREE.CylinderGeometry(.8,1.1,.7,24),wood,0,.35,0));
  // chairs
  const chairAt=i=>{const a=i*Math.PI*2/CH;return {x:Math.sin(a)*CR,z:Math.cos(a)*CR,a};};
  for(let i=0;i<CH;i++){const c=chairAt(i),g=new THREE.Group();g.position.set(c.x,0,c.z);g.rotation.y=c.a+Math.PI;
    g.add(mesh(new THREE.BoxGeometry(.62,.1,.6),leather,0,.46,0));g.add(mesh(new THREE.BoxGeometry(.62,.8,.08),leather,0,.9,-.3));
    [[-.26,-.26],[.26,-.26],[-.26,.26],[.26,.26]].forEach(l=>g.add(mesh(new THREE.CylinderGeometry(.03,.03,.42,8),wood,l[0],.21,l[1])));scene.add(g);}
  // chandelier + fireplace + light
  const ch=new THREE.Group();ch.position.y=4.1;ch.add(mesh(new THREE.TorusGeometry(1.1,.04,8,48),gold,0,0,0,false).rotateX(Math.PI/2));
  const candle=mat({color:0xffe2a8,emissive:0xffb85a,emissiveIntensity:2});
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ch.add(mesh(new THREE.CylinderGeometry(.03,.03,.16,8),candle,Math.cos(a)*1.1,.1,Math.sin(a)*1.1,false));}
  ch.add(mesh(new THREE.CylinderGeometry(.02,.02,1.1,6),gold,0,.55,0,false));scene.add(ch);
  const lamp=new THREE.PointLight(0xffc27a,55,16,2);lamp.position.set(0,3.9,0);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);scene.add(lamp);
  scene.add(new THREE.HemisphereLight(0x5a4030,0x120a06,.55));
  const fp=new THREE.Group();fp.position.set(0,0,-8.3);fp.add(mesh(new THREE.BoxGeometry(3,2.3,.4),mat({color:0x1b1511,roughness:.8}),0,1.15,0));
  fp.add(mesh(new THREE.BoxGeometry(3.4,.14,.6),wood,0,2.35,.05));fp.add(mesh(new THREE.BoxGeometry(1.5,1.2,.1),mat({color:0x030201}),0,.7,.22,false));
  const flame=mesh(new THREE.PlaneGeometry(1.3,.8),mat({color:0xff8a2a,emissive:0xff5a10,emissiveIntensity:2.2}),0,.55,.3,false);fp.add(flame);scene.add(fp);
  const fire=new THREE.PointLight(0xff7a2a,9,10,2);fire.position.set(0,.9,-7.4);scene.add(fire);
  // ---- camera: first person at my own seat
  let mySeat=-1,yaw=0,pitch=0,tYaw=0,tPitch=0;
  function placeCamera(){
    if(mySeat<0){cam.position.set(0,2.6,8.4);cam.rotation.set(-.2+pitch,yaw,0);return;}
    const c=chairAt(mySeat);cam.position.set(c.x-Math.sin(c.a)*.12,1.24,c.z-Math.cos(c.a)*.12);cam.rotation.set(-.2+pitch,c.a+yaw,0);
  }
  let drag=null;const el=renderer.domElement;
  const down=e=>{drag={x:e.clientX,y:e.clientY};el.setPointerCapture&&el.setPointerCapture(e.pointerId);};
  const move=e=>{if(!drag)return;tYaw=Math.max(-1.25,Math.min(1.25,tYaw+(e.clientX-drag.x)*.004));tPitch=Math.max(-.6,Math.min(.45,tPitch-(e.clientY-drag.y)*.003));drag={x:e.clientX,y:e.clientY};};
  const up=()=>{drag=null;};
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  // ---- other players: GLB when it exists, otherwise a clearly labelled MISSING MODEL plaque (never a random avatar)
  const ents=new Map(),glbCache=new Map();
  const loadGlb=id=>{const def=modelFor(id);if(!def)return Promise.resolve(null);if(!glbCache.has(id))glbCache.set(id,
    import('three/addons/loaders/GLTFLoader.js').then(m=>new m.GLTFLoader().loadAsync(def.glb)).then(g=>g.scene,()=>{console.info('[game3d] no model file for "'+id+'" ('+def.glb+') - placeholder shown');return null;}));return glbCache.get(id);};
  const textSprite=(lines)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
    g.fillStyle='rgba(8,5,3,.72)';g.strokeStyle='rgba(217,180,106,.75)';g.lineWidth=3;g.beginPath();g.roundRect?g.roundRect(6,10,500,108,14):g.rect(6,10,500,108);g.fill();g.stroke();
    g.fillStyle=GOLD;g.textAlign='center';g.textBaseline='middle';let f=54;g.font='700 '+f+'px Vazirmatn,Tahoma,sans-serif';while(g.measureText(lines).width>470&&f>20){f-=2;g.font='700 '+f+'px Vazirmatn,Tahoma,sans-serif';}
    g.fillText(lines,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false});const s=new THREE.Sprite(m);s.scale.set(1.6,.4,1);s.userData.dispose=[t,m];return s;};
  const plaque=(id,seat)=>{const c=document.createElement('canvas');c.width=256;c.height=320;const g=c.getContext('2d');
    g.fillStyle='#120c08';g.fillRect(0,0,256,320);g.strokeStyle='#b8893f';g.lineWidth=6;g.strokeRect(8,8,240,304);g.fillStyle='#d9b46a';g.textAlign='center';
    g.font='700 24px Arial';g.fillText('MODEL MISSING',128,80);g.font='700 44px Arial';g.fillStyle='#f4dba0';g.fillText(id||'(no profile)',128,165);
    g.font='16px Arial';g.fillStyle='#a58b5a';g.fillText(id?'assets/characters/'+id+'.glb':'users.profile is empty',128,215);g.fillText('seat '+(seat+1),128,250);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:t,roughness:.6});
    const o=new THREE.Mesh(new THREE.BoxGeometry(1,1.25,.05),m);o.position.set(0,1.12,.1);o.userData.dispose=[t,m,o.geometry];return o;};
  function buildEntity(p){
    const c=chairAt(p.sit),g=new THREE.Group();g.position.set(c.x,0,c.z);g.rotation.y=c.a+Math.PI;
    const holder=new THREE.Group();g.add(holder);g.userData.holder=holder;
    holder.add(plaque(p.profile,p.sit));
    const lab=textSprite(p.name);lab.position.set(0,2.0,0);g.add(lab);
    loadGlb(p.profile).then(model=>{if(model&&g.parent){holder.clear();const m=model.clone(true);holder.add(m);}});
    return g;
  }
  function freeEnt(g){g.traverse(o=>{(o.userData.dispose||[]).forEach(d=>d.dispose&&d.dispose());});}
  function setSeats(list,me){
    const want=new Map();let mine=-1;
    for(const p of list){if(p.name===me){mine=p.sit;continue;}if(p.sit>=0&&p.sit<CH)want.set(p.name,p);}
    mySeat=mine;
    for(const [n,e] of ents)if(!want.has(n)||e.key!==want.get(n).sit+'|'+want.get(n).profile+'|'+n){scene.remove(e.g);freeEnt(e.g);ents.delete(n);}
    for(const [n,p] of want)if(!ents.has(n)){const g=buildEntity(p);scene.add(g);ents.set(n,{g,key:p.sit+'|'+p.profile+'|'+n});}
  }
  // ---- loop
  let raf=0,t0=performance.now();
  const resize=()=>{const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();};
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const loop=t=>{raf=requestAnimationFrame(loop);yaw+=(tYaw-yaw)*.18;pitch+=(tPitch-pitch)*.18;if(!drag){tYaw*=.995;}
    const k=(t-t0)/1000;fire.intensity=8+Math.sin(k*9)*1.2+Math.sin(k*23)*.8;lamp.intensity=55+Math.sin(k*3)*1.5;placeCamera();renderer.render(scene,cam);};
  raf=requestAnimationFrame(loop);
  function dispose(){cancelAnimationFrame(raf);ro.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);
    for(const e of ents.values())freeEnt(e.g);ents.clear();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});own.forEach(o=>o.dispose&&o.dispose());renderer.dispose();el.remove();}
  return {setSeats,dispose,get mySeat(){return mySeat;}};
}
