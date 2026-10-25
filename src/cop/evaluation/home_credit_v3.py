"""Contracts shared by offline Home Credit v3 experiments.

The app consumes the reports produced by this module, but never calls the
training or evaluation jobs. Keeping the contract small and explicit makes it
possible to reject incomplete or test-contaminated artifacts before they are
published to the frontend.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

HOME_CREDIT_V3_REPORT_VERSION = 1
HOME_CREDIT_V3_TEST_STATUS = "unopened"

REQUIRED_REPRODUCIBILITY_FIELDS = (
    "dataset_fingerprint",
    "feature_version",
    "split_seed",
    "experiment_seed",
    "cross_validation_folds",
    "model_family",
)


def reproducibility_metadata(
    *,
    dataset_fingerprint: str,
    feature_version: str,
    split_seed: int,
    experiment_seed: int,
    cross_validation_folds: int,
    model_family: str,
) -> dict[str, Any]:
    """Return the common metadata block for a v3 cached report."""
    if not dataset_fingerprint:
        raise ValueError("dataset_fingerprint must not be empty")
    if not feature_version or not model_family:
        raise ValueError("feature_version and model_family must not be empty")
    if cross_validation_folds < 2:
        raise ValueError("cross_validation_folds must be at least two")
    return {
        "dataset_fingerprint": dataset_fingerprint,
        "feature_version": feature_version,
        "split_seed": int(split_seed),
        "experiment_seed": int(experiment_seed),
        "cross_validation_folds": int(cross_validation_folds),
        "model_family": model_family,
    }


def validate_v3_report(report: Mapping[str, Any]) -> None:
    """Reject reports that cannot be safely exposed as v3 evidence."""
    if report.get("report_version") != HOME_CREDIT_V3_REPORT_VERSION:
        raise ValueError("unsupported Home Credit v3 report version")
    if report.get("authorized_use") != "academic_static_benchmark_only":
        raise ValueError("Home Credit v3 reports must be academic-only")
    if report.get("test_status") != HOME_CREDIT_V3_TEST_STATUS:
        raise ValueError("Home Credit v3 report must keep the final test unopened")
    for field in ("fit_split", "selection_split", "evaluation_split"):
        if not isinstance(report.get(field), str) or not report[field]:
            raise ValueError(f"missing report boundary: {field}")
    metadata = report.get("reproducibility")
    if not isinstance(metadata, Mapping):
        raise ValueError("report must include reproducibility metadata")
    missing = [
        field for field in REQUIRED_REPRODUCIBILITY_FIELDS if field not in metadata
    ]
    if missing:
        raise ValueError(f"missing reproducibility fields: {missing}")
    if report.get("findings") is None:
        raise ValueError("report must include human-readable findings")


def report_contract(
    *,
    reproducibility: Mapping[str, Any],
    findings: list[dict[str, Any]],
    fit_split: str = "train",
    selection_split: str = "train_cross_validation",
    evaluation_split: str = "validation",
) -> dict[str, Any]:
    """Build a validated shell for a Home Credit v3 report."""
    report: dict[str, Any] = {
        "report_version": HOME_CREDIT_V3_REPORT_VERSION,
        "authorized_use": "academic_static_benchmark_only",
        "test_status": HOME_CREDIT_V3_TEST_STATUS,
        "fit_split": fit_split,
        "selection_split": selection_split,
        "evaluation_split": evaluation_split,
        "reproducibility": dict(reproducibility),
        "findings": findings,
    }
    validate_v3_report(report)
    return report
