"""Build the two official gold selections from the batch, keeping the approved member order."""
import os
import sys

from release.common import batch_path, require
from release.build import packages


if __name__ == "__main__":
    require(len(sys.argv) <= 2, "用法：gold-archive.py [batch-id]")
    batch = sys.argv[1] if len(sys.argv) > 1 else os.getenv("STICKER_BATCH", "local")
    packages(batch_path(batch) / "changes", ["gold-cologne", "gold-collection"])
