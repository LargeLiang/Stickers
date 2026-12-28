"""Exercise a slot switch using only fingerprints. Package only verified IDs from one release."""
from __future__ import annotations

import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo

from release.common import ROOT, digest, file_hash, load, read, require, utc, within, write
from release.verify import verify


def delivery(tree, selection, *, output=None):
    order = read(selection)
    root, _, data, report = verify(tree, deep=False)
    require(order["schemaVersion"] == 1 and order["releaseId"] == root["releaseId"]
            and order["manifestSha256"] == report["manifestSha256"] == file_hash(tree / "manifest.json"),
            "版本不匹配，请在当前批次重新选择")
    indexed = {key: value for (_, key), value in data.items()}
    ids = order["assets"]
    require(isinstance(ids, list) and ids and len(set(ids)) == len(ids) and set(ids) <= indexed.keys(), "选单为空或有重名、未知资源")
    key = digest(json.dumps(sorted(ids)).encode())[:16]
    dest = output or within(ROOT, "builds/deliveries/" + root["releaseId"])
    out = within(dest, f"selection-{key}.zip")
    out.parent.mkdir(exist_ok=True, parents=True)
    members = {indexed[i]["full"]: indexed[i]["sha256"] for i in ids}
    # Reading a known path from a validated manifest keeps filenames out of the input file.
    if not out.exists():
        with TemporaryDirectory(dir=out.parent, prefix="package-") as tmp:
            package = Path(tmp) / "delivery.zip"
            with ZipFile(package, "x", allowZip64=True) as z:
                for name, sha in members.items():
                    payload = within(tree, name).read_bytes()
                    require(digest(payload) == sha, f"资源已变动 {name}")
                    z.writestr(ZipInfo(name), payload)
            with ZipFile(package) as z:
                require(z.testzip() is None, "交付包 CRC 不正确")
            package.rename(out)
    with ZipFile(out) as z:
        require(len(z.namelist()) == len(members) and set(z.namelist()) == set(members), "交付包范围不符")
        for name, sha in members.items():
            require(digest(z.read(name)) == sha, "交付包内容不符")
    print("交付包", len(members), "个资源", out)
    return out


def drill(dest):
    """Never write to the formal slot. Require both catalogs to match their complete version."""
    from release.views import generate
    slots = {"published": ROOT, "candidate": dest}
    records = []
    for key, page in slots.items():
        generate(page, check=True)
        manifest = file_hash(page / "releases/manifest.json")
        catalog = file_hash(page / "generated/catalog/data.js")
        records.append(dict(slot=key, manifest=manifest, catalog=catalog))
    with TemporaryDirectory(dir=dest, prefix="switch-") as temp:
        slot = Path(temp) / "slot.json"
        def switch(entry, interrupt=False):
            require(entry in records, "混用索引和发布树")
            staged = slot.with_suffix(".next")
            write(staged, entry)
            if not interrupt:
                os.replace(staged, slot)
        previous, candidate = records
        switch(previous)
        original = load(slot)
        switch(candidate, interrupt=True)
        require(load(slot) == original, "中断时影响了已选版本")
        try:
            switch(previous | {"catalog": candidate["catalog"]})
        except ValueError:
            pass
        else:
            raise ValueError("未拒绝混用索引")
        switch(candidate)
        require(read(slot) == candidate, "未同时切换完整索引与清单")
        switch(previous)
        require(load(slot) == original, "未恢复初始版本")
    write(within(dest, "switch-check.json"), dict(scope="isolated", checked=utc(), slots=records,
          passed=["interrupt", "mixed-index", "switch", "rollback"]))
    print("独立切换与恢复通过", dest.name)
