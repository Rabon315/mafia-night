<?php
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if(($_SERVER['HTTP_X_FORWARDED_PROTO']??'')==='https'||!empty($_SERVER['HTTPS']))header('Strict-Transport-Security: max-age=31536000');
ini_set('display_errors','0');
function out($d,$c=200){http_response_code($c);echo json_encode($d,JSON_UNESCAPED_UNICODE);exit;}
class Fail extends Exception{}
function fail($m){throw new Fail($m);}
$dsn=getenv('DB_DSN')?:'mysql:host=127.0.0.1;dbname=mafia;charset=utf8mb4';
$lite=strpos($dsn,'sqlite:')===0;
function q($sql,$p=[]){global $db;$s=$db->prepare($sql);$s->execute($p);return $s;}
const SECONDS=['night'=>60,'day'=>120,'vote'=>45];

function topVote($l){$c=array_count_values($l);arsort($c);$v=array_values($c);return $c&&(count($v)<2||$v[0]>$v[1])?(string)array_key_first($c):null;}
function alive($g){return array_filter($g['p'],fn($p)=>$p['alive']);}
function phase(&$g,$ph){$g['phase']=$ph;$g['until']=time()+SECONDS[$ph];}
function checkWin(&$g){
  $m=count(array_filter(alive($g),fn($p)=>$p['role']=='mafia'));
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
  $n=count($names);if($n<5||$n>12)fail('بازی به ۵ تا ۱۲ بازیکن نیاز دارد');
  $roles=array_merge(array_fill(0,intdiv($n,4),'mafia'),['doctor','detective']);
  $roles=array_pad($roles,$n,'citizen');
  for($i=$n-1;$i>0;$i--){$j=random_int(0,$i);[$roles[$i],$roles[$j]]=[$roles[$j],$roles[$i]];}
  $p=[];foreach($names as $i=>$nm)$p[$nm]=['role'=>$roles[$i],'alive'=>true];
  $g=['p'=>$p,'day'=>1,'act'=>[],'checks'=>[],'last'=>null,'winner'=>null];phase($g,'night');return $g;
}
function view($code,$pub,$r,$me){
  $g=$r['game'];$v=null;$members=[];
  foreach($r['members'] as $n=>$m)$members[]=['name'=>(string)$n,'ready'=>$m['ready']];
  if($g){$s=$g['p'][$me];$players=[];
    foreach($g['p'] as $n=>$p)$players[]=['id'=>(string)$n,'alive'=>$p['alive'],'role'=>$g['winner']||$n==$me||($s['role']=='mafia'&&$p['role']=='mafia')?$p['role']:null];
    $v=['phase'=>$g['phase'],'day'=>$g['day'],'winner'=>$g['winner'],'lastDeath'=>$g['last'],'role'=>$s['role'],'alive'=>$s['alive'],'chosen'=>$g['act'][$me]??null,'checks'=>$s['role']=='detective'?$g['checks']:[],'players'=>$players,'left'=>max(0,$g['until']-time())];}
  return ['code'=>$code,'public'=>(bool)$pub,'host'=>$r['host'],'members'=>$members,'game'=>$v,'chat'=>$r['chat']];
}

try{
  $connect=fn($d)=>new PDO($d,getenv('DB_USER')?:'root',getenv('DB_PASS')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
  try{$db=$connect($dsn);}
  catch(PDOException $e){
    // 1049 = unknown database: create it on first run
    if($lite||$e->getCode()!=1049||!preg_match('/dbname=(\w+)/',$dsn,$m))throw $e;
    $connect(preg_replace('/dbname=\w+;?/','',$dsn))->exec("CREATE DATABASE IF NOT EXISTS `$m[1]` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci");
    $db=$connect($dsn);
  }
  if($lite)$db->exec('PRAGMA busy_timeout=5000');
  foreach(array_filter(array_map('trim',explode(";\n",preg_replace('/^--.*$/m','',str_replace("\r",'',file_get_contents(__DIR__.'/schema.sql')))))) as $sql)$db->exec($sql);
  if($_SERVER['REQUEST_METHOD']!=='POST')out(['error'=>'POST only'],405);
  $in=json_decode(file_get_contents('php://input'),true)?:[];
  $a=(string)($in['a']??'');$str=fn($k)=>is_string($in[$k]??null)?$in[$k]:'';

  if($a=='register'||$a=='login'){
    $name=$str('name');$pw=$str('password');
    if(!preg_match('/^(?=.*\D)[A-Za-z0-9_\x{0600}-\x{06FF}]{3,16}$/u',$name)||strlen($pw)<6)fail('نام ۳ تا ۱۶ حرف (نه فقط عدد) و رمز حداقل ۶ کاراکتر');
    $u=q('SELECT * FROM users WHERE name=?',[$name])->fetch();
    if($a=='register'){if($u)fail('این نام گرفته شده');q('INSERT INTO users(name,pass) VALUES(?,?)',[$name,password_hash($pw,PASSWORD_DEFAULT)]);}
    else{if(!$u||!password_verify($pw,$u['pass'])){usleep(500000);fail('نام یا رمز اشتباه است');}$name=$u['name'];}
    $token=bin2hex(random_bytes(24));q('UPDATE users SET token=? WHERE name=?',[hash('sha256',$token),$name]);
    out(['token'=>$token,'name'=>$name]);
  }
  $u=q('SELECT name FROM users WHERE token=?',[hash('sha256',$str('token'))])->fetch();
  if(!$u)out(['error'=>'دوباره وارد شو'],401);
  $me=$u['name'];
  if($a=='home')out(['name'=>$me,
    'rooms'=>q('SELECT code FROM rooms WHERE public=1 AND updated>? LIMIT 20',[time()-90])->fetchAll(),
    'board'=>q('SELECT name,xp,wins FROM users ORDER BY xp DESC LIMIT 10')->fetchAll()]);

  $lite?$db->exec('BEGIN IMMEDIATE'):$db->beginTransaction();
  $done=function($d)use($db,$lite){$lite?$db->exec('COMMIT'):$db->commit();out($d);};
  if($a=='create'){
    $code=strtoupper(bin2hex(random_bytes(3)));$pub=empty($in['public'])?0:1;
    $r=['host'=>$me,'members'=>[$me=>['ready'=>false,'seen'=>time()]],'game'=>null,'chat'=>[]];
    q('INSERT INTO rooms VALUES(?,?,?,?)',[$code,$pub,json_encode($r),time()]);
    $done(['room'=>view($code,$pub,$r,$me)]);
  }
  $code=strtoupper($str('code'));
  $row=q('SELECT * FROM rooms WHERE code=?'.($lite?'':' FOR UPDATE'),[$code])->fetch();
  if(!$row)fail('اتاقی با این کد نیست');
  $r=json_decode($row['state'],true);
  if($a=='join'&&!isset($r['members'][$me])){
    if($r['game'])fail('بازی شروع شده');
    if(count($r['members'])>=12)fail('اتاق پر است');
    $r['members'][$me]=['ready'=>false];
  }
  if(!isset($r['members'][$me]))fail('در این اتاق نیستی');
  $r['members'][$me]['seen']=time();
  if($r['game']&&!$r['game']['winner']&&time()>=$r['game']['until'])advance($r['game']);
  if(!$r['game'])$r['members']=array_filter($r['members'],fn($m)=>$m['seen']>time()-90);

  if($a=='ready'&&!$r['game'])$r['members'][$me]['ready']=!$r['members'][$me]['ready'];
  elseif($a=='start'){
    if($r['host']!=$me||$r['game'])fail('فقط میزبان می‌تواند شروع کند');
    foreach($r['members'] as $m)if(!$m['ready'])fail('همه باید آماده باشند');
    $r['game']=newGame(array_map('strval',array_keys($r['members'])));
  }elseif($a=='again'&&$r['host']==$me&&!empty($r['game']['winner'])){$r['game']=null;foreach($r['members'] as &$m)$m['ready']=false;unset($m);}
  elseif($a=='next'&&$r['host']==$me&&($r['game']['phase']??'')=='day')advance($r['game']);
  elseif($a=='act'&&$r['game']){
    $g=&$r['game'];$t=$str('target');$s=$g['p'][$me];$o=$g['p'][$t]??null;
    if(!$s['alive']||!$o||!$o['alive'])fail('این حرکت مجاز نیست');
    if($g['phase']=='night'){
      if($s['role']=='citizen'||($s['role']=='mafia'&&$o['role']=='mafia')||($s['role']=='detective'&&$t==$me))fail('این هدف مجاز نیست');
      $g['act'][$me]=$t;
      if(!array_filter(alive($g),fn($p,$n)=>$p['role']!='citizen'&&!isset($g['act'][$n]),ARRAY_FILTER_USE_BOTH))advance($g);
    }elseif($g['phase']=='vote'){
      if($t==$me)fail('به خودت رأی نده');
      $g['act'][$me]=$t;if(count($g['act'])>=count(alive($g)))advance($g);
    }else fail('الان وقت این کار نیست');
    unset($g);
  }elseif($a=='chat'){
    $g=$r['game'];$text=trim(mb_substr($str('text'),0,200));
    if($g&&!$g['winner']&&($g['phase']=='night'||!$g['p'][$me]['alive']))fail('الان نمی‌توانی پیام بدهی');
    if($text!=='')$r['chat']=array_slice([...$r['chat'],[$me,$text]],-30);
  }elseif($a=='leave'&&(!$r['game']||$r['game']['winner'])){unset($r['members'][$me]);$r['game']=null;}
  if($r['members']&&!isset($r['members'][$r['host']]))$r['host']=(string)array_key_first($r['members']);
  if($r['members'])q('UPDATE rooms SET state=?,updated=? WHERE code=?',[json_encode($r,JSON_UNESCAPED_UNICODE),time(),$code]);
  else q('DELETE FROM rooms WHERE code=?',[$code]);
  $done(['room'=>$a=='leave'&&!isset($r['members'][$me])?null:view($code,$row['public'],$r,$me)]);
}catch(Fail $e){out(['error'=>$e->getMessage()],400);}
catch(Throwable $e){error_log($e);$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'])&&empty($_SERVER['HTTP_X_FORWARDED_FOR']);
  out(['error'=>'خطای دیتابیس. MySQL روشن است؟'.($local?' ('.$e->getMessage().')':'')],500);}
