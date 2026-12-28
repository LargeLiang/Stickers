"""Create a complete candidate from an approved release and an isolated set of replacements."""
from __future__ import annotations

from copy import deepcopy
from pathlib import Path, PurePosixPath
import shutil
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo
from zlib import crc32

from release.common import (ROOT, RELEASE, checked_path, digest, file_hash, image_meta, ordinary,
                            publication, require, utc, within, write)
from release.verify import inspect_manifests, verify


def destination(folder):
    """A render and any derived packages must stay under an unsealed builds/<batch>/ directory."""
    base = Path(folder).absolute()
    path = base.relative_to(ROOT).as_posix()
    checked_path(path)
    parts = path.split("/")
    require(len(parts) >= 3 and parts[0] == "builds" and parts[2] not in {"releases", "generated"}, f"非暂存路径 {path}")
    require(not within(ROOT, "/".join(parts[:2]) + "/releases").exists(), "该批次已经封版，请使用新的批次名")
    return within(ROOT, path)


def repack(row, source, out):
    """Regenerate members from their IDs. A failed CRC or content check never replaces an output."""
    out.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=out.parent, suffix=".zip", delete_on_close=False) as tmp:
        tmp.close()
        staged = Path(tmp.name)
        with ZipFile(staged, "w", allowZip64=True) as target:
            for member in row["entries"]:
                content = source(member["path"])
                target.writestr(ZipInfo(member["path"]), content)
                member.update(bytes=len(content), crc32=f"{crc32(content):08x}", sha256=digest(content))
        with ZipFile(staged) as z:
            require(z.namelist() == [m["path"] for m in row["entries"]], f"包内清单错误 {out}")
            for member in row["entries"]:
                require(digest(z.read(member["path"])) == member["sha256"], f"包内数据错误 {out}")
        row.update(bytes=staged.stat().st_size, sha256=file_hash(staged))
        staged.replace(out)


def replace_bytes(row, path):
    data = path.read_bytes()
    require(data, f"空文件 {path}")
    if path.suffix in (".png", ".gif", ".svg"):
        dims = image_meta(data)
        require(dims and all(row[k] == v for k, v in dims.items()), f"替换图尺寸发生变化 {path}")
        if path.suffix == ".png" and row["role"] == "print":
            require(data[25] == 6, f"印花必须为 RGBA {path}")
    elif path.suffix == ".html":
        html = data.decode("utf8").lower()
        require("</html>" in html and "<script" in html and "<script src=" not in html, f"非独立页面 {path}")
    row.update(bytes=len(data), sha256=digest(data))
    return data


def packages(folder, names):
    """Merge staged PNGs with verified, unchanged members for local inspection."""
    dest = destination(folder)
    publication()
    _, _, assets = inspect_manifests(RELEASE)
    files = {row["full"]: row for row in assets.values()}
    selected = {PurePosixPath(k).stem: a for k, a in files.items() if a["role"] == "package"}
    require(names and len(names) == len(set(names)) and set(names) <= selected.keys(), "未登记或重复的包名")

    def content(key):
        row = files[key]
        path = within(dest, key)
        if path.exists():
            return replace_bytes(row, path)
        data = within(RELEASE, key).read_bytes()
        require(digest(data) == row["sha256"], f"正式资源变化 {key}")
        return data

    for name in names:
        row = selected[name]
        target = within(dest, row["full"])
        repack(row, content, target)
        print(name, len(row["entries"]), "项", target)


def build(dest):
    """Only replacements are allowed. Unregistered assets require a separately reviewed plan."""
    base = destination(dest / "changes")
    require(base.is_dir(), "本批次没有 changes 目录")
    root, docs, approved, _ = verify()
    known = {a["full"]: a for a in approved.values()}
    changed = {p.relative_to(base).as_posix(): p for p in base.rglob("*") if ordinary(p).is_file()}
    require(changed and changed.keys() <= known.keys(), f"空批次或未登记的资源 {sorted(changed.keys()-known.keys())}")
    # Manually supplied ZIPs are never trusted as inputs. Their members must come from the selected assets.
    require(any(known[name]["role"] != "package" for name in changed), "仅有 ZIP，没有可验收的独立资源")
    target = within(dest, "releases")
    require(not target.exists(), "批次已经封版，请更换批次名")
    require(shutil.disk_usage(dest).free > sum(a["bytes"] for a in approved.values()) + 512 * 1024**2, "剩余空间不足")
    root = deepcopy(root)
    root.pop("releasedAt")
    root.update(releaseId=dest.name, status="candidate", version=root["version"] + "-" + dest.name,
                basedOn=file_hash(RELEASE / "manifest.json"), builtAt=utc())
    pending = []
    for unit in root["units"]:
        doc = docs[unit["id"]]
        doc.update(releaseId=dest.name, status=root["status"], version=root["version"])
        for row in doc["assets"]:
            name = approved[doc["id"], row["id"]]["full"]
            path = within(target, name)
            path.parent.mkdir(parents=True, exist_ok=True)
            if row["role"] == "package":
                pending.append((row, path))
            elif name in changed:
                with path.open("xb") as file:
                    file.write(replace_bytes(row, changed[name]))
            else:
                shutil.copyfile(within(RELEASE, name), path)
    for row, path in pending:
        if any(m["path"] in changed for m in row["entries"]):
            repack(row, lambda key: within(target, key).read_bytes(), path)
        else:
            shutil.copyfile(within(RELEASE, path.relative_to(target).as_posix()), path)
    for unit in root["units"]:
        path = within(target, unit["path"])
        write(path, docs[unit["id"]])
        unit["sha256"] = file_hash(path)
    write(target / "manifest.json", root)
    from release.views import generate
    generate(dest)
