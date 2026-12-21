"""Export aggregate-only evidence for the public static site (ExecPlan 0052).

The export reuses the read-only serving layer in-process, so the static site
shows exactly what the local API serves. It reads only the runs pinned in
``configs/static-site.yaml`` and refuses to publish when a pinned file changed.

Usage::

    python scripts/export_static_evidence.py            # write static-evidence/
    python scripts/export_static_evidence.py --check    # fail on any difference
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sys
from collections.abc import Callable
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PINS = PROJECT_ROOT / "configs" / "static-site.yaml"
DEFAULT_OUTPUT = PROJECT_ROOT / "static-evidence"
EXPORT_VERSION = 1
ROC_POINTS = 200
FLOAT_DIGITS = 6
CAPACITY_STEPS = tuple(round(step / 100, 2) for step in range(1, 101))
OVERRIDE_PREFIXES = ("COP_HOME_CREDIT_", "COP_CONFIG_PATH", "COP_EVIDENCE_PINS")


def canonical_json(value: Any) -> bytes:
    """Serialize with sorted keys, compact separators and rounded floats."""
    return (
        json.dumps(
            _normalize(value),
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=False,
            allow_nan=False,
        )
        + "\n"
    ).encode("utf-8")


def _normalize(value: Any) -> Any:
    if isinstance(value, bool) or value is None or isinstance(value, str):
        return value
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        if not math.isfinite(value):
            return None
        rounded = round(value, FLOAT_DIGITS)
        return 0.0 if rounded == 0 else rounded
    if isinstance(value, dict):
        return {str(key): _normalize(item) for key, item in value.items()}
    if isinstance(value, list | tuple):
        return [_normalize(item) for item in value]
    if hasattr(value, "item"):  # numpy scalar
        return _normalize(value.item())
    raise TypeError(f"cannot export value of type {type(value).__name__}")


def downsample_curve(
    points: list[dict[str, Any]], keep: dict[str, Any] | None, limit: int
) -> list[dict[str, Any]]:
    """Keep at most ``limit`` points spread evenly along the curve.

    The first and last points and the knee are always kept, so the drawn shape
    and the annotated point are preserved.
    """
    if len(points) <= limit:
        return points
    last = len(points) - 1
    indexes = {round(position * last / (limit - 1)) for position in range(limit)}
    if keep is not None:
        for index, point in enumerate(points):
            if point.get("fpr") == keep.get("fpr") and point.get("tpr") == keep.get(
                "tpr"
            ):
                indexes.add(index)
                break
    return [points[index] for index in sorted(indexes)]


def _refuse_overrides() -> None:
    overrides = sorted(
        name for name in os.environ if name.startswith(OVERRIDE_PREFIXES)
    )
    if overrides:
        raise SystemExit(
            "refusing to export with evidence overrides set: " + ", ".join(overrides)
        )


def build_payloads(pins_path: Path) -> dict[str, Any]:
    """Return every contract payload keyed by file name."""
    _refuse_overrides()
    from cop import api
    from cop.serving.academic import (
        AcademicService,
        load_academic_artifacts,
        select_uci_run,
    )
    from cop.serving.pins import load_evidence_pins
    from cop.training.config import load_baseline_config

    pins = load_evidence_pins(pins_path, PROJECT_ROOT)
    pins.verify_all()
    config = load_baseline_config(pins.uci_training_config)
    if select_uci_run(config) != pins.uci_run.path.resolve():
        raise SystemExit("served UCI run differs from the pinned UCI run")
    artifacts = load_academic_artifacts(str(pins.uci_training_config.resolve()))
    if artifacts.study_directory.resolve() != pins.uci_study.path.resolve():
        raise SystemExit("served UCI study differs from the pinned study")

    uci = AcademicService(pins.uci_training_config)
    home_credit = api.get_home_credit_service()

    roc = uci.roc()
    for curve in roc["curves"]:
        curve["points"] = downsample_curve(curve["points"], curve["knee"], ROC_POINTS)

    grid: dict[str, list[dict[str, Any]]] = {}
    for capacity in CAPACITY_STEPS:
        for row in uci.capacity_policy(capacity)["models"]:
            grid.setdefault(row["model"], []).append(row)
    reference = uci.capacity_policy(0.10)
    capacity_grid = {
        "capacities": list(CAPACITY_STEPS),
        "models": grid,
        "selection": reference["selection"],
        "note": reference["note"],
        "evaluation_split": reference["evaluation_split"],
        "test_status": reference["test_status"],
    }

    producers: dict[str, Callable[[], Any]] = {
        "overview.json": uci.overview,
        "metrics.json": uci.metrics,
        "roc.json": lambda: roc,
        "probabilities.json": uci.probability_distribution,
        "calibration.json": uci.calibration,
        "threshold-sweep-lightgbm.json": lambda: uci.threshold_sweep("lightgbm"),
        "threshold-sweep-logistic_regression.json": lambda: uci.threshold_sweep(
            "logistic_regression"
        ),
        "policy-capacity-grid.json": lambda: capacity_grid,
        "model-lab.json": uci.model_lab,
        "home-credit.json": home_credit.summary,
        "home-credit-academic.json": home_credit.academic_evidence,
        "home-credit-eda.json": home_credit.eda_report,
    }
    payloads = {name: produce() for name, produce in producers.items()}
    payloads["manifest.json"] = {
        "export_version": EXPORT_VERSION,
        "authorized_use": "academic_portfolio_presentation_only",
        "disclaimer": "Not approved for real credit decisions.",
        "content": "aggregate evidence only; no rows, identifiers or models",
        "final_test": {
            "uci": uci.final_test_status(),
            "home_credit": home_credit.final_test_status(),
        },
        "pins": {
            name: {
                "run_id": run.path.name,
                "verified_file": run.verify,
                "sha256": run.sha256,
            }
            for name, run in pins.runs().items()
        },
        "files": {
            name: {
                "bytes": len(canonical_json(payload)),
                "sha256": hashlib.sha256(canonical_json(payload)).hexdigest(),
            }
            for name, payload in sorted(payloads.items())
        },
    }
    return payloads


def write_payloads(payloads: dict[str, Any], output: Path) -> list[str]:
    """Write payloads and remove stale JSON files; return changed file names."""
    output.mkdir(parents=True, exist_ok=True)
    changed: list[str] = []
    for name, payload in sorted(payloads.items()):
        target = output / name
        data = canonical_json(payload)
        if not target.exists() or target.read_bytes() != data:
            target.write_bytes(data)
            changed.append(name)
    for stale in sorted(output.glob("*.json")):
        if stale.name not in payloads:
            stale.unlink()
            changed.append(stale.name)
    return changed


def check_payloads(payloads: dict[str, Any], output: Path) -> list[str]:
    """Return file names whose committed content differs from a fresh export."""
    expected = {name: canonical_json(payload) for name, payload in payloads.items()}
    present = {path.name for path in output.glob("*.json")}
    differences = [
        name
        for name, data in sorted(expected.items())
        if not (output / name).exists() or (output / name).read_bytes() != data
    ]
    differences += sorted(present - set(expected))
    return differences


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pins", type=Path, default=DEFAULT_PINS)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument(
        "--check",
        action="store_true",
        help="compare with the committed export instead of writing",
    )
    args = parser.parse_args(argv)
    payloads = build_payloads(args.pins)
    if args.check:
        differences = check_payloads(payloads, args.output)
        if differences:
            print("static evidence is stale: " + ", ".join(differences))
            return 1
        print(f"static evidence is current ({len(payloads)} files)")
        return 0
    changed = write_payloads(payloads, args.output)
    total = sum(len(canonical_json(payload)) for payload in payloads.values())
    print(
        f"exported {len(payloads)} files ({total / 1024:.1f} KB) to {args.output}; "
        f"changed: {', '.join(changed) or 'none'}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
