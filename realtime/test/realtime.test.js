import test from 'node:test';
import assert from 'node:assert';
import {spawn,spawnSync} from 'node:child_process';
import {WebSocket} from 'ws';
import {start} from '../server.js';

const hasPhp=spawnSync('php',['-v']).status===0;
test('realtime sync against the real PHP backend',{skip:!hasPhp},async()=>{
  const php=spawn('php',['-S','127.0.0.1:8130','-t','../backend'],{env:{...process.env,DB_DSN:'sqlite:/tmp/rt'+process.pid+'.db'},stdio:'ignore'});
  for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:8130/api.php');break;}catch{await new Promise(r=>setTimeout(r,100));}}
  const api=async b=>(await fetch('http://127.0.0.1:8130/api.php',{method:'POST',body:JSON.stringify(b)})).json();
  const srv=await start({port:0,phpApi:'http://127.0.0.1:8130/api.php'});
  const port=srv.address().port,socks=[];
  try{
    const T=[];
    for(let i=0;i<3;i++) T.push((await api({a:'register',name:'rt'+'abc'[i],email:'rt'+'abc'[i]+'@test.local',password:'secret1',avatar:JSON.stringify({style:'hood',skin:'#8d5b43',hair:'#c5a35b',outfit:'#742f43',presentation:'b'})})).token);
    const code=(await api({a:'create',token:T[0],public:true})).room.code;
    await api({a:'join',token:T[1],code});
    const open=async(token,c)=>{
      const ws=new WebSocket('ws://127.0.0.1:'+port),box={ws,msgs:[]};socks.push(ws);
      ws.on('message',d=>box.msgs.push(JSON.parse(d)));
      await new Promise(r=>ws.on('open',r));ws.send(JSON.stringify({t:'join',token,code:c}));
      await new Promise(r=>setTimeout(r,400));return box;
    };
    const wait=()=>new Promise(r=>setTimeout(r,250));
    const A=await open(T[0],code),B=await open(T[1],code);
    assert.equal(A.msgs[0].t,'init');
    assert.equal(B.msgs[0].peers[0].name,'rtabc'.replace('abc','a'));          // B sees A
    assert.equal(B.msgs[0].peers[0].avatar.style,'hood');                     // saved avatar comes from the DB
    assert.ok(A.msgs.some(m=>m.t==='join'&&m.peer.name==='rtb'));
    const out=await open(T[2],code);                                          // not a member
    assert.equal(out.msgs[0].t,'err');
    A.ws.send(JSON.stringify({t:'pos',x:1,z:7.5,ry:1,mv:1}));await wait();
    assert.ok(B.msgs.some(m=>m.t==='p'&&m.p[0][0]==='rta'&&m.p[0][1]===1));   // movement reaches B
    A.ws.send(JSON.stringify({t:'pos',x:-12,z:-12,ry:0,mv:1}));await wait();
    assert.ok(A.msgs.some(m=>m.t==='fix'));                                   // teleport rejected
    A.ws.send(JSON.stringify({t:'sit',chair:0}));await wait();                // too far from chair 0? (A at ~1,7.5 vs chair 0 at 0,4.6)
    assert.ok(B.msgs.some(m=>m.t==='s'&&m.name==='rta'&&m.sit===0));
    B.ws.send(JSON.stringify({t:'sit',chair:0}));await wait();
    assert.ok(B.msgs.some(m=>m.t==='err'&&m.error==='sit'));                  // chair already taken
    A.ws.close();await wait();
    assert.ok(B.msgs.some(m=>m.t==='leave'&&m.name==='rta'));
  }finally{socks.forEach(s=>s.close());srv.close();php.kill();}
});
