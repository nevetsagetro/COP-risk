"""Fold-safe resampling comparison for the Home Credit v3 candidate."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from cop.data.hashing import sha256_file
from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.home_credit_v3 import report_contract, reproducibility_metadata
from cop.evaluation.model_benchmark_v3 import _build_model, _cv
from cop.training.home_credit import (
    HOME_CREDIT_EXPERIMENT_SEED,
    load_static_development_data,
)


def run_resampling_comparison(
    snapshot_directory: Path,
    benchmark_report_path: Path,
    *,
    folds: int = 3,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
) -> dict[str, Any]:
    """Compare fixed LightGBM parameters with and without SMOTE-Tomek."""
    snapshot_directory = snapshot_directory.resolve(strict=True)
    benchmark_report = json.loads(benchmark_report_path.read_text(encoding="utf-8"))
    lightgbm = benchmark_report["models"]["lightgbm"]
    if lightgbm.get("status") != "available":
        raise ValueError("cached LightGBM benchmark is unavailable")
    data = load_static_development_data(snapshot_directory)
    manifest = json.loads(
        (snapshot_directory / "manifest.json").read_text(encoding="utf-8")
    )
    parameters = dict(lightgbm["parameters"])
    validation_features = data.validation.loc[:, list(data.feature_columns)]
    validation_target = data.validation["TARGET"].to_numpy(dtype="int64")
    variants: dict[str, Any] = {}
    for name in ("none", "smote_tomek"):
        variant_parameters = {**parameters, "resampling": name}
        cv_result, _ = _cv(
            data,
            "lightgbm",
            variant_parameters,
            folds=folds,
            seed=seed,
        )
        model = _build_model(data, "lightgbm", variant_parameters, seed=seed)
        model.fit(
            data.train.loc[:, list(data.feature_columns)],
            data.train["TARGET"].to_numpy(dtype="int64"),
        )
        probability = model.predict_proba(validation_features)[:, 1]
        variants[name] = {
            "parameters": variant_parameters,
            "cross_validation": cv_result["cross_validation"],
            "cross_validation_std": cv_result["cross_validation_std"],
            "validation": binary_classification_metrics(validation_target, probability),
        }
    baseline = variants["none"]
    challenger = variants["smote_tomek"]
    report = report_contract(
        reproducibility=reproducibility_metadata(
            dataset_fingerprint=sha256_file(snapshot_directory / "manifest.json"),
            feature_version=str(manifest.get("feature_version", "features-v3")),
            split_seed=int(manifest.get("split_seed", 42)),
            experiment_seed=seed,
            cross_validation_folds=folds,
            model_family="lightgbm_resampling_comparison",
        ),
        findings=[
            {
                "hypothesis": (
                    "SMOTE-Tomek may improve minority ranking when fitted inside "
                    "each train fold."
                ),
                "decision": (
                    "smote_tomek_improves_validation_ap"
                    if challenger["validation"]["average_precision"]
                    > baseline["validation"]["average_precision"]
                    else "keep_default_without_smote_tomek"
                ),
                "selection_rule": (
                    "fixed LightGBM parameters from cached train-CV benchmark"
                ),
            }
        ],
    )
    report.update(
        {
            "status": "available",
            "feature_version": manifest.get("feature_version", "features-v3"),
            "model": "lightgbm",
            "variants": variants,
            "human_explanation": (
                "Both variants use the same selected LightGBM parameters. The only "
                "change is whether SMOTE-Tomek is fitted after preprocessing inside "
                "each training fold; validation is evaluated once after the fixed "
                "comparison and the final test remains unopened."
            ),
        }
    )
    return report


def write_resampling_comparison(
    snapshot_directory: Path,
    benchmark_report_path: Path,
    output: Path,
    *,
    folds: int = 3,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
) -> Path:
    report = run_resampling_comparison(
        snapshot_directory,
        benchmark_report_path,
        folds=folds,
        seed=seed,
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    attach_source_hashes(
        report,
        snapshot_directory,
        output.parent,
        benchmark_report_path.name,
    )
    output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output
