"""Exercise all standalone builders in a clean, disposable workspace without release data."""
import json
import shutil
import subprocess
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from release.common import ROOT, checked_path, file_hash, require


def check(source):
    with TemporaryDirectory(prefix="sticker-builds-") as tmp:
        work = Path(tmp).resolve()
        require(work != ROOT and not work.is_relative_to(ROOT / "releases"), "Unsafe temporary directory")
        for folder in ("tools", "src", "config", "assets", "personal", "signatures", "series"):
            shutil.copytree(source / folder, work / folder, ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copyfile(source / "viewer.html", work / "viewer.html")

        def run(*args):
            subprocess.run(["node", *args], cwd=work, check=True, stdout=subprocess.PIPE,
                           env={**os.environ, "STICKER_BATCH": "test-build"})

        def trace(scene, alias):
            path = work / "series" / scene / "ink.js"
            before = file_hash(path)
            run("tools/trace.mjs", alias, *(["re-ignition"] if scene == "re-ignition" else []))
            require(before == file_hash(path), f"{scene} 取样结果不一致")

        aliases = json.loads((work / "config/posters.json").read_text("utf-8"))
        for old, new in aliases.items():
            if "landscape" in new:
                for name in [new, old.removeprefix("assets/")]:
                    trace("indigo" if "indigo" in new else "re-ignition", name)
        run("tools/editors.mjs")
        run("tools/package.mjs")
        for signature in ("", "A", "B", "L4rGE"):
            run("tools/package.mjs", "personal", *([signature] if signature else []))
        for name, arg in (("collection", "faze"), ("jlu", "campus"), ("nju", "pair")):
            run(f"personal/{name}/build.mjs")
            run(f"series/{name}/build.mjs", arg)
        for name in ("export", "replay"):
            run(f"personal/l4rge/{name}.mjs")
        out = work / "builds/test-build/changes"
        for item in out.rglob("*"):
            checked_path(item.relative_to(out).as_posix())
            if item.is_file():
                require((ROOT / "releases" / item.relative_to(out)).is_file(), f"发布路径未登记 {item}")
        require(not (work / "成品").exists() and not (work / "releases").exists(), "构建越界")
        pages = list(out.rglob("*.html"))
        require(len(pages) == 13, "预期十二页和一份笔顺演示")
        require(len(list(out.rglob("*.svg"))) == 5, "缺少签名字形")
        hashes = {file_hash(p) for p in pages}
        for item in (work / "generated/viewers").iterdir():
            require(file_hash(item) == file_hash(source / "generated/viewers" / item.name), f"不同步 {item.name}")
            if item.suffix == ".html":
                require(file_hash(item) in hashes, f"独立页与编辑页不同步 {item.name}")
        print(source, "· 4 poster alias checks, 12 viewers, SVG and replay, editor bundles OK")
        return hashes


if __name__ == "__main__":
    check(ROOT)
