"""Compile one offline catalog from the selected Manifest. No filesystem classification."""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import PurePosixPath
from markdown_it import MarkdownIt

from release.common import ROOT, RELEASE, digest, frozen, load, publication, require, within
from release.verify import ref, inspect_manifests, verify


def thumbnail(png):
    return subprocess.run([
        "ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-vf", "scale=640:-1:flags=lanczos",
        "-frames:v", "1", "-c:v", "libwebp", "-quality", "90", "-f", "webp", "pipe:1",
    ], input=png, stdout=subprocess.PIPE, check=True).stdout


def put(path, data, check):
    if isinstance(data, str):
        data = data.encode("utf-8")
    if check:
        require(path.read_bytes() == data, f"生成文件过期 {path}")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def new_inventory(assets, docs):
    names = {p["id"]: p for unit in docs.values() for p in unit["subjects"]}
    for (_, key), asset in assets.items():
        origin, path = asset["origin"], asset["full"]
        data = dict(id=key, path=path, type=PurePosixPath(path).suffix[1:].upper(), nameZh=asset["nameZh"],
                    size=asset["bytes"], groups=list(asset["groups"]), role=asset["role"], sha256=asset["sha256"],
                    previous=origin.get("file") or origin["zip"] + "!" + origin["entry"])
        if "width" in asset:
            data["dimensions"] = f"{int(asset['width'])} × {int(asset['height'])}"
        aliases = [asset.get("aliases", "")]
        for attr in ("subjectId", "scene", "finish", "variant"):
            if attr in asset:
                data[attr] = asset[attr]
        if "subjectId" in data:
            p = names[data["subjectId"]]
            data["subject"] = p["nameZh"]
            aliases.extend([p["nameZh"], *p["aliases"]])
        if "entries" in asset:
            data.update(members=[e["path"] for e in asset["entries"]], previousMembers=[e["previous"] for e in asset["entries"]])
        data["aliases"] = " ".join(aliases)
        yield data


def compile_groups(page, root, docs, assets, check):
    groups, sources, cache = [], {}, {}
    display = {doc["display"]["id"]: doc["display"] for doc in docs.values() if "display" in doc}
    for key in root["groupOrder"]:
        group = display[key].copy()
        proof = assets[ref(group.pop("proofRef"))]
        covers = group.pop("coverRefs")
        require(covers and key in proof["groups"], f"分组对照图无效 {key}")
        group.update(proof=proof["full"], aliases=" ".join(group["aliases"]), images=[])
        for i, link in enumerate(covers):
            asset = assets[ref(link)]
            content = within(page / "releases", asset["full"]).read_bytes()
            code = digest(content)
            require(code == asset["sha256"], f"封面来源校验失败 {key}")
            if code not in cache:
                cache[code] = thumbnail(content)
            webp = cache[code]
            relative = f"generated/catalog/covers/{key}-{i}.webp"
            target = within(page, relative)
            put(target, webp, check)
            sources[target.name] = [code, digest(webp)]
            group["images"].append(relative)
        groups.append(group)
    require({p.name for p in (page / "generated/catalog/covers").iterdir()} == sources.keys(), "封面缺失或有多余文件")
    return groups, sources


def generate(page=ROOT, *, check=False, deep=True):
    current = page == ROOT
    tree = within(page, "releases")
    root, docs, assets, report = verify(tree, deep=deep or not check, save=not check)
    lock, record = publication()
    files = list(new_inventory(assets, docs))
    groups, sources = compile_groups(page, root, docs, assets, check)
    if current:
        previous = frozen(record)["files"]
        prefix, reports = "", "reports/" + lock["releaseId"] + "/"
    else:
        _, before, old = inspect_manifests(RELEASE)
        previous = list(new_inventory(old, before))
        prefix, reports = "../../", ""

    def stats(rows, key=None):
        items = [f for f in rows if key is None or key in f["groups"]]
        return dict(count=len(items), bytes=sum(f["size"] for f in items),
                    entries=sum(len(f.get("members", [])) for f in items))

    comparisons = {key: [stats(previous, key), stats(files, key)] for key in root["groupOrder"]}
    manual = load(ROOT / "docs/production-guide.md")
    rendered = MarkdownIt("commonmark", {"html": False}).enable("table").render(manual)
    # Relative links are authored in docs/ but the offline manual is rendered at the page root.
    guide = re.sub(r'href="\.\./([^"]+)"', lambda m: 'href="' + ("" if m[1].startswith("releases/") else prefix)
                   + m[1] + '"', rendered)
    review = dict(batch=root["releaseId"], version=root["status"], reports=reports, baseline=stats(previous),
                  comparisons=comparisons, verification=report)
    data = dict(files=files, groups=groups, sources=sources, guide=guide, assetBase="releases/",
                appBase=prefix, codeBase=prefix, manifest=True, review=review)
    js = "// Generated by tools/catalog.py\nwindow.ARCHIVE = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    put(within(page, "generated/catalog/data.js"), js, check)
    if not current:
        html = re.sub(r'(href|src)="(src/|generated/viewers/|docs/|viewer.html)', r'\1="../../\2', load(ROOT / "index.html"))
        put(within(page, "index.html"), html, check)
    print(root["releaseId"], root["status"], len(groups), "组", len(docs), "个发布单元", len(files), "个资源",
          report["entries"], "个包内条目", len(sources), "个封面", "已核对" if check else "已生成")
