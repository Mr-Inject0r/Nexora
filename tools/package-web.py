from pathlib import Path
import json, sys, zipfile

root = Path(__file__).resolve().parents[1]
web = Path(sys.argv[1]).resolve()
assert json.loads((web/'manifest.json').read_bytes())['name'] == 'Nexora'
assert len(list((web/'bundles').iterdir())) == 1, "Build into an empty directory"
for item in ['index.html', 'sw.js', 'vector-icons/192.png', 'i18n', 'vector-icons/maskable.png']:
    assert (web/item).exists(), item
with zipfile.ZipFile(root/'Nexora-web.zip','w',8,compresslevel=5) as z:
    for f in sorted(web.rglob('*')):
        if f.is_file() and f.suffix != '.map' and not f.name.startswith('config.') and f.relative_to(web).parts[0] not in ('.well-known','apple-app-site-association'):
            z.write(f,f.relative_to(web))
    z.write(root/'clients/config.json','config.json')
    for name in ['LICENSE-AGPL-3.0','LICENSE-GPL-3.0','docs/WEB-Z.md','docs/Vazir-OFL.txt']:
        z.write(root/name,name)
