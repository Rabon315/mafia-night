import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {WebSocket} from 'ws';
import {start} from '../server.js';

const hasPhp=spawnSync('php',['-v']).status===0;
test('voice signaling: room isolation, validation, TURN credentials',{skip:!hasPhp},async()=>{
  process.env.TURN_URL='turn:turn.example.com:3478';process.env.TURN_SECRET='top-secret-value';
  const php=spawn('php',['-S','127.0.0.1:8131','-t','../backend'],{env:{...process.env,DB_DSN:'sqlite:/tmp/rv'+process.pid+'.db'},stdio:'ignore'});
  for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:8131/api.php');break;}catch{await new Promise(r=>setTimeout(r,100));}}
  const api=async b=>(await fetch('http://127.0.0.1:8131/api.php',{method:'POST',body:JSON.stringify(b)})).json();
  const srv=await start({port:0,phpApi:'http://127.0.0.1:8131/api.php'});
  const port=srv.address().port,socks=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{
    const T=[];for(const n of ['va','vb','vc','vd'])T.push((await api({a:'register',name:n+'xx',email:n+'xx@test.local',password:'secret1'})).token);
    const room1=(await api({a:'create',token:T[0],public:false})).room.code;
    for(const i of [1,2])await api({a:'join',token:T[i],code:room1});
    const room2=(await api({a:'create',token:T[3],public:false})).room.code;
    const open=async(token,code)=>{const ws=new WebSocket('ws://127.0.0.1:'+port),b={ws,msgs:[],send:m=>ws.send(JSON.stringify(m))};socks.push(ws);
      ws.on('message',d=>b.msgs.push(JSON.parse(d)));await new Promise(r=>ws.on('open',r));b.send({t:'join',token,code});await wait(350);return b;};
    const [A,B,C,D]=[await open(T[0],room1),await open(T[1],room1),await open(T[2],room1),await open(T[3],room2)];
    const got=(b,f)=>b.msgs.some(f);
    A.send({t:'voice',on:true});await wait(200);
    const vokA=A.msgs.find(m=>m.t==='vok');assert.deepEqual(vokA.peers,[]);
    B.send({t:'voice',on:true});await wait(200);
    assert.deepEqual(B.msgs.find(m=>m.t==='vok').peers,['vaxx']);               // later joiner calls the earlier one
    assert.ok(got(A,m=>m.t==='v'&&m.name==='vbxx'&&m.on));
    // TURN: temporary credential, secret never sent
    const turn=B.msgs.find(m=>m.t==='vok').ice.find(s=>s.username);
    assert.equal(turn.credential,crypto.createHmac('sha1','top-secret-value').update(turn.username).digest('base64'));
    assert.ok(turn.username.endsWith(':vbxx'));
    assert.ok(!JSON.stringify([A,B,C,D].map(b=>b.msgs)).includes('top-secret-value'));
    // valid relay, sender name set by the server (cannot be forged)
    B.send({t:'sig',to:'vaxx',from:'forged',data:{k:'offer',sdp:'v=0'}});await wait(200);
    assert.ok(got(A,m=>m.t==='sig'&&m.from==='vbxx'&&m.data.k==='offer'));
    // blocked: receiver not in voice, sender not in voice, other room, oversize, bad kind, unknown target
    A.send({t:'sig',to:'vcxx',data:{k:'offer',sdp:'x'}});
    C.send({t:'sig',to:'vaxx',data:{k:'offer',sdp:'x'}});
    D.send({t:'voice',on:true});await wait(100);
    D.send({t:'sig',to:'vaxx',data:{k:'offer',sdp:'leak'}});
    A.send({t:'sig',to:'vdxx',data:{k:'offer',sdp:'leak'}});
    B.send({t:'sig',to:'vaxx',data:{k:'offer',sdp:'x'.repeat(9000)}});
    B.send({t:'sig',to:'vaxx',data:{k:'evil',sdp:'x'}});
    B.send({t:'sig',to:'nobody',data:{k:'retry'}});
    await wait(300);
    assert.equal(A.msgs.filter(m=>m.t==='sig').length,1);
    assert.ok(!got(C,m=>m.t==='sig')&&!got(D,m=>m.t==='sig'));
    // speaking flag only from voice members, only inside the room
    C.send({t:'spk',on:true});A.send({t:'spk',on:true});await wait(200);
    assert.ok(!got(B,m=>m.t==='spk'&&m.name==='vcxx')&&got(B,m=>m.t==='spk'&&m.name==='vaxx')&&!got(D,m=>m.t==='spk'));
    // leave: others are told
    B.ws.close();await wait(300);
    assert.ok(got(A,m=>m.t==='leave'&&m.name==='vbxx'));
  }finally{socks.forEach(s=>s.close());srv.close();php.kill();delete process.env.TURN_URL;delete process.env.TURN_SECRET;}
});
