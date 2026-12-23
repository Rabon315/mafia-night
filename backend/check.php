<?php
// صفحه‌ی عیب‌یابی: http://localhost/mafia-night/check.php  (بعد از رفع مشکل پاکش کنید)
header('Content-Type: text/html; charset=utf-8');
echo '<meta charset="utf-8"><body style="font:16px Tahoma;direction:rtl;padding:20px"><h2>عیب‌یابی MAFIA ACADEMY</h2>';
$ok=version_compare(PHP_VERSION,'7.1.0','>=');
echo '<p>نسخه PHP: <b>'.PHP_VERSION.'</b> '.($ok?'✅':'❌ باید ۷.۱ یا بالاتر باشد (ترجیحاً ۸)').'</p>';
foreach(['pdo','pdo_mysql','mbstring','json'] as $e)echo '<p>'.$e.': '.(extension_loaded($e)?'✅':'❌ فعال نیست').'</p>';
echo '<p>getimagesizefromstring: '.(function_exists('getimagesizefromstring')?'✅':'⚠️ ندارد (آپلود عکس کار می‌کند ولی بررسی کمتر)').'</p>';
try{$dsn=getenv('DB_DSN')?:'mysql:host=127.0.0.1;dbname=mafia;charset=utf8mb4';$db=new PDO($dsn,getenv('DB_USER')?:'root',getenv('DB_PASS')?:'');echo '<p>اتصال دیتابیس: ✅</p>';
 foreach(['users','rooms'] as $t){try{$db->query('SELECT 1 FROM '.$t.' LIMIT 1');echo "<p>جدول $t: ✅</p>";}catch(Throwable $e){echo "<p>جدول $t: ❌ schema.sql را ایمپورت کنید</p>";}}
}catch(Throwable $e){echo '<p>اتصال دیتابیس: ❌ '.htmlspecialchars($e->getMessage()).'</p>';}
echo '<p>فایل api.php: '.(is_file(__DIR__.'/api.php')?'✅ '.filesize(__DIR__.'/api.php').' بایت':'❌ پیدا نشد').'</p>';
