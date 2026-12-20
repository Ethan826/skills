"""Refresh one intentionally mutated artifact in a disposable fake repo."""

import hashlib
import json
import pathlib
import sys


def refresh_lock(lock, changed, manifest):
    if lock.resolve(strict=True) != lock:
        raise ValueError("consumer lock must be in the fake check directory")
    data = json.loads(lock.read_text(encoding="utf-8"))
    for artifact in (changed, manifest):
        entries = [entry for entry in data if entry["file"] == artifact.name]
        if len(entries) != 1:
            raise ValueError("mutated artifact must have one lock entry")
        entries[0]["sha256"] = hashlib.sha256(artifact.read_bytes()).hexdigest()
    lock.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def plant(scratch, changed, lock_mode):
    scratch = scratch.resolve(strict=True)
    changed = changed.resolve(strict=True)
    relative = changed.relative_to(scratch)
    if len(relative.parts) != 6 or relative.parts[1:5] != (
        "repo", "skills", "effect-v4", "lint"
    ):
        raise ValueError(
            "mutation must name a bundle file in a fake repository"
        )
    manifest = changed.parent / "bundle.json"
    data = json.loads(manifest.read_text(encoding="utf-8"))
    entries = [
        entry for entry in data["files"] if entry["path"] == changed.name
    ]
    if len(entries) != 1:
        raise ValueError("mutated artifact must have one manifest entry")
    entries[0]["sha256"] = hashlib.sha256(changed.read_bytes()).hexdigest()
    manifest.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    if lock_mode == "refresh-lock":
        lock = scratch / relative.parts[0] / "check" / "consumer-lock.json"
        refresh_lock(lock, changed, manifest)


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[3] not in ("refresh-lock", "keep-lock"):
        raise SystemExit(
            "usage: plant-bundle-digest.py SCRATCH CHANGED_FILE "
            "refresh-lock|keep-lock"
        )
    plant(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3])
