"""Verify a complete runtime bundle before importing any of its code.

The producer invokes this independent bootstrap on both the source bundle
and the copied consumer layout. Only a deliberately planted rule mutant
may supply a refreshed manifest in its scratch repository.
"""

import hashlib
import json
import pathlib
import sys


RUNTIME = (
    "bundle.verify.js",
    "concat.rule.js",
    "eslint.rules.js",
    "recursion.adapter.js",
    "recursion.admission.js",
    "recursion.analyze.js",
    "recursion.audit-compare.js",
    "recursion.audit-engine.js",
    "recursion.audit-files.js",
    "recursion.audit.js",
    "recursion.authority.js",
    "recursion.boundaries.js",
    "recursion.callbacks.js",
    "recursion.construct.js",
    "recursion.dispatch.js",
    "recursion.graph.js",
    "recursion.model.js",
    "recursion.mutations.js",
    "recursion.receivers.js",
    "recursion.records.js",
    "recursion.resolve.js",
    "recursion.rule.js",
    "recursion.tags.js",
    "recursion.validation.js",
    "recursion.walk.js",
    "typescript-common.rules.js",
    "typescript-import-policy.js",
    "typescript-imports.rule.js",
    "typescript-interop.rules.js",
    "typescript-profile.js",
    "typescript-runtime.rules.js",
    "typescript-values.rule.js",
)


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate-json-key: {key}")
        result[key] = value
    return result


def inventory(directory):
    wanted = set(RUNTIME) | {"bundle.json"}
    for entry in directory.iterdir():
        if entry.is_symlink() or not entry.is_file():
            raise ValueError(f"nonregular-bundle-entry: {entry.name}")
        if entry.name in wanted:
            wanted.remove(entry.name)
        elif entry.suffix != ".md":
            raise ValueError(f"extra-bundle-file: {entry.name}")
    if wanted:
        raise ValueError(f"missing-bundle-file: {sorted(wanted)}")


def verify(directory):
    inventory(directory)
    manifest = json.loads(
        (directory / "bundle.json").read_text(encoding="utf-8"),
        object_pairs_hook=unique,
    )
    if (
        not isinstance(manifest, dict)
        or set(manifest) != {"schemaVersion", "files"}
        or type(manifest["schemaVersion"]) is not int
        or manifest["schemaVersion"] != 1
        or not isinstance(manifest["files"], list)
        or len(manifest["files"]) != len(RUNTIME)
    ):
        raise ValueError("invalid-bundle-manifest")
    for name, entry in zip(RUNTIME, manifest["files"]):
        if not isinstance(entry, dict) or set(entry) != {"path", "sha256"}:
            raise ValueError("invalid-bundle-entry")
        if entry["path"] != name:
            raise ValueError(f"invalid-bundle-entry: {name}")
        sha256 = hashlib.sha256((directory / name).read_bytes()).hexdigest()
        if sha256 != entry["sha256"]:
            raise ValueError(f"bundle-digest-mismatch: {name}")


if __name__ == "__main__":
    try:
        if len(sys.argv) != 2:
            raise ValueError("usage: bundle-preflight.py DIRECTORY")
        verify(pathlib.Path(sys.argv[1]))
    except (OSError, ValueError) as error:
        print(f"bundle-preflight: {error}", file=sys.stderr)
        sys.exit(1)
