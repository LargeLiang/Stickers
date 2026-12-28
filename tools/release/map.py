"""Release units, package sizes and stable subject identifiers."""
from __future__ import annotations

import json
from release.common import ROOT, read, load, require

PLAN = read(ROOT / "config/release-plan.json")
require(PLAN["schemaVersion"] == 1, "未知的发布计划版本")
UNITS = PLAN["units"]
PACKAGES = PLAN["packages"]
REGISTRY = json.loads(load(ROOT / "generated/viewers/subjects.js").split("window.STUDIO_SUBJECTS=", 1)[1].strip().rstrip(";"))


def unit_id(code):
    return UNITS[code].replace("/", "-")
