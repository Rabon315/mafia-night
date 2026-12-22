# ساخت نسخهٔ Windows (EXE)

اپ با **Electron** ساخته شده و فعلاً همان کلاینت فعلی (`legacy-web`) را در یک پنجرهٔ دسکتاپ اجرا می‌کند.
منوی سینمایی جدید هنوز ساخته نشده؛ بعد از آن همین پوسته کلاینت جدید را لود می‌کند.

## ساخت با GitHub Actions (بدون نصب چیزی روی کامپیوتر)
1. در GitHub: Settings → Secrets and variables → Actions → تب **Variables** → دو متغیر بسازید:
   - `MAFIA_API_URL` = آدرس پوشه‌ای که `api.php` در آن است، مثل `https://your-host/`
   - `MAFIA_RT_URL` = آدرس سرور realtime، مثل `wss://your-realtime-host`
2. Actions → **build-windows** → Run workflow.
3. بعد از اتمام، از پایین صفحهٔ اجرا، Artifact به اسم `mafia-academy-windows-installer` را دانلود کنید (فایل `.exe`).

## ساخت روی کامپیوتر ویندوزی
    cd windows
    copy app.config.example.json app.config.json   # آدرس‌ها را داخلش بنویسید
    npm install
    npm start        # اجرای تستی
    npm run dist     # ساخت installer در windows/dist

## تنظیم سرورها (لازم)
اپ دسکتاپ از origin به اسم `mafia://app` به سرور وصل می‌شود، پس باید در سرورها مجاز شود:
- سرور PHP: متغیر محیطی `CORS_ORIGINS=mafia://app`
- سرور realtime: به `ALLOWED_ORIGINS` مقدار `mafia://app` را اضافه کنید.
بدون این دو، ورود و اتصال بازی در اپ کار نمی‌کند.

## کنترل‌ها
`F11` یا `Alt+Enter` = تمام‌صفحه · `Esc` = خروج از تمام‌صفحه · پنجره قابل تغییر اندازه است (حداقل 960×540).

## محدودیت‌های فعلی (صادقانه)
- فایل EXE امضا نشده؛ ویندوز هشدار SmartScreen نشان می‌دهد. برای حذفش certificate امضای کد لازم است.
- Three.js و فونت‌ها هنوز از اینترنت (CDN) لود می‌شوند؛ اپ فعلاً بدون اینترنت کار نمی‌کند. با مرحلهٔ Vite محلی می‌شوند.
- آیکن فعلی موقتی است (`windows/build/icon.png`)؛ آیکن نهایی را جایگزین کنید.
- میکروفون و WebRTC در اپ تست نشده‌اند و باید روی ویندوز واقعی امتحان شوند.
