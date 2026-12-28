"""检查发布、生成候选批次、按正式选单交付。没有覆盖正式发布树的命令。"""
import argparse
from pathlib import Path

from release.common import RELEASE, batch_path
from release.build import build, packages
from release.drill import delivery, drill
from release.views import generate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    for command, help_text in [("stage", "把批次 changes 编译为完整候选版本"), ("drill", "在独立批次中演练切换与恢复")]:
        actions.add_parser(command, help=help_text).add_argument("batch")
    actions.add_parser("verify", help="完整验证正式版或指定候选版").add_argument("--batch")
    take = actions.add_parser("deliver", help="将索引导出的选单打包到 builds/deliveries")
    take.add_argument("selection", type=Path)
    take.add_argument("--batch")
    pack = actions.add_parser("pack", help="按清单合并本批次更新并复核包内成员")
    pack.add_argument("changes", type=Path)
    pack.add_argument("names", nargs="+")
    args = parser.parse_args()
    if args.action == "pack":
        packages(args.changes, args.names)
        return
    page = batch_path(args.batch) if args.batch else RELEASE.parent
    if args.action == "verify":
        generate(page, check=True)
    elif args.action == "deliver":
        delivery(page / "releases", args.selection)
    elif args.action == "stage":
        build(page)
    elif args.action == "drill":
        drill(page)


if __name__ == "__main__":
    main()
