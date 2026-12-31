"""Reconstruct the Nexora web tree from a pinned upstream revision."""
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
target = root / "upstream"
revision = "a54100448e47af8fac256523e7b0b3d76e5a68f5"


def git(*args):
    subprocess.run(["git", *args], cwd=target, check=True)


def apply_changes(folder):
    subprocess.run(["git", "-c", "core.longpaths=true", "apply", "--binary", str(root / "element-web.patch")], cwd=folder, check=True)
    shutil.copytree(root / "overlay", folder, dirs_exist_ok=True)


if __name__ == "__main__":
    target.mkdir(exist_ok=False)
    git("init")
    git("config", "core.autocrlf", "false")
    git("config", "core.longpaths", "true")
    git("fetch", "--depth=1", "https://github.com/element-hq/element-web.git", revision)
    git("checkout", "--detach", revision)
    apply_changes(target)
