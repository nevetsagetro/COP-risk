"""Build a cached OOF LightGBM/XGBoost ensemble report."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.ensemble_v3 import evaluate_blend, select_blend_weight
from cop.evaluation.home_credit_v3 import report_contract


def run(
    benchmark: Path, snapshot: Path
) -> tuple[dict[str, Any], pd.DataFrame, pd.DataFrame]:
    benchmark_report = json.loads(benchmark.read_text(encoding="utf-8"))
    train = pd.read_parquet(snapshot / "train.parquet")
    validation = pd.read_parquet(snapshot / "validation.parquet")
    oof = pd.read_csv(benchmark.with_name("oof-predictions.csv"))
    validation_predictions = pd.read_csv(
        benchmark.with_name("validation-predictions.csv")
    )
    selection = select_blend_weight(
        train["TARGET"].to_numpy(dtype=int),
        oof["lightgbm_probability"].to_numpy(dtype=float),
        oof["xgboost_probability"].to_numpy(dtype=float),
    )
    selected_weight = float(selection["selected"]["lightgbm_weight"])
    validation_result = evaluate_blend(
        validation["TARGET"].to_numpy(dtype=int),
        validation_predictions["lightgbm_probability"].to_numpy(dtype=float),
        validation_predictions["xgboost_probability"].to_numpy(dtype=float),
        lightgbm_weight=selected_weight,
    )
    oof_probability = (
        selected_weight * oof["lightgbm_probability"]
        + (1.0 - selected_weight) * oof["xgboost_probability"]
    )
    validation_probability = (
        selected_weight * validation_predictions["lightgbm_probability"]
        + (1.0 - selected_weight) * validation_predictions["xgboost_probability"]
    )
    oof = oof.assign(blend_probability=oof_probability)
    validation_predictions = validation_predictions.assign(
        blend_probability=validation_probability
    )
    result = report_contract(
        reproducibility=benchmark_report["reproducibility"],
        findings=[
            {
                "hypothesis": (
                    "LightGBM and XGBoost may make complementary ranking errors."
                ),
                "decision": "accept_only_if_validation_evidence_improves",
                "selection_source": "train_oof_average_precision",
            }
        ],
    )
    result.update(
        {
            "models": {
                "lightgbm": benchmark_report["models"]["lightgbm"],
                "xgboost": benchmark_report["models"]["xgboost"],
                "blend": {
                    "status": "available",
                    "selection": selection,
                    "validation": validation_result,
                },
            },
            "primary_metric": "average_precision",
            "human_explanation": (
                "The blend weight is selected from train out-of-fold probabilities. "
                "The chosen mixture is then evaluated once on validation; no test "
                "probability is produced."
            ),
        }
    )
    return result, oof, validation_predictions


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
        default=Path("runs/home-credit-static-v3/ensemble-v3.json"),
    )
    args = parser.parse_args()
    result, oof, validation = run(args.benchmark, args.snapshot)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    attach_source_hashes(
        result,
        args.snapshot,
        args.output.parent,
        args.benchmark.name,
        "oof-predictions.csv",
        "validation-predictions.csv",
    )
    args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    oof.to_csv(args.output.with_name("oof-predictions-with-blend.csv"), index=False)
    validation.to_csv(
        args.output.with_name("validation-predictions-with-blend.csv"), index=False
    )
    print(f"created v3 ensemble report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
