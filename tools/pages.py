"""Stage a verified release ZIP in an empty GitHub Pages checkout."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]).resolve()
package = root / "Nexora-web.zip"
checks = dict(line.split()[::-1] for line in (root / "SHA256SUMS.txt").read_text().splitlines())
if hashlib.sha256(package.read_bytes()).hexdigest() != checks[package.name]:
    raise ValueError("Web archive does not match release")
target.mkdir(exist_ok=False)
with zipfile.ZipFile(package) as z:
    z.extractall(target)
manifest = json.loads((target / "manifest.json").read_bytes())
assert manifest["scope"] == manifest["start_url"] == "./"
assert manifest["display"] == "standalone"
assert {i["sizes"] for i in manifest["icons"]} >= {"192x192", "512x512"}
for file in ["sw.js", "index.html", "config.json", *[i["src"] for i in manifest["icons"]]]:
    assert (target / file).is_file(), file
(target / "config.mr-inject0r.github.io.json").write_bytes((target / "config.json").read_bytes())
(target / ".nojekyll").touch()
print("Ready for project Pages", target)
