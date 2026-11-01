"""Build cached Home Credit error and permitted-segment evidence."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.error_analysis_v3 import error_segment_report
from cop.evaluation.home_credit_v3 import report_contract


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--ensemble",
        type=Path,
        default=Path("runs/home-credit-static-v3/ensemble-v3.json"),
    )
    parser.add_argument("--predictions", type=Path)
    parser.add_argument("--probability-column", default="blend_probability")
    parser.add_argument("--model", default="lightgbm_xgboost_oof_blend")
    parser.add_argument("--capacity", type=float)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/error-analysis-v3.json"),
    )
    args = parser.parse_args()
    ensemble = json.loads(args.ensemble.read_text(encoding="utf-8"))
    train = pd.read_parquet(args.snapshot / "train.parquet")
    validation = pd.read_parquet(args.snapshot / "validation.parquet")
    predictions_path = args.predictions or args.ensemble.with_name(
        "validation-predictions-with-blend.csv"
    )
    predictions = pd.read_csv(predictions_path)
    probability = predictions[args.probability_column].to_numpy(dtype=float)
    threshold = 0.5
    if args.capacity is not None:
        if not 0 < args.capacity <= 1:
            raise ValueError("capacity must be greater than zero and at most one")
        reviewed = max(1, int(np.ceil(probability.size * args.capacity)))
        threshold = float(np.sort(probability)[::-1][reviewed - 1])
    evidence = error_segment_report(train, validation, probability, threshold=threshold)
    result = report_contract(
        reproducibility=ensemble["reproducibility"],
        findings=[
            {
                "hypothesis": (
                    "Aggregate errors may concentrate in permitted observable segments."
                ),
                "decision": "inspect_errors_without_protected_inputs",
                "model": args.model,
                "operating_point": (
                    f"capacity_{args.capacity:.0%}"
                    if args.capacity
                    else "threshold_0.5"
                ),
            }
        ],
    )
    result.update(
        {
            "model": args.model,
            "evidence": evidence,
            "probability_column": args.probability_column,
        }
    )
    attach_source_hashes(
        result,
        args.snapshot,
        args.ensemble.parent,
        args.ensemble.name,
        predictions_path.name,
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    print(f"created error analysis report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
