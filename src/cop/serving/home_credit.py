"""Read-only serving facade for the materialized static Home Credit reports."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, cast

import pandas as pd

from cop.data.hashing import sha256_file
from cop.data.home_credit import (
    HOME_CREDIT_FEATURE_VERSION_V0,
    HOME_CREDIT_SPLIT_SEED,
)
from cop.evaluation.artifacts import source_hashes_match
from cop.evaluation.calibration import calibration_bins
from cop.serving.evidence_status import (
    HOME_CREDIT_CLAIM_FILE,
    TestStatus,
    final_test_status,
)
from cop.training.home_credit import HOME_CREDIT_EXPERIMENT_SEED


def _json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"expected JSON object: {path}")
    return cast(dict[str, Any], value)


class HomeCreditService:
    """Expose cached local reports; this service never trains or opens test."""

    def __init__(
        self,
        snapshot_directory: Path,
        run_directory: Path,
        comparison_snapshot_directory: Path | None = None,
        comparison_run_directory: Path | None = None,
        v3_snapshot_directory: Path | None = None,
        v3_run_directory: Path | None = None,
        v4_snapshot_directory: Path | None = None,
        v4_run_directory: Path | None = None,
        v5_snapshot_directory: Path | None = None,
        v5_run_directory: Path | None = None,
        v6_snapshot_directory: Path | None = None,
        v6_run_directory: Path | None = None,
    ) -> None:
        self._snapshot_directory = snapshot_directory.resolve()
        self._run_directory = run_directory.resolve()
        self._comparison_snapshot_directory = (
            comparison_snapshot_directory.resolve()
            if comparison_snapshot_directory is not None
            else None
        )
        self._comparison_run_directory = (
            comparison_run_directory.resolve()
            if comparison_run_directory is not None
            else None
        )
        self._v3_snapshot_directory = (
            v3_snapshot_directory.resolve()
            if v3_snapshot_directory is not None
            else None
        )
        self._v3_run_directory = (
            v3_run_directory.resolve() if v3_run_directory is not None else None
        )
        self._v4_snapshot_directory = (
            v4_snapshot_directory.resolve()
            if v4_snapshot_directory is not None
            else None
        )
        self._v4_run_directory = (
            v4_run_directory.resolve() if v4_run_directory is not None else None
        )
        self._v5_snapshot_directory = (
            v5_snapshot_directory.resolve()
            if v5_snapshot_directory is not None
            else None
        )
        self._v5_run_directory = (
            v5_run_directory.resolve() if v5_run_directory is not None else None
        )
        self._v6_snapshot_directory = (
            v6_snapshot_directory.resolve()
            if v6_snapshot_directory is not None
            else None
        )
        self._v6_run_directory = (
            v6_run_directory.resolve() if v6_run_directory is not None else None
        )

    def final_test_status(self) -> TestStatus:
        """Return the dataset-level final-test state from the claim file."""
        return final_test_status(self._v6_run_directory, HOME_CREDIT_CLAIM_FILE)

    def _final_test_evidence(self) -> dict[str, Any]:
        """Expose the one-shot final report only when its hashes still match.

        ``test_status`` always reflects the claim file: a missing or stale report
        never turns a consumed test back into an unopened one.
        """
        evidence = self._final_test_report()
        evidence["test_status"] = self.final_test_status()
        return evidence

    def _final_test_report(self) -> dict[str, Any]:
        if self._v6_snapshot_directory is None or self._v6_run_directory is None:
            return {"status": "unavailable", "test_status": "unopened"}
        report_path = self._v6_run_directory / "final-test-report.json"
        if not report_path.is_file():
            return {
                "status": "unavailable",
                "test_status": "unopened",
                "reason": (
                    "The pre-registered final Home Credit evaluation has not "
                    "been opened."
                ),
            }
        report = _json(report_path)
        hashes = report.get("source_hashes", {})
        expected = {
            "snapshot/manifest.json": self._v6_snapshot_directory / "manifest.json",
            "snapshot/test.parquet": self._v6_snapshot_directory / "test.parquet",
        }
        if any(
            hashes.get(name) != sha256_file(path) for name, path in expected.items()
        ):
            return {
                "status": "unavailable",
                "test_status": "unopened",
                "reason": (
                    "The final report source hashes no longer match the local "
                    "artifacts."
                ),
            }
        return report

    def summary(self) -> dict[str, Any]:
        manifest = _json(self._snapshot_directory / "manifest.json")
        baseline = _json(self._run_directory / "results.json")
        model_lab = _json(self._run_directory.parent / "model-lab-results.json")
        policy = _json(self._run_directory.parent / "policy-results.json")
        final_test = self._final_test_evidence()
        models = []
        for name, result in cast(dict[str, Any], baseline["models"]).items():
            selected = cast(dict[str, Any], model_lab["models"][name])
            candidates = cast(list[dict[str, Any]], selected["candidates"])
            chosen = next(
                candidate for candidate in candidates if candidate["selected"]
            )
            validation = cast(dict[str, Any], result["validation"])
            models.append(
                {
                    "model": name,
                    "validation": validation,
                    "selected_trial": chosen["trial_id"],
                    "selected_parameters": chosen["parameters"],
                    "cv_average_precision": chosen["cross_validation"][
                        "average_precision"
                    ],
                    "cv_average_precision_std": chosen["cross_validation_std"][
                        "average_precision"
                    ],
                }
            )
        return {
            "dataset": "Home Credit Default Risk",
            "authorized_use": "academic_static_benchmark_only",
            "test_status": final_test.get("test_status", "unopened"),
            "final_test": {
                "status": final_test.get("status", "unavailable"),
                "test_status": final_test.get("test_status", "unopened"),
                "candidate_model": final_test.get("candidate_model"),
                "metrics": final_test.get("metrics"),
                "human_explanation": final_test.get("human_explanation"),
            },
            "snapshot": {
                "rows": manifest["rows"],
                "features": len(manifest["model_features"]),
                "train_rows": manifest["files"]["train"]["rows"],
                "validation_rows": manifest["files"]["validation"]["rows"],
                "test_rows": manifest["files"]["test"]["rows"],
                "split_strategy": manifest["static_split_strategy"],
            },
            "models": models,
            "policy": policy,
            "limitation": baseline["static_limitation"],
            "note": (
                "Static academic benchmark only. No temporal stability, champion, "
                "production, or real-credit claim is made."
            ),
        }

    def eda_report(self) -> dict[str, Any]:
        """Expose the cached EDA report without inspecting data at request time."""
        report_path = self._run_directory.parent / "eda-report.json"
        if not report_path.exists():
            raise FileNotFoundError(
                "The Home Credit EDA report has not been materialized"
            )
        report = _json(report_path)
        # The EDA artifact records whether it read the test split itself; the
        # top-level status describes the dataset's final test, like every other
        # payload.
        report["artifact_test_status"] = report.get("test_status", "unopened")
        report["test_status"] = self.final_test_status()
        return report

    def academic_evidence(self) -> dict[str, Any]:
        """Expose the cached evidence chain used by the Home Credit story."""
        manifest = _json(self._snapshot_directory / "manifest.json")
        baseline = _json(self._run_directory / "results.json")
        model_lab = _json(self._run_directory.parent / "model-lab-results.json")
        policy = _json(self._run_directory.parent / "policy-results.json")
        representation_root = (
            self._comparison_run_directory.parent
            if self._comparison_run_directory is not None
            else self._run_directory.parent
        )
        representation_path = representation_root / "model-representation.json"
        model_representation = (
            _json(representation_path)
            if representation_path.exists()
            else {
                "status": "unavailable",
                "reason": (
                    "Artifact-backed model representation has not been materialized."
                ),
                "test_status": "unopened",
            }
        )
        validation_predictions = pd.read_csv(
            self._run_directory / "validation-predictions.csv"
        )
        final_test = self._final_test_evidence()

        feature_columns = [str(value) for value in manifest["model_features"]]
        feature_groups = [
            {
                "id": "application",
                "label": "Application data",
                "source_tables": ["application_train.csv"],
                "features": [
                    feature
                    for feature in feature_columns
                    if not feature.startswith(("BUREAU_", "PREVIOUS_", "INSTALLMENT_"))
                ],
                "explanation": (
                    "Values supplied by the application table at the static snapshot."
                ),
            },
            {
                "id": "bureau",
                "label": "Bureau aggregates",
                "source_tables": ["bureau.csv"],
                "features": [
                    feature
                    for feature in feature_columns
                    if feature.startswith("BUREAU_")
                ],
                "explanation": "Counts and balances aggregated from the bureau table.",
            },
            {
                "id": "previous_application",
                "label": "Previous application aggregates",
                "source_tables": ["previous_application.csv"],
                "features": [
                    feature
                    for feature in feature_columns
                    if feature.startswith("PREVIOUS_")
                ],
                "explanation": (
                    "Historical application counts and amounts aggregated per entity."
                ),
            },
            {
                "id": "installments",
                "label": "Installment payment aggregates",
                "source_tables": ["installments_payments.csv"],
                "features": [
                    feature
                    for feature in feature_columns
                    if feature.startswith("INSTALLMENT_")
                ],
                "explanation": (
                    "Payment count, lateness, shortfall, and amount aggregates."
                ),
            },
        ]

        model_evidence: list[dict[str, Any]] = []
        iterations: list[dict[str, Any]] = []
        for name, payload in cast(dict[str, Any], model_lab["models"]).items():
            candidates = cast(list[dict[str, Any]], payload["candidates"])
            validation = cast(dict[str, Any], baseline["models"][name]["validation"])
            selected = next(
                candidate for candidate in candidates if candidate["selected"]
            )
            baseline_candidate = candidates[0]
            model_evidence.append(
                {
                    "model": name,
                    "selected_trial": selected["trial_id"],
                    "selected_parameters": selected["parameters"],
                    "validation": validation,
                    "selected_validation": payload["selected_validation"],
                    "candidates": candidates,
                    "iteration_comparison": {
                        "baseline_trial": baseline_candidate["trial_id"],
                        "selected_trial": selected["trial_id"],
                        "baseline_average_precision": baseline_candidate[
                            "cross_validation"
                        ]["average_precision"],
                        "selected_average_precision": selected["cross_validation"][
                            "average_precision"
                        ],
                        "average_precision_delta": selected["cross_validation"][
                            "average_precision"
                        ]
                        - baseline_candidate["cross_validation"]["average_precision"],
                        "selection_basis": "train cross-validation Average Precision",
                    },
                }
            )
            for candidate in candidates:
                iterations.append(
                    {
                        "model": name,
                        "iteration_id": candidate["trial_id"],
                        "stage": "selected_candidate"
                        if candidate["selected"]
                        else "candidate",
                        "selected": candidate["selected"],
                        "rank": candidate["rank"],
                        "parameters": candidate["parameters"],
                        "fit_split": "train",
                        "selection_evaluation": (
                            "3-fold stratified cross-validation on train"
                        ),
                        "primary_metric": "average_precision",
                        "cross_validation": candidate["cross_validation"],
                        "cross_validation_std": candidate["cross_validation_std"],
                        "validation": payload["selected_validation"]
                        if candidate["selected"]
                        else None,
                    }
                )

        class_counts = {
            str(key): int(value) for key, value in manifest["class_counts"].items()
        }
        total_rows = int(manifest["rows"])
        policy_models = cast(dict[str, Any], policy["models"])
        lightgbm_policy = cast(list[dict[str, Any]], policy_models["lightgbm"])
        validation_prevalence = float(lightgbm_policy[0]["prevalence"])
        feature_version = str(
            manifest.get("feature_version", HOME_CREDIT_FEATURE_VERSION_V0)
        )
        split_seed = int(manifest.get("split_seed", HOME_CREDIT_SPLIT_SEED))
        experiment_seed = int(
            baseline.get("experiment_seed", HOME_CREDIT_EXPERIMENT_SEED)
        )
        cv_folds = int(model_lab["folds"])
        calibration_models = []
        for name in ("logistic_regression", "lightgbm"):
            calibration_models.append(
                {
                    "model": name,
                    "points": calibration_bins(
                        validation_predictions["TARGET"].to_numpy(),
                        validation_predictions[f"{name}_probability"].to_numpy(),
                        bins=10,
                    ),
                }
            )
        evidence: dict[str, Any] = {
            "dataset": {
                "name": "Home Credit Default Risk",
                "dataset_id": manifest["dataset_id"],
                "source_tables": manifest["source_tables"],
                "target": manifest["target"],
                "entity_key": manifest["entity_key"],
                "rows": total_rows,
                "class_counts": class_counts,
                "overall_prevalence": class_counts.get("1", 0) / total_rows,
                "validation_prevalence": validation_prevalence,
                "authorized_use": manifest["authorized_use"],
                "temporal_status": manifest["temporal_status"],
            },
            "evidence_boundary": {
                "fit_split": baseline["fit_split"],
                "selection_split": model_lab["selection_split"],
                "evaluation_split": baseline["evaluation_split"],
                "test_status": final_test.get("test_status", baseline["test_status"]),
                "split_strategy": manifest["static_split_strategy"],
                "split_rows": manifest["split_rows"],
            },
            "reproducibility": {
                "feature_version": feature_version,
                "dataset_fingerprint": manifest["logical_sha256"],
                "split_seed": split_seed,
                "experiment_seed": experiment_seed,
                "cross_validation_folds": cv_folds,
                "split_strategy": manifest["static_split_strategy"],
                "human_explanation": (
                    "The seed makes the split and experiment repeatable; it does "
                    "not make the model more accurate. Confidence comes from "
                    "checking whether the result remains stable across folds and "
                    "future seeds."
                ),
            },
            "feature_groups": feature_groups,
            "audit_only": {
                "columns": manifest["audit_only_columns"],
                "explanation": (
                    "Separated from model inputs and not used as decision features."
                ),
            },
            "models": model_evidence,
            "iterations": iterations,
            "classical_benchmark": self._classical_benchmark(),
            "deep_learning": self._deep_learning_benchmark(),
            "model_representation": model_representation,
            "v3_model_improvement": self._v3_model_improvement(),
            "v4_feature_improvement": self._v4_feature_improvement(),
            "v5_breadth_improvement": self._v5_breadth_improvement(),
            "v6_tuning_improvement": self._v6_tuning_improvement(),
            "policy": {
                "capacities": policy["capacities"],
                "models": policy["models"],
                "test_status": policy["test_status"],
            },
            "final_test": {
                "status": final_test.get("status", "unavailable"),
                "test_status": final_test.get("test_status", "unopened"),
                "candidate_model": final_test.get("candidate_model"),
                "metrics": final_test.get("metrics"),
                "feature_version": final_test.get("feature_version"),
                "human_explanation": final_test.get("human_explanation"),
            },
            "calibration": {
                "status": "available",
                "split": "validation",
                "bins": 10,
                "models": calibration_models,
                "reason": (
                    "Bins are computed from cached validation probabilities; the "
                    "final test remains unopened."
                ),
            },
            "interpretation": {
                "average_precision": (
                    "Ranks positive target cases above negative cases, with more "
                    "weight on precision when positives are uncommon."
                ),
                "roc_auc": (
                    "Measures ranking separation across thresholds; it is not a "
                    "probability of default."
                ),
                "brier_score": "Measures squared probability error; lower is better.",
                "precision_at_capacity": (
                    "Among reviewed cases, the fraction matching the observed target."
                ),
                "recall_at_capacity": (
                    "Among observed target-positive cases, the fraction found by "
                    "the review budget."
                ),
                "static_warning": baseline["static_limitation"],
            },
            "future_iteration_contract": {
                "required_fields": [
                    "iteration_id",
                    "model",
                    "parameters",
                    "fit_split",
                    "primary_metric",
                    "validation",
                    "decision",
                ],
                "rule": (
                    "A new iteration is compared with the recorded evidence; it is "
                    "not promoted automatically."
                ),
            },
            "test_status": final_test.get("test_status", "unopened"),
            "authorized_use": "academic_static_benchmark_only",
        }
        evidence["feature_comparison"] = self._feature_comparison()
        return evidence

    def _v5_breadth_improvement(self) -> dict[str, Any]:
        """Expose the cached v3-to-v5 breadth comparison and resource evidence."""
        if self._v5_snapshot_directory is None or self._v5_run_directory is None:
            return {
                "status": "unavailable",
                "reason": "The Home Credit v5 breadth artifacts are not configured.",
            }
        manifest_path = self._v5_snapshot_directory / "manifest.json"
        comparison_path = self._v5_run_directory / "breadth-comparison-v3-v5.json"
        benchmark_path = self._v5_run_directory / "model-benchmark-v3.json"
        if not all(
            path.exists() for path in (manifest_path, comparison_path, benchmark_path)
        ):
            return {
                "status": "unavailable",
                "reason": "Cached Home Credit v5 breadth artifacts are incomplete.",
            }
        manifest = _json(manifest_path)
        comparison = _json(comparison_path)
        benchmark = _json(benchmark_path)
        if (
            comparison.get("test_status") != "unopened"
            or benchmark.get("test_status") != "unopened"
        ):
            return {
                "status": "unavailable",
                "reason": "The v5 breadth report does not preserve the unopened test.",
            }
        expected_hashes = {
            "baseline_manifest": self._v3_snapshot_directory / "manifest.json"
            if self._v3_snapshot_directory is not None
            else None,
            "baseline_validation_predictions": (
                self._v3_run_directory / "validation-predictions.csv"
                if self._v3_run_directory is not None
                else None
            ),
            "breadth_manifest": manifest_path,
        }
        for model in ("logistic_regression", "lightgbm", "xgboost", "catboost"):
            expected_hashes[f"breadth_{model}_validation_predictions"] = (
                self._v5_run_directory
                / "benchmarks"
                / model
                / "validation-predictions.csv"
            )
        report_hashes = comparison.get("source_hashes", {})
        if any(
            path is None
            or not path.exists()
            or report_hashes.get(name) != sha256_file(path)
            for name, path in expected_hashes.items()
        ) or not source_hashes_match(
            benchmark, self._v5_snapshot_directory, self._v5_run_directory
        ):
            return {
                "status": "unavailable",
                "reason": "Cached Home Credit v5 reports have stale source hashes.",
            }
        checkpoints: dict[str, Any] = {}
        for model in ("logistic_regression", "lightgbm", "xgboost", "catboost"):
            checkpoint_path = (
                self._v5_run_directory / "checkpoints" / f"benchmark-{model}.json"
            )
            if checkpoint_path.exists():
                checkpoint = _json(checkpoint_path)
                checkpoint_view = {
                    key: checkpoint.get(key)
                    for key in (
                        "status",
                        "threads",
                        "trials_requested",
                        "elapsed_seconds",
                        "log",
                    )
                }
                if checkpoint_view["log"]:
                    checkpoint_view["log"] = (
                        "logs/" + Path(str(checkpoint_view["log"])).name
                    )
                checkpoints[model] = checkpoint_view
        return {
            "status": "available",
            "feature_version": manifest.get("feature_version"),
            "feature_count": len(manifest.get("model_features", [])),
            "history_families": manifest.get("history_families", []),
            "test_status": "unopened",
            "comparison": comparison,
            "benchmark": benchmark,
            "execution": {
                "isolated_model_processes": True,
                "checkpoints": checkpoints,
                "logs_are_cached": True,
                "human_explanation": (
                    "Each model family was run offline in its own bounded process. "
                    "The browser reads the resulting report; it never starts a "
                    "training job."
                ),
            },
        }

    def _v6_tuning_improvement(self) -> dict[str, Any]:
        """Expose optional v6 tuning evidence only when its hashes still match."""
        unavailable = {
            "status": "unavailable",
            "reason": "Cached Home Credit v6 tuning artifacts are not configured.",
            "test_status": "unopened",
        }
        if self._v6_snapshot_directory is None or self._v6_run_directory is None:
            return unavailable
        manifest_path = self._v6_snapshot_directory / "manifest.json"
        comparison_path = self._v6_run_directory / "tuning-comparison-v5-v6.json"
        benchmark_path = (
            self._v6_run_directory / "benchmarks/lightgbm-rich/model-benchmark-v3.json"
        )
        repeated_path = self._v6_run_directory / "repeated-cv-v7.json"
        if not all(
            path.is_file() for path in (manifest_path, comparison_path, benchmark_path)
        ):
            return {
                **unavailable,
                "reason": "Cached Home Credit v6 tuning artifacts are incomplete.",
            }
        manifest = _json(manifest_path)
        comparison = _json(comparison_path)
        benchmark = _json(benchmark_path)
        if (
            manifest.get("feature_version") != "features-v6"
            or comparison.get("test_status") != "unopened"
            or benchmark.get("test_status") != "unopened"
        ):
            return {
                **unavailable,
                "reason": "The v6 tuning evidence does not preserve the unopened test.",
            }
        if self._v5_run_directory is None:
            return unavailable
        source_paths = {
            "baseline_report": self._v5_run_directory
            / "benchmarks/lightgbm/model-benchmark-v3.json",
            "baseline_predictions": self._v5_run_directory
            / "benchmarks/lightgbm/validation-predictions.csv",
            "challenger_report": benchmark_path,
            "challenger_predictions": benchmark_path.with_name(
                "validation-predictions.csv"
            ),
        }
        report_hashes = comparison.get("source_hashes", {})
        if any(
            not path.is_file() or report_hashes.get(name) != sha256_file(path)
            for name, path in source_paths.items()
        ):
            return {
                **unavailable,
                "reason": "The v6 tuning report source hashes no longer match.",
            }
        model_comparisons: dict[str, Any] = {"lightgbm": comparison}
        model_benchmarks: dict[str, Any] = {
            "lightgbm": benchmark["models"].get("lightgbm", {})
        }
        for model in ("xgboost", "catboost"):
            comparison_candidate = self._v6_run_directory / (
                f"{model}-tuning-comparison-v5-v6.json"
            )
            report_candidate = self._v6_run_directory / (
                f"benchmarks/{model}/model-benchmark-v3.json"
            )
            if not comparison_candidate.is_file() or not report_candidate.is_file():
                continue
            candidate_comparison = _json(comparison_candidate)
            candidate_report = _json(report_candidate)
            candidate_paths = {
                "baseline_report": self._v5_run_directory / "model-benchmark-v3.json",
                "baseline_predictions": self._v5_run_directory
                / f"benchmarks/{model}/validation-predictions.csv",
                "challenger_report": report_candidate,
                "challenger_predictions": report_candidate.with_name(
                    "validation-predictions.csv"
                ),
            }
            candidate_hashes = candidate_comparison.get("source_hashes", {})
            if (
                all(
                    path.is_file() and candidate_hashes.get(name) == sha256_file(path)
                    for name, path in candidate_paths.items()
                )
                and candidate_comparison.get("test_status") == "unopened"
            ):
                model_comparisons[model] = candidate_comparison
                model_benchmarks[model] = candidate_report["models"].get(model, {})
        repeated_cv: dict[str, Any] | None = None
        if repeated_path.is_file():
            candidate = _json(repeated_path)
            if candidate.get("test_status") == "unopened" and source_hashes_match(
                candidate, self._v6_snapshot_directory, self._v6_run_directory
            ):
                repeated_cv = candidate
        current_decision_quality: dict[str, Any] = {}
        current_error_analysis: dict[str, Any] = {}
        quality_directories = {
            "lightgbm": self._v6_run_directory / "benchmarks/lightgbm-rich",
            "xgboost": self._v6_run_directory / "benchmarks/xgboost",
            "catboost": self._v6_run_directory / "benchmarks/catboost",
        }
        for name, quality_directory in quality_directories.items():
            quality_path = quality_directory / "decision-quality-v7.json"
            if not quality_path.is_file():
                continue
            quality = _json(quality_path)
            if quality.get("test_status") == "unopened" and source_hashes_match(
                quality, self._v6_snapshot_directory, quality_directory
            ):
                current_decision_quality[name] = quality["models"].get(name, {})
            error_path = quality_directory / "error-analysis-v7.json"
            if error_path.is_file():
                error_report = _json(error_path)
                if error_report.get("test_status") == "unopened" and (
                    source_hashes_match(
                        error_report, self._v6_snapshot_directory, quality_directory
                    )
                ):
                    current_error_analysis[name] = error_report
        selection: dict[str, Any] = {
            "status": "unavailable",
            "rule": "highest mean train-CV Average Precision",
            "test_status": "unopened",
        }
        if repeated_cv is not None:
            means = {
                name: float(payload["summary"]["metrics"]["average_precision"]["mean"])
                for name, payload in repeated_cv.get("models", {}).items()
                if payload.get("summary", {})
                .get("metrics", {})
                .get("average_precision")
            }
            if means:
                selected_model = max(means, key=lambda name: means[name])
                selection = {
                    "status": "available",
                    "rule": "highest mean train-CV Average Precision",
                    "selected_model": selected_model,
                    "mean_average_precision": means[selected_model],
                    "candidates": means,
                    "test_status": "unopened",
                    "human_explanation": (
                        "This is a train-only selection signal. Validation remains "
                        "a separate external check and does not prove a winner."
                    ),
                }
        return {
            "status": "available",
            "feature_version": manifest["feature_version"],
            "feature_count": len(manifest.get("model_features", [])),
            "comparison": comparison,
            "model_comparisons": model_comparisons,
            "benchmark": benchmark["models"].get("lightgbm", {}),
            "model_benchmarks": model_benchmarks,
            "repeated_cv": repeated_cv,
            "selection": selection,
            "decision_quality": {
                "status": "available" if current_decision_quality else "unavailable",
                "evaluation_split": "validation",
                "models": current_decision_quality,
                "test_status": "unopened",
                "reason": (
                    "Current v6 probabilities are calibrated from train OOF only."
                    if current_decision_quality
                    else "Current v6 calibration artifacts are unavailable or stale."
                ),
            },
            "error_analysis": {
                "status": "available" if current_error_analysis else "unavailable",
                "models": current_error_analysis,
                "evaluation_split": "validation",
                "test_status": "unopened",
                "reason": (
                    "Errors are evaluated at a cached review-capacity operating point."
                    if current_error_analysis
                    else "Current v6 error-analysis artifacts are unavailable or stale."
                ),
            },
            "test_status": "unopened",
            "source_hashes": report_hashes,
        }

    def _v3_model_improvement(self) -> dict[str, Any]:
        """Expose cached v3 evidence without training or opening the test."""
        if self._v3_snapshot_directory is None or self._v3_run_directory is None:
            return {
                "status": "unavailable",
                "reason": "The Home Credit v3 artifacts are not configured.",
            }
        required = {
            "feature_ablation": "feature-ablation-results.json",
            "benchmark": "model-benchmark-v3.json",
            "decision_quality": "decision-quality-v3.json",
            "ensemble": "ensemble-v3.json",
            "error_analysis": "error-analysis-v3.json",
            "stability": "stability-v3.json",
        }
        paths = {
            name: self._v3_run_directory / filename
            for name, filename in required.items()
        }
        resampling_path = self._v3_run_directory / "resampling-comparison-v3.json"
        uncertainty_path = self._v3_run_directory / "uncertainty-v3.json"
        anchor_path = self._v3_run_directory / "ext-source-anchor-v3.json"
        missing = [name for name, path in paths.items() if not path.exists()]
        if missing:
            return {
                "status": "unavailable",
                "reason": "Cached Home Credit v3 artifacts are incomplete.",
                "missing": missing,
            }
        reports = {name: _json(path) for name, path in paths.items()}
        invalid_sources = [
            name
            for name, report in reports.items()
            if not source_hashes_match(
                report, self._v3_snapshot_directory, self._v3_run_directory
            )
        ]
        if invalid_sources:
            return {
                "status": "unavailable",
                "reason": (
                    "Cached Home Credit v3 reports have missing or stale source hashes."
                ),
                "invalid_sources": invalid_sources,
            }
        manifest = _json(self._v3_snapshot_directory / "manifest.json")
        return {
            "status": "available",
            "feature_version": manifest.get("feature_version"),
            "feature_count": len(manifest.get("model_features", [])),
            "test_status": "unopened",
            "feature_ablation": _json(paths["feature_ablation"]),
            "benchmark": _json(paths["benchmark"]),
            "decision_quality": _json(paths["decision_quality"]),
            "ensemble": _json(paths["ensemble"]),
            "error_analysis": _json(paths["error_analysis"]),
            "stability": _json(paths["stability"]),
            "resampling": (
                _json(resampling_path)
                if resampling_path.exists()
                else {
                    "status": "unavailable",
                    "reason": "The resampling comparison has not been materialized.",
                }
            ),
            "uncertainty": (
                _json(uncertainty_path)
                if uncertainty_path.exists()
                else {
                    "status": "unavailable",
                    "reason": "Validation uncertainty has not been materialized.",
                }
            ),
            "anchor": (
                _json(anchor_path)
                if anchor_path.exists()
                else {
                    "status": "unavailable",
                    "reason": "The EXT_SOURCE anchor has not been materialized.",
                }
            ),
            "human_explanation": (
                "This chapter is a cached model-development record: feature "
                "hypotheses, train-CV tuning, validation decision quality, OOF "
                "blending, and aggregate error analysis. Nothing runs in the browser."
            ),
        }

    def _v4_feature_improvement(self) -> dict[str, Any]:
        """Expose the cached recent-installment feature ablation."""
        if self._v4_snapshot_directory is None or self._v4_run_directory is None:
            return {
                "status": "unavailable",
                "reason": "The Home Credit v4 artifacts are not configured.",
            }
        report_path = self._v4_run_directory / "feature-ablation-results.json"
        manifest_path = self._v4_snapshot_directory / "manifest.json"
        if not report_path.exists() or not manifest_path.exists():
            return {
                "status": "unavailable",
                "reason": "Cached Home Credit v4 artifacts are incomplete.",
            }
        manifest = _json(manifest_path)
        report = _json(report_path)
        if not source_hashes_match(
            report, self._v4_snapshot_directory, self._v4_run_directory
        ):
            return {
                "status": "unavailable",
                "reason": (
                    "Cached Home Credit v4 report has missing or stale source hashes."
                ),
            }
        if "decision" not in report:
            baseline = report["results"]["baseline_v3"]
            recent = report["results"]["recent_installment_behaviour"]
            cv_delta = (
                recent["cross_validation"]["average_precision"]
                - baseline["cross_validation"]["average_precision"]
            )
            validation_delta = (
                recent["validation"]["average_precision"]
                - baseline["validation"]["average_precision"]
            )
            keep = cv_delta > 0 and validation_delta > 0
            report["decision"] = {
                "status": (
                    "keep_recent_installment_behaviour"
                    if keep
                    else "reject_recent_installment_behaviour"
                ),
                "rule": "keep only when both train-CV AP and validation AP improve",
                "train_cv_average_precision_delta": cv_delta,
                "validation_average_precision_delta": validation_delta,
            }
        return {
            "status": "available",
            "feature_version": manifest.get("feature_version"),
            "feature_count": len(manifest.get("model_features", [])),
            "test_status": report.get("test_status", "unopened"),
            "report": report,
            "human_explanation": (
                "The v4 challenger adds relative recent-installment behaviour to "
                "the v3 snapshot. It is admitted only because the same LightGBM "
                "protocol improves train-CV and validation in this static study; "
                "the result is not a temporal or production guarantee."
            ),
        }

    def _classical_benchmark(self) -> dict[str, Any]:
        """Expose the cached classical tuning evidence without training on request."""
        report_paths = [self._run_directory.parent / "model-benchmark-v2.json"]
        if self._comparison_run_directory is not None:
            report_paths.append(
                self._comparison_run_directory.parent / "model-benchmark-v2.json"
            )
        report_path = next((path for path in report_paths if path.exists()), None)
        if report_path is None:
            return {
                "status": "unavailable",
                "reason": "The classical benchmark has not been materialized.",
            }
        report = _json(report_path)
        models = []
        for name, payload in cast(dict[str, Any], report["models"]).items():
            validation = payload.get("validation")
            cv = payload.get("cross_validation")
            models.append(
                {
                    "model": name,
                    "status": payload.get("status", "available"),
                    "validation_average_precision": (
                        validation.get("average_precision")
                        if isinstance(validation, dict)
                        else None
                    ),
                    "cross_validation_average_precision": (
                        cv.get("average_precision") if isinstance(cv, dict) else None
                    ),
                    "cross_validation_std": payload.get("cross_validation_std"),
                    "parameters": payload.get("parameters", {}),
                    "search": payload.get("search", "fixed challenger"),
                    "trials": payload.get("trial_history", []),
                    "reason": payload.get("reason"),
                }
            )
        return {
            "status": "available",
            "primary_metric": report["primary_metric"],
            "fit_split": report["fit_split"],
            "selection_split": report["selection_split"],
            "evaluation_split": report["evaluation_split"],
            "experiment_seed": report["experiment_seed"],
            "cross_validation_folds": report["cross_validation_folds"],
            "models": models,
            "test_status": report["test_status"],
            "human_explanation": (
                "Optuna searches LightGBM parameters inside train cross-validation. "
                "Validation is checked after selection, while CatBoost and XGBoost "
                "act as fixed classical challengers. The highest validation score "
                "is evidence for this split, not an automatic promotion."
            ),
        }

    def _deep_learning_benchmark(self) -> dict[str, Any]:
        """Expose the cached neural benchmark without importing or training it."""
        report_paths: list[Path] = []
        for run_directory in (
            self._run_directory,
            self._comparison_run_directory,
        ):
            if run_directory is not None:
                report_paths.append(
                    run_directory.parent
                    / "deep-learning"
                    / "deep-learning-results.json"
                )
        report_path = next((path for path in report_paths if path.exists()), None)
        if report_path is None:
            return {
                "status": "unavailable",
                "reason": "The deep-learning benchmark has not been materialized.",
            }
        report = _json(report_path)
        return {
            "status": report.get("status", "available"),
            "test_status": report.get("test_status", "unopened"),
            "feature_version": report.get("feature_version"),
            "experiment_seed": report.get("experiment_seed"),
            "fit_split": report.get("fit_split"),
            "early_stopping_split": report.get("early_stopping_split"),
            "evaluation_split": report.get("evaluation_split"),
            "raw_feature_count": report.get("raw_feature_count"),
            "encoded_feature_count": report.get("encoded_feature_count"),
            "architecture": report.get("architecture"),
            "parameter_count": report.get("parameter_count"),
            "hyperparameters": report.get("hyperparameters", {}),
            "best_epoch": report.get("best_epoch"),
            "best_internal_average_precision": report.get(
                "best_internal_average_precision"
            ),
            "learning_curve": report.get("learning_curve", []),
            "validation": report.get("validation"),
            "classical_comparison": report.get("classical_comparison", {}),
            "human_explanation": report.get("human_explanation"),
        }

    def _feature_comparison(self) -> dict[str, Any]:
        """Compare the frozen baseline with an optional local feature challenger."""
        if (
            self._comparison_snapshot_directory is None
            or self._comparison_run_directory is None
        ):
            return {
                "status": "unavailable",
                "reason": "No versioned feature challenger has been materialized.",
            }
        manifest_path = self._comparison_snapshot_directory / "manifest.json"
        result_path = self._comparison_run_directory / "results.json"
        if not manifest_path.exists() or not result_path.exists():
            return {
                "status": "unavailable",
                "reason": "The feature challenger artifacts are not available.",
            }
        challenger_manifest = _json(manifest_path)
        challenger_result = _json(result_path)
        baseline_result = _json(self._run_directory / "results.json")
        ablation_path = (
            self._comparison_run_directory.parent / "feature-ablation-results.json"
        )
        models: list[dict[str, Any]] = []
        for name, result in cast(dict[str, Any], challenger_result["models"]).items():
            baseline_model = cast(dict[str, Any], baseline_result["models"][name])
            baseline_ap = float(baseline_model["validation"]["average_precision"])
            challenger_ap = float(result["validation"]["average_precision"])
            models.append(
                {
                    "model": name,
                    "baseline_validation_average_precision": baseline_ap,
                    "challenger_validation_average_precision": challenger_ap,
                    "validation_average_precision_delta": challenger_ap - baseline_ap,
                    "decision": (
                        "challenger_improves_validation_ap"
                        if challenger_ap > baseline_ap
                        else "baseline_remains_stronger"
                    ),
                }
            )
        ablation: dict[str, Any]
        if ablation_path.exists():
            ablation_report = _json(ablation_path)
            ablation = {
                "status": "available",
                "model": ablation_report["model"],
                "primary_metric": ablation_report["primary_metric"],
                "results": ablation_report["results"],
            }
        else:
            ablation = {
                "status": "unavailable",
                "reason": "No feature-family ablation report has been materialized.",
            }
        return {
            "status": "available",
            "baseline_feature_version": str(
                _json(self._snapshot_directory / "manifest.json").get(
                    "feature_version", HOME_CREDIT_FEATURE_VERSION_V0
                )
            ),
            "challenger_feature_version": str(
                challenger_manifest.get("feature_version", "unknown")
            ),
            "baseline_feature_count": len(
                _json(self._snapshot_directory / "manifest.json")["model_features"]
            ),
            "challenger_feature_count": len(challenger_manifest["model_features"]),
            "models": models,
            "ablation": ablation,
            "test_status": "unopened",
            "human_explanation": (
                "The challenger adds versioned features while keeping the dataset "
                "split, primary metric, and validation boundary unchanged. A "
                "higher validation AP is evidence of improvement for this static "
                "benchmark, not a production guarantee."
            ),
        }
