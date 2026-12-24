// Room dressing: paintings, fireplace, bookcases, clock, bar, table props. All artwork is original, drawn in code.
import * as THREE from 'three';
export function decorate({bays,table,M,std,tex,add,box,cyl,rnd,WALL,TABLE_Y,haloTex}){
  const V2=(x,y)=>new THREE.Vector2(x,y);
  const oil=kind=>tex(384,480,g=>{
    const sky=(a,b,c)=>{const r=g.createLinearGradient(0,0,0,480);r.addColorStop(0,a);r.addColorStop(.6,b);r.addColorStop(1,c);g.fillStyle=r;g.fillRect(0,0,384,480);};
    const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill();};
    const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.fill();};
    if(kind==='ship'){sky('#1c2430','#8a6038','#0c1216');oval(290,100,34,34,'#f0d9a0');
      for(let i=0;i<260;i++){g.strokeStyle='rgba(220,170,100,'+rnd()*.3+')';g.beginPath();const x=rnd()*384,y=300+rnd()*180;g.moveTo(x,y);g.quadraticCurveTo(x+12,y-6,x+26,y);g.stroke();}
      poly('#120b07',[70,330],[310,330],[270,372],[110,372]);for(const [x,h] of [[130,190],[195,240],[255,170]]){g.fillStyle='#1a100a';g.fillRect(x,330-h,4,h);poly('#c9ad7c',[x+6,342-h],[x+52,300-h/3],[x+6,310]);}}
    else if(kind==='hills'){sky('#3b4a52','#d39a55','#2a1a0c');for(const [y,c] of [[250,'#6b4a2c'],[300,'#48331d'],[360,'#2b1f10']]){g.fillStyle=c;g.beginPath();g.moveTo(0,480);for(let x=0;x<=384;x+=48)g.lineTo(x,y+rnd()*50-25);g.lineTo(384,480);g.fill();}
      for(const x of [60,88,300]){oval(x,300,11,70,'#141006');}g.fillStyle='#caa368';g.fillRect(200,290,46,34);poly('#6e2b18',[194,292],[223,266],[252,292]);}
    else if(kind==='still'){sky('#140b06','#2e170b','#0c0603');g.fillStyle='#4a2612';g.fillRect(0,340,384,140);
      poly('#3a4a30',[110,340],[100,250],[128,210],[128,140],[152,140],[152,210],[180,250],[170,340]);for(const [x,y,c] of [[220,315,'#9b2b1c'],[262,320,'#c08a2a'],[240,285,'#7b1f2a'],[292,318,'#8a3a14'],[75,322,'#b5701e']]){oval(x,y,27,26,c);oval(x-8,y-9,7,6,'rgba(255,235,190,.5)');}}
    else if(kind==='city'){sky('#0e1626','#4a3a40','#0a0705');oval(90,90,30,30,'#e8dcc0');for(let i=0;i<14;i++){const x=i*29-10,h=90+rnd()*190;g.fillStyle='#0d0a0c';g.fillRect(x,380-h,30,h);g.fillStyle='#e7b45a';for(let k=0;k<12;k++)if(rnd()<.5)g.fillRect(x+4+(k%3)*8,390-h+Math.floor(k/3)*18,4,7);}
      g.fillStyle='#17100c';g.fillRect(0,380,384,100);oval(150,420,20,20,'#000');oval(250,420,20,20,'#000');poly('#2a0d0a',[110,420],[130,390],[165,370],[235,370],[262,392],[295,400],[295,420]);}
    else{sky(kind==='don'?'#5a3618':'#2f3a2c','#2a1609','#0d0603');
      poly('#0d0908',[30,480],[70,330],[140,286],[244,286],[314,330],[354,480]);poly('#e6d6b4',[160,286],[224,286],[192,380]);poly(kind==='don'?'#7a1812':'#1a1210',[184,296],[200,296],[206,376],[192,394],[178,376]);
      g.fillStyle='#a8714a';g.fillRect(168,240,48,52);oval(192,192,56,72,'#bb845a');oval(212,196,30,62,'rgba(60,25,10,.35)');
      for(const x of [170,214]){oval(x,184,8,4,'#1b0d06');g.fillStyle='#2b160a';g.fillRect(x-14,168,28,5);}g.fillStyle='rgba(90,45,25,.6)';g.fillRect(188,190,8,32);g.fillStyle='#4a2414';g.fillRect(174,236,36,5);
      if(kind==='don'){oval(192,136,96,17,'#100a07');poly('#16100b',[134,134],[144,78],[192,92],[240,78],[250,134]);g.fillStyle='#000';g.fillRect(138,116,108,12);}
      else{oval(192,138,60,34,'#8f877a');}}
    for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(255,215,150,'+rnd()*.09+')':'rgba(0,0,0,'+rnd()*.12+')';g.fillRect(rnd()*384,rnd()*480,2+rnd()*5,1+rnd()*2);}
    const v=g.createRadialGradient(192,200,90,192,240,330);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.65)');g.fillStyle=v;g.fillRect(0,0,384,480);});
  const painting=(g,kind,x,y,w,h,z=.1)=>{box(g,w+.26,h+.26,.08,M.gold,x,y,z,.03);box(g,w+.12,h+.12,.04,M.wood,x,y,z+.05);box(g,w+.04,h+.04,.02,M.gold,x,y,z+.075);
    add(g,new THREE.PlaneGeometry(w,h),std({map:oil(kind),roughness:.45,emissive:0xffffff,emissiveIntensity:.0}),x,y,z+.09,false);
    for(const sx of [-1,1])for(const sy of [-1,1])add(g,new THREE.SphereGeometry(.07,12,8),M.gold,x+sx*(w/2+.11),y+sy*(h/2+.11),z+.04,false);
    cyl(g,.03,.03,w*.5,M.gold,x,y+h/2+.3,z+.2,8,false).rotation.z=Math.PI/2;};
  const flames=[];
  const flame=(g,x,y,z,s)=>{const f=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex(),blending:THREE.AdditiveBlending,depthWrite:false}));f.position.set(x,y,z);f.scale.set(s,s*1.5,1);f.userData.s=s;g.add(f);flames.push(f);};
  const books=(g,x0)=>{box(g,2.1,4,.12,M.dark,x0,2.2,.06);for(const x of [-1.08,1.08])box(g,.12,4.1,.45,M.wood,x0+x,2.2,.22);box(g,2.35,.18,.55,M.wood,x0,4.3,.25);
    const cols=[0x5a1410,0x1f3326,0x1b2438,0x6b4a1c,0x3a1a12].map(c=>std({color:c,roughness:.6}));
    for(let r=0;r<5;r++){const y=.3+r*.8;box(g,2.1,.07,.42,M.wood,x0,y,.22);let x=-.98;while(x<.93){const w=.07+rnd()*.08,h=.45+rnd()*.22,m=cols[rnd()*5|0];box(g,w,h,.28,m,x0+x+w/2,y+.035+h/2,.24,0,false);box(g,w*1.02,.025,.285,M.gold,x0+x+w/2,y+h*.75,.245,0,false);x+=w+.012+(rnd()<.07?.14:0);}}};
  const vase=(g,x,y,z,pts,m)=>add(g,new THREE.LatheGeometry(pts.map(p=>V2(...p)),24),m,x,y,z);
  bays.forEach(({g},i)=>{
    if(i===1||i===5){ // sideboard with candles and a small landscape
      painting(g,i===1?'still':'ship',0,3.9,1.2,.9);painting(g,i===1?'city':'hills',0,2.35,.9,.6);
      box(g,2.2,.95,.55,M.wood,0,.55,.35,.04);box(g,2.35,.07,.65,M.table,0,1.06,.37);
      for(const x of [-.55,0,.55]){box(g,.46,.6,.03,M.wall,x,.55,.64);add(g,new THREE.SphereGeometry(.03,8,8),M.gold,x+.16,.55,.67,false);}
      for(const x of [-.85,.85]){cyl(g,.03,.11,.5,M.gold,x,1.34,.38);cyl(g,.025,.025,.16,M.paper,x,1.66,.38,8,false);flame(g,x,1.82,.4,.22);}
      vase(g,.35,1.1,.4,[[0,0],[.11,0],[.17,.14],[.05,.32],[.07,.4]],M.liquor);
    }else if(i===3||i===7){books(g,-3.35);books(g,3.35);painting(g,i===3?'don':'elder',0,4.1,1,1.25,.08);}
    else if(i===4){ // fireplace under the great portrait
      const stone=std({color:0x3a2c25,roughness:.55});for(const x of [-1.15,1.15])box(g,.45,1.7,.55,stone,x,.85,.45,.05);box(g,2.9,.3,.65,stone,0,1.8,.48,.04);box(g,3.2,.1,.8,M.table,0,2,.5);
      box(g,1.85,1.6,.1,std({color:0x050302,roughness:1}),0,.8,.26);for(const x of [-.35,.05,.4])cyl(g,.09,.09,.9,M.wood,x*.6,.14+Math.abs(x)*.1,.5,8).rotation.z=Math.PI/2+x;
      for(const x of [-.4,-.15,.1,.35])flame(g,x,.45,.62,.45);
      painting(g,'don',0,3.55,1.5,1.95,.35);for(const x of [-1.2,1.2])vase(g,x,2.05,.5,[[0,0],[.12,0],[.04,.1],[.14,.35],[.06,.55],[.09,.6]],M.gold);
    }else{ // beside the drapes: grandfather clock, bar, plant
      const x=-3.5;box(g,.75,3,.45,M.wood,x,1.5,.3,.05);box(g,.95,.25,.6,M.wood,x,3.1,.32,.06);box(g,.9,.2,.55,M.wood,x,.1,.32);
      const face=add(g,new THREE.CircleGeometry(.26,32),M.paper,x,2.55,.54,false);face.rotation.z=0;for(const [a,l] of [[1,.18],[-1.3,.13]])box(g,.02,l,.01,M.dark,x-Math.sin(a)*l/2,2.55+Math.cos(a)*l/2,.55).rotation.z=a;
      add(g,new THREE.TorusGeometry(.28,.025,8,40),M.gold,x,2.55,.55,false);cyl(g,.01,.01,.8,M.gold,x,1.5,.54,6);add(g,new THREE.SphereGeometry(.1,16,12),M.gold,x,1.1,.54);
      box(g,1.4,.06,.55,M.wood,3.45,1,.4);box(g,1.4,.06,.55,M.wood,3.45,.45,.4);for(const bx of [2.78,4.12])cyl(g,.03,.03,1.1,M.gold,bx,.55,.62,8);
      for(let k=0;k<4;k++)vase(g,3+k*.3,1.03,.4,[[0,0],[.09,0],[.1,.28],[.03,.4],[.035,.52],[0,.53]],k%2?M.liquor:M.glass);
      vase(g,3.45,.48,.4,[[0,0],[.2,0],[.26,.25],[.22,.28]],M.gold);
    }
  });
  // table: cut-glass decanter, candelabrum, cards, coins, pocket watch, a resting fedora and cigar smoke
  const y=TABLE_Y+.004;
  vase(table,.3,y,-.2,[[0,0],[.14,0],[.17,.1],[.13,.2],[.045,.27],[.05,.36],[.07,.38]],M.glass);vase(table,.3,y+.008,-.2,[[0,0],[.13,0],[.155,.09],[.12,.15],[0,.15]],M.liquor);add(table,new THREE.OctahedronGeometry(.07),M.glass,.3,y+.45,-.2,false);
  cyl(table,.04,.13,.05,M.gold,-.05,y+.025,.02);cyl(table,.02,.02,.4,M.gold,-.05,y+.22,.02,8);box(table,.46,.025,.025,M.gold,-.05,y+.34,.02);
  for(const [dx,h] of [[-.22,.34],[0,.42],[.22,.34]]){cyl(table,.035,.02,.04,M.gold,-.05+dx,y+h+.02,.02,10);cyl(table,.018,.018,.16,M.paper,-.05+dx,y+h+.12,.02,8,false);flame(table,-.05+dx,y+h+.24,.02,.13);}
  const red=std({color:0x7a0f0c,roughness:.5});
  for(let i=0;i<5;i++){const c=box(table,.14,.004,.21,M.paper,.38+i*.075,y+.003+i*.003,.42+Math.abs(i-2)*.02);c.rotation.y=(2-i)*.2;box(c,.04,.002,.04,i%2?red:M.dark,0,.004,0).rotation.y=.79;}
  for(let i=0;i<14;i++)cyl(table,.04,.04,.012,M.gold,-.55+(i%3)*.09,y+.006+Math.floor(i/3)*.013,.5,16);
  cyl(table,.075,.075,.02,M.gold,.6,y+.01,.05,24);cyl(table,.06,.06,.004,M.paper,.6,y+.022,.05,24,false);
  const felt=std({color:0x17110d,roughness:.85});cyl(table,.25,.25,.015,felt,-.58,y+.008,-.05,32);cyl(table,.13,.15,.15,felt,-.58,y+.09,-.05,24);cyl(table,.153,.153,.035,red,-.58,y+.035,-.05,24);
  const puff=tex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(220,210,200,.5)');r.addColorStop(1,'rgba(220,210,200,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
  const smoke=Array.from({length:7},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,depthWrite:false}));table.add(s);return s;});
  return {update(t){
    flames.forEach((f,i)=>f.scale.y=f.userData.s*(1.5+Math.sin(t*9+i*2)*.2));
    smoke.forEach((s,i)=>{const p=(t*.12+i/7)%1;s.position.set(-.26+Math.sin(t+i*2)*.08*p,y+.1+p*1.1,.2);s.scale.setScalar(.08+p*.35);s.material.opacity=.35*(1-p)*Math.min(1,p*6);});
  }};
}
