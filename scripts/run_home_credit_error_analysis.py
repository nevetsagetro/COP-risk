"""Build cached Home Credit error and permitted-segment evidence."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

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
    predictions = pd.read_csv(
        args.ensemble.with_name("validation-predictions-with-blend.csv")
    )
    blend_probability = predictions["blend_probability"].to_numpy(dtype=float)
    evidence = error_segment_report(train, validation, blend_probability)
    result = report_contract(
        reproducibility=ensemble["reproducibility"],
        findings=[
            {
                "hypothesis": (
                    "Aggregate errors may concentrate in permitted observable segments."
                ),
                "decision": "inspect_errors_without_protected_inputs",
                "model": "lightgbm_xgboost_oof_blend",
            }
        ],
    )
    result.update(
        {
            "model": "lightgbm_xgboost_oof_blend",
            "evidence": evidence,
        }
    )
    attach_source_hashes(
        result,
        args.snapshot,
        args.ensemble.parent,
        args.ensemble.name,
        "validation-predictions-with-blend.csv",
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    print(f"created error analysis report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
