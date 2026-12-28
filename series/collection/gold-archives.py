"""Rebuild all comparison and team packages from approved member IDs and staged changes."""
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from release.build import packages
from release.common import RELEASE, batch_path, require
from release.map import unit_id
from release.verify import inspect_manifests


def main():
    require(len(sys.argv) <= 2, "用法：gold-archives.py [batch-id]")
    batch = sys.argv[1] if len(sys.argv) > 1 else os.getenv("STICKER_BATCH", "local")
    dest = batch_path(batch)
    _, _, assets = inspect_manifests(RELEASE)
    units = {unit_id(code) for code in ("sheets", "multi", "falcons", "faze")}
    names = [Path(a["path"]).stem for (u, _), a in assets.items() if u in units and a["role"] == "package"]
    require(len(names) == 14, "合集范围有变，请核对清单")
    packages(dest / "changes", names)


if __name__ == "__main__":
    main()
