"""Stage the verified Element runtime and local assets for the Android target."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import shutil
from fontTools.ttLib import TTFont

here = Path(__file__).resolve().parent
root = here.parent
src = here/'android/app/src/main'
assets = src/'assets'
package = root/'Nexora-web.zip'
checks = dict(s.split()[::-1] for s in (root/'SHA256SUMS.txt').read_text().splitlines())
if not package.exists() or sha256(package.read_bytes()).hexdigest() != checks[package.name]:
    raise ValueError("Place the matching Nexora-web.zip from the release in the repository root")
assets.mkdir(exist_ok=True)
with ZipFile(package) as z:
    z.extractall(assets)
index = assets/'index.html'
html = index.read_text(encoding='utf8')
assert html.count('</body>') == 1
index.write_text(html.replace('</head>', '<link rel="stylesheet" href="android.css"></head>').replace(
    '</body>', '<script src="engine.js"></script></body>'), encoding='utf8')
for f in ['engine.js','android.css']:
    shutil.copyfile(here/f,assets/f)
(assets/'fonts').mkdir(exist_ok=True)
font = TTFont(next((assets/'fonts/Vazir').glob('*.woff2')))
font.flavor = None
font.save(assets/'fonts/Vazir.ttf')
icons = src/'res/drawable-xxxhdpi'
icons.mkdir(exist_ok=True,parents=True)
shutil.copyfile(assets/'vector-icons/192.png',icons/'icon.png')
shutil.copyfile(here/'node_modules/react-native/LICENSE',assets/'React-Native-LICENSE.txt')
print("Staged Matrix engine and mobile resources")
