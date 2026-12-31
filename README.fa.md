<p align="center"><img src="assets/branding/mark.png" alt="" width="108"></p>
<h1 align="center">پیام‌رسان نکسورا | Nexora Matrix Messenger</h1>
<p align="center" dir="rtl">پیام‌رسان ماتریکس با رابط راست‌چین، فونت وزیر و پشتیبانی از فارسی و انگلیسی</p>
<p align="center"><strong><a href="https://mr-inject0r.github.io/Nexora/">اجرای نکسورا در مرورگر</a> · <a href="https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe">نصب ویندوز</a></strong> · <a href="https://mr-inject0r.github.io/Nexora/fa/">معرفی و دانلود نکسورا</a> · <a href="README.md">English</a> · <a href="https://github.com/Mr-Inject0r/Nexora/releases/tag/v0.1.0-beta.1">دانلود نسخهٔ آزمایشی</a> · <a href="https://github.com/Mr-Inject0r/Nexora/issues">گزارش مشکل</a></p>

<p align="center">
  <img src="assets/screens/android.png" width="27%" alt="Android login">
  <img src="assets/screens/chat.png" width="28%" alt="Persian chat">
  <img src="assets/screens/menu.png" width="30%" alt="Reactions">
</p>

<div dir="rtl">

نکسورا بر پایهٔ Element Web ساخته شده و طراحی آن از تلگرام وب Z الهام گرفته است. با همان حساب ماتریکس به اتاق‌ها و فضاهای خود دسترسی دارید. برای پاسخ دادن، پیام را بکشید. برای واکنش و دیدن گزینه‌های بیشتر، انگشتتان را روی پیام نگه دارید. گفتگوهای تصویرها نمونه‌اند.

## دانلود و نصب

نسخهٔ آزمایشی ۰٫۱٫۰ برای تست است. بستهٔ اندروید با کلید آزمایشی امضا شده و فایل‌های ویندوز امضای ناشر ندارند. برای آزمایش از حساب تست استفاده کنید.

- **اندروید** [بستهٔ مشترک ARM و x86](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-android-universal.apk) را روی اندروید ۸ یا بالاتر با WebView به‌روز نصب کنید.
- **نصب ویندوز** [Setup نکسورا](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe) را اجرا کنید. زبان فارسی یا انگلیسی را انتخاب کنید. برنامه نسخهٔ مناسب رایانه را خودکار نصب می‌کند. [هش نصب‌کننده](Nexora-Setup.exe.sha256) جداگانه در دسترس است.
- **ویندوز پرتابل** بستهٔ [x64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x64.zip)، [ARM64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-arm64.zip) یا [x86](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x86.zip) را کامل از حالت فشرده خارج کنید و `Nexora.exe` را اجرا کنید. به WebView2 و ‎.NET Framework 4.8.1 نیاز دارید.
- **نسخهٔ وب** [نکسورا را باز کنید](https://mr-inject0r.github.io/Nexora/) و گزینهٔ «نصب برنامه» را بزنید. در آیفون از منوی اشتراک‌گذاری Safari گزینهٔ Add to Home Screen را انتخاب کنید. نسخهٔ نمایشی روی دامنهٔ مشترک پروژه‌های این حساب گیت‌هاب است. برای حساب‌های حساس از دامنهٔ اختصاصی استفاده کنید.
- **میزبانی شخصی** محتوای [بستهٔ وب](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-web.zip) را روی دامنهٔ اختصاصی با HTTPS قرار دهید. در مرورگر سازگار، گزینهٔ نصب برنامه یا افزودن به صفحهٔ اصلی را انتخاب کنید.

برای بررسی صحت دانلود سایر بسته‌ها، هش فایل را با [فهرست SHA-256](SHA256SUMS.txt) مقایسه کنید.

## ورود و حریم خصوصی

۱. از منوی زبان، فارسی را انتخاب کنید. فونت وزیر همراه برنامه است.

۲. سرور پیش‌فرض `matrix.org` است. برای انتخاب سرور دیگر، «ویرایش» را بزنید. ورود و امکان ساخت حساب به تنظیمات همان سرور بستگی دارد.

۳. برنامهٔ اندروید و ویندوز رابط وب را درون خود اجرا می‌کنند. اعلان‌های پس‌زمینه و بازگشت از ورود مرورگری ممکن است متفاوت عمل کنند. برای استفاده از برنامه حساب تلگرام لازم نیست.

برای گزارش مشکل، نسخهٔ برنامه، سیستم‌عامل و مراحل بازتولید را بنویسید. کلید بازیابی، توکن دسترسی و محتوای خصوصی چت را در گزارش نگذارید.

## کد و مجوزها

نکسورا پروژه‌ای مستقل بر پایهٔ [Element Web](https://github.com/element-hq/element-web) است. [راهنمای ساخت](docs/BUILD.md)، [منابع رابط تلگرام](docs/WEB-Z.md)، [مجوز وزیر](docs/Vazir-OFL.txt) و مجوزهای [AGPL](LICENSE-AGPL-3.0) و [GPL](LICENSE-GPL-3.0) در مخزن قرار دارند.

</div>
