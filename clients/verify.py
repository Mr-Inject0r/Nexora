import hashlib, json, struct, sys, zipfile
from pathlib import Path
root = Path(__file__).resolve().parent
out = root / "dist"
def machine(data):
    return struct.unpack_from("<H", data, struct.unpack_from("<I", data, 60)[0]+4)[0]
with zipfile.ZipFile(root.parent/"Nexora-web.zip") as web:
    def check(z, prefix):
        assert z.testzip() is None
        cfg=json.loads(z.read(prefix+"config.json"))
        assert cfg["default_server_config"]["m.homeserver"]["server_name"]=="matrix.org"
        assert cfg["brand"] == "Nexora"
        assert cfg["disable_custom_urls"] is False
        for f in web.namelist():
            assert z.read(prefix+f)==web.read(f), f
        assert not any(f.endswith((".jks",".keystore",".pfx")) for f in z.namelist())
    if "android" in sys.argv:
        with zipfile.ZipFile(out/"Nexora-android-universal.apk") as z:
            assert "classes.dex" in z.namelist()
            assert not any(f.startswith("lib/") or f.endswith(".so") for f in z.namelist())
            check(z,"assets/")
            print("APK: DEX, no native libraries, config and all assets verified")
    if "windows" in sys.argv:
        for arch,code in [("x86",332),("x64",34404),("arm64",43620)]:
            with zipfile.ZipFile(out/f"Nexora-win-{arch}.zip") as z:
                check(z,"web/")
                for f in ["Nexora.exe","WebView2Loader.dll"]:
                    assert machine(z.read(f))==code, (arch,f)
                print(arch, "EXE, loader and assets verified")
