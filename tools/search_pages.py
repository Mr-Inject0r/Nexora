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
        "Open Nexora Web, a Matrix messenger with Persian RTL and English. Sign in with your homeserver or install the web app on your phone or desktop."))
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
    desc = t("Try Nexora Matrix Messenger on the web or download it for Android and Windows. Chat in Persian and English, swipe to reply and choose your own Matrix homeserver.",
             "نکسورا (Nexora) پیام‌رسان متن‌باز مبتنی بر Matrix با رابط فارسی و فونت وزیر است. نسخهٔ وب را باز کنید یا برنامهٔ اندروید و ویندوز را دانلود کنید.")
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
<p>{t('Bring your Matrix rooms to the web, Android and Windows. Swipe to reply, hold a message to react and switch between English and Persian.', 'با حساب ماتریکس خود در وب، اندروید و ویندوز گفتگو کنید. در نکسورا (Nexora) برای پاسخ، پیام را بکشید و برای واکنش، انگشتتان را روی آن نگه دارید.')}</p>
<div class="actions"><a class="primary" href="../">{t('Open Nexora Web','ورود به نکسورا وب')}</a><a href="#download">{t('Downloads','دانلود برنامه')} ↓</a></div>
</div><div class="screens"><img src="../chat.png" alt="{t('Persian conversation in Nexora','گفتگوی فارسی در نکسورا')}"><img src="../menu.png" alt="{t('Message reactions in dark mode','واکنش به پیام در حالت تاریک')}"></div></section>
<section id="download"><h2>{t('Download Nexora','دانلود نکسورا')}</h2>
<p>{t('This independent, open-source Matrix client is based on Element Web. Use a test account for the beta. The APK is debug-signed and the Windows binaries are unsigned.', 'نکسورا یک برنامهٔ مستقل و متن‌باز مبتنی بر Element Web برای شبکهٔ Matrix است. در این نسخهٔ آزمایشی از حساب تست استفاده کنید. بستهٔ اندروید امضای آزمایشی دارد و فایل‌های ویندوز بدون امضای ناشر هستند.')}</p>
<div class="links"><a href="{DOWNLOAD}android-universal.apk">{t('Android 8+ · APK','اندروید ۸ به بالا · APK')}</a><a href="{DOWNLOAD}Setup.exe">{t('Windows · Setup','ویندوز · نصب‌کننده')}</a><a href="{REPO}/releases">{t('Portable builds and checksums','نسخه‌های پرتابل و هش فایل‌ها')} ↗</a></div>
<p>{t('Windows Setup selects x64, ARM64 or x86 automatically. Install WebView2 and .NET Framework 4.8.1 before launching.', 'نصب‌کنندهٔ ویندوز به‌طور خودکار بین x64، ARM64 و x86 انتخاب می‌کند. برای اجرا به WebView2 و ‎.NET Framework 4.8.1 نیاز دارید.')}</p></section>
<section><h2>{t('How do I install the web app?', 'چطور وب‌اپ نکسورا را نصب کنم؟')}</h2>
<p>{t('Open Nexora Web in a regular browser window and select Install app. On iPhone, open Safari, tap Share and choose Add to Home Screen.', 'نکسورا وب را در پنجرهٔ عادی مرورگر باز کنید و «نصب برنامه» را بزنید. در آیفون از منوی اشتراک‌گذاری سافاری گزینهٔ Add to Home Screen را انتخاب کنید.')}</p>
<h2>{t('Can I use my own Matrix server?', 'آیا می‌توانم سرور ماتریکس خودم را انتخاب کنم؟')}</h2>
<p>{t('Yes. Choose Sign in, then Edit next to matrix.org. Enter your homeserver and follow its sign-in steps. Registration depends on your server. Choose فارسی in the language menu for a right-to-left layout with Vazir.', 'بله. در صفحهٔ ورود کنار matrix.org روی «ویرایش» بزنید، آدرس سرور خودتان را وارد کنید و مراحل ورود را دنبال کنید. امکان ثبت‌نام به سرور بستگی دارد. با انتخاب فارسی از منوی زبان، رابط راست‌چین و فونت وزیر فعال می‌شود.')}</p></section>
</main><footer><a href="../">{t('Open Nexora Web','باز کردن نکسورا وب')}</a><a href="{REPO}/issues">{t('Report an issue','گزارش مشکل')}</a></footer>
</body></html>"""
