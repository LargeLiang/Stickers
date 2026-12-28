"""Manifest reader and independent, fail-closed checks for the selected release."""
from __future__ import annotations

import csv
import re
from collections import Counter, defaultdict
from copy import deepcopy
from pathlib import PurePosixPath
from zipfile import ZipFile

from release.common import (RELEASE, publication, SLUG, checked_path, digest, file_hash, frozen, image_meta, ordinary,
                            read, require, utc, within, write)


def ref(value):
    return value["unitId"], value["assetId"]


def inspect_manifests(target, *, deep=False):
    """Only reads the selected tree. Never retries a missing path against the legacy release."""
    root = read(within(target, "manifest.json"))
    require(root["schemaVersion"] == 1 and root["status"] in ("candidate", "released", "archived"), "根清单版本或状态错误")
    require(SLUG.fullmatch(root["releaseId"]), "无效批次")
    docs, registered = {}, {"manifest.json"}
    for unit in root["units"]:
        path, key = unit["path"], unit["id"]
        require(SLUG.fullmatch(key) and key not in docs, f"重复或无效单元 {key}")
        require(path.endswith("/manifest.json") and path not in registered, f"分清单路径冲突 {path}")
        file = within(target, path)
        require(file_hash(file) == unit["sha256"], f"分清单校验错误 {path}")
        doc = read(file)
        require(doc["id"] == key and doc["schemaVersion"] == 1 and doc["version"] and
                doc["status"] == root["status"] and doc["releaseId"] == root["releaseId"], f"单元混用 {key}")
        require(doc["version"] == root["version"], f"版本混用 {key}")
        docs[key] = doc
        registered.add(path)
    assets = validate_links(root, docs)
    registered.update(item["full"] for item in assets.values())
    actual = {p.relative_to(target).as_posix() for p in target.rglob("*") if ordinary(p).is_file()}
    require(registered == actual, f"缺失或未登记的资源 {sorted(registered ^ actual)[:3]}")
    for item in assets.values():
        path = within(target, item["full"])
        require(path.stat().st_size == item["bytes"], f"大小不符 {path.name}")
        if not deep:
            continue
        require(file_hash(path) == item["sha256"], f"哈希不符 {path.name}")
        if path.suffix in (".png", ".gif", ".svg"):
            with path.open("rb") as stream:
                dimensions = image_meta(stream.read(2048))
            require(dimensions and all(item.get(k) == v and v > 0 for k, v in dimensions.items()), f"尺寸有误 {path}")
        if path.suffix == ".zip":
            with ZipFile(path) as z:
                require(z.namelist() == [e["path"] for e in item["entries"]], f"包内路径不符 {path}")
                for member, info in zip(item["entries"], z.infolist()):
                    data = z.read(info)
                    require(f"{info.CRC:08x}" == member["crc32"] and len(data) == member["bytes"]
                            and digest(data) == member["sha256"], f"包内条目校验错误 {info.filename}")
    return root, docs, assets


def validate_links(root, docs):
    paths, keys, result, groups = set(), set(), {}, set()
    for unit in root["units"]:
        doc = docs[unit["id"]]
        folder = unit["path"].rsplit("/", 1)[0]
        require(doc["groupIds"] and set(doc["groupIds"]) <= set(root["groupOrder"]), "分组失效")
        if "display" in doc:
            group = doc["display"]["id"]
            require(group in doc["groupIds"] and group not in groups, f"分组错误 {group}")
            groups.add(group)
        for asset in doc["assets"]:
            key = asset["id"]
            name = checked_path(folder + "/" + checked_path(asset["path"]))
            require(SLUG.fullmatch(key) and key not in keys, f"重复或无效资源 ID {key}")
            require(name.casefold() not in paths, f"路径冲突 {name}")
            require(isinstance(asset["bytes"], int) and asset["bytes"] > 0 and re.fullmatch("[0-9a-f]{64}", asset["sha256"]), f"资源格式错误 {key}")
            require((name.endswith(".zip")) == (asset["role"] == "package") and
                    (name.endswith(".html")) == (asset["role"] in ("viewer", "replay")), f"资源角色错误 {name}")
            paths.add(name.casefold())
            keys.add(key)
            result[(doc["id"], key)] = asset | {"full": name, "groups": doc["groupIds"]}
    require(root["groupOrder"] and len(groups) == len(root["groupOrder"]) and groups == set(root["groupOrder"]), "分组缺失")
    for doc in docs.values():
        refs = list(doc["references"])
        if "display" in doc:
            refs.extend([doc["display"]["proofRef"], *doc["display"]["coverRefs"]])
        for entry in refs:
            require(ref(entry) in result, f"引用失效 {entry}")
        require(len({ref(r) for r in doc["references"]}) == len(doc["references"]), "重复共享引用")
        permitted = {(doc["id"], a["id"]) for a in doc["assets"]} | {ref(r) for r in doc["references"]}
        for entry in doc["prints"]:
            require(ref(entry) in permitted and result[ref(entry)]["role"] == "print", f"印花引用失效 {entry}")
            for attr in ("scene", "finish", "subjectId"):
                require(entry[attr] == result[ref(entry)][attr], f"印花属性错误 {entry}")
        for asset in doc["assets"]:
            if asset["role"] != "package":
                continue
            seen = set()
            for member in asset["entries"]:
                path = checked_path(member["path"])
                require(path not in seen and ref(member) in permitted, f"重名或悬空引用 {path}")
                item = result[ref(member)]
                require(item["full"] == path and item["sha256"] == member["sha256"]
                        and item["bytes"] == member["bytes"], f"包内外不一致 {path}")
                seen.add(path)
            require(len(seen) == asset["expected"], f"包内缺档 {asset['path']}")
    return result


def matrices(docs, assets):
    from release.map import unit_id, PACKAGES, REGISTRY, UNITS
    expected = {"red": 112, "blue": 136, "solo": 8, "sig-a": 8, "sig-b": 8, "l4rge": 32,
                "sheets": 0, "falcons": 28, "faze": 44, "multi": 84, "gold": 116, "jlu": 8,
                "jlu-duo": 16, "nju": 4, "nju-pair": 16, "ab": 16, "operators": 0}
    codes = list(UNITS)
    require({unit_id(code) for code in codes} == set(docs), "发布单元集合不完整")
    subjects = {p["id"] for p in REGISTRY} | {"faze-team"}
    for code in codes:
        doc = docs[unit_id(code)]
        rows = doc["prints"]
        require(len(rows) == expected[code], f"印花数量错误 {code}")
        subjects_here = {p["id"] for p in doc["subjects"]}
        require(subjects_here <= subjects, f"笔迹无对应稳定 ID {code}")
        combos = defaultdict(set)
        for row in rows:
            scene, subject = row["scene"], row["subjectId"]
            require(subject in subjects_here, f"未登记签名 {subject}")
            combos[(scene, subject)].add(row["finish"])
            item = assets[ref(row)]
            size = 1024 if subject.startswith("operator-") else 2048
            require(item["width"] == item["height"] == size, f"分辨率错误 {item['id']}")
        require(sum(map(len, combos.values())) == len(rows), f"重复版式组合 {code}")
        for (scene, subject), finishes in combos.items():
            allowed = {"paper", "foil" if scene in ("falcons", "faze") else "glitter", "holo", "gold"}
            require(finishes == ({"gold"} if code == "gold" else allowed), f"缺少档位 {scene} {subject}")
        if code == "faze":
            require(("faze", "faze-team") in combos and len(combos) == 11, "队徽或签名数量不符")
        if code == "gold":
            require(sum(s in ("falcons", "faze") for s, _ in combos) == 21 and
                    sum(p.startswith("operator-") for _, p in combos) == 62 and
                    [(s, p) for s, p in combos if s.startswith("nju-")] == [("nju-tower-solo", "signature-d")], "金色范围有误")
        if code in ("red", "blue"):
            require({subject for _, subject in combos} ==
                    {p["id"] for p in REGISTRY if any(v["editor"] == code for v in p["plates"])}, "干员名单有误")
        if code == "multi":
            require(Counter(s for s, _ in combos) == {"falcons": 7, "re-ignition": 7, "indigo": 7}, "三系列缺档")
    packages = {PurePosixPath(a["path"]).stem: a["entries"] for a in assets.values() if a["role"] == "package"}
    require(len(packages) == sum(a["role"] == "package" for a in assets.values()) and
            {name: len(rows) for name, rows in packages.items()} == PACKAGES, "包名重复、未知包或包内缺档")

    def members(name):
        # Different editions can legitimately render identical pixels. Their IDs must remain distinct.
        return {ref(e) for e in packages[name]}

    require(members("gold-collection") == {ref(row) for row in docs[unit_id("gold")]["prints"]}, "金色选集与清单不符")
    require(members("gold-cologne") <= members("gold-collection"), "金色专题缺失科隆成员")
    require(members("nju-crest") <= members("nju-double"), "双版未覆盖校徽版")
    require(members("signatures-ab-prints") == members("signature-a-prints") | members("signature-b-prints"), "AB 成员异常")
    require(members("multi-series") == members("personal-re-ignition") | members("personal-indigo") |
            members("falcons-signatures"), "三系列包与分包不一致")
    require(not members("falcons-previews") & members("faze-previews"), "两队同名单排混用")
    require(not members("nju-tower-solo") & members("nju-double"), "南大 D 版本混用")
    require(members("double-ten") < members("double-eleven"), "十一人版本没有覆盖十人版")
    return {code: len(docs[unit_id(code)]["prints"]) for code in codes}


def check_mapping(record, assets):
    snapshot = frozen(record)
    expected, original_entries = {}, {}
    for f in snapshot["files"]:
        expected[f["path"], ""] = f["sha256"]
        for member in f.get("entries", []):
            expected[f["path"], member["path"]] = member["sha256"]
            original_entries[f["path"], member["path"]] = member
    source_count = len(expected)
    outputs = {a["full"]: a for a in assets.values()}
    used = set()
    with within(record, "migration-map.csv").open(encoding="utf-8-sig", newline="") as stream:
        table = csv.reader(stream)
        next(table)
        for path, member, unit, key, new, package, inner, before, after, reason in table:
            require(expected.pop((path, member), None) == before and reason, f"源映射有误 {path} {member}")
            require((unit, key) in assets and assets[unit, key]["full"] == new and
                    after == assets[unit, key]["sha256"], f"目标有误 {new}")
            if member:
                require(package in outputs and outputs[package]["role"] == "package", f"包映射错误 {path}")
                package_asset = outputs[package]
                original = original_entries[path, member]
                require(package_asset["origin"]["file"] == path and any(e["path"] == inner == new and e["previous"] == member
                        and e["crc32"] == original["crc32"] and e["bytes"] == original["bytes"]
                        for e in package_asset["entries"]), f"包内映射有误 {path} {member}")
            else:
                require(assets[unit, key]["origin"]["file"] == path, f"文件来源错误 {path}")
            if before != after:
                require(assets[unit, key]["role"] == "package" and assets[unit, key]["origin"]["sha256"] == before,
                        f"未解释的内容差异 {path}")
            used.add(new)
    require(not expected and used == set(outputs), f"未映射项 {len(expected)}")
    return source_count


def negative_cases(root, docs):
    cases = []
    for field, value in [("path", "../unsafe.png"), ("path", "C:/unsafe.png"), ("path", "A.png"),
                         ("path", "con.png"), ("id", "bad_id"), ("id", None), ("path", None), ("link", None)]:
        altered = deepcopy(docs)
        doc = next(iter(altered.values()))
        if field == "link":
            doc["references"].append({"unitId": "absent", "assetId": "absent"})
        else:
            doc["assets"][0][field] = value or doc["assets"][1][field]
        try:
            validate_links(root, altered)
        except ValueError:
            cases.append(f"{field}={value or 'conflict'}")
        else:
            raise ValueError(f"校验未拒绝无效输入 {field}")
    return cases


def verify(tree=RELEASE, *, deep=True, save=False):
    """Validate the approved version against immutable metadata, or an independent staged tree."""
    lock, archive = publication()
    current = tree == RELEASE
    root, docs, assets = inspect_manifests(tree, deep=deep)
    report_path = (archive if current else tree.parent) / "verification.json"
    sha = file_hash(tree / "manifest.json")
    if current:
        require(root["status"] == "released" and root["releaseId"] == lock["releaseId"] and
                root["version"] == lock["version"] and sha == lock["manifestSha256"], "非正式版本")
    else:
        require(root["status"] == "candidate" and root["releaseId"] == tree.parent.name and
                root["basedOn"] == lock["manifestSha256"], "候选批次或基准版本不符")
    coverage = matrices(docs, assets)
    formats = Counter(PurePosixPath(a["path"]).suffix[1:].upper() for a in assets.values())
    unique = len({a["sha256"] for a in assets.values()})
    report = dict(checked=utc(), releaseId=root["releaseId"], version=root["version"], status=root["status"],
                  manifestSha256=sha, units=len(docs), assets=len(assets), uniqueContent=unique, formats=dict(formats),
                  printCoverage=coverage, imageCount=len({a["sha256"] for a in assets.values() if a["path"].endswith(".png")}),
                  bytes=sum(a["bytes"] for a in assets.values()), entries=sum(len(a.get("entries", [])) for a in assets.values()),
                  rejectedTests=negative_cases(root, docs), issues=[], duplicates=len(assets)-unique, missingReferences=0, conflicts=0)
    if current:
        report.update(mappingRows=check_mapping(archive, assets), recovered=sum("entry" in a["origin"] for a in assets.values()),
                      unmapped=0, unexplained=0)
        expected = read(archive / "candidate-check.json")
        for k in ("assets", "entries", "units", "uniqueContent", "formats", "mappingRows", "printCoverage", "bytes", "recovered"):
            require(report[k] == expected[k], f"与已验收版本不符 {k}")
    else:
        _, _, previous = inspect_manifests(RELEASE)
        require(assets.keys() == previous.keys(), "局部更新不得增减资源")
        report["changes"] = []
        for key, item in assets.items():
            old = previous[key]
            require(item["full"] == old["full"] and item["role"] == old["role"], "禁止替换资源身份")
            if item["sha256"] != old["sha256"]:
                report["changes"].append(dict(path=item["full"], before=old["sha256"], after=item["sha256"]))
    if save:
        require(deep, "请完整校验后再保存报告")
        write(report_path, report)
    else:
        previous = read(report_path)
        report["checked"] = previous["checked"]
        require(report == previous, "校验报告已过期或与清单不符")
    return root, docs, assets, report
