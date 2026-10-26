"""Integrity helpers for cache-backed Home Credit experiment artifacts."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from cop.data.hashing import sha256_file


def source_file_hashes(paths: dict[str, Path]) -> dict[str, str]:
    """Return deterministic SHA-256 hashes for the files consumed by a report."""
    missing = [name for name, path in paths.items() if not path.is_file()]
    if missing:
        raise FileNotFoundError(f"source artifacts are missing: {missing}")
    return {name: sha256_file(path) for name, path in sorted(paths.items())}


def report_source_files(snapshot: Path, run: Path, *run_files: str) -> dict[str, Path]:
    """Build the portable source-file map stored inside a cached report."""
    paths = {
        "snapshot/manifest.json": snapshot / "manifest.json",
        "snapshot/train.parquet": snapshot / "train.parquet",
        "snapshot/validation.parquet": snapshot / "validation.parquet",
    }
    paths.update({f"run/{name}": run / name for name in run_files})
    return paths


def attach_source_hashes(
    report: dict[str, Any], snapshot: Path, run: Path, *run_files: str
) -> dict[str, Any]:
    """Attach the exact source hashes used by a report."""
    report["source_hashes"] = source_file_hashes(
        report_source_files(snapshot, run, *run_files)
    )
    return report


def source_hashes_match(report: dict[str, Any], snapshot: Path, run: Path) -> bool:
    """Return whether every declared source hash still matches on disk."""
    declared = report.get("source_hashes")
    if not isinstance(declared, dict) or not declared:
        return False
    actual: dict[str, str] = {}
    for name, digest in declared.items():
        if not isinstance(name, str) or not isinstance(digest, str):
            return False
        if name.startswith("snapshot/"):
            path = snapshot / name.removeprefix("snapshot/")
        elif name.startswith("run/"):
            path = run / name.removeprefix("run/")
        else:
            return False
        if not path.is_file():
            return False
        actual[name] = sha256_file(path)
    return actual == declared
