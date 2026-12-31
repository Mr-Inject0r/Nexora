"""Public product pages for the GitHub Pages distribution only."""
import json
import shutil
from pathlib import Path

BASE = "https://mr-inject0r.github.io/Nexora/"
REPO = "https://github.com/Mr-Inject0r/Nexora"
DOWNLOAD = REPO + "/releases/download/v0.1.0-beta.1/Nexora-"
ASSETS = Path(__file__).resolve().parents[1] / "assets"

def metadata(route, title, description):
    url = BASE + route
    return f"""<title>{title}</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{description}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}preview.png">
<meta name="twitter:card" content="summary_large_image">"""


def publish(site):
    shutil.copyfile(ASSETS / "branding/social.png", site / "preview.png")
    for name in ("chat.png", "menu.png"):
        shutil.copyfile(ASSETS / "screens" / name, site / name)
    font = next((site / "fonts/Vazir").glob("*.woff2")).relative_to(site).as_posix()
    css = Path(__file__).with_name("product.css").read_text(encoding="utf-8-sig")
    (site / "product.css").write_text(css.replace("VAZIR_FILE", font), encoding="utf8", newline="\n")
    app = site / "index.html"
    html = app.read_text(encoding="utf8")
    assert html.count("<title>Nexora</title>") == 1
    html = html.replace('    <meta property="og:image" content="themes/element/img/logos/opengraph.png" />', "")
    html = html.replace("<title>Nexora</title>", metadata("", "Nexora Web | Matrix Messenger – پیام‌رسان نکسورا",
        "Use Nexora Web to chat in Persian or English with people on Matrix. Keep your existing Matrix account and groups, even if your friends use a different Matrix app."))
    html = html.replace("Sorry, Nexora requires JavaScript to be enabled.",
        f'Enable JavaScript to chat. <a href="{BASE}en/">About Nexora Matrix Messenger</a> · <a lang="fa" href="{BASE}fa/">معرفی و دانلود پیام‌رسان نکسورا</a>')
    app.write_text(html, encoding="utf8", newline="\n")
    config = json.loads((site / "config.json").read_bytes())
    config["branding"]["auth_footer_links"] = [
        {"text": "Nexora Matrix Messenger", "url": BASE+"en/"},
        {"text": "دربارهٔ نکسورا", "url": BASE+"fa/"},
        {"text": "Downloads", "url": REPO+"/releases"},
        {"text": "GitHub", "url": REPO},
    ]
    for path in ["config.json", "config.mr-inject0r.github.io.json"]:
        (site / path).write_text(json.dumps(config, indent=4)+"\n", encoding="utf8", newline="\n")
    for lang in ("en", "fa"):
        folder = site / lang
        folder.mkdir()
        (folder / "index.html").write_text(product(lang), encoding="utf8", newline="\n")
    urls = "".join(f"<url><loc>{BASE}{suffix}</loc></url>\n" for suffix in ("", "fa/", "en/"))
    (site / "sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'</urlset>\n', newline="\n")


def product(lang):
    fa = lang == "fa"
    def t(en, persian):
        return persian if fa else en
    title = t("Nexora Matrix Messenger | Web, Android and Windows",
              "پیام‌رسان نکسورا | دانلود Nexora برای اندروید، ویندوز و وب")
    desc = t("Use Nexora on the web, Android or Windows to chat in Persian and English. Keep your Matrix groups even if your friends use Element or another Matrix app.",
             "با پیام‌رسان نکسورا (Nexora) در وب، اندروید و ویندوز فارسی گفتگو کنید. دوستانتان می‌توانند با المنت یا هر برنامهٔ سازگار با ماتریکس (Matrix) در همان گروه بمانند.")
    schema = {"@context":"https://schema.org", "@type":"SoftwareApplication",
              "name":"Nexora Matrix Messenger", "alternateName":"پیام‌رسان نکسورا",
              "applicationCategory":"CommunicationApplication", "operatingSystem":"Web, Android, Windows",
              "url":BASE+lang+"/", "inLanguage":lang, "description":desc, "image":BASE+"preview.png",
              "sameAs":REPO, "screenshot":BASE+"chat.png", "softwareVersion":"0.1.0 Beta 1"}
    return f"""<!doctype html>
<html lang="{lang}" dir="{t('ltr','rtl')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{metadata(lang+'/',title,desc)}
<link rel="alternate" hreflang="fa" href="{BASE}fa/">
<link rel="alternate" hreflang="en" href="{BASE}en/">
<link rel="alternate" hreflang="x-default" href="{BASE}en/">
<link rel="icon" href="../vector-icons/192.png">
<link rel="stylesheet" href="../product.css">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
</head>
<body>
<header><a class="brand" href="../"><img src="../vector-icons/192.png" width="40" height="40" alt="">Nexora</a>
<nav><a href="../{t('fa','en')}/" lang="{t('fa','en')}">{t('فارسی','English')}</a><a href="{REPO}">GitHub ↗</a></nav></header>
<main>
<section class="hero"><div>
<small dir="ltr">NEXORA &nbsp; / &nbsp; BETA 01</small>
<h1>{t('Nexora <span>Matrix Messenger</span>', 'پیام‌رسان <span>نکسورا</span>')}</h1>
<p>{t('Chat in Persian or English on the web, Android and Windows. Sign in with your Matrix account and keep your groups, even if your friends prefer a different Matrix app.', 'نکسورا پیام‌رسانی با محیط فارسی و راست‌چین است. اگر گروهتان در شبکهٔ ماتریکس است، با همان حساب وارد شوید. دوستانتان هم می‌توانند از هر برنامهٔ سازگار با ماتریکس در همان گفتگو شرکت کنند.')}</p>
<div class="actions"><a class="primary" href="../">{t('Open Nexora Web','ورود به نکسورا وب')}</a><a href="#download">{t('Downloads','دانلود برنامه')} ↓</a></div>
</div><div class="screens"><img src="../chat.png" alt="{t('Persian conversation in Nexora','گفتگوی فارسی در نکسورا')}"><img src="../menu.png" alt="{t('Message reactions in dark mode','واکنش به پیام در حالت تاریک')}"></div></section>
<section>
<h2>{t('How can two apps share a group?', 'چطور با دو برنامه در یک گروه گفتگو می‌کنیم؟')}</h2>
<p>{t('Think of email. You can send a message from Gmail to someone who uses Outlook. Matrix works in a similar way for chat. It connects people across compatible apps and servers.', 'وقتی از جیمیل ایمیلی می‌فرستید، گیرنده می‌تواند آن را در اوت‌لوک بخواند. ماتریکس (Matrix) هم شبکه‌ای برای گفتگوست که برنامه‌ها و سرورهای سازگار را به هم وصل می‌کند.')}</p>
<p>{t('Say your study group uses Element, a messaging app for Matrix. You can open the same group in Nexora and send a message. Your classmates can reply in Element. Nobody has to recreate the group or send out new invitations.', 'فرض کنید هم‌کلاسی‌هایتان در المنت (Element)، یکی از پیام‌رسان‌های ماتریکس، گروه درسی دارند. شما همان گروه را در نکسورا باز می‌کنید، جزوه را می‌فرستید و آن‌ها در المنت جواب می‌دهند. نیازی به ساخت گروه جدید یا دعوت دوبارهٔ اعضا نیست.')}</p>
<h2>{t('Why choose Nexora?', 'چرا نکسورا را انتخاب کنم؟')}</h2>
<p>{t('Nexora builds on the open-source web version of Element. Its chat layout takes inspiration from Telegram Web. Choose Persian for right-to-left menus, a mirrored chat list and the built-in Vazir font. Open the web app in your browser without installing anything or use the same account on Android and Windows.', 'نکسورا را با استفاده از کد متن‌باز نسخهٔ وب المنت ساخته‌ایم. اگر با تلگرام کار کرده باشید، چیدمان گفتگوها برایتان آشناست. با انتخاب فارسی، فهرست گفتگوها و منوها راست‌چین می‌شوند و متن‌ها را با فونت وزیر می‌خوانید. روی رایانه هم می‌توانید بدون نصب برنامه، از مرورگر وارد شوید.')}</p>
<h2>{t('Which account do I need?', 'برای شروع چه حسابی لازم دارم؟')}</h2>
<p>{t('If you already use Element, sign in with the same Matrix account and server. New to Matrix? Ask your group which server to use, or choose one that accepts new accounts. Telegram accounts and chats do not transfer to Nexora.', 'اگر از المنت استفاده می‌کنید، با همان حساب ماتریکس و همان سرور وارد شوید. اگر تازه با ماتریکس آشنا شده‌اید، از مدیر گروهتان بپرسید کجا حساب بسازید یا سروری را انتخاب کنید که ثبت‌نامش باز است. حساب و گفتگوهای تلگرام به نکسورا منتقل نمی‌شوند.')}</p>
</section>
<section id="download"><h2>{t('Download Nexora','دانلود نکسورا')}</h2>
<p>{t('Use a test account for this beta. The Android app is debug-signed and the Windows files are unsigned.', 'این نسخه هنوز در مرحلهٔ آزمایش است. پیشنهاد می‌کنیم از یک حساب آزمایشی استفاده کنید. بستهٔ اندروید امضای آزمایشی دارد و فایل‌های ویندوز بدون امضای ناشر هستند.')}</p>
<div class="links"><a href="{DOWNLOAD}android-universal.apk">{t('Android 8+ · APK','اندروید ۸ به بالا · APK')}</a><a href="{DOWNLOAD}Setup.exe">{t('Windows · Setup','ویندوز · نصب‌کننده')}</a><a href="{REPO}/releases">{t('Portable builds and checksums','نسخه‌های پرتابل و هش فایل‌ها')} ↗</a></div>
<p>{t('Windows Setup selects x64, ARM64 or x86 automatically. Install WebView2 and .NET Framework 4.8.1 before launching.', 'نصب‌کنندهٔ ویندوز به‌طور خودکار بین x64، ARM64 و x86 انتخاب می‌کند. برای اجرا به WebView2 و ‎.NET Framework 4.8.1 نیاز دارید.')}</p></section>
<section><h2>{t('How do I install the web app?', 'چطور وب‌اپ نکسورا را نصب کنم؟')}</h2>
<p>{t('Open Nexora Web in a regular browser window and select Install app. On iPhone, open Safari, tap Share and choose Add to Home Screen.', 'نکسورا وب را در پنجرهٔ عادی مرورگر باز کنید و «نصب برنامه» را بزنید. در آیفون از منوی اشتراک‌گذاری سافاری گزینهٔ Add to Home Screen را انتخاب کنید.')}</p>
<h2>{t('Where do I enter my server address?', 'آدرس سرور را کجا وارد کنم؟')}</h2>
<p>{t('Choose Sign in. If your account is with a provider other than matrix.org, select Edit next to matrix.org and enter the address your provider gave you.', '«ورود» را انتخاب کنید. اگر حسابتان روی سروری غیر از matrix.org است، کنار نام سرور روی «ویرایش» بزنید و آدرسی را که از ارائه‌دهندهٔ حساب گرفته‌اید وارد کنید.')}</p></section>
</main><footer><a href="../">{t('Open Nexora Web','باز کردن نکسورا وب')}</a><a href="{REPO}/issues">{t('Report an issue','گزارش مشکل')}</a></footer>
</body></html>"""
