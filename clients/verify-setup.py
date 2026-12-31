"""Check the actual installation against the matching portable release."""
import sys
import zipfile
from pathlib import Path

folder = Path(sys.argv[1])
arch = sys.argv[2]
with zipfile.ZipFile(Path(__file__).parent / "dist" / f"Nexora-win-{arch}.zip") as package:
    for file in package.namelist():
        assert (folder / file).read_bytes() == package.read(file), file
    assert (folder / "unins000.exe").is_file()
    print(arch, len(package.namelist()), "files match portable release and uninstaller exists")
