"""从正式 Manifest 或指定的独立候选版本编译离线索引和缩略图。"""
import argparse

from release.common import ROOT, batch_path
from release.views import generate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="只读核对清单、面板及封面")
    parser.add_argument("--verify", action="store_true", help="只读核对时也逐字节验证资源与 ZIP 条目")
    parser.add_argument("--batch", help="仅读写 builds/<批次> 的候选面板，省略时使用正式版本")
    args = parser.parse_args()
    generate(batch_path(args.batch) if args.batch else ROOT, check=args.check, deep=args.verify)


if __name__ == "__main__":
    main()
