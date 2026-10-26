#!/usr/bin/env python3
"""Compare cached Home Credit feature breadth without retraining."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.data.hashing import sha256_file
from cop.evaluation.uncertainty import validation_uncertainty

MODELS = ("logistic_regression", "lightgbm", "xgboost", "catboost")


def _load_prediction(path: Path, model: str) -> pd.DataFrame:
    frame = pd.read_csv(path)
    columns = {"SK_ID_CURR", "TARGET", f"{model}_probability"}
    missing = columns.difference(frame.columns)
    if missing:
        raise ValueError(f"{path} is missing columns: {sorted(missing)}")
    return frame[["SK_ID_CURR", "TARGET", f"{model}_probability"]]


def compare_breadth(
    baseline_run: Path,
    breadth_run: Path,
    output: Path,
    *,
    baseline_manifest: Path,
    breadth_manifest: Path,
    resamples: int,
    seed: int,
) -> None:
    baseline = pd.read_csv(baseline_run / "validation-predictions.csv")
    if not {"SK_ID_CURR", "TARGET"}.issubset(baseline.columns):
        raise ValueError("baseline validation predictions need ID and TARGET")

    prediction_frames: dict[str, pd.DataFrame] = {}
    for model in MODELS:
        baseline_probability = f"{model}_probability"
        if baseline_probability not in baseline.columns:
            raise ValueError(f"baseline is missing {baseline_probability}")
        candidate = _load_prediction(
            breadth_run / "benchmarks" / model / "validation-predictions.csv",
            model,
        )
        candidate = candidate.rename(
            columns={f"{model}_probability": "breadth_probability"}
        )
        joined = baseline[["SK_ID_CURR", "TARGET", baseline_probability]].merge(
            candidate, on=["SK_ID_CURR", "TARGET"], how="outer", validate="one_to_one"
        )
        if joined.isna().any().any():
            raise ValueError(f"validation rows do not align for {model}")
        prediction_frames[model] = joined

    target = prediction_frames[MODELS[0]]["TARGET"].to_numpy()
    predictions: dict[str, Any] = {}
    for model, frame in prediction_frames.items():
        predictions[f"baseline:{model}"] = frame[f"{model}_probability"].to_numpy()
        predictions[f"breadth:{model}"] = frame["breadth_probability"].to_numpy()
    uncertainty = validation_uncertainty(
        target, predictions, seed=seed, resamples=resamples
    )

    model_results: dict[str, Any] = {}
    for model in MODELS:
        base = uncertainty["models"][f"baseline:{model}"]
        broad = uncertainty["models"][f"breadth:{model}"]
        comparison = next(
            item
            for item in uncertainty["comparisons"]
            if item["left"] == f"baseline:{model}"
            and item["right"] == f"breadth:{model}"
        )
        baseline_delta_ci = comparison["paired_delta_ci_95"]
        breadth_delta_ci = [-baseline_delta_ci[1], -baseline_delta_ci[0]]
        breadth_point_delta = -comparison["point_delta_left_minus_right"]
        breadth_probability = 1.0 - comparison["paired_probability_left_better"]
        breadth_verdict = (
            "breadth_supported"
            if breadth_delta_ci[0] > 0
            else "baseline_supported"
            if breadth_delta_ci[1] < 0
            else "not_conclusive"
        )
        model_results[model] = {
            "baseline": base,
            "breadth": broad,
            "paired_delta": {
                "point": breadth_point_delta,
                "ci_95": breadth_delta_ci,
                "probability_breadth_better": breadth_probability,
                "verdict": breadth_verdict,
            },
        }

    output.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "report_version": 1,
        "status": "available",
        "authorized_use": "academic_static_benchmark_only",
        "feature_versions": {"baseline": "features-v3", "breadth": "features-v5"},
        "fit_split": "train",
        "evaluation_split": "validation",
        "primary_metric": "average_precision",
        "test_status": "unopened",
        "method": uncertainty["method"],
        "resamples": resamples,
        "seed": seed,
        "human_explanation": (
            "The breadth candidate adds leakage-safe aggregates from bureau_balance, "
            "POS_CASH_balance and credit_card_balance. Paired deltas reuse the same "
            "validation applications, so an interval crossing zero is not evidence "
            "that the wider history improved ranking."
        ),
        "models": model_results,
        "source_hashes": {
            "baseline_manifest": sha256_file(baseline_manifest),
            "baseline_validation_predictions": sha256_file(
                baseline_run / "validation-predictions.csv"
            ),
            "breadth_manifest": sha256_file(breadth_manifest),
            **{
                f"breadth_{model}_validation_predictions": sha256_file(
                    breadth_run / "benchmarks" / model / "validation-predictions.csv"
                )
                for model in MODELS
            },
        },
    }
    output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--baseline-run", type=Path, required=True)
    parser.add_argument("--breadth-run", type=Path, required=True)
    parser.add_argument("--baseline-manifest", type=Path, required=True)
    parser.add_argument("--breadth-manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--resamples", type=int, default=250)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    compare_breadth(
        args.baseline_run,
        args.breadth_run,
        args.output,
        baseline_manifest=args.baseline_manifest,
        breadth_manifest=args.breadth_manifest,
        resamples=args.resamples,
        seed=args.seed,
    )


if __name__ == "__main__":
    main()
