# MAFIA ACADEMY — Room UI and Voice Integration Update

این بسته از سورس `mafia-academy.zip` که کاربر ارسال کرده ساخته شده است.

## تغییرات
- بازطراحی responsive صفحه `legacy-web/game.html` برای دسکتاپ و موبایل: هدر، فهرست بازیکنان، چت، نوار اکشن و پنل صوتی.
- افزودن جایگاه مشخص برای پنل ویس‌چت در صفحه اتاق.
- اتصال کلاینت `legacy-web/voice.js` به WebSocket موجود از طریق `window.academyNet`.
- انتشار رویدادهای signaling/presence به Voice client با `mn-rt` و تغییر اتاق با `mn-room`.
- حفظ PHP API، schema، منطق بازی، تنظیمات و فایل‌های دیگر بدون تغییر.

## فایل‌های تغییرکرده
- `legacy-web/game.html`
- `legacy-web/voice.js`

## بررسی‌ها
- `node --check` برای اسکریپت ماژول inline صفحه بازی: موفق.
- `node --check` برای `legacy-web/voice.js`: موفق.
- تست‌های realtime اجرا نشدند چون وابستگی `ws` در این محیط نصب نیست.
- تست مرورگر واقعی، دسترسی میکروفون و تماس دو دستگاه انجام نشده است.

## نصب
از ریشه مخزن، فقط همین دو فایل را جایگزین کنید و Commit کنید. نیازی به حذف repository یا دیتابیس نیست. پس از Deploy، صفحه بازی را با Hard Refresh باز کنید.

## محدودیت صادقانه
این نسخه از معماری Mesh و signaling فعلی سرور استفاده می‌کند. SFU اضافه نشده و ظرفیت گروهی/تأخیر واقعی باید روی چند دستگاه و شبکه آزمایش شود.
