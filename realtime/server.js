// Realtime layer: positions, sit/stand, presence, voice signaling relay.
// Accounts, rooms and game rules stay in PHP; every join is verified against api.php.
import http from 'node:http';
import crypto from 'node:crypto';
import {WebSocketServer} from 'ws';

const CHAIRS=11, CR=4.6, BOUND=13, TABLE_R=3.85, MAX_SPEED=9;
const chair=i=>{const a=i*Math.PI*2/CHAIRS;return {x:Math.sin(a)*CR,z:Math.cos(a)*CR,ry:a+Math.PI,a};};
// STUN always; TURN with short-lived HMAC credentials (coturn `use-auth-secret`). The secret never leaves the server.
const iceServers=name=>{
  const list=[{urls:(process.env.STUN_URLS||'stun:stun.l.google.com:19302').split(',')}];
  const {TURN_URL,TURN_SECRET}=process.env;
  if(TURN_URL&&TURN_SECRET){
    const username=Math.floor(Date.now()/1000)+3600+':'+name;
    list.push({urls:TURN_URL.split(','),username,credential:crypto.createHmac('sha1',TURN_SECRET).update(username).digest('base64')});
  }
  return list;
};
// Signaling payloads: {k:'offer'|'answer',sdp} {k:'ice',c} {k:'retry'}
const sigOk = d => {
  if (!d || typeof d !== 'object') return false;
  if (d.k === 'offer' || d.k === 'answer')
    return typeof d.sdp === 'string' && d.sdp.length < 8000;
  if (d.k === 'ice')
    return !!d.c && typeof d.c === 'object' &&
      JSON.stringify(d.c).length < 2000;
  return d.k === 'retry';
};
const num=v=>typeof v==='number'&&Number.isFinite(v);

export function start({
  port = Number(process.env.PORT) || 8081,
  phpApi = process.env.PHP_API || 'http://127.0.0.1/mafia/api.php',
  origins = (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean)
} = {}) {
  const rooms=new Map(); // code -> Map(name -> peer)
  const reserved=new Map(); // code -> Map(name -> chair): a player gets the same seat back after reconnecting
  const verify=async(token,code)=>{
    try{
      const r=await fetch(phpApi,{method:'POST',body:JSON.stringify({a:'state',token,code})});
      const d=await r.json();
      return r.ok&&d.room&&d.me?d:null;
    }catch{return null;}
  };
  const send=(p,m)=>p.ws.readyState===1&&p.ws.send(JSON.stringify(m));
  const all = (code, m, except) => {
    for (const p of rooms.get(code)?.values() || []) {
      if (p.name !== except) send(p, m);
    }
  };
  const pub=p=>({name:p.name,profile:p.profile,avatar:p.avatar,x:p.x,z:p.z,ry:p.ry,sit:p.sit,voice:p.voice});
  const vmsg=p=>({t:'v',name:p.name,on:p.voice.on,muted:p.voice.muted,ptt:p.voice.ptt});
  const drop=p=>{
    const room=rooms.get(p.code); if(!room||room.get(p.name)!==p) return;
    room.delete(p.name); all(p.code,{t:'leave',name:p.name});
    if(!room.size){rooms.delete(p.code);reserved.delete(p.code);}
  };
  const server=http.createServer((q,res)=>{res.writeHead(200,{'content-type':'text/plain'});res.end('ok');});
  const wss=new WebSocketServer({server,maxPayload:16*1024,verifyClient:({origin},cb)=>cb(!origins.length||origins.includes(origin),403,'origin')});

  wss.on('connection',ws=>{
    let p=null,count=0,lastWin=Date.now();
    ws.on('message',async raw=>{
      if(Date.now()-lastWin>1000){lastWin=Date.now();count=0;}
      if(++count>80) return ws.close(4008,'rate');
      let m; try{m=JSON.parse(raw);}catch{return;}
      if(!p){
        if(m.t!=='join'||typeof m.token!=='string'||typeof m.code!=='string') return;
        p={ws,joining:true};
        const d=await verify(m.token,m.code.toUpperCase());
        if(ws.readyState!==1) return;
        if(!d){send({ws},{t:'err',error:'auth'});return ws.close(4001);}
        const code=d.room.code, mine=d.room.members.find(x=>x.name===d.me);
        const room=rooms.get(code)||new Map(); rooms.set(code,room);
        room.get(d.me)?.ws.close(4000,'replaced'); room.delete(d.me);
        const i=room.size;
        p={ws,name:d.me,code,token:m.token,profile: mine?.profile || '',avatar:mine?.avatar||{},x:Math.sin(i)*2,z:8+Math.floor(i/6),ry:Math.PI,sit:-1,mv:0,t:Date.now(),dirty:false,voice:{on:false,muted:false,ptt:false}};
        room.set(d.me,p);
        send(p,{t:'init',me:pub(p),peers:[...room.values()].filter(o=>o!==p).map(pub)});
        all(code,{t:'join',peer:pub(p)},d.me);
        return;
      }
      if(!p.name) return;
      if(m.t==='pos'&&p.sit<0){
        if(![m.x,m.z,m.ry].every(num)) return;
        const now=Date.now(),dt=Math.min(1,(now-p.t)/1000);p.t=now;
        let x=Math.max(-BOUND,Math.min(BOUND,m.x)),z=Math.max(-BOUND,Math.min(BOUND,m.z));
        if(Math.hypot(x-p.x,z-p.z)>MAX_SPEED*dt+0.6){send(p,{t:'fix',x:p.x,z:p.z});return;}
        const r=Math.hypot(x,z); if(r<TABLE_R){x=x/r*TABLE_R;z=z/r*TABLE_R;}
        p.x=x;p.z=z;p.ry=m.ry;p.mv=m.mv?1:0;p.dirty=true;
      }else if(m.t==='auto'){
        // Seat assignment is decided only here (synchronous section = no two players can get one chair)
        if(p.sit<0){
          const room=rooms.get(p.code),used=new Set([...room.values()].map(o=>o.sit).filter(x=>x>=0));
          const rv=reserved.get(p.code)||new Map();reserved.set(p.code,rv);
          const pref=rv.get(p.name),rsv=new Set([...rv.entries()].filter(e=>e[0]!==p.name).map(e=>e[1]));
          let ch=Number.isInteger(pref)&&!used.has(pref)?pref:-1;
          for(let i=0;i<CHAIRS&&ch<0;i++) if(!used.has(i)&&!rsv.has(i)) ch=i;
          for(let i=0;i<CHAIRS&&ch<0;i++) if(!used.has(i)) ch=i;
          if(ch<0){send(p,{t:'err',error:'full'});return;}
          const c=chair(ch);Object.assign(p,{x:c.x,z:c.z,ry:c.ry,sit:ch,mv:0});rv.set(p.name,ch);
          all(p.code,{t:'s',name:p.name,sit:ch,x:p.x,z:p.z,ry:p.ry});
        }else send(p,{t:'s',name:p.name,sit:p.sit,x:p.x,z:p.z,ry:p.ry});
      }else if(m.t==='sit'){
        const c=Number.isInteger(m.chair)&&m.chair>=0&&m.chair<CHAIRS?chair(m.chair):null;
        const taken=[...rooms.get(p.code).values()].some(o=>o.sit===m.chair);
        if(!c||taken||p.sit>=0||Math.hypot(c.x-p.x,c.z-p.z)>7){send(p,{t:'err',error:'sit'});return;}
        Object.assign(p,{x:c.x,z:c.z,ry:c.ry,sit:m.chair,mv:0});
        all(p.code,{t:'s',name:p.name,sit:p.sit,x:p.x,z:p.z,ry:p.ry});
      }else if(m.t==='stand'&&p.sit>=0){
        const a=chair(p.sit).a;
        Object.assign(p,{x:Math.sin(a)*5.9,z:Math.cos(a)*5.9,sit:-1,mv:0,t:Date.now()});
        all(p.code,{t:'s',name:p.name,sit:-1,x:p.x,z:p.z,ry:p.ry});
      }else if(m.t==='voice'){
        const was=p.voice.on;
        p.voice={on:!!m.on,muted:!!m.muted,ptt:!!m.ptt};
        all(p.code,vmsg(p),p.name);
        if(p.voice.on&&!was){ // the later joiner always sends the offers (no glare)
          const peers=[...rooms.get(p.code).values()].filter(o=>o!==p&&o.voice.on).map(o=>o.name);
          send(p,{t:'vok',on:true,peers,ice:iceServers(p.name)});
        }else if(!p.voice.on) send(p,{t:'vok',on:false});
      }else if(m.t==='sig'){
        // relay only inside the sender's own room, only between members who both joined voice
        const to=typeof m.to==='string'?rooms.get(p.code)?.get(m.to):null;
        if(to&&to!==p&&p.voice.on&&to.voice.on&&sigOk(m.data)) send(to,{t:'sig',from:p.name,data:m.data});
      }else if(m.t==='spk'&&p.voice.on) all(p.code,{t:'spk',name:p.name,on:!!m.on},p.name);
    });
    ws.on('close',()=>p?.name&&drop(p));
  });

  // 15 Hz position batches
  const flush=setInterval(()=>{
    for(const [code,room] of rooms){
      const moved=[...room.values()].filter(p=>p.dirty);
      if(!moved.length) continue;
      moved.forEach(p => p.dirty = false);

      all(code, {
        t: 'p',
        p: moved.map(p => [
          p.name,
          +p.x.toFixed(2),
          +p.z.toFixed(2),
          +p.ry.toFixed(2),
          p.mv
        ])
      });
    }
  }, 66);

  // Re-check membership every 20 seconds
  const audit = setInterval(async () => {
    for (const room of rooms.values()) {
      for (const p of [...room.values()]) {
        if (!(await verify(p.token, p.code))) {
          p.ws.close(4003, 'left');
          drop(p);
        }
      }
    }
  }, 20000);

  server.on('close', () => {
    clearInterval(flush);
    clearInterval(audit);
  });

  return new Promise(resolve => {
    server.listen(port, '0.0.0.0', () => resolve(server));
  });
}

import { pathToFileURL } from 'node:url';

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  start().then(server => {
    console.log('realtime on :' + server.address().port);
  });
}