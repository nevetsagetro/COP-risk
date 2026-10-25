import pytest

from cop.evaluation.feature_ablation import feature_families, feature_families_v3


def test_feature_families_are_versioned_and_disjoint() -> None:
    baseline = ("AMT_CREDIT", "BUREAU_COUNT")
    challenger = baseline + (
        "APP_CREDIT_INCOME_RATIO",
        "EXT_SOURCE_MEAN",
        "INSTALLMENT_LATE_RATE",
    )

    families = feature_families(baseline, challenger)

    assert families["baseline"] == baseline
    assert families["financial_ratios"] == baseline + ("APP_CREDIT_INCOME_RATIO",)
    assert families["external_score_quality"] == baseline + ("EXT_SOURCE_MEAN",)
    assert families["credit_history_behavior"] == baseline + ("INSTALLMENT_LATE_RATE",)
    assert families["all_v2"] == challenger


def test_v3_feature_families_are_complete_and_isolated() -> None:
    baseline = ("AMT_CREDIT", "BUREAU_DEBT_SUM")
    challenger = baseline + (
        "APP_CREDIT_TERM_MONTHS",
        "APP_GOODS_INCOME_RATIO",
        "APP_ANNUITY_CREDIT_RATIO",
        "LOG_AMT_INCOME_TOTAL",
        "LOG_AMT_CREDIT",
        "LOG_AMT_ANNUITY",
        "LOG_BUREAU_DEBT_SUM",
        "LOG_PREVIOUS_CREDIT_SUM",
        "APPLICATION_MISSING_COUNT",
        "HISTORY_MISSING_COUNT",
        "BUREAU_DEBT_PER_ACTIVE",
        "PREVIOUS_REFUSAL_APPROVAL_RATIO",
        "PREVIOUS_RECENCY_DAYS",
        "INSTALLMENT_SHORTFALL_RATE",
        "INSTALLMENT_PAYMENT_INCOME_RATIO",
        "EXT_SOURCE_MEAN_CREDIT_RATIO",
        "EXT_SOURCE_MEAN_INCOME_RATIO",
    )

    families = feature_families_v3(baseline, challenger)

    assert families["baseline_v2"] == baseline
    assert families["financial_scale"] == baseline + (
        "APP_CREDIT_TERM_MONTHS",
        "APP_GOODS_INCOME_RATIO",
        "APP_ANNUITY_CREDIT_RATIO",
    )
    assert families["all_v3"] == challenger


def test_v3_feature_families_reject_incomplete_challenger() -> None:
    with pytest.raises(ValueError, match="unexpected or incomplete"):
        feature_families_v3(("AMT_CREDIT",), ("AMT_CREDIT", "LOG_AMT_CREDIT"))
