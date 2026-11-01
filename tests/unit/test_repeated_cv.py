from __future__ import annotations

import pytest

from cop.evaluation.repeated_cv import summarize_repeated_metrics


def test_repeated_cv_summary_reports_mean_and_spread() -> None:
    result = summarize_repeated_metrics(
        [
            {"cross_validation": {"average_precision": 0.20, "roc_auc": 0.70}},
            {"cross_validation": {"average_precision": 0.24, "roc_auc": 0.74}},
        ]
    )

    assert result["repeats"] == 2
    assert result["metrics"]["average_precision"]["mean"] == pytest.approx(0.22)
    assert result["metrics"]["average_precision"]["min"] == pytest.approx(0.20)
    assert result["metrics"]["roc_auc"]["max"] == pytest.approx(0.74)


def test_repeated_cv_summary_rejects_empty_input() -> None:
    with pytest.raises(ValueError, match="at least one"):
        summarize_repeated_metrics([])
