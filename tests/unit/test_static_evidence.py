"""Aggregate-only contract for the committed public evidence (ExecPlan 0052).

These tests read only the tracked ``static-evidence/`` directory, so they run
without local data or runs, including in the GitHub Pages workflow.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from typing import Any

import pytest
from scripts.export_static_evidence import canonical_json, downsample_curve

EVIDENCE = Path(__file__).resolve().parents[2] / "static-evidence"

BUDGETS_KB = {
    "manifest.json": 10,
    "overview.json": 10,
    "metrics.json": 10,
    "roc.json": 60,
    "probabilities.json": 10,
    "calibration.json": 10,
    "threshold-sweep-lightgbm.json": 10,
    "threshold-sweep-logistic_regression.json": 10,
    "policy-capacity-grid.json": 150,
    "model-lab.json": 50,
    "home-credit.json": 20,
    "home-credit-academic.json": 400,
    "home-credit-eda.json": 50,
}
TOTAL_BUDGET_KB = 1024
FORBIDDEN_KEYS = {"SK_ID_CURR", "ID", "case_id", "cases_list", "overrides", "TARGET"}
MAX_ARRAY_LENGTH = 1000
DATASET_STATUS = {
    "overview.json": "uci",
    "calibration.json": "uci",
    "policy-capacity-grid.json": "uci",
    "model-lab.json": "uci",
    "home-credit.json": "home_credit",
    "home-credit-academic.json": "home_credit",
    "home-credit-eda.json": "home_credit",
}


def _load(name: str) -> Any:
    return json.loads((EVIDENCE / name).read_text(encoding="utf-8"))


def _walk(value: Any, path: str = "$") -> list[tuple[str, Any]]:
    found = [(path, value)]
    if isinstance(value, dict):
        for key, item in value.items():
            found += _walk(item, f"{path}.{key}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            found += _walk(item, f"{path}[{index}]")
    return found


def test_only_contract_files_exist() -> None:
    names = {path.name for path in EVIDENCE.iterdir()}

    assert names == set(BUDGETS_KB)
    assert not any("prediction" in name for name in names)


@pytest.mark.parametrize("name", sorted(BUDGETS_KB))
def test_files_are_canonical_and_within_budget(name: str) -> None:
    data = (EVIDENCE / name).read_bytes()

    assert len(data) <= BUDGETS_KB[name] * 1024
    assert canonical_json(json.loads(data)) == data


def test_total_size_is_within_budget() -> None:
    total = sum(path.stat().st_size for path in EVIDENCE.iterdir())

    assert total <= TOTAL_BUDGET_KB * 1024


@pytest.mark.parametrize("name", sorted(BUDGETS_KB))
def test_payloads_hold_no_rows_identifiers_or_local_paths(name: str) -> None:
    for path, value in _walk(_load(name)):
        if isinstance(value, dict):
            assert not FORBIDDEN_KEYS & set(value), path
        if isinstance(value, list):
            assert len(value) <= MAX_ARRAY_LENGTH, path
            integers = [
                item
                for item in value
                if isinstance(item, int) and not isinstance(item, bool)
            ]
            looks_like_ids = (
                len(integers) > 20
                and min(integers) > 100_000
                and len(set(integers)) == len(integers)
            )
            assert not looks_like_ids, path
        if isinstance(value, str):
            assert not value.startswith(("/home/", "/Users/", "C:\\")), path


def test_manifest_hashes_match_files() -> None:
    manifest = _load("manifest.json")

    assert set(manifest["files"]) == set(BUDGETS_KB) - {"manifest.json"}
    for name, entry in manifest["files"].items():
        data = (EVIDENCE / name).read_bytes()
        assert entry["sha256"] == hashlib.sha256(data).hexdigest(), name
        assert entry["bytes"] == len(data), name


@pytest.mark.parametrize("name", sorted(DATASET_STATUS))
def test_test_status_matches_recorded_claims(name: str) -> None:
    recorded = _load("manifest.json")["final_test"][DATASET_STATUS[name]]

    assert recorded in {"unopened", "consumed"}
    assert _load(name)["test_status"] == recorded


def test_public_payloads_exclude_the_predictor_cases() -> None:
    assert not (EVIDENCE / "examples.json").exists()
    assert _load("manifest.json")["disclaimer"] == (
        "Not approved for real credit decisions."
    )


def test_downsample_keeps_ends_and_knee() -> None:
    points = [{"fpr": index / 999, "tpr": index / 999} for index in range(1000)]
    knee = points[517]

    sampled = downsample_curve(points, knee, 50)

    assert len(sampled) <= 51
    assert sampled[0] == points[0]
    assert sampled[-1] == points[-1]
    assert knee in sampled
    assert downsample_curve(points[:10], None, 50) == points[:10]


def test_frontend_static_mapping_matches_evidence_files() -> None:
    runtime = (EVIDENCE.parent / "app" / "web" / "core" / "runtime.js").read_text(
        encoding="utf-8"
    )
    referenced = set(re.findall(r'"([a-z_-]+\.json)"', runtime))
    published = set(BUDGETS_KB) - {"manifest.json"}
    sweeps = {name for name in published if name.startswith("threshold-sweep-")}

    assert referenced <= published
    assert published - sweeps == referenced
    assert "threshold-sweep-${" in runtime
