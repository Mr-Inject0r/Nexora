<div dir="rtl">

# راه‌اندازی سرور شخصی ماتریکس با سیناپس

[English](SELF-HOST.md) · [نکسورا](../README.fa.md)

این راهنما برای **سرور آزمایشی کوچک با امکان ارتباط با سرورهای دیگر** است. سیناپس حساب‌ها و پیام‌ها را مدیریت می‌کند. کَدی (Caddy) اتصال HTTPS را برقرار می‌کند و نشانی سرورتان را به سرورهای دیگر اعلام می‌کند. نکسورا برنامه‌ای است که با آن وارد حساب می‌شوید. انتشار فایل وب نکسورا به‌تنهایی امکان ساخت حساب را فراهم نمی‌کند.

ثبت‌نام عمومی بسته است، اما ارتباط با سرورهای دیگر باز است. سرورهای حاضر در یک گفتگو ممکن است نسخه‌ای از رویدادها، از جمله عضویت افراد و پیام‌های رمز‌شده، را نگه دارند. برای آزمایش از اطلاعات غیرحساس استفاده کنید. این نمونه از SQLite استفاده می‌کند، سرور TURN برای تماس ندارد و برای بهره‌برداری عملیاتی آماده نیست.

## ۱. نشانی ثابت انتخاب کنید

روی یک سرور لینوکسی به Git، curl، Docker Engine و افزونهٔ Compose نسخهٔ ۲ نیاز دارید. در DNS رکورد A برای `matrix.example.org` را به IPv4 عمومی سرور وصل کنید. فقط اگر IPv6 کار می‌کند رکورد AAAA اضافه کنید. پورت‌های ورودی TCP شمارهٔ ۸۰ و ۴۴۳ باید آزاد و قابل‌دسترسی باشند. پورت ۸۰۰۸ را عمومی نکنید. برای نسخهٔ وب برنامه نام دامنهٔ جداگانه بگذارید.

در دستور زیر به‌جای `matrix.example.org` نام دامنهٔ خودتان را بدون `https://` یا مسیر وارد کنید. این نام بخشی از شناسه‌ای مثل `@sara:matrix.example.org` است و پس از راه‌اندازی نمی‌توانید آن را روی همان سرور تغییر دهید. حساب و سابقهٔ گفتگوی قبلی به سرور جدید منتقل نمی‌شود.

```sh
git clone https://github.com/Mr-Inject0r/Nexora.git
cd Nexora/self-host
printf 'MATRIX_DOMAIN=matrix.example.org\n' > .env
docker compose config --quiet
docker compose pull
docker compose run --rm --no-deps synapse generate
```

## ۲. تنظیمات ایجادشده را بررسی کنید

دستورهای بعدی را در `Nexora/self-host` اجرا کنید. فایل تنظیمات را با `sudoedit data/homeserver.yaml` باز کنید. کلید امضا و مقادیر محرمانهٔ تولیدشده را خصوصی نگه دارید. گزینه‌های زیر را با دامنهٔ خودتان در **سطح اصلی فایل** تنظیم کنید. اگر کلیدی وجود دارد همان را ویرایش کنید تا تکراری نشود.

```yaml
public_baseurl: "https://matrix.example.org/"
enable_registration: false
```

در قسمت `listeners` برای ورودی HTTP روی پورت `8008` بررسی کنید که `x_forwarded: true` و `tls: false` تنظیم شده باشند و `client` و `federation` در فهرست منابع باشند. کَدی از شبکهٔ داخلی داکر وصل می‌شود، پس این ورودی را داخل کانتینر فقط به localhost محدود نکنید. فایل را ذخیره کنید.

```sh
docker compose up -d
docker compose ps
docker compose logs --tail=30 synapse caddy
```

## ۳. اتصال HTTPS را بررسی و حساب بسازید

پس از صدور گواهی توسط کَدی، دستورهای زیر را اجرا کنید. باید فهرست نسخه‌ها، نشانی اتصال برنامه و نشانی ارتباط سرورها با پسوند `:443` را ببینید. در صورت خطای HTTPS ابتدا DNS، پورت‌ها و گزارش‌ها را بررسی کنید. این بررسی به‌تنهایی ارتباط با سرور دیگری را ثابت نمی‌کند.

```sh
domain=$(sed -n 's/^MATRIX_DOMAIN=//p' .env)
curl -fsS "https://$domain/_matrix/client/versions"
curl -fsS "https://$domain/.well-known/matrix/client"
curl -fsS "https://$domain/.well-known/matrix/server"
```

دستور تعاملی ساخت حساب را اجرا کنید. یک نام کوتاه مثل `sara` و گذرواژهٔ منحصربه‌فرد انتخاب کنید. برای حساب روزمره درخواست دسترسی مدیر را با **no** رد کنید. برای ساخت حساب بعدی همین دستور را تکرار کنید.

```sh
docker compose exec synapse register_new_matrix_user -c /data/homeserver.yaml http://localhost:8008
```

## ۴. اتصال نکسورا

برای آزمایش، [نکسورا وب](https://mr-inject0r.github.io/Nexora/) را باز کنید. «ورود»، سپس «ویرایش» و «ارائه‌دهندهٔ دیگر» را انتخاب کنید. به‌جای `https://matrix.example.org` نشانی HTTPS خودتان را بنویسید. پیش از وارد کردن نام کاربری و گذرواژه، دامنهٔ نمایش‌داده‌شده را بررسی کنید. برای بررسی ارتباط بین سرورها، با هماهنگی یک کاربر آزمایشی از سرور دیگری او را به گفتگویی جدید دعوت کنید و هر دو برای هم پیام بفرستید.

برای گفتگوی خصوصی، فعال بودن رمزنگاری سرتاسری را بررسی و دستگاه‌ها را تأیید کنید. کلید بازیابی را جداگانه در جای امن نگه دارید. پشتیبان سرور به‌تنهایی کلیدهای گم‌شدهٔ رمزگشایی را برنمی‌گرداند.

## پیش از استفاده از اطلاعات واقعی

- برای PostgreSQL، پشتیبان‌گیری از پایگاه داده، رسانه‌ها، تنظیمات و کلید امضا، به‌روزرسانی امنیتی و کنترل سوءاستفاده برنامه‌ریزی کنید. بازیابی نسخهٔ پشتیبان را آزمایش کنید. پیش از استقرار نسخه‌های فعلی را بررسی کنید. نمونه نسخه‌های ثابت دارد و خودکار به‌روز نمی‌شود.
- پوشهٔ `data/` و فایل `.env` را خصوصی نگه دارید. پوشهٔ سرور را به‌عنوان وب‌سایت منتشر نکنید. وب‌اپ را روی دامنهٔ HTTPS اختصاصی اجرا و سرویس‌های جانبی را در [تنظیمات](../clients/config.json) بررسی کنید.
- فایل‌های [Compose](../self-host/compose.yaml) و [Caddyfile](../self-host/Caddyfile) در مخزن قرار دارند.

[Synapse Docker](https://github.com/element-hq/synapse/blob/develop/docker/README.md) · [Accounts](https://element-hq.github.io/synapse/latest/setup/installation.html) · [Reverse proxy](https://element-hq.github.io/synapse/latest/reverse_proxy.html) · [Federation](https://element-hq.github.io/synapse/latest/delegate.html) · [Matrix encryption](https://matrix.org/docs/matrix-concepts/end-to-end-encryption/)

</div>
