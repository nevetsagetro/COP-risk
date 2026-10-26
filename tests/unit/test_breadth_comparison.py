from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from scripts.compare_home_credit_breadth import compare_breadth


def test_breadth_comparison_preserves_paired_validation_rows(tmp_path: Path) -> None:
    baseline_run = tmp_path / "baseline"
    breadth_run = tmp_path / "breadth"
    baseline_run.mkdir()
    (breadth_run / "benchmarks").mkdir(parents=True)
    baseline_manifest = tmp_path / "baseline-manifest.json"
    breadth_manifest = tmp_path / "breadth-manifest.json"
    baseline_manifest.write_text("{}\n", encoding="utf-8")
    breadth_manifest.write_text("{}\n", encoding="utf-8")

    target = [0, 1] * 5
    baseline = pd.DataFrame({"SK_ID_CURR": range(10), "TARGET": target})
    for index, model in enumerate(
        ("logistic_regression", "lightgbm", "xgboost", "catboost")
    ):
        baseline[f"{model}_probability"] = [
            0.1 + (0.1 * index) if value == 0 else 0.2 + (0.1 * index)
            for value in target
        ]
    baseline.to_csv(baseline_run / "validation-predictions.csv", index=False)
    for model in ("logistic_regression", "lightgbm", "xgboost", "catboost"):
        model_dir = breadth_run / "benchmarks" / model
        model_dir.mkdir()
        candidate = baseline[["SK_ID_CURR", "TARGET", f"{model}_probability"]].copy()
        candidate[f"{model}_probability"] += 0.01
        candidate.to_csv(model_dir / "validation-predictions.csv", index=False)

    output = tmp_path / "comparison.json"
    compare_breadth(
        baseline_run,
        breadth_run,
        output,
        baseline_manifest=baseline_manifest,
        breadth_manifest=breadth_manifest,
        resamples=20,
        seed=42,
    )

    report = json.loads(output.read_text(encoding="utf-8"))
    assert report["status"] == "available"
    assert report["test_status"] == "unopened"
    assert set(report["models"]) == {
        "logistic_regression",
        "lightgbm",
        "xgboost",
        "catboost",
    }
    assert all(
        result["paired_delta"]["verdict"] == "not_conclusive"
        for result in report["models"].values()
    )
