// The mansion meeting room: marble columns, arched night windows, double doors, coffered ceiling, chandelier.
import * as THREE from 'three';
export function buildRoom({scene,M,std,add,box,cyl,rnd,WALL,H}){
  const bays=[],SEG=2*WALL*Math.tan(Math.PI/8);
  const brass=std({color:0xb08a52,metalness:.95,roughness:.28}),stone=std({map:M.wall.map,roughness:.1,metalness:.35});
  const night=new THREE.MeshBasicMaterial({color:0x101a30}),tower=new THREE.MeshBasicMaterial({color:0x04060c}),
    lit=new THREE.MeshBasicMaterial({color:0xffcf80}),moon=new THREE.MeshBasicMaterial({color:0xdfe6ff}),glow=new THREE.MeshBasicMaterial({color:0xffc070});
  const arc=(g,r,t,m,x,y,z)=>add(g,new THREE.TorusGeometry(r,t,10,40,Math.PI),m,x,y,z,false);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,g=new THREE.Group();g.position.set(Math.sin(a)*WALL,0,Math.cos(a)*WALL);g.rotation.y=a+Math.PI;scene.add(g);bays.push({g,a});
    box(g,SEG,H,.2,M.wall,0,H/2,-.1,0,false);
    for(const [h,y,d,m] of [[.3,.15,.16,stone],[.08,1.15,.14,brass],[.4,H-.3,.34,M.wood],[.06,H-.55,.38,brass]])box(g,SEG,h,d,m,0,y,d/2,0,false);
    for(const s of [-1,1]){const x=s*SEG/2; // fluted column
      cyl(g,.24,.27,H-1,stone,x,H/2,.2,24);for(let k=0;k<7;k++){const f=-1.2+k*.4;cyl(g,.018,.018,H-1.2,brass,x+Math.sin(f)*.26,H/2,.2+Math.cos(f)*.26,6,false);}
      box(g,.7,.45,.7,stone,x,.25,.2,.04);box(g,.68,.16,.68,brass,x,H-.55,.2,.03);}
    if(i%2===0){ // arched window over the night city
      add(g,new THREE.PlaneGeometry(2.6,3.2),night,0,2.75,.02,false);add(g,new THREE.CircleGeometry(1.3,32,0,Math.PI),night,0,4.35,.02,false);
      add(g,new THREE.CircleGeometry(.2,24),moon,.6,4.6,.03,false);
      for(let x=-1.15;x<1.2;x+=.38){const h=.7+rnd()*1.7;box(g,.34,h,.05,tower,x,1.15+h/2,.06,0,false);
        for(let y=1.3;y<1.05+h;y+=.17)for(const dx of [-.08,.08])if(rnd()<.45)box(g,.05,.07,.01,lit,x+dx,y,.09,0,false);}
      arc(g,1.34,.1,brass,0,4.35,.1);for(const x of [-1.34,-.45,.45,1.34])box(g,.08,3.2,.1,M.dark,x,2.75,.11,0,false);
      for(const y of [1.15,2.75,4.35])box(g,2.75,.09,.12,brass,0,y,.11,0,false);
      for(const s of [-1,1]){const geo=new THREE.PlaneGeometry(.9,4.9,30,12),p=geo.attributes.position;
        for(let v=0;v<p.count;v++)p.setZ(v,Math.sin(p.getX(v)*24)*.09);geo.computeVertexNormals();add(g,geo,M.velvet,s*1.8,3.25,.32);}
    }else{ // double doors
      for(const s of [-1,1]){box(g,1.15,3.7,.12,M.wood,s*.59,2.05,.08,.02);
        for(const [y,h] of [[1,1.1],[2.75,1.8]]){box(g,.82,h,.04,brass,s*.59,y,.15,0,false);box(g,.74,h-.08,.06,M.wood,s*.59,y,.17,.02);}
        add(g,new THREE.SphereGeometry(.07,16,12),brass,s*.14,2,.24);
        box(g,.14,3.95,.22,stone,s*1.28,2.15,.12,.02);
        box(g,.1,.5,.1,brass,s*1.85,3,.1,.02);add(g,new THREE.CylinderGeometry(.1,.17,.28,16,1,true),glow,s*1.85,3.35,.24,false);}
      box(g,2.9,.28,.34,stone,0,4.2,.16,.03);arc(g,1.2,.09,brass,0,4.35,.14);
    }
  }
  const top=new THREE.Group();scene.add(top);
  add(top,new THREE.PlaneGeometry(26,26),M.dark,0,H,0,false).rotation.x=Math.PI/2;
  for(let i=-5;i<=5;i++)for(const [w,d,x,z] of [[18,.22,0,i*1.7],[.22,18,i*1.7,0]]){box(top,w,.24,d,M.wood,x,H-.12,z,0,false);box(top,w>1?w:.05,.02,d>1?d:.05,brass,x,H-.25,z,0,false);}
  const chand=new THREE.Group();chand.position.y=2.75;scene.add(chand);
  cyl(chand,.02,.02,H-2.75,brass,0,(H-2.75)/2,0,8,false);
  const crystal=std({color:0xfff2dc,emissive:0x6a5434,metalness:.4,roughness:.05,transparent:true,opacity:.85}),gem=new THREE.OctahedronGeometry(.035);
  for(const [r,y,n] of [[.95,.05,12],[.6,.38,8],[.3,.68,6]]){
    add(chand,new THREE.TorusGeometry(r,.028,8,64),brass,0,y,0,false).rotation.x=Math.PI/2;
    for(let k=0;k<n;k++){const t=k/n*Math.PI*2,x=Math.cos(t)*r,z=Math.sin(t)*r;cyl(chand,.016,.016,.14,M.paper,x,y+.1,z,8,false);
      add(chand,new THREE.SphereGeometry(.032,8,8),M.bulb,x,y+.2,z,false).scale.y=1.7;
      for(let d=1;d<4;d++)add(chand,gem,crystal,x,y-d*.075,z,false).scale.y=1.6;}
  }
  return {bays,top,chand};
}
