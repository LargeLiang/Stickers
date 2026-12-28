"""Shared paths, checksums and schema helpers for formal and staged releases."""
from __future__ import annotations

import hashlib
import json
import re
import struct
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RELEASE = ROOT / "releases"

SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
EXT = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)?")
RESERVED = re.compile(r"(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?", re.I)


def require(test, message):
    if not test:
        raise ValueError(message)


def digest(content):
    return hashlib.sha256(content).hexdigest()


def file_hash(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def load(path):
    return path.read_text(encoding="utf-8")


def read(path):
    return json.loads(load(path))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def checked_path(name, *, english=True):
    require(isinstance(name, str) and name and not re.search(r'[\\:*?"<>|\x00-\x1f]', name), f"无效路径 {name!r}")
    parts = name.split("/")
    for part in parts:
        require(part and not part.endswith((".", " ")) and not RESERVED.fullmatch(part), f"无效路径 {name}")
        if english:
            require(EXT.fullmatch(part), f"请使用英文小写路径 {name}")
    return name


def ordinary(path):
    require(not path.is_symlink() and not path.is_junction(), f"不接受目录联接或链接 {path}")
    return path


def within(parent, relative):
    checked_path(relative)
    path = parent / relative
    for ancestor in [path, *path.parents]:
        ordinary(ancestor)
        if ancestor == parent:
            break
    require(path.resolve().is_relative_to(parent.resolve()), f"路径越界 {path}")
    return path


def batch_path(batch, *, create=False):
    require(SLUG.fullmatch(batch) and len(batch) <= 40 and not RESERVED.fullmatch(batch), "批次名使用 1 至 40 位英文小写字母、数字和连字符")
    path = within(ROOT, "builds/" + batch)
    if create:
        path.mkdir(parents=True, exist_ok=False)
    else:
        require(path.is_dir(), f"未找到独立批次 {batch}")
    return path


def utc():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def image_meta(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        w, h = struct.unpack(">II", data[16:24])
        return {"width": w, "height": h}
    if data.startswith(b"GIF8"):
        w, h = struct.unpack("<HH", data[6:10])
        return {"width": w, "height": h}
    if data.lstrip().startswith(b"<"):
        match = re.search(rb'<svg[^>]*\bviewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"', data[:2048])
        if match:
            return dict(width=float(match[1]), height=float(match[2]))
    return {}


def publication():
    lock = read(within(ROOT, "config/release-lock.json"))
    require(lock["schemaVersion"] == 1 and SLUG.fullmatch(lock["releaseId"]), "发布记录无效")
    record = within(ROOT, "reports/" + lock["releaseId"])
    require(file_hash(within(ROOT, "releases/manifest.json")) == lock["manifestSha256"], "根清单与正式发布记录不符")
    for name, sha in lock["evidence"].items():
        require(file_hash(within(record, name)) == sha, f"验收依据已变化 {name}")
    return lock, record


def frozen(record):
    inventory = within(record, "source-inventory.json")
    require(file_hash(inventory) == read(record / "baseline.json")["archiveSha256"], "来源清单校验失败")
    return read(inventory)
