"""Build one installer from the three verified Windows release archives."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile
from PIL import Image

base = Path(__file__).resolve().parent
build = base / "build"
checks = dict(s.split()[::-1] for s in (base.parent / "SHA256SUMS.txt").read_text().splitlines())
lang = build / "Farsi.isl"
if hashlib.sha256(lang.read_bytes()).hexdigest() != "ba899101b51cffffca04c7d6404e898a7a70be71c438051dbafedb7b7756649a":
    raise ValueError("Unexpected translation file")
native = {"Nexora.exe", "WebView2Loader.dll"}
with tempfile.TemporaryDirectory(dir=build) as tmp:
    stage = Path(tmp)
    common = stage / "common"
    for arch in ["x64", "x86", "arm64"]:
        file = base / "dist" / f"Nexora-win-{arch}.zip"
        if hashlib.sha256(file.read_bytes()).hexdigest() != checks[file.name]:
            raise ValueError(file)
        with zipfile.ZipFile(file) as z:
            assert native <= set(z.namelist())
            if arch == "x64":
                names = set(z.namelist())
            assert names == set(z.namelist())
            for name in names:
                if name in native:
                    z.extract(name, stage / arch)
                elif arch == "x64":
                    z.extract(name, common)
                else:
                    assert z.read(name) == (common / name).read_bytes(), name
    Image.open(common / "web/vector-icons/512.png").save(stage / "app.ico", sizes=[(n,n) for n in [16,32,48,64,128,256]])
    subprocess.run([sys.argv[1], "/Qp", "/DStage=" + str(stage), "Nexora.iss"], cwd=base, check=True)
