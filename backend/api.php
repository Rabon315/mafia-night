<?php
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if(($_SERVER['HTTP_X_FORWARDED_PROTO']??'')==='https'||!empty($_SERVER['HTTPS']))header('Strict-Transport-Security: max-age=31536000');
// CORS for native apps (Android/iOS/Windows). Allowlist only: CORS_ORIGINS=https://localhost,capacitor://localhost,null
$cors=array_filter(array_map('trim',explode(',',(string)getenv('CORS_ORIGINS'))));
$org=$_SERVER['HTTP_ORIGIN']??'';
if($org!==''&&in_array($org,$cors,true)){header('Access-Control-Allow-Origin: '.$org);header('Vary: Origin');header('Access-Control-Allow-Methods: POST, GET, OPTIONS');header('Access-Control-Allow-Headers: Content-Type');header('Access-Control-Max-Age: 600');}
if(($_SERVER['REQUEST_METHOD']??'')==='OPTIONS'){http_response_code(204);exit;}
ini_set('display_errors','0');
function out($d,$c=200){http_response_code($c);echo json_encode($d,JSON_UNESCAPED_UNICODE);exit;}
class Fail extends Exception{}
function akf($a){reset($a);return key($a);}
function fail($m){throw new Fail($m);}
$dsn=getenv('DB_DSN')?:'mysql:host=127.0.0.1;dbname=mafia-night;charset=utf8mb4';
$lite=strpos($dsn,'sqlite:')===0;
function q($sql,$p=[]){global $db;$s=$db->prepare($sql);$s->execute($p);return $s;}
const SECONDS=['night'=>60,'day'=>120,'vote'=>45];

function topVote($l){$c=array_count_values($l);arsort($c);$v=array_values($c);return $c&&(count($v)<2||$v[0]>$v[1])?(string)akf($c):null;}
function alive($g){return array_filter($g['p'],function($p){return $p['alive'];});}
function phase(&$g,$ph){$g['phase']=$ph;$g['until']=time()+SECONDS[$ph];}
function checkWin(&$g){
  $m=count(array_filter(alive($g),function($p){return $p['role']=='mafia';}));
  if(!$m)$g['winner']='town';elseif($m>=count(alive($g))-$m)$g['winner']='mafia';
  if($g['winner']){$g['phase']='ended';
    foreach($g['p'] as $n=>$p){$w=($p['role']=='mafia')==($g['winner']=='mafia');q('UPDATE users SET xp=xp+?,wins=wins+? WHERE name=?',[$w?100:40,(int)$w,$n]);}}
}
function advance(&$g){
  if($g['phase']=='night'){
    $kills=[];$save=null;
    foreach(alive($g) as $n=>$p){$t=$g['act'][$n]??null;if($t===null)continue;
      if($p['role']=='mafia')$kills[]=$t;
      if($p['role']=='doctor')$save=$t;
      if($p['role']=='detective')$g['checks'][]=['id'=>$t,'mafia'=>$g['p'][$t]['role']=='mafia'];}
    $k=topVote($kills);$g['last']=$k!==$save?$k:null;
    if($g['last']!==null)$g['p'][$g['last']]['alive']=false;
    $g['act']=[];phase($g,'day');checkWin($g);
  }elseif($g['phase']=='day'){$g['act']=[];phase($g,'vote');}
  elseif($g['phase']=='vote'){
    $k=topVote(array_values($g['act']));$g['last']=$k;
    if($k!==null)$g['p'][$k]['alive']=false;
    $g['act']=[];$g['day']++;phase($g,'night');checkWin($g);
  }
}
function newGame($names){
  $n=count($names);if($n<2||$n>11)fail('بازی به ۲ تا ۱۱ بازیکن نیاز دارد');
  $roles=array_fill(0,max(1,intdiv($n,4)),'mafia');
  if($n>=5)$roles=array_merge($roles,['doctor','detective']);
  $roles=array_pad($roles,$n,'citizen');
  for($i=$n-1;$i>0;$i--){$j=random_int(0,$i);$tmp=$roles[$i];$roles[$i]=$roles[$j];$roles[$j]=$tmp;}
  $p=[];foreach($names as $i=>$nm)$p[$nm]=['role'=>$roles[$i],'alive'=>true];
  $g=['p'=>$p,'day'=>1,'act'=>[],'checks'=>[],'last'=>null,'winner'=>null];phase($g,'night');return $g;
}
function cleanAvatar($av){
  if(!is_array($av))$av=[];
  $enum=['gender'=>['male','female'],'face'=>['oval','square','round','long'],'hairStyle'=>['short','slick','buzz','curly','long','bob','ponytail','bald'],
    'brow'=>['normal','thin','thick'],'nose'=>['medium','small','large'],'mouth'=>['neutral','smile','stern'],'beard'=>['none','stubble','mustache','short','full'],
    'mark'=>['none','scar','mole','freckles'],'acc'=>['none','glasses','sunglasses','monocle','earrings'],'hat'=>['none','fedora','flatcap'],
    'style'=>['classic','formal','hood'],'build'=>['normal','slim','broad']];
  $o=[];foreach($enum as $k=>$vals){$v=$av[$k]??'';$o[$k]=in_array($v,$vals,true)?$v:$vals[0];}
  foreach(['skin'=>'#e8b996','hair'=>'#171026','outfit'=>'#3d7e69','eyes'=>'#3a2a1a'] as $k=>$d)$o[$k]=preg_match('/^#[0-9a-fA-F]{6}$/',(string)($av[$k]??''))?$av[$k]:$d;
  $o['presentation']=isset($av['gender'])?($o['gender']==='female'?'b':'a'):(in_array($av['presentation']??'',['a','b'],true)?$av['presentation']:'a');
  if(isset($av['model'])&&is_int($av['model'])&&$av['model']>=0&&$av['model']<11)$o['model']=$av['model'];
  return $o;
}
function view($code,$pub,$r,$me){
  $g=$r['game'];$v=null;$members=[];
  $av=[];$profiles=[];$mn=array_map('strval',array_keys($r['members']));if($mn)foreach(q('SELECT name,avatar,profile FROM users WHERE name IN ('.implode(',',array_fill(0,count($mn),'?')).')',$mn)->fetchAll() as $u){$av[$u['name']]=json_decode($u['avatar']??'{}',true)?:[];$profiles[$u['name']]=(string)($u['profile']??'');}
  foreach($r['members'] as $n=>$m)$members[]=['name'=>(string)$n,'ready'=>$m['ready'],'avatar'=>cleanAvatar($av[$n]??[]),'profile'=>$profiles[$n]??''];
  if($g){$s=$g['p'][$me];$players=[];
    foreach($g['p'] as $n=>$p)$players[]=['id'=>(string)$n,'alive'=>$p['alive'],'role'=>$g['winner']||$n==$me||($s['role']=='mafia'&&$p['role']=='mafia')?$p['role']:null];
    $v=['phase'=>$g['phase'],'day'=>$g['day'],'winner'=>$g['winner'],'lastDeath'=>$g['last'],'role'=>$s['role'],'alive'=>$s['alive'],'chosen'=>$g['act'][$me]??null,'checks'=>$s['role']=='detective'?$g['checks']:[],'players'=>$players,'left'=>max(0,$g['until']-time()),'voted'=>$g['phase']=='vote'?count($g['act']):0];}
  return ['code'=>$code,'public'=>(bool)$pub,'host'=>$r['host'],'members'=>$members,'profiles'=>$profiles,'game'=>$v,'chat'=>$r['chat']];
}

try{
  $connect=function($d){return new PDO($d,getenv('DB_USER')?:'root',getenv('DB_PASS')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);};
  try{$db=$connect($dsn);}
  catch(PDOException $e){
    // 1049 = unknown database: create it on first run
    if($lite||$e->getCode()!=1049||!preg_match('/dbname=(\w+)/',$dsn,$m))throw $e;
    $connect(preg_replace('/dbname=\w+;?/','',$dsn))->exec("CREATE DATABASE IF NOT EXISTS `$m[1]` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci");
    $db=$connect($dsn);
  }
  if($lite)$db->exec('PRAGMA busy_timeout=5000');
  // Persistent multi-device sessions: deployments and new logins on another device
  // must not invalidate an existing browser session.
  $db->exec('CREATE TABLE IF NOT EXISTS user_sessions (token_hash VARCHAR(64) PRIMARY KEY, name VARCHAR(16) NOT NULL, expires_at INT NOT NULL)');
  try{$db->exec('CREATE INDEX user_sessions_name_idx ON user_sessions(name)');}catch(Throwable $e){}
  foreach(array_filter(array_map('trim',explode(";\n",preg_replace('/^--.*$/m','',str_replace("\r",'',file_get_contents(__DIR__.'/schema.sql')))))) as $sql)$db->exec($sql);
  try{$db->exec("ALTER TABLE users ADD COLUMN avatar TEXT NULL");}catch(Throwable $e){}
  try{$db->exec("ALTER TABLE users ADD COLUMN photo TEXT NULL");}catch(Throwable $e){}
  try{$db->exec("ALTER TABLE users ADD COLUMN profile VARCHAR(24) NULL");}catch(Throwable $e){}
  try{$db->exec("ALTER TABLE users ADD COLUMN email VARCHAR(254) NULL");}catch(Throwable $e){}
  try{$db->exec("ALTER TABLE users ADD COLUMN name_changed_at INT NOT NULL DEFAULT 0");}catch(Throwable $e){}
  try{$db->exec("CREATE UNIQUE INDEX users_email_unique ON users(email)");}catch(Throwable $e){}
  if($_SERVER['REQUEST_METHOD']==='GET'&&isset($_GET['photo'])){
    $pr=q('SELECT photo FROM users WHERE name=?',[(string)$_GET['photo']])->fetch();
    $bin=$pr&&$pr['photo']?base64_decode($pr['photo'],true):false;
    if($bin===false){http_response_code(404);header('Content-Type: text/plain');exit;}
    header('Content-Type: image/jpeg');header('Cache-Control: public, max-age=120');echo $bin;exit;
  }
  if($_SERVER['REQUEST_METHOD']!=='POST')out(['error'=>'POST only'],405);
  $in=json_decode(file_get_contents('php://input'),true)?:[];
  $a=(string)($in['a']??'');$str=function($k)use($in){return is_string($in[$k]??null)?$in[$k]:'';};

  if(strncmp($a,'admin_',6)===0){
    $cfg=[];if(is_file(__DIR__.'/admin-config.php'))$cfg=include __DIR__.'/admin-config.php';
    $apass=getenv('ADMIN_PASS')?:(is_array($cfg)?(string)($cfg['pass']??''):'');
    if($apass==='')out(['error'=>'پنل ادمین فعال نیست. رمز را در admin-config.php (یا متغیر ADMIN_PASS) تنظیم کنید.'],503);
    $ip=substr((string)($_SERVER['REMOTE_ADDR']??'?'),0,45);
    if($a=='admin_login'){
      q('DELETE FROM admin_attempts WHERE ts<?',[time()-600]);
      if((int)q('SELECT COUNT(*) AS c FROM admin_attempts WHERE ip=?',[$ip])->fetch()['c']>=5)out(['error'=>'تلاش بیش از حد. ۱۰ دقیقه بعد دوباره امتحان کنید.'],429);
      $pw=$str('password');
      $ok=preg_match('/^\$(2y|argon2)/',$apass)?password_verify($pw,$apass):hash_equals($apass,$pw);
      if(!$ok){q('INSERT INTO admin_attempts(ip,ts) VALUES(?,?)',[$ip,time()]);usleep(700000);out(['error'=>'رمز اشتباه است'],401);}
      $t=bin2hex(random_bytes(32));q('DELETE FROM admin_sessions WHERE exp<?',[time()]);
      q('INSERT INTO admin_sessions(th,exp) VALUES(?,?)',[hash('sha256',$t),time()+7200]);
      out(['atoken'=>$t]);
    }
    $th=hash('sha256',$str('atoken'));
    if(!q('SELECT th FROM admin_sessions WHERE th=? AND exp>?',[$th,time()])->fetch())out(['error'=>'نشست ادمین منقضی شده؛ دوباره وارد شوید.'],401);
    $nm=$str('name');
    if($a=='admin_logout'){q('DELETE FROM admin_sessions WHERE th=?',[$th]);out(['ok'=>1]);}
    if($a=='admin_stats'){
      $r=q('SELECT COUNT(*) AS n, COALESCE(SUM(xp),0) AS xp, COALESCE(SUM(wins),0) AS wins FROM users')->fetch();
      $rooms=q('SELECT COUNT(*) AS n FROM rooms')->fetch();
      out(['users'=>(int)$r['n'],'xp'=>(int)$r['xp'],'wins'=>(int)$r['wins'],'rooms'=>(int)$rooms['n']]);
    }
    if($a=='admin_users'){
      $s=preg_replace('/[%_\\\\]/u','',$str('q'));
      out(['users'=>q('SELECT name,xp,wins FROM users WHERE name LIKE ? ORDER BY xp DESC, name LIMIT 200',['%'.$s.'%'])->fetchAll()]);
    }
    if($a=='admin_user_reset'){q('UPDATE users SET xp=0,wins=0 WHERE name=?',[$nm]);out(['ok'=>1]);}
    if($a=='admin_user_delete'){q('DELETE FROM users WHERE name=?',[$nm]);out(['ok'=>1]);}
    if($a=='admin_user_pass'){
      $np=$str('password');if(strlen($np)<6)fail('رمز جدید حداقل ۶ کاراکتر باشد');
      q('UPDATE users SET pass=?,token=NULL WHERE name=?',[password_hash($np,PASSWORD_DEFAULT),$nm]);out(['ok'=>1]);
    }
    if($a=='admin_rooms'){
      $list=[];foreach(q('SELECT code,public,state,updated FROM rooms ORDER BY updated DESC LIMIT 200')->fetchAll() as $x){
        $st=json_decode($x['state'],true)?:[];
        $list[]=['code'=>$x['code'],'public'=>(int)$x['public'],'n'=>count($st['members']??[]),'host'=>(string)($st['host']??''),'playing'=>!empty($st['game']),'updated'=>(int)$x['updated']];
      }
      out(['rooms'=>$list]);
    }
    if($a=='admin_room_delete'){q('DELETE FROM rooms WHERE code=?',[strtoupper($str('code'))]);out(['ok'=>1]);}
    fail('دستور نامعتبر');
  }

  if($a=='register'||$a=='login'){
    $name=$str('name');$pw=$str('password');
    if(!preg_match('/^(?=.*\D)[A-Za-z0-9_\x{0600}-\x{06FF}]{3,16}$/u',$name)||strlen($pw)<6)fail('نام ۳ تا ۱۶ حرف (نه فقط عدد) و رمز حداقل ۶ کاراکتر');
    $email=strtolower(trim($str('email')));
    if($a=='register'&&(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>254))fail('یک آدرس ایمیل معتبر وارد کن');
    $u=q('SELECT * FROM users WHERE name=?',[$name])->fetch();
    if($a=='register'){
      if($u||q("SELECT name FROM users WHERE LOWER(REPLACE(REPLACE(name,'ي','ی'),'ك','ک'))=LOWER(?)",[str_replace(['ي','ك'],['ی','ک'],$name)])->fetch())fail('این نام گرفته شده');
      if(q('SELECT name FROM users WHERE email=?',[$email])->fetch())fail('این ایمیل قبلاً ثبت شده است؛ با همان حساب وارد شو');
      try{q('INSERT INTO users(name,pass,email) VALUES(?,?,?)',[$name,password_hash($pw,PASSWORD_DEFAULT),$email]);}
      catch(PDOException $e){if(in_array((string)$e->getCode(),['23000','19'],true))fail('این نام یا ایمیل قبلاً ثبت شده است');throw $e;}
    }
    else{if(!$u||!password_verify($pw,$u['pass'])){usleep(500000);fail('نام یا رمز اشتباه است');}$name=$u['name'];}
    if($a=='register'){ q('UPDATE users SET avatar=?,profile=? WHERE name=?',[json_encode(cleanAvatar(json_decode($str('avatar'),true))),in_array($str('profile'),['vito','michael','sonny','fredo','kay','connie','gf_walk','gf_cigar','gf_chair','gf_rose','gf_crew','gf_cat'],true)?$str('profile'):null,$name]); }
    $token=bin2hex(random_bytes(24));$th=hash('sha256',$token);
    // Expire inactive sessions after 90 days; each browser/device gets its own token.
    q('DELETE FROM user_sessions WHERE expires_at<?',[time()]);
    q('INSERT INTO user_sessions(token_hash,name,expires_at) VALUES(?,?,?)',[$th,$name,time()+90*24*60*60]);
    // Clear the legacy single-session token after migrating this account to multi-session auth.
    q('UPDATE users SET token=NULL WHERE name=?',[$name]);
    $ar=q('SELECT avatar,profile FROM users WHERE name=?',[$name])->fetch(); out(['token'=>$token,'name'=>$name,'avatar'=>json_decode($ar['avatar']??'{}',true)?:[],'profile'=>(string)($ar['profile']??'')]);
  }
  $th=hash('sha256',$str('token'));
  $u=q('SELECT name FROM user_sessions WHERE token_hash=? AND expires_at>?',[$th,time()])->fetch();
  // Backward compatibility: accept a token issued by an older deployment until it logs out.
  if(!$u)$u=q('SELECT name FROM users WHERE token=?',[$th])->fetch();
  if(!$u)out(['error'=>'نشست ورود منقضی شده؛ دوباره وارد شو'],401);
  $me=$u['name'];
  if($a=='logout'){q('DELETE FROM user_sessions WHERE token_hash=?',[$th]);q('UPDATE users SET token=NULL WHERE name=? AND token=?',[$me,$th]);out(['ok'=>1]);}

  if($a=='profile_update'){
    $new=trim($str('new_name'));
    if(!preg_match('/^(?=.*\D)[A-Za-z0-9_\x{0600}-\x{06FF}]{3,16}$/u',$new))fail('نام باید ۳ تا ۱۶ حرف و شامل حداقل یک حرف باشد');
    $cur=q('SELECT name_changed_at FROM users WHERE name=?',[$me])->fetch();
    if($new!==$me){
      $next=(int)($cur['name_changed_at']??0)+864000;
      if(time()<(int)($cur['name_changed_at']??0)+864000){
        $remain=((int)$cur['name_changed_at']+864000)-time();
        fail('تغییر نام فقط هر ۱۰ روز یک‌بار ممکن است. '.ceil($remain/86400).' روز دیگر فرصت داری.');
      }
      if(q("SELECT name FROM users WHERE LOWER(REPLACE(REPLACE(name,'ي','ی'),'ك','ک'))=LOWER(?) AND name<>?",[str_replace(['ي','ك'],['ی','ک'],$new),$me])->fetch())fail('این نام قبلاً انتخاب شده است');
      $db->beginTransaction();
      try{
        q('UPDATE users SET name=?,name_changed_at=? WHERE name=?',[$new,time(),$me]);
        q('UPDATE user_sessions SET name=? WHERE name=?',[$new,$me]);
        foreach(q('SELECT code,state FROM rooms')->fetchAll() as $rr){
          $st=json_decode($rr['state'],true);if(!is_array($st))continue;$changed=false;
          if(isset($st['host'])&&$st['host']===$me){$st['host']=$new;$changed=true;}
          if(isset($st['members'][$me])){$st['members'][$new]=$st['members'][$me];unset($st['members'][$me]);$changed=true;}
          if(isset($st['game']['p'][$me])){$st['game']['p'][$new]=$st['game']['p'][$me];unset($st['game']['p'][$me]);$changed=true;}
          if(isset($st['game']['act'][$me])){$st['game']['act'][$new]=$st['game']['act'][$me];unset($st['game']['act'][$me]);$changed=true;}
          if(isset($st['game']['act'])&&is_array($st['game']['act']))foreach($st['game']['act'] as $k=>$v)if($v===$me){$st['game']['act'][$k]=$new;$changed=true;}
          if(isset($st['game']['last'])&&$st['game']['last']===$me){$st['game']['last']=$new;$changed=true;}
          if(isset($st['chat'])&&is_array($st['chat']))foreach($st['chat'] as &$msg){if(isset($msg['name'])&&$msg['name']===$me){$msg['name']=$new;$changed=true;}}unset($msg);
          if($changed)q('UPDATE rooms SET state=?,updated=? WHERE code=?',[json_encode($st,JSON_UNESCAPED_UNICODE),time(),$rr['code']]);
        }
        $db->commit();$me=$new;
      }catch(Throwable $e){$db->rollBack();throw $e;}
    }
    $pr=$str('profile');
    if($pr!==''&&!in_array($pr,['vito','michael','sonny','fredo','kay','connie','gf_walk','gf_cigar','gf_chair','gf_rose','gf_crew','gf_cat'],true))fail('تصویر پروفایل معتبر نیست');
    if($pr!=='')q('UPDATE users SET profile=?,photo=NULL WHERE name=?',[$pr,$me]);
    $ar=q('SELECT profile,name_changed_at FROM users WHERE name=?',[$me])->fetch();
    out(['ok'=>1,'name'=>$me,'profile'=>(string)($ar['profile']??''),'name_changed_at'=>(int)$ar['name_changed_at']]);
  }
  if($a=='photo'){
    $b64=$str('photo');
    if($b64===''){q('UPDATE users SET photo=NULL WHERE name=?',[$me]);out(['photo'=>0]);}
    if(strlen($b64)>70000)fail('حجم عکس زیاد است');
    $bin=base64_decode($b64,true);
    if($bin===false||strlen($bin)<100||substr($bin,0,3)!=="\xFF\xD8\xFF")fail('فقط عکس JPEG معتبر قبول است');
    if(function_exists('getimagesizefromstring')){$gi=@getimagesizefromstring($bin);if(!$gi||$gi[2]!==IMAGETYPE_JPEG||$gi[0]>1024||$gi[1]>1024)fail('عکس نامعتبر است');}
    q('UPDATE users SET photo=? WHERE name=?',[$b64,$me]);out(['photo'=>1]);
  }
  if(strpos($a,'friend')===0){
    $db->exec('CREATE TABLE IF NOT EXISTS friends (a VARCHAR(16) NOT NULL, b VARCHAR(16) NOT NULL, status INT NOT NULL, PRIMARY KEY (a,b))');
    if($a!='friends'){ $u2=q('SELECT name FROM users WHERE name=?',[$str('friend')])->fetch(); if(!$u2||$u2['name']===$me)fail('کاربر پیدا نشد'); $f=$u2['name'];
      $in=q('SELECT status FROM friends WHERE a=? AND b=?',[$f,$me])->fetch(); $mine=q('SELECT status FROM friends WHERE a=? AND b=?',[$me,$f])->fetch();
      if($a=='friend_add'){ if($in)q('UPDATE friends SET status=1 WHERE a=? AND b=?',[$f,$me]); elseif(!$mine)q('INSERT INTO friends (a,b,status) VALUES (?,?,0)',[$me,$f]); }
      elseif($a=='friend_remove')q('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)',[$me,$f,$f,$me]); }
    $list=[];$seen=[$me=>1];
    foreach(q('SELECT a,b,status FROM friends WHERE a=? OR b=?',[$me,$me])->fetchAll() as $r){$o=$r['a']===$me?$r['b']:$r['a'];$seen[$o]=1;
      $list[]=['name'=>$o,'state'=>$r['status']?'friend':($r['a']===$me?'sent':'request')];}
    $sug=[];foreach(q('SELECT name,xp FROM users ORDER BY xp DESC LIMIT 60')->fetchAll() as $r){if(!isset($seen[$r['name']])&&count($sug)<8)$sug[]=$r['name'];}
    $pf=[];$nm=array_merge(array_column($list,'name'),$sug);
if($nm)foreach(q('SELECT name,profile FROM users WHERE name IN ('.implode(',',array_fill(0,count($nm),'?')).')',$nm)->fetchAll() as $r)$pf[$r['name']]=$r['profile'];
out(['friends'=>$list,'suggestions'=>$sug,'profiles'=>(object)$pf]);}
  if($a=='avatar'){$old=json_decode((string)q('SELECT avatar FROM users WHERE name=?',[$me])->fetch()['avatar'],true);$in=json_decode($str('avatar'),true);$av=cleanAvatar(is_array($in)?$in:$old);
    $raw=json_decode(file_get_contents('php://input'),true);$mi=$raw['model']??($old['model']??null);if(is_int($mi)&&$mi>=0&&$mi<11)$av['model']=$mi;q('UPDATE users SET avatar=? WHERE name=?',[json_encode($av),$me]);out(['avatar'=>$av]);}
  if($a=='profile'){$pr=$str('profile');if(!in_array($pr,['vito','michael','sonny','fredo','kay','connie','gf_walk','gf_cigar','gf_chair','gf_rose','gf_crew','gf_cat'],true))fail('پروفایل انتخاب‌شده معتبر نیست');q('UPDATE users SET profile=?,photo=NULL WHERE name=?',[$pr,$me]);out(['profile'=>$pr,'photo'=>0]);}
  if($a=='home'){ $ar=q('SELECT avatar,profile, CASE WHEN photo IS NULL THEN 0 ELSE 1 END AS hp FROM users WHERE name=?',[$me])->fetch();
    $st=q('SELECT xp,wins FROM users WHERE name=?',[$me])->fetch();$rk=q('SELECT COUNT(*) AS c FROM users WHERE xp>?',[(int)$st['xp']])->fetch();
    out(['name'=>$me,'xp'=>(int)$st['xp'],'wins'=>(int)$st['wins'],'rank'=>(int)$rk['c']+1,'photo'=>(int)$ar['hp'],'profile'=>(string)($ar['profile']??''),'avatar'=>json_decode($ar['avatar']??'{}',true)?:[],
    'rooms'=>array_map(function($x){$st=json_decode($x['state'],true);return ['code'=>$x['code'],'n'=>count($st['members']??[])];},q('SELECT code,state FROM rooms WHERE public=1 AND updated>? LIMIT 20',[time()-90])->fetchAll()),
    'board'=>q('SELECT name,xp,wins,profile,CASE WHEN photo IS NULL THEN 0 ELSE 1 END AS hp FROM users ORDER BY xp DESC, wins DESC, name LIMIT 10')->fetchAll()]); }

  $lite?$db->exec('BEGIN IMMEDIATE'):$db->beginTransaction();
  $done=function($d)use($db,$lite){$lite?$db->exec('COMMIT'):$db->commit();out($d);};
  if($a=='create'){
    $code=strtoupper(bin2hex(random_bytes(3)));$pub=empty($in['public'])?0:1;
    $r=['host'=>$me,'members'=>[$me=>['ready'=>false,'seen'=>time()]],'game'=>null,'chat'=>[]];
    q('INSERT INTO rooms VALUES(?,?,?,?)',[$code,$pub,json_encode($r),time()]);
    $done(['room'=>view($code,$pub,$r,$me),'me'=>$me]);
  }
  $code=strtoupper($str('code'));
  $row=q('SELECT * FROM rooms WHERE code=?'.($lite?'':' FOR UPDATE'),[$code])->fetch();
  if(!$row)fail('اتاقی با این کد نیست');
  $r=json_decode($row['state'],true);
  if($a=='join'&&!isset($r['members'][$me])){
    if($r['game'])fail('بازی شروع شده');
    if(count($r['members'])>=11)fail('اتاق پر است (حداکثر ۱۱ بازیکن)');
    $r['members'][$me]=['ready'=>false];
  }
  if(!isset($r['members'][$me]))fail('در این اتاق نیستی');
  $r['members'][$me]['seen']=time();
  if($r['game']&&!$r['game']['winner']&&time()>=$r['game']['until'])advance($r['game']);
  if(!$r['game'])$r['members']=array_filter($r['members'],function($m){return $m['seen']>time()-90;});

  if($a=='ready'&&!$r['game'])$r['members'][$me]['ready']=!$r['members'][$me]['ready'];
  elseif($a=='start'){
    if($r['host']!=$me||$r['game'])fail('فقط میزبان می‌تواند شروع کند');
    foreach($r['members'] as $n=>$m)if((string)$n!==(string)$me&&!$m['ready'])fail('همه باید آماده باشند');
    $r['game']=newGame(array_map('strval',array_keys($r['members'])));
  }elseif($a=='again'&&$r['host']==$me&&!empty($r['game']['winner'])){$r['game']=null;foreach($r['members'] as &$m)$m['ready']=false;unset($m);}
  elseif($a=='next'&&$r['host']==$me&&($r['game']['phase']??'')=='day')advance($r['game']);
  elseif($a=='act'&&$r['game']){
    $g=&$r['game'];$t=$str('target');$s=$g['p'][$me];$o=$g['p'][$t]??null;
    if(!$s['alive']||!$o||!$o['alive'])fail('این حرکت مجاز نیست');
    if($g['phase']=='night'){
      if($s['role']=='citizen'||($s['role']=='mafia'&&$o['role']=='mafia')||($s['role']=='detective'&&$t==$me))fail('این هدف مجاز نیست');
      $g['act'][$me]=$t;
      if(!array_filter(alive($g),function($p,$n)use($g){return $p['role']!='citizen'&&!isset($g['act'][$n]);},ARRAY_FILTER_USE_BOTH))advance($g);
    }elseif($g['phase']=='vote'){
      if($t==$me)fail('به خودت رأی نده');
      $g['act'][$me]=$t;if(count($g['act'])>=count(alive($g)))advance($g);
    }else fail('الان وقت این کار نیست');
    unset($g);
  }elseif($a=='chat'){
    $g=$r['game'];$text=trim(mb_substr($str('text'),0,200));
    if($g&&!$g['winner']&&($g['phase']=='night'||!$g['p'][$me]['alive']))fail('الان نمی‌توانی پیام بدهی');
    if($text!=='')$r['chat']=array_slice(array_merge($r['chat'],[[$me,$text]]),-30);
  }elseif($a=='leave'&&(!$r['game']||$r['game']['winner'])){unset($r['members'][$me]);$r['game']=null;}
  if($r['members']&&!isset($r['members'][$r['host']]))$r['host']=(string)akf($r['members']);
  if($r['members'])q('UPDATE rooms SET state=?,updated=? WHERE code=?',[json_encode($r,JSON_UNESCAPED_UNICODE),time(),$code]);
  else q('DELETE FROM rooms WHERE code=?',[$code]);
  $done(['me'=>$me,'room'=>$a=='leave'&&!isset($r['members'][$me])?null:view($code,$row['public'],$r,$me)]);
}catch(Fail $e){out(['error'=>$e->getMessage()],400);}
catch(Throwable $e){error_log($e);$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'])&&empty($_SERVER['HTTP_X_FORWARDED_FOR']);
  out(['error'=>'خطای دیتابیس. MySQL روشن است؟'.($local?' ('.$e->getMessage().')':'')],500);}
