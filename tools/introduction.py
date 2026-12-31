"""Paired public copy shared by Pages and both README files."""
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = "https://github.com/Mr-Inject0r/Nexora"
START = "<!-- nexora-intro -->"
END = "<!-- /nexora-intro -->"


def introduction(lang, web=False):
    def t(en, fa):
        assert en.strip() and fa.strip()
        return fa if lang == "fa" else en

    guide = "docs/SELF-HOST" + (".fa" if lang == "fa" else "") + ".md"
    if web:
        guide = REPO + "/blob/main/" + guide
    parts = []

    def block(tag, text):
        if web:
            parts.append(f"<{tag}>{escape(text)}</{tag}>")
        else:
            parts.append(("## " if tag == "h2" else "") + text)

    block("h2", t("Why use Nexora?", "چرا نکسورا؟"))
    block("p", t(
        "You can choose a chat app that feels natural in Persian without asking everyone else to switch. Nexora brings right-to-left menus, the Vazir font and a familiar Telegram-style layout to the web, Android and Windows. It builds on Element Web, an open-source app for the Matrix network.",
        "اگر فارسی می‌نویسید، با نکسورا می‌توانید در محیطی راست‌چین، با فونت وزیر و چیدمانی آشنا شبیه تلگرام گفتگو کنید، حتی اگر دیگران برنامهٔ دیگری را ترجیح بدهند. نکسورا برای وب، اندروید و ویندوز عرضه شده و بر پایهٔ نسخهٔ وب المنت (Element)، یک پیام‌رسان متن‌باز برای شبکهٔ ماتریکس، ساخته شده است."))
    block("h2", t("Who runs the network?", "چه کسی شبکه را اداره می‌کند؟"))
    block("p", t(
        "Matrix is decentralized. Like email, it lets independent providers exchange messages. You choose who hosts your account. For example, your team can issue accounts on its own domain while a contractor joins the same conversation from another server using Element. Both servers must allow this connection, called federation.",
        "ماتریکس (Matrix) شبکه‌ای غیرمتمرکز است. مثل ایمیل، چندین سرویس مستقل می‌توانند با هم پیام ردوبدل کنند. انتخاب میزبان حساب با شماست. مثلاً تیم شما می‌تواند روی دامنهٔ خودش حساب بسازد و یک همکار بیرونی با حساب سرور دیگری از طریق المنت به همان گفتگو بپیوندد. به این ارتباط «فدراسیون» می‌گویند و هر دو سرور باید آن را مجاز بدانند."))
    block("h2", t("Who can read my messages?", "چه کسی می‌تواند پیام‌هایم را بخواند؟"))
    block("p", t(
        "In rooms with end-to-end encryption enabled, messages are encrypted on the sending device and decrypted on participating devices. The servers cannot read the encrypted text. Check encryption before sharing sensitive information, verify the other person’s device and store your recovery key somewhere private.",
        "در گفتگوهایی که رمزنگاری سرتاسری فعال است، متن پیام روی دستگاه فرستنده رمز می‌شود و روی دستگاه‌های اعضای گفتگو باز می‌شود. سرورها نمی‌توانند متن رمز‌شده را بخوانند. پیش از ارسال اطلاعات حساس، وضعیت رمزنگاری را بررسی کنید، دستگاه طرف مقابل را تأیید کنید و کلید بازیابی‌تان را در جای امنی نگه دارید."))
    block("p", t(
        "Servers can still see details such as room membership and message times. In a shared room, other participating servers may store copies of messages, encrypted if the room uses encryption. Anyone who can read a message can also share it.",
        "سرورها همچنان ممکن است بدانند چه کسانی عضو گفتگو هستند و چه زمانی پیام فرستاده‌اند. اگر اعضا از سرورهای مختلفی باشند، نسخه‌ای از پیام‌ها ممکن است روی آن سرورها هم ذخیره شود. در گفتگوی رمزنگاری‌شده این نسخه‌ها هم رمز شده‌اند. هر گیرنده همچنان می‌تواند محتوای پیام را با دیگران به اشتراک بگذارد."))
    block("h2", t("Use an existing account or host your own server", "با حساب فعلی وارد شوید یا سرور خودتان را بسازید"))
    block("p", t(
        "Already use Element? Sign in with the same Matrix account and server. New to Matrix? Pick a provider that accepts new accounts. You can use Nexora without running a server. Telegram accounts and chats do not transfer.",
        "اگر از المنت استفاده می‌کنید، با همان حساب ماتریکس و همان سرور وارد شوید. برای ساخت حساب تازه، میزبانی را انتخاب کنید که ثبت‌نامش باز باشد. برای استفاده از نکسورا نیازی به راه‌اندازی سرور ندارید. حساب و پیام‌های تلگرام به نکسورا منتقل نمی‌شوند."))
    block("p", t(
        "Nexora is the app you open. Synapse is the server software that manages Matrix accounts and delivers messages. Hosting it yourself lets you decide who gets an account and how you handle backups and updates. Our Docker Compose guide walks you through HTTPS, your first user and connecting Nexora.",
        "نکسورا برنامه‌ای است که برای گفتگو باز می‌کنید. سیناپس (Synapse) نرم‌افزاری است که روی سرور نصب می‌شود تا حساب‌های ماتریکس را مدیریت کند و پیام‌ها را برساند. با میزبانی روی سرور خودتان، شما تعیین می‌کنید چه کسی حساب بگیرد و مسئولیت به‌روزرسانی و پشتیبان‌گیری هم با شماست. راهنما از نصب با Docker Compose و فعال‌سازی HTTPS تا ساخت اولین حساب و اتصال نکسورا را پوشش می‌دهد."))
    label = t("Set up your own Matrix server", "راهنمای راه‌اندازی سرور شخصی ماتریکس")
    parts.append(f'<a class="guide" href="{guide}">{label}</a>' if web else f"**[{label}]({guide})**")
    return ("\n" if web else "\n\n").join(parts)


def sync(check=False):
    for lang, name in [("en", "README.md"), ("fa", "README.fa.md")]:
        path = ROOT / name
        current = path.read_text(encoding="utf8")
        before, section = current.split(START)
        _, after = section.split(END)
        updated = before + START + "\n\n" + introduction(lang) + "\n\n" + END + after
        if check and updated != current:
            raise ValueError(f"Run python tools/introduction.py to refresh {name}")
        if not check:
            path.write_text(updated, encoding="utf8", newline="\n")


if __name__ == "__main__":
    sync()
