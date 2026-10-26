"""Merge isolated multi-seed stability reports without rerunning models."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from cop.evaluation.artifacts import (
    attach_source_hashes,
    source_hashes_match,
)

MODEL_NAMES = ("lightgbm", "xgboost", "catboost")


def merge_stability(
    run: Path,
    snapshot: Path,
    output: Path,
    models: tuple[str, ...] = MODEL_NAMES,
) -> Path:
    """Combine model-specific reports and preserve their evidence contract."""
    reports: dict[str, dict[str, Any]] = {}
    for model in models:
        path = run / "stability" / f"{model}.json"
        if not path.is_file():
            raise FileNotFoundError(f"missing stability report: {path}")
        payload = json.loads(path.read_text(encoding="utf-8"))
        if payload.get("test_status") != "unopened":
            raise ValueError(f"stability report opened test evidence: {path}")
        if not source_hashes_match(payload, snapshot, run):
            raise ValueError(f"stability source hashes do not match: {path}")
        model_payload = payload.get("models", {}).get(model)
        if not isinstance(model_payload, dict):
            raise ValueError(f"stability report does not contain {model}: {path}")
        reports[model] = model_payload

    first = json.loads(
        (run / "stability" / f"{models[0]}.json").read_text(encoding="utf-8")
    )
    result: dict[str, Any] = {
        "test_status": "unopened",
        "reproducibility": first["reproducibility"],
        "models": reports,
        "seed_count": first.get("seed_count"),
        "primary_metric": first.get("primary_metric", "average_precision"),
        "findings": [
            {
                "hypothesis": (
                    "Selected model parameters remain comparable across fold seeds."
                ),
                "decision": "report_each_heavy_model_in_an_isolated_stage",
                "models": list(models),
            }
        ],
    }
    attach_source_hashes(
        result,
        snapshot,
        run,
        *(f"stability/{model}.json" for model in models),
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    parser.add_argument("--snapshot", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--model", choices=MODEL_NAMES, action="append", dest="models")
    args = parser.parse_args()
    merge_stability(
        args.run,
        args.snapshot,
        args.output,
        tuple(args.models) if args.models else MODEL_NAMES,
    )
    print(f"created merged stability report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
