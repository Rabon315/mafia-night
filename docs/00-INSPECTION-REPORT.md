# MAFIA ACADEMY — گزارش بازرسی و برنامهٔ مهاجرت (مرحله ۰)

تاریخ: 2026-12-19 · منبع: `mafia-night__2_.zip` (۸۰ فایل، بدون `node_modules` حدود ۲۱۰۰ خط کد)
**هیچ فایلی از پروژه تغییر نکرده.** نسخهٔ استخراج‌شده فقط برای خواندن استفاده شد.

## A. گزارش معماری فعلی

| لایه | فایل‌ها | نقش |
|---|---|---|
| Backend | `api.php` (268 خط) | ثبت‌نام/ورود، پروفایل، آواتار، اتاق، چت، **منطق کامل بازی**، پنل ادمین. SQLite یا MySQL (`DB_DSN`) |
| دیتابیس | `schema.sql` + `ALTER` خودکار در `api.php` | جدول‌ها: `users`, `rooms`, `admin_sessions`, `admin_attempts`. وضعیت هر اتاق یک **JSON blob** در `rooms.state` |
| Realtime | `realtime/server.js` (Node + `ws`) | موقعیت بازیکن‌ها، نشستن/بلند شدن، حضور، signaling ویس WebRTC. هر اتصال با `api.php` (`a:'state'`) راستی‌آزمایی و هر ۲۰ ثانیه دوباره بررسی می‌شود |
| کلاینت وب | `index.html` (داشبورد + اتاق)، `login.html`، `game.html` + `game3d.js`، `academy3d.js`، `avatar.js`، `voice.js` | UI فارسی/RTL، Three.js، آواتار ماژولار |
| دیپلوی | `Dockerfile` (PHP+Apache+SQLite)، `realtime/Dockerfile` | Render؛ `config.js` فقط `RT_URL` را دارد |

جریان بازی: کلاینت با **polling** به `api.php` درخواست می‌دهد. فاز بازی (`night/day/vote`) به‌صورت lazy و فقط وقتی یکی از اعضا درخواست بزند جلو می‌رود. Node فقط حرکت و ویس را مدیریت می‌کند و نقش‌ها هرگز از آن رد نمی‌شوند.

## B. وضعیت قابلیت‌ها

**واقعاً در کد وجود دارد:**
- ثبت‌نام با ایمیل یکتا، ورود (bcrypt via `password_hash`)، توکن ذخیره‌شده به‌صورت SHA-256، خروج، تغییر نام با محدودیت ۱۰ روز (سمت سرور)
- پروفایل: ۶ پرتره، آواتار ماژولار، عکس JPEG (اعتبارسنجی magic bytes و اندازه)
- اتاق عمومی/خصوصی، آماده‌باش، شروع، چت (۲۰۰ حرف، ۳۰ پیام آخر)
- ماشین حالت بازی: night → day → vote → night، نقش‌های mafia / doctor / detective / citizen، شرط برد، XP و wins
- رأی/اکشن‌ها روی سرور اعتبارسنجی می‌شوند (هدف مجاز، زنده بودن، تکراری ننوشتن روی `act[$me]`)
- پنل ادمین با rate-limit (۵ تلاش / ۱۰ دقیقه)
- Realtime: حرکت با ضد‌teleport، صندلی‌ها (سمت سرور)، ویس mesh با TURN موقت HMAC
- ضد‌جعل: `from` در signaling را سرور می‌گذارد؛ rate-limit ۸۰ پیام/ثانیه

**ناقص یا وجود ندارد (گزارش‌های قبلی را بدون راستی‌آزمایی قبول نکردم):**
- مدل‌های GLB شخصیت‌ها **وجود ندارند** (`assets/characters/` فقط README دارد)؛ `game.html` placeholder نشان می‌دهد
- هیچ صدا، موسیقی، صداپیشگی یا cinematic intro در پروژه نیست
- فقط ۱۲ صندلی ثابت و سقف ۱۲ بازیکن در اتاق (هم در PHP هم در Node)
- نقش‌ها فقط mafia/doctor/detective/citizen؛ تاریخچهٔ بازی ذخیره نمی‌شود (بازی با `again` پاک می‌شود)
- حالت تماشاچی: بازیکن مرده فقط نمی‌تواند چت کند؛ کانال چت جدا برای مافیا/مردگان نیست
- اتصال مجدد: فقط صندلی در حافظهٔ Node نگه داشته می‌شود (با ری‌استارت سرور از بین می‌رود)؛ وضعیت بازی در DB می‌ماند
- قطع صدای شب برای غیرمافیا به ویس وصل نیست
- بدون PWA، Capacitor، Electron یا هر ساختار native

## تست‌های واقعی که اجرا کردم
- `cd realtime && npm test`: **هر دو تست SKIP شدند** (PHP در این محیط نصب نیست) ← یعنی هیچ تست خودکاری در این گزارش تأیید نشده
- تست‌های Playwright (`tests/e2e_*.py`) اجرا نشدند (نیاز به PHP + مرورگر)
- بنابراین ادعاهای README دربارهٔ «تست‌شده» را **تأیید یا رد نمی‌کنم**؛ باید روی محیطی با PHP اجرا شوند

## مشکلات فنی و امنیتی پیدا‌شده

| # | مورد | اثر | اولویت |
|---|---|---|---|
| 1 | `api()` در کلاینت آدرس نسبی `api.php` و `credentials:'same-origin'` دارد؛ **CORS در backend نیست** | اپ‌های Capacitor/Electron اصلاً به API نمی‌رسند | بحرانی برای native |
| 2 | `ALLOWED_ORIGINS` فقط origin مرورگر را می‌شناسد؛ اپ‌ها origin متفاوت دارند (`https://localhost`, `capacitor://localhost`, `null` برای `file://`) | اتصال WS رد می‌شود | بحرانی برای native |
| 3 | `config.js` آدرس واقعی Render را hardcode کرده؛ Three.js و فونت از CDN بارگذاری می‌شود | بدون آفلاین‌پکیج؛ CSP/اپ‌استور و وابستگی به شبکه | بالا |
| 4 | ورود کاربران فقط `usleep(0.5s)` دارد، **rate-limit/lockout ندارد** | brute-force | بالا |
| 5 | توکن session **انقضا ندارد** و داخل پیام WS و localStorage است | سرقت توکن = دسترسی دائمی | بالا |
| 6 | `view()` در هر درخواست **کل جدول users** را می‌خواند (آواتار همه) | با رشد کاربران کند می‌شود؛ هر poll و هر audit را سنگین می‌کند | بالا |
| 7 | `profile_update` همهٔ اتاق‌ها را اسکن می‌کند و state JSON را بازنویسی می‌کند؛ state اتاق یک blob است | race/مقیاس‌پذیری | متوسط |
| 8 | `check.php` اطلاعات PHP/DB را بدون احراز هویت نشان می‌دهد (README می‌گوید «پاکش کنید») | افشای اطلاعات | متوسط |
| 9 | پیش‌فرض DB: کاربر `root` بدون رمز | خطرناک در production | متوسط (راهنما موجود) |
| 10 | بازی lazy پیش می‌رود: اگر هیچ کلاینتی poll نکند، تایمر جلو نمی‌رود | بازی گیر می‌کند | متوسط |
| 11 | ویس mesh: تا ۱۱ اتصال برای هر نفر؛ برای ۲۰–۳۰ نفر یا موبایل ضعیف مناسب نیست | کیفیت/باتری | متوسط |
| 12 | `README.md` کنار `.htaccess` محافظت شده، اما `.env.example` شامل `TURN_SECRET=change-me...`؛ مشکلی نیست مگر مقدار واقعی commit شود | یادآوری | پایین |

## C. فناوری پیشنهادی برای سه پلتفرم

اصل: **یک کدبیس وب مشترک** (UI + Three.js + شبکه)، سه پوستهٔ native.

| پلتفرم | پیشنهاد | دلیل | شرط/ابزار |
|---|---|---|---|
| Android | **Capacitor** (WebView) → APK/AAB | کدبیس وب فعلی مستقیم بسته‌بندی می‌شود؛ مجوز میکروفون و دکمهٔ back با plugin | Android Studio + SDK + JDK 17+، keystore (خارج از git) |
| iOS | **Capacitor** → پروژهٔ Xcode | همان کد؛ safe-area با CSS `env()` | **Mac + Xcode + حساب Apple Developer**؛ بدون این‌ها فقط پروژه را آماده می‌کنم، «آمادهٔ App Store» نه |
| Windows | **Electron** (+ electron-builder/NSIS) | WebRTC و WebGL کامل Chromium؛ ریسک سازگاری کمتر. Tauri سبک‌تر است اما WebView2 در ویس/WebGL ریسک رفتار متفاوت دارد | Node، ترجیحاً ساخت روی Windows یا CI؛ code-signing اختیاری |

پیش‌نیاز مشترک: **Vite** برای bundle کردن، گذاشتن Three.js/فونت‌ها در خود اپ، و متغیر محیطی `VITE_API_URL` / `VITE_RT_URL`.
هشدار WebView: `getUserMedia` در WebView اندروید به مجوز runtime و در iOS به `NSMicrophoneUsageDescription` نیاز دارد و روی WKWebView باید روی دستگاه واقعی تست شود.

## D. برنامهٔ مهاجرت (بدون حذف چیزی)

۱. **بکاپ**: tag/branch در git + dump دیتابیس (فقط export، نه تغییر).
۲. **ساختار مخزن**: `backend/` (api.php, schema.sql)، `realtime/`، `shared/` (JS مشترک)، `assets/`، `android/`، `windows/`، `ios/`، `docs/`، `tests/`. فایل‌ها منتقل می‌شوند، نه بازنویسی.
۳. **پیکربندی**: `config.js` → env-based (`API_URL`, `RT_URL`)، `api()` با base URL، CORS با allowlist در backend، origins اپ‌ها در `ALLOWED_ORIGINS`.
۴. **Bundle**: Vite، فونت و Three.js محلی، حذف CDN.
۵. **منو سینمایی جدید** روی همان auth/profile (بدون حذف داشبورد؛ بخش‌هایش به Profile/Statistics/Settings می‌روند).
۶. **پوسته‌ها**: Capacitor Android → Electron → Capacitor iOS.

## E. شکست کار Phase 4 / 5 / 6

**Phase 4 — گیم‌پلی**
- 4.1 تثبیت state machine فعلی + تست واحد PHP برای هر گذار (هدف: همان رفتار فعلی)
- 4.2 تایمر سمت سرور واقعی (Node یا cron) به‌جای lazy advance
- 4.3 تاریخچهٔ بازی (جدول جدید `games`، فقط `CREATE TABLE IF NOT EXISTS`)
- 4.4 حالت تماشاچی و کانال چت مافیا/مردگان
- 4.5 اتصال مجدد با بازیابی کامل وضعیت؛ پیشگیری از اکشن تکراری با شناسهٔ اکشن
- 4.6 ظرفیت اتاق >۱۲ (نیاز به تصمیم شما، پایین ببینید)

**Phase 5 — چندنفره و ویس**
- 5.1 ارتقای توکن: انقضا، rate-limit ورود
- 5.2 انتقال وضعیت بازی از polling به push (WebSocket)
- 5.3 ارزیابی SFU (LiveKit یا mediasoup) در برابر mesh؛ **ظرفیت ۲۰–۳۰ نفر فقط هدف اولیه است و بعد از تست بار اعلام می‌شود**
- 5.4 مدیریت اتاق و بازیابی شبکه

**Phase 6 — پرداخت و انتشار**
- 6.1 بهینه‌سازی Three.js/بافت‌ها، 6.2 تست موبایل/ویندوز/iOS روی دستگاه، 6.3 تست بار، 6.4 مرور امنیتی، 6.5 crash handling و استراتژی آپدیت، 6.6 ساخت APK/AAB/EXE/Xcode

**سینمایی/دارایی‌ها (موازی)**: intro، لوگو، دوربین، نور؛ مدل‌های GLB، صداپیشگی و صدای محیطی **موجود نیستند**. تا فراهم نشوند فقط نقاط اتصال و پیش‌نمایش‌های موقتِ مشخصاً برچسب‌خورده می‌سازم، نه دارایی نهایی.

## F. ریسک‌ها و ابزار لازم

| ریسک | توضیح |
|---|---|
| iOS | بدون Mac/Xcode/Apple Developer نمی‌توان build، تست یا ارسال کرد |
| Android | به Android SDK، JDK و keystore نیاز دارد؛ این sandbox شبکه ندارد و SDK نصب نیست |
| Windows EXE | ساخت قابل‌اعتماد روی Windows؛ بدون code-signing SmartScreen هشدار می‌دهد |
| دارایی‌ها | مدل 3D، انیمیشن، صدا: باید خریداری/ساخته/مجوزدار شوند |
| مقیاس ویس | mesh برای ۲۰–۳۰ نفر مناسب نیست؛ SFU هزینه و سرور اضافه دارد |
| تست | PHP در محیط فعلی نیست؛ تست‌های موجود skip می‌شوند |
| هاست | PHP+MySQL مشترک و Node realtime روی HTTPS/WSS و TURN لازم است |

ابزار لازم: Node 18+، PHP 8+، MySQL، Android Studio، Mac + Xcode (iOS)، Windows (EXE)، coturn، (اختیاری) LiveKit.
