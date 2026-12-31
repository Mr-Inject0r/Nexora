"""Stage the native app's shared artwork, font and licenses. No web build is required."""
from pathlib import Path
from shutil import copyfile

from fontTools.ttLib import TTFont

here = Path(__file__).resolve().parent
shared = here.parent / "overlay/apps/web/res"
src = here / "android/app/src"
assets = src / "native/assets"
(assets / "fonts").mkdir(exist_ok=True, parents=True)
font = TTFont(shared / "fonts/Vazir/Vazir-Variable.woff2")
font.flavor = None
font.save(assets / "fonts/Vazir.ttf")
icons = src / "main/res/drawable-xxxhdpi"
icons.mkdir(exist_ok=True, parents=True)
copyfile(shared / "vector-icons/192.png", icons / "icon.png")
copyfile(shared / "fonts/Vazir/OFL.txt", assets / "OFL-Vazir.txt")
copyfile(here / "node_modules/react-native/LICENSE", assets / "React-Native-LICENSE.txt")
copyfile(here / "LICENSE-Lucide.txt", assets / "LICENSE-Lucide.txt")
verifier = src / "main/java/org/rustls/platformverifier/CertificateVerifier.kt"
(assets / "LICENSE-Verifier.txt").write_text(
    verifier.read_text(encoding="utf8").split("package org.rustls")[0], encoding="utf8"
)
