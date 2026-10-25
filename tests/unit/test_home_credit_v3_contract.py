from __future__ import annotations

import pytest

from cop.evaluation.home_credit_v3 import (
    report_contract,
    reproducibility_metadata,
    validate_v3_report,
)


def _metadata() -> dict[str, object]:
    return reproducibility_metadata(
        dataset_fingerprint="abc123",
        feature_version="features-v3",
        split_seed=42,
        experiment_seed=42,
        cross_validation_folds=3,
        model_family="lightgbm",
    )


def test_report_contract_preserves_closed_test_and_findings() -> None:
    report = report_contract(
        reproducibility=_metadata(),
        findings=[
            {
                "hypothesis": "Ratios capture affordability scale.",
                "decision": "keep",
            }
        ],
    )

    validate_v3_report(report)
    assert report["test_status"] == "unopened"
    assert report["findings"][0]["decision"] == "keep"


def test_report_contract_rejects_test_contamination() -> None:
    report = report_contract(reproducibility=_metadata(), findings=[])
    report["test_status"] = "opened"

    with pytest.raises(ValueError, match="final test unopened"):
        validate_v3_report(report)


def test_reproducibility_metadata_requires_multiple_folds() -> None:
    with pytest.raises(ValueError, match="at least two"):
        reproducibility_metadata(
            dataset_fingerprint="abc123",
            feature_version="features-v3",
            split_seed=42,
            experiment_seed=42,
            cross_validation_folds=1,
            model_family="lightgbm",
        )
