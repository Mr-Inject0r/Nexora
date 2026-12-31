"""Check static search content without executing the app."""
from pathlib import Path
import json
import re
import sys
import xml.etree.ElementTree as ET

site = Path(sys.argv[1])
base = "https://mr-inject0r.github.io/Nexora/"
for route in ("", "fa/", "en/"):
    html = (site / route / "index.html").read_text(encoding="utf8")
    assert f'<link rel="canonical" href="{base}{route}">' in html, route or "app canonical"
    assert 'name="description"' in html and "Matrix" in html
    assert 'property="og:image" content="https://' in html
    assert "noindex" not in html
    if route:
        assert html.count("<h1>") == 1 and ('dir="rtl"' in html) == (route == "fa/")
        for lang in ("en", "fa"):
            assert f'hreflang="{lang}" href="{base}{lang}/"' in html
        schema = json.loads(re.search(r'application/ld\+json">(.+?)</script>', html)[1])
        assert schema["url"] == base + route and schema["inLanguage"] == route[:2]
        assert "Nexora-Setup.exe" in html and "Nexora-android-universal.apk" in html
    else:
        assert 'href="manifest.json"' in html and 'id="matrixchat"' in html
        assert all(base + lang in html for lang in ("fa/", "en/"))
urls = ET.parse(site / "sitemap.xml").findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
assert sorted(e.text for e in urls) == [base, base+"en/", base+"fa/"]
print("Three canonical URLs, localized HTML, structured data, download links and sitemap verified")
