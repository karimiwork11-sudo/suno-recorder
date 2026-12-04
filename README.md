# Suno Recorder

افزونه Chrome با بک‌اند محلی Python / FastAPI برای ضبط صدای تب و تبدیل آن به MP3.

## اجرای بک‌اند (PowerShell، از پوشه پروژه)

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8765
```

FFmpeg را جداگانه نصب و به PATH اضافه کنید. نبود FFmpeg باعث می‌شود تبدیل MP3 در دسترس نباشد؛ ذخیره WebM همچنان کار می‌کند.
مستندات تعاملی: http://127.0.0.1:8765/docs
وضعیت سرویس: http://127.0.0.1:8765/health

## افزونه

در chrome://extensions حالت Developer mode را فعال و پوشه extension را با Load unpacked انتخاب کنید. اگر قبلاً نصب شده، Reload را بزنید.
روی تب Suno ضبط را شروع کنید، آهنگ را پخش و در پایان ضبط را متوقف کنید. «ذخیره MP3 با پایتون» فایل را برای تبدیل به سرویس محلی می‌فرستد؛ دکمه WebM به سرویس نیاز ندارد.

## معماری

- extension/popup.*: پنل فارسی و وضعیت ضبط
- extension/background.js: هماهنگی فرمان‌ها و دانلود
- extension/offscreen.js: ضبط MediaRecorder و ارسال فایل به سرویس محلی
- backend/app/main.py: REST API، اعتبارسنجی حجم، اجرای FFmpeg و پاک‌سازی فایل موقت
- backend/tests: آزمون endpointها و پاسخ خطا

صدا به سرویس اینترنتی ارسال نمی‌شود. سرویس را تنها روی 127.0.0.1 اجرا کنید؛ این نسخه احراز هویت برای انتشار عمومی ندارد. تبدیل MP3 کیفیت صوت را بالاتر از ضبط اولیه نمی‌برد. این پروژه فایل اصلی Suno را دانلود نمی‌کند، صدای پخش‌شده را ضبط می‌کند.

## آزمون‌ها

```powershell
.\.venv\Scripts\python -m pip install -r backend/requirements-dev.txt
.\.venv\Scripts\python -m pytest backend/tests
```
