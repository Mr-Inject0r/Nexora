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
        "You can switch to Nexora without asking your friends to switch with you. If you already use Element, sign in with the same Matrix account on the same server. Your groups are still there, and your friends can keep using Element.",
        "شما در نکسورا پیام می‌دهید و دوستتان در المنت جواب می‌دهد. برای عوض کردن پیام‌رسان لازم نیست گروه تازه‌ای بسازید یا از بقیه بخواهید برنامه‌شان را عوض کنند. اگر از المنت استفاده می‌کنید، با همان حساب ماتریکس به همان سرور وصل شوید."))
    block("p", t(
        "Element is an open-source messaging app for the Matrix network. We built Nexora on its web version and adapted the layout for Persian readers. Choose Persian for right-to-left menus and chats in the Vazir font. The layout takes inspiration from Telegram, but Telegram accounts and messages do not transfer.",
        "المنت یک پیام‌رسان متن‌باز برای شبکهٔ ماتریکس است. نکسورا را بر پایهٔ نسخهٔ وب المنت ساخته‌ایم و در طراحی‌اش از تلگرام الهام گرفته‌ایم. با انتخاب زبان فارسی، منوها و فهرست گفت‌وگوها راست‌چین می‌شوند و پیام‌ها را با قلم وزیر می‌خوانید. حساب و پیام‌های تلگرام به نکسورا منتقل نمی‌شوند."))
    block("h2", t("Do I need my own server?", "برای شروع باید سرور داشته باشم؟"))
    block("p", t(
        "No. Choose a public server. Check who runs it and whether you need an invitation to sign up. Matrix is decentralized, which means independent providers can connect to one another, much like email services do.",
        "نه، می‌توانید روی یکی از سرورهای عمومی ماتریکس حساب بسازید. موقع انتخاب سرور، ببینید چه کسی آن را اداره می‌کند و آیا ثبت‌نام برای همه باز است یا به دعوت‌نامه نیاز دارید."))
    block("p", t(
        "For example, your team can host accounts on its own domain. A contractor can join a project discussion with an account from another server if both servers allow this connection, called federation.",
        "ماتریکس مثل ایمیل غیرمتمرکز است. مثلاً اگر شرکتتان سرور خودش را داشته باشد، باز هم می‌توانید همکاری را که روی سرور دیگری حساب دارد به گروه پروژه دعوت کنید. به این ارتباط بین سرورها «فدراسیون» می‌گویند. هر دو سرور باید اجازهٔ این ارتباط را بدهند."))
    block("h2", t("Can the server read my messages?", "آیا مدیر سرور می‌تواند پیام‌هایم را بخواند؟"))
    block("p", t(
        "When end-to-end encryption is on, your device encrypts each message before sending it. The recipients’ devices decrypt it. Server administrators cannot read the encrypted text, but they may still see who belongs to the room and when people send messages.",
        "اگر رمزنگاری سرتاسری فعال باشد، پیام پیش از ارسال روی دستگاه شما رمزگذاری می‌شود. دستگاه گیرنده آن را رمزگشایی می‌کند. در این حالت مدیر سرور نمی‌تواند متن پیام را بخواند، اما ممکن است فهرست اعضای گروه و زمان ارسال پیام‌ها را ببیند."))
    block("p", t(
        "When a group spans several servers, each may keep a copy of the messages. Encrypted messages stay encrypted on those servers. A recipient can still share what they read.",
        "اگر اعضای گروه از چند سرور مختلف استفاده کنند، ممکن است هر سرور نسخه‌ای از پیام‌ها را نگه دارد. پیام‌های رمزگذاری‌شده روی همهٔ این سرورها به همان شکل ذخیره می‌شوند. البته گیرنده می‌تواند پیامی را که خوانده برای دیگران بفرستد."))
    block("p", t(
        "Before sharing anything sensitive, check that encryption is on and verify the other person’s device. Store your recovery key somewhere private.",
        "پیش از فرستادن اطلاعات حساس، مطمئن شوید رمزنگاری گفت‌وگو فعال است و دستگاه طرف مقابل را تأیید کنید. کلید بازیابی‌تان را هم جای امنی نگه دارید."))
    block("h2", t("What if I want to run my own server?", "چطور سرور خودم را راه بیندازم؟"))
    block("p", t(
        "With your own server, you decide who can create an account. You’re also responsible for backups and updates. The guide shows how to install Synapse with Docker Compose, set up HTTPS, create your first Matrix account and sign in to Nexora.",
        "می‌توانید روی سرورتان سیناپس (Synapse) نصب کنید. سیناپس حساب‌ها را مدیریت می‌کند و پیام‌ها را می‌رساند. شما تعیین می‌کنید چه کسی اجازهٔ ساخت حساب داشته باشد. مسئولیت به‌روزرسانی و پشتیبان‌گیری هم با خودتان است."))
    block("p", t(
        "Synapse manages accounts and delivers messages. Nexora is the app you use to chat.",
        "در راهنمای زیر، سیناپس را با داکر کامپوز نصب می‌کنیم، اتصال امن را راه می‌اندازیم و با اولین حسابی که می‌سازیم وارد نکسورا می‌شویم."))
    label = t("Set up your own Matrix server", "راهنمای گام‌به‌گام نصب سرور ماتریکس")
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
