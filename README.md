# MAFIA NIGHT (PHP + SQL)

## XAMPP
1. پوشه را در `C:\xampp\htdocs\mafia` بگذارید.
2. Apache و MySQL را Start کنید.
3. در http://localhost/phpmyadmin دیتابیس `mafia` بسازید و `schema.sql` را Import کنید.
4. http://localhost/mafia را باز کنید (۵ نفر لازم است).

پیش‌فرض: کاربر root بدون رمز. تغییر با DB_DSN / DB_USER / DB_PASS.
دوستان در همان وای‌فای: http://IP-کامپیوتر/mafia (قبلش برای root رمز بگذارید و DB_PASS را تنظیم کنید).

## Render
پوشه را در GitHub بگذارید و یک Web Service با Runtime = Docker بسازید (SQLite).
داده در پلن رایگان با هر ری‌استارت پاک می‌شود؛ برای ماندن، Disk روی /var/data وصل کنید.

## SSL (قفل https)
- Render: خودکار و رایگان است.
- هاست cPanel با دامنه: فایل‌ها را در public_html بگذارید، در cPanel گزینه‌ی SSL/AutoSSL را فعال کنید و دیتابیس و کاربر MySQL بسازید؛ مشخصات را با DB_DSN / DB_USER / DB_PASS بدهید یا در api.php جایگزین کنید.
- XAMPP روی کامپیوتر خودتان: گواهی آن self-signed است و مرورگر هشدار می‌دهد.

## اگر ثبت‌نام خطا داد
دیتابیس خودکار ساخته می‌شود (Import لازم نیست). نام ۳ تا ۱۶ حرف بدون فاصله و رمز حداقل ۶ کاراکتر باشد.
