"""Compare cached Home Credit validation predictions with paired uncertainty."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.data.hashing import sha256_file
from cop.evaluation.uncertainty import validation_uncertainty


def compare(
    baseline_predictions: Path,
    challenger_predictions: Path,
    baseline_report: Path,
    challenger_report: Path,
    output: Path,
    *,
    model: str = "lightgbm",
    resamples: int = 500,
    seed: int = 42,
) -> None:
    baseline = pd.read_csv(baseline_predictions)
    challenger = pd.read_csv(challenger_predictions)
    probability_column = f"{model}_probability"
    required = {"SK_ID_CURR", "TARGET", probability_column}
    for path, frame in (
        (baseline_predictions, baseline),
        (challenger_predictions, challenger),
    ):
        missing = sorted(required - set(frame.columns))
        if missing:
            raise ValueError(f"{path} is missing columns: {missing}")
    joined = baseline[["SK_ID_CURR", "TARGET", probability_column]].merge(
        challenger[["SK_ID_CURR", "TARGET", probability_column]],
        on=["SK_ID_CURR", "TARGET"],
        how="outer",
        validate="one_to_one",
        suffixes=("_baseline", "_challenger"),
    )
    if joined.isna().any().any():
        raise ValueError("baseline and challenger validation rows do not align")
    uncertainty = validation_uncertainty(
        joined["TARGET"].to_numpy(),
        {
            "baseline": joined[f"{probability_column}_baseline"].to_numpy(),
            "challenger": joined[f"{probability_column}_challenger"].to_numpy(),
        },
        resamples=resamples,
        seed=seed,
    )
    comparison = uncertainty["comparisons"][0]
    delta_ci = [
        -comparison["paired_delta_ci_95"][1],
        -comparison["paired_delta_ci_95"][0],
    ]
    payload: dict[str, Any] = {
        "report_version": 1,
        "status": "available",
        "authorized_use": "academic_static_benchmark_only",
        "model": model,
        "baseline_feature_version": json.loads(baseline_report.read_text())[
            "feature_version"
        ],
        "challenger_feature_version": json.loads(challenger_report.read_text())[
            "feature_version"
        ],
        "evaluation_split": "validation",
        "primary_metric": "average_precision",
        "test_status": "unopened",
        "method": uncertainty["method"],
        "resamples": resamples,
        "seed": seed,
        "baseline": uncertainty["models"]["baseline"],
        "challenger": uncertainty["models"]["challenger"],
        "paired_challenger_minus_baseline": {
            "point": -comparison["point_delta_left_minus_right"],
            "ci_95": delta_ci,
            "probability_challenger_better": 1.0
            - comparison["paired_probability_left_better"],
            "verdict": (
                "challenger_supported"
                if delta_ci[0] > 0
                else "baseline_supported"
                if delta_ci[1] < 0
                else "not_conclusive"
            ),
        },
        "source_hashes": {
            "baseline_report": sha256_file(baseline_report),
            "baseline_predictions": sha256_file(baseline_predictions),
            "challenger_report": sha256_file(challenger_report),
            "challenger_predictions": sha256_file(challenger_predictions),
        },
        "human_explanation": (
            "The challenger is compared on exactly the same validation applications. "
            "The paired interval describes uncertainty in the ranking difference; "
            "it does not open or estimate performance on the final test."
        ),
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline-predictions", type=Path, required=True)
    parser.add_argument("--challenger-predictions", type=Path, required=True)
    parser.add_argument("--baseline-report", type=Path, required=True)
    parser.add_argument("--challenger-report", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--model", default="lightgbm")
    parser.add_argument("--resamples", type=int, default=500)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    compare(
        args.baseline_predictions,
        args.challenger_predictions,
        args.baseline_report,
        args.challenger_report,
        args.output,
        model=args.model,
        resamples=args.resamples,
        seed=args.seed,
    )


if __name__ == "__main__":
    main()
