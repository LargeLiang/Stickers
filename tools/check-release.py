"""Deep verification of the released tree, offline links and recoverable image contents."""
from __future__ import annotations

import argparse
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

from PIL import Image, ImageSequence
from release.common import ROOT, RELEASE, checked_path, file_hash, load, ordinary, publication, read, require, utc, within, write
from release.views import generate


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ("href", "src") and value:
                self.targets.append(value)


def local_links(path, targets):
    count = 0
    for url in targets:
        info = urlsplit(url)
        if info.scheme in ("https", "http", "data") or not info.path:
            continue
        require(not info.scheme and not info.netloc, f"意外链接 {url}")
        file = (path.parent / unquote(info.path)).resolve()
        require(file.is_relative_to(ROOT) and file.exists(), f"本地链接失效 {path} → {url}")
        require(not any(p in {"builds", "archive", "成品", ".agent"} for p in file.relative_to(ROOT).parts),
                f"正式入口依赖临时文件 {url}")
        count += 1
    return count


def check_workspace(record):
    folders = ["assets", "config", "docs", "generated", "personal", "releases", "reports", "series", "signatures", "src", "tools"]
    tracked = {ROOT / name for name in ("README.md", "index.html", "viewer.html")}
    for folder in folders:
        for path in within(ROOT, folder).rglob("*"):
            if "__pycache__" in path.parts:
                continue
            checked_path(path.relative_to(ROOT).as_posix())
            if ordinary(path).is_file():
                tracked.add(path)
    require(len({p.as_posix().casefold() for p in tracked}) == len(tracked), "路径大小写冲突")
    routes = read(record / "source-map.json")
    for row in routes:
        path = within(ROOT, row["path"])
        require(path.is_file(), f"源码路径未迁移 {row['path']}")
        if path.suffix in (".js", ".png", ".webp"):
            require(file_hash(path) == row["sourceSha256"], f"原稿或笔迹发生变化 {path}")
    docs = pages = 0
    for path in sorted(tracked):
        if path.suffix == ".md":
            docs += local_links(path, re.findall(r"\]\(([^)]+)\)", load(path)))
        if path.suffix == ".html":
            parser = Links()
            parser.feed(load(path))
            count = local_links(path, parser.targets)
            if path.is_relative_to(RELEASE):
                require(count == 0, f"正式页面依赖外部文件 {path}")
            pages += count
    return dict(sourceRoutes=len(routes), documentationLinks=docs, localPageLinks=pages,
                releasePages=len(list(RELEASE.rglob("*.html"))), generatedEditors=len(list((ROOT/"generated/viewers").glob("*.html"))))


def decode_images():
    counts = Counter()
    for file in RELEASE.rglob("*"):
        suffix = file.suffix
        if suffix in (".png", ".gif"):
            with Image.open(file) as img:
                require(img.format.lower() == suffix[1:], f"扩展名不匹配 {file}")
                img.verify()
            with Image.open(file) as img:
                for frame in ImageSequence.Iterator(img):
                    frame.load()
                if "prints" in file.parts:
                    require("A" in img.getbands() and img.getchannel("A").getextrema() == (0, 255),
                            f"透明通道错误 {file}")
                    counts["rgbaPrints"] += 1
        elif suffix == ".svg":
            doc = ElementTree.parse(file).getroot()
            require(doc.tag.endswith("svg") and any(item.tag.endswith("path") for item in doc.iter()), f"SVG 无路径 {file}")
        else:
            continue
        counts[suffix[1:]] += 1
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", action="store_true", help="清理完成后保存正式版本全检报告")
    args = parser.parse_args()
    lock, evidence = publication()
    generate(check=True, deep=True)
    report = read(evidence / "verification.json")
    workspace = check_workspace(evidence)
    images = decode_images()
    for fmt in ("png", "gif", "svg"):
        require(images[fmt] == report["formats"][fmt.upper()], f"解码统计不一致 {fmt}")
    require(workspace["releasePages"] == report["formats"]["HTML"] and workspace["generatedEditors"] == 10, "入口数异常")
    retired = ["成品", "archive", "builds/review-01", ".agent/artifacts/roadmap-8e",
               ".agent/artifacts/signature-layout", ".agent/artifacts/release-001/tmp"]
    absent = all(not (ROOT / old).exists() for old in retired)
    result = dict(checked=utc(), releaseId=lock["releaseId"], verifiedManifest=lock["manifestSha256"],
                  version=lock["version"], assets=report["assets"], bytes=report["bytes"], units=report["units"],
                  formats=report["formats"], zipMembers=report["entries"], mappings=report["mappingRows"],
                  media=images, **workspace, legacyCopiesAbsent=absent,
                  catalogSha256=file_hash(ROOT / "generated/catalog/data.js"), issues=[])
    if args.record:
        require(absent, "请先核对清理结果")
        write(within(evidence, "final-check.json"), result)
    print(result)


if __name__ == "__main__":
    main()
