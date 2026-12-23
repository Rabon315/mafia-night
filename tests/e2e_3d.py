import subprocess,time,os,json
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
W=os.environ.get('MAFIA_WWW',R+'/build/www')
env={**os.environ,'DB_DSN':'sqlite:/tmp/e%d.db'%os.getpid()}
php=subprocess.Popen(['php','-S','127.0.0.1:8140','-t',W],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
rt=subprocess.Popen(['node','server.js'],cwd=R+'/realtime',env={**env,'PORT':'8081','PHP_API':'http://127.0.0.1:8140/api.php'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.5);errs=[]
three=open('/tmp/th/node_modules/three/build/three.module.js').read()
def page(br,mobile=False):
    c=br.new_context(viewport={'width':390,'height':800} if mobile else {'width':1100,'height':800},has_touch=mobile,is_mobile=mobile)
    c.route('**/three.module.js',lambda r:r.fulfill(body=three,content_type='text/javascript'))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:m.type=='error' and 'fonts' not in m.text and errs.append(m.text))
    p.goto('http://127.0.0.1:8140/index.html');return p
def reg(p,n,hair):
    p.goto('http://127.0.0.1:8140/login.html#register');p.fill('#name',n);p.fill('#pw','secret1');p.fill('#pw2','secret1');p.select_option('#av_hair',hair);p.click('#submit');p.wait_for_selector('#lobby:visible')
try:
  with sync_playwright() as w:
    br=w.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    A=page(br);B=page(br,mobile=True)
    reg(A,'alpha','#c5a35b');reg(B,'bravo','#6b422d')
    A.click('text=ساخت اتاق >> nth=0');A.click('#createPublic');A.wait_for_selector('#room:visible');code=A.inner_text('#title').split()[1]
    B.click('text=پیوستن به اتاق');B.fill('#code',code);B.click('#joinBtn');B.wait_for_selector('#room:visible')
    for p in (A,B): p.wait_for_function('window.academyDebug&&academyDebug.peers().length==1',timeout=8000)
    print('both see each other:',A.evaluate('academyDebug.peers()'),B.evaluate('academyDebug.peers()'))
    A.focus('body');A.keyboard.down('w');time.sleep(1.2);A.keyboard.up('w');time.sleep(.5)
    a=A.evaluate('academyDebug.me()');seenB=B.evaluate('academyDebug.peers().length')
    print('A moved to',a)
    B.wait_for_timeout(400)
    A.click('#sitbtn');A.wait_for_function('academyDebug.me().sit>=0',timeout=4000);print('A seated on chair',A.evaluate('academyDebug.me().sit'))
    time.sleep(.6);B.screenshot(path='/home/claude/shotB.png');A.screenshot(path='/home/claude/shotA.png')
    # reconnect: drop A's socket via reload
    A.reload();A.wait_for_selector('#room:visible',timeout=8000);A.wait_for_function('academyDebug.peers().length==1',timeout=8000);print('reconnect OK')
    print('errors:',errs);br.close()
finally: php.kill();rt.kill()
