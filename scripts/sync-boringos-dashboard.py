#!/usr/bin/env python3
"""Publish BoringOS's verified website export and local proof images atomically."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix=".dashboard-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())
        os.chmod(temp, 0o644)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)


def publish(repo, site, extra):
    web = repo / "website"
    raw = subprocess.check_output([sys.executable, str(web / "export.py"), *extra])
    feed = json.loads(raw)
    if feed["schema_version"] != 1 or feed["repository"] != "dennishilk/boringos" or feed["branch"] != "main":
        raise ValueError("Unexpected export identity")
    head = feed["commit"]["sha"]
    # Read immutable blobs from the exact exported commit, avoiding concurrent pull races.
    def blob(path):
        return subprocess.check_output(["git", "-C", str(repo), "show", f"{head}:website/{path}"])
    images = {}
    local = {}
    for item in feed["screenshots"]["items"]:
        name, digest = item["file"], item["sha256"]
        if not re.fullmatch(r"screenshots/[a-zA-Z0-9_.-]+\.png", name) or ".." in name:
            raise ValueError("Unexpected screenshot path")
        data = blob(name)
        if hashlib.sha256(data).hexdigest() != digest or not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("Screenshot checksum or format mismatch")
        if struct.unpack(">II", data[16:24]) != (item["width"], item["height"]):
            raise ValueError("Screenshot dimensions mismatch")
        relative = f"boringos/live-assets/{digest}.png"
        images[relative] = data
        local[digest] = "/" + relative
    feed["changelog_text"] = {lang: blob(f"changelog-{lang}.md").decode("utf-8") for lang in ("de", "en")}
    feed["changelog_source_commit"] = head
    feed["local_screenshots"] = local
    # Images first, then replace the feed only after every validation succeeds.
    for relative, data in images.items():
        dest = site / relative
        if not dest.exists() or hashlib.sha256(dest.read_bytes()).hexdigest() != hashlib.sha256(data).hexdigest():
            atomic_write(dest, data)
    atomic_write(site / "boringos/live-status.json", (json.dumps(feed, indent=2, ensure_ascii=False) + "\n").encode())
    print(f"BoringOS dashboard: {head}, {len(images)} verified local screenshots")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("boringos_checkout", type=Path)
    parser.add_argument("website_checkout", type=Path)
    for name in ("ci-zip", "run-json", "artifact-json"):
        parser.add_argument("--" + name, type=Path)
    args = parser.parse_args()
    extra = []
    for name in ("ci-zip", "run-json", "artifact-json"):
        value = getattr(args, name.replace("-", "_"))
        if value is not None:
            extra += ["--" + name, str(value.resolve())]
    if extra and len(extra) != 6:
        parser.error("Provide all three CI evidence inputs together")
    publish(args.boringos_checkout.resolve(), args.website_checkout.resolve(), extra)


if __name__ == "__main__":
    main()
