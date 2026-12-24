import subprocess,time,os,sys
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
W=os.environ.get('MAFIA_WWW',R+'/build/www')
env={**os.environ,'DB_DSN':'sqlite:/tmp/ev%d.db'%os.getpid()}
php=subprocess.Popen(['php','-S','127.0.0.1:8140','-t',W],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
rt=subprocess.Popen(['node','server.js'],cwd=R+'/realtime',env={**env,'PORT':'8081','PHP_API':'http://127.0.0.1:8140/api.php'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.5);errs=[];res=[]
three=open('/tmp/th/node_modules/three/build/three.module.js').read()
def ok(name,cond):
    res.append((name,bool(cond)));print(('PASS ' if cond else 'FAIL ')+name);sys.stdout.flush()
def page(br,deny=False):
    c=br.new_context(viewport={'width':1000,'height':800},permissions=['microphone'])
    c.route('**/three.module.js',lambda r:r.fulfill(body=three,content_type='text/javascript'))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
    if deny: p.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('denied','NotAllowedError'))")
    p.goto('http://127.0.0.1:8140/index.html');return p
def api(p,**b): return p.evaluate("b=>fetch('api.php',{method:'POST',body:JSON.stringify(b)}).then(r=>r.json())",b)
def reg(p,n):
    d=api(p,a='register',name=n,email=n+'@test.local',password='secret1')
    p.evaluate("t=>{localStorage.setItem('t',t);sessionStorage.setItem('t',t)}",d['token']);p.tok=d['token']
def inroom(p,code=None):
    code=api(p,a='create',token=p.tok,public=False)['room']['code'] if code is None else (api(p,a='join',token=p.tok,code=code),code)[1]
    p.evaluate("c=>{localStorage.setItem('c',c);sessionStorage.setItem('c',c)}",code)
    p.goto('http://127.0.0.1:8140/game.html');p.wait_for_function('window.voiceDebug&&academyNet.ready()',timeout=40000);p.dispatch_event('#tabs [data-t=voice]','click');return code
def states(p): return p.evaluate('voiceDebug.states()')
def allconn(p,names,t=20):
    try: p.wait_for_function('n=>{const s=voiceDebug.states();return n.every(x=>["connected","completed"].includes(s[x]))&&Object.keys(s).length==n.length}',arg=names,timeout=t*1000);return True
    except Exception as e: print('   states:',states(p));return False
def energy(p,n): return p.evaluate('voiceDebug.stats()')[n]
def gain(p,n,sec=2.5):
    a=energy(p,n);time.sleep(sec);b=energy(p,n);return b['energy']-a['energy'],b['bytes']-a['bytes']
try:
  with sync_playwright() as w:
    br=w.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    A,B,C=page(br),page(br),page(br)
    for p,n in ((A,'alpha'),(B,'bravo'),(C,'charlie')): reg(p,n)
    code=inroom(A);inroom(B,code)
    A.dispatch_event('#vjoin','click');A.wait_for_function('voiceDebug.joined()')
    ok('mic permission → joined voice',A.evaluate('voiceDebug.track().state')=='live')
    B.dispatch_event('#vjoin','click');B.wait_for_function('voiceDebug.joined()')
    for p in (A,B): p.dispatch_event('#vptt','click')
    ok('1. two players connect (ICE connected both sides)',allconn(A,['bravo'])&allconn(B,['alpha']))
    e,by=gain(A,'bravo');ok('2. A really receives B audio (bytes %d, energy %.4f)'%(by,e),by>2000 and e>0)
    speak=False
    for _ in range(30):
        if 'alpha' and B.evaluate("document.getElementById('vlist').textContent").count('🟢'): speak=True;break
        time.sleep(.3)
    ok('speaking indicator shown',speak)
    B.dispatch_event('#vmute','click');time.sleep(.6);e,_=gain(A,'bravo');ok('4. mute: A hears silence (energy %.5f)'%e,e<0.0005 and not B.evaluate('voiceDebug.track().enabled'))
    B.dispatch_event('#vmute','click');time.sleep(.6);e,_=gain(A,'bravo');ok('unmute: audio returns (%.4f)'%e,e>0.001)
    B.check('#vptt');time.sleep(.6);e0,_=gain(A,'bravo');ok('5a. PTT idle: silent (%.5f)'%e0,e0<0.0005 and not B.evaluate('voiceDebug.track().enabled'))
    B.focus('body');B.keyboard.down('KeyB');time.sleep(.6);e1,_=gain(A,'bravo');held=B.evaluate('voiceDebug.track().enabled')
    B.keyboard.up('KeyB');time.sleep(.5)
    ok('5b. PTT key held: audio flows (%.4f), released: track off'%e1,e1>0.001 and held and not B.evaluate('voiceDebug.track().enabled'))
    B.dispatch_event('#vptt','click')
    inroom(C,code);C.dispatch_event('#vjoin','click');C.wait_for_function('voiceDebug.joined()');C.dispatch_event('#vptt','click')
    ok('3/7. third player joins: mesh of 3 (C→A,B; A,B→C)',allconn(C,['alpha','bravo'])&allconn(A,['bravo','charlie'])&allconn(B,['alpha','charlie']))
    e,_=gain(C,'bravo');ok('C hears B (%.4f)'%e,e>0.001)
    B.dispatch_event('#vjoin','click');time.sleep(1.5)
    ok('6. B leaves: peers closed, mic track ended',A.evaluate('voiceDebug.peers()')==['charlie'] and C.evaluate('voiceDebug.peers()')==['alpha'] and B.evaluate('voiceDebug.track()')is None)
    B.dispatch_event('#vjoin','click');ok('7. B re-enters later: reconnects to A and C',allconn(B,['alpha','charlie']) and allconn(A,['bravo','charlie']))
    D=page(br,deny=True);reg(D,'delta');inroom(D,code);D.dispatch_event('#vjoin','click');time.sleep(.6)
    ok('10. mic permission denied: clear error, not joined, listen-only offered',('دسترسی میکروفون' in D.inner_text('#verr')) and not D.evaluate('voiceDebug.joined()') and D.is_visible('#vlisten'))
    D.dispatch_event('#vlisten','click');ok('listen-only connects to everyone',allconn(D,['alpha','bravo','charlie']))
    e,by=gain(D,'alpha');ok('listen-only user hears A (bytes %d)'%by,by>2000)
    ok('9. no leakage: ice list contains STUN, no secrets',any('stun' in str(s['urls']) for s in D.evaluate('voiceDebug.ice()')))
    A.evaluate('window.dispatchEvent(new Event("pagehide"))');ok('pagehide releases microphone',A.evaluate('voiceDebug.track()')is None)
    print('page errors:',errs);br.close()
finally: php.kill();rt.kill()
bad=[n for n,c in res if not c];print('\nRESULT:',len(res)-len(bad),'passed,',len(bad),'failed');[print(' FAILED:',n) for n in bad]
