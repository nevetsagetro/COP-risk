"""Build cached Home Credit calibration and decision-quality evidence."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.decision_quality_v3 import decision_quality_report
from cop.evaluation.home_credit_v3 import report_contract


def run(benchmark: Path, snapshot: Path) -> dict[str, Any]:
    report = json.loads(benchmark.read_text(encoding="utf-8"))
    train = pd.read_parquet(snapshot / "train.parquet")
    validation = pd.read_parquet(snapshot / "validation.parquet")
    oof = pd.read_csv(benchmark.with_name("oof-predictions.csv"))
    validation_predictions = pd.read_csv(
        benchmark.with_name("validation-predictions.csv")
    )
    if not train["SK_ID_CURR"].equals(oof["SK_ID_CURR"]):
        raise ValueError("OOF IDs do not align with the v3 train snapshot")
    if not validation["SK_ID_CURR"].equals(validation_predictions["SK_ID_CURR"]):
        raise ValueError("validation IDs do not align with the v3 snapshot")

    models: dict[str, Any] = {}
    for name, payload in report["models"].items():
        if payload.get("status") != "available":
            continue
        models[name] = decision_quality_report(
            train["TARGET"].to_numpy(dtype=int),
            validation["TARGET"].to_numpy(dtype=int),
            oof[f"{name}_probability"].to_numpy(dtype=float),
            validation_predictions[f"{name}_probability"].to_numpy(dtype=float),
        )
    result = report_contract(
        reproducibility=report["reproducibility"],
        findings=[
            {
                "hypothesis": (
                    "The best ranking model is not automatically the best "
                    "calibrated or capacity policy."
                ),
                "decision": "report_ranking_calibration_and_capacity_separately",
                "models": list(models),
            }
        ],
    )
    result.update(
        {
            "models": models,
            "primary_metric": "average_precision",
            "source_benchmark": str(benchmark),
            "human_explanation": (
                "Calibration is fitted from train out-of-fold probabilities. "
                "Validation is used once to compare raw and calibrated decision "
                "quality; the final test remains unopened."
            ),
        }
    )
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--benchmark",
        type=Path,
        default=Path("runs/home-credit-static-v3/model-benchmark-v3.json"),
    )
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/decision-quality-v3.json"),
    )
    args = parser.parse_args()
    result = run(args.benchmark, args.snapshot)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    attach_source_hashes(
        result,
        args.snapshot,
        args.benchmark.parent,
        args.benchmark.name,
        "oof-predictions.csv",
        "validation-predictions.csv",
    )
    args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    print(f"created decision quality report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
