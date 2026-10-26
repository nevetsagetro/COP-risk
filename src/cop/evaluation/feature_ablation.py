"""Feature-family ablation for the Home Credit academic benchmark."""

from __future__ import annotations

import json
from dataclasses import replace
from pathlib import Path
from typing import Any

from cop.data.home_credit import HOME_CREDIT_ENGINEERED_FEATURES_V3
from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.home_credit import _build_candidate, _candidate_cv
from cop.evaluation.uncertainty import validation_uncertainty
from cop.training.home_credit import (
    HOME_CREDIT_EXPERIMENT_SEED,
    HomeCreditData,
    _positive_probability,
    load_static_development_data,
)

FEATURE_ABLATION_PARAMETERS: dict[str, Any] = {
    "learning_rate": 0.05,
    "n_estimators": 250,
    "num_leaves": 31,
}


def feature_families(
    baseline_columns: tuple[str, ...], challenger_columns: tuple[str, ...]
) -> dict[str, tuple[str, ...]]:
    """Return reproducible feature-family additions relative to the baseline."""
    additions = [
        column for column in challenger_columns if column not in baseline_columns
    ]
    baseline = tuple(baseline_columns)
    return {
        "baseline": baseline,
        "financial_ratios": baseline
        + tuple(column for column in additions if column.startswith("APP_")),
        "external_score_quality": baseline
        + tuple(column for column in additions if column.startswith("EXT_SOURCE_")),
        "credit_history_behavior": baseline
        + tuple(
            column
            for column in additions
            if column.startswith(("BUREAU_", "PREVIOUS_", "INSTALLMENT_"))
        ),
        "all_v2": tuple(challenger_columns),
    }


def _evaluate(
    data: HomeCreditData,
    columns: tuple[str, ...],
    *,
    folds: int,
    include_validation_probability: bool = False,
) -> dict[str, Any]:
    candidate_data = replace(data, feature_columns=columns)
    cv = _candidate_cv(
        candidate_data,
        "lightgbm",
        FEATURE_ABLATION_PARAMETERS,
        folds=folds,
    )
    features = data.train.loc[:, list(columns)]
    validation_features = data.validation.loc[:, list(columns)]
    target = data.train["TARGET"].to_numpy(dtype=int)
    validation_target = data.validation["TARGET"].to_numpy(dtype=int)
    model = _build_candidate(candidate_data, "lightgbm", FEATURE_ABLATION_PARAMETERS)
    model.fit(features, target)
    probability = _positive_probability(model, validation_features)
    result: dict[str, Any] = {
        "feature_count": len(columns),
        "added_features": [
            column for column in columns if column not in data.feature_columns
        ],
        "cross_validation": cv["cross_validation"],
        "cross_validation_std": cv["cross_validation_std"],
        "validation": binary_classification_metrics(
            validation_target, probability, threshold=0.5
        ),
    }
    if include_validation_probability:
        result["_validation_probability"] = probability.tolist()
    return result


def run_feature_ablation(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    *,
    folds: int = 3,
) -> dict[str, Any]:
    """Compare v2 feature families using one fixed LightGBM candidate."""
    baseline = load_static_development_data(baseline_snapshot)
    challenger = load_static_development_data(challenger_snapshot)
    if not baseline.train["SK_ID_CURR"].equals(challenger.train["SK_ID_CURR"]):
        raise ValueError("baseline and challenger train entities are not aligned")
    if not baseline.validation["SK_ID_CURR"].equals(
        challenger.validation["SK_ID_CURR"]
    ):
        raise ValueError("baseline and challenger validation entities are not aligned")
    families = feature_families(baseline.feature_columns, challenger.feature_columns)
    results = {
        name: _evaluate(challenger, columns, folds=folds)
        for name, columns in families.items()
    }
    return {
        "authorized_use": "academic_static_benchmark_only",
        "test_status": "unopened",
        "fit_split": "train",
        "evaluation_split": "validation",
        "selection_split": "train_cross_validation",
        "primary_metric": "average_precision",
        "folds": folds,
        "experiment_seed": HOME_CREDIT_EXPERIMENT_SEED,
        "model": "lightgbm",
        "parameters": FEATURE_ABLATION_PARAMETERS,
        "feature_versions": {"baseline": "features-v0", "challenger": "features-v2"},
        "hypotheses": {
            "financial_ratios": (
                "Affordability ratios capture scale-adjusted application risk."
            ),
            "external_score_quality": (
                "Score consensus and missingness capture signal quality."
            ),
            "credit_history_behavior": (
                "Historical debt, approval, refusal, and payment behavior add context."
            ),
        },
        "results": results,
    }


def feature_families_v3(
    baseline_columns: tuple[str, ...], challenger_columns: tuple[str, ...]
) -> dict[str, tuple[str, ...]]:
    """Return isolated v3 additions relative to the frozen v2 contract."""
    additions = [
        column for column in challenger_columns if column not in baseline_columns
    ]
    families = {
        "financial_scale": {
            "APP_CREDIT_TERM_MONTHS",
            "APP_GOODS_INCOME_RATIO",
            "APP_ANNUITY_CREDIT_RATIO",
        },
        "stabilised_amounts": {
            "LOG_AMT_INCOME_TOTAL",
            "LOG_AMT_CREDIT",
            "LOG_AMT_ANNUITY",
            "LOG_BUREAU_DEBT_SUM",
            "LOG_PREVIOUS_CREDIT_SUM",
        },
        "missingness": {"APPLICATION_MISSING_COUNT", "HISTORY_MISSING_COUNT"},
        "bureau_behaviour": {"BUREAU_DEBT_PER_ACTIVE"},
        "previous_applications": {
            "PREVIOUS_REFUSAL_APPROVAL_RATIO",
            "PREVIOUS_RECENCY_DAYS",
        },
        "installment_behaviour": {
            "INSTALLMENT_SHORTFALL_RATE",
            "INSTALLMENT_PAYMENT_INCOME_RATIO",
        },
        "external_score_interactions": {
            "EXT_SOURCE_MEAN_CREDIT_RATIO",
            "EXT_SOURCE_MEAN_INCOME_RATIO",
        },
    }
    result: dict[str, tuple[str, ...]] = {"baseline_v2": baseline_columns}
    for name, members in families.items():
        selected = tuple(column for column in additions if column in members)
        if selected:
            result[name] = baseline_columns + selected
    result["all_v3"] = tuple(challenger_columns)
    expected = set(HOME_CREDIT_ENGINEERED_FEATURES_V3)
    if set(additions) != expected:
        raise ValueError(
            "v3 challenger contains unexpected or incomplete engineered features"
        )
    return result


def run_feature_ablation_v3(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    *,
    folds: int = 3,
) -> dict[str, Any]:
    """Compare v3 feature families against the immutable v2 snapshot."""
    baseline = load_static_development_data(baseline_snapshot)
    challenger = load_static_development_data(challenger_snapshot)
    if not baseline.train["SK_ID_CURR"].equals(challenger.train["SK_ID_CURR"]):
        raise ValueError("v2 and v3 train entities are not aligned")
    if not baseline.validation["SK_ID_CURR"].equals(
        challenger.validation["SK_ID_CURR"]
    ):
        raise ValueError("v2 and v3 validation entities are not aligned")
    families = feature_families_v3(baseline.feature_columns, challenger.feature_columns)
    results = {
        name: _evaluate(challenger, columns, folds=folds)
        for name, columns in families.items()
    }
    return {
        "authorized_use": "academic_static_benchmark_only",
        "test_status": "unopened",
        "fit_split": "train",
        "evaluation_split": "validation",
        "selection_split": "train_cross_validation",
        "primary_metric": "average_precision",
        "folds": folds,
        "experiment_seed": HOME_CREDIT_EXPERIMENT_SEED,
        "model": "lightgbm",
        "parameters": FEATURE_ABLATION_PARAMETERS,
        "feature_versions": {"baseline": "features-v2", "challenger": "features-v3"},
        "hypotheses": {
            "financial_scale": "Relative application scale captures affordability.",
            "stabilised_amounts": "Log transforms reduce monetary skew.",
            "missingness": "Observed data availability may carry signal.",
            "bureau_behaviour": "Debt concentration adds context to totals.",
            "previous_applications": "Prior outcomes and recency add history.",
            "installment_behaviour": "Payment shortfall captures repayment context.",
            "external_score_interactions": (
                "External scores are interpreted relative to application scale."
            ),
        },
        "results": results,
    }


def write_feature_ablation_v3(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    output: Path,
    *,
    folds: int = 3,
) -> Path:
    """Write the offline v2→v3 ablation report."""
    result = run_feature_ablation_v3(
        baseline_snapshot, challenger_snapshot, folds=folds
    )
    attach_source_hashes(result, challenger_snapshot, output.parent)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output


def run_feature_ablation_v4(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    *,
    folds: int = 3,
) -> dict[str, Any]:
    """Compare recent installment windows against the immutable v3 snapshot."""
    baseline = load_static_development_data(baseline_snapshot)
    challenger = load_static_development_data(challenger_snapshot)
    if not baseline.train["SK_ID_CURR"].equals(challenger.train["SK_ID_CURR"]):
        raise ValueError("v3 and v4 train entities are not aligned")
    if not baseline.validation["SK_ID_CURR"].equals(
        challenger.validation["SK_ID_CURR"]
    ):
        raise ValueError("v3 and v4 validation entities are not aligned")
    additions = tuple(
        column
        for column in challenger.feature_columns
        if column not in baseline.feature_columns
    )
    recent = tuple(
        column
        for column in additions
        if column.startswith("INSTALLMENT_RECENT_")
        or column.startswith("INSTALLMENT_LATE_ACCELERATION")
        or column.startswith("INSTALLMENT_SHORTFALL_ACCELERATION")
    )
    if set(recent) != set(additions):
        raise ValueError("v4 contains unexpected feature additions")
    families = {
        "baseline_v3": baseline.feature_columns,
        "recent_installment_behaviour": baseline.feature_columns + recent,
        "all_v4": challenger.feature_columns,
    }
    results = {
        name: _evaluate(
            challenger,
            columns,
            folds=folds,
            include_validation_probability=True,
        )
        for name, columns in families.items()
    }
    baseline_result = results["baseline_v3"]
    recent_result = results["recent_installment_behaviour"]
    cv_delta = (
        recent_result["cross_validation"]["average_precision"]
        - baseline_result["cross_validation"]["average_precision"]
    )
    validation_delta = (
        recent_result["validation"]["average_precision"]
        - baseline_result["validation"]["average_precision"]
    )
    paired = validation_uncertainty(
        challenger.validation["TARGET"].to_numpy(dtype=int),
        {
            "recent_installment_behaviour": recent_result["_validation_probability"],
            "baseline_v3": baseline_result["_validation_probability"],
        },
        seed=HOME_CREDIT_EXPERIMENT_SEED,
        resamples=250,
        capacities=(),
    )["comparisons"][0]
    for result in results.values():
        result.pop("_validation_probability", None)
    keep = cv_delta > 0 and validation_delta > 0
    return {
        "authorized_use": "academic_static_benchmark_only",
        "test_status": "unopened",
        "fit_split": "train",
        "evaluation_split": "validation",
        "selection_split": "train_cross_validation",
        "primary_metric": "average_precision",
        "folds": folds,
        "experiment_seed": HOME_CREDIT_EXPERIMENT_SEED,
        "model": "lightgbm",
        "parameters": FEATURE_ABLATION_PARAMETERS,
        "feature_versions": {"baseline": "features-v3", "challenger": "features-v4"},
        "hypotheses": {
            "recent_installment_behaviour": (
                "Recent repayment pressure and acceleration can be more informative "
                "than lifetime totals diluted across older history."
            )
        },
        "decision": {
            "status": (
                "keep_recent_installment_behaviour"
                if keep
                else "reject_recent_installment_behaviour"
            ),
            "rule": "keep only when both train-CV AP and validation AP improve",
            "train_cv_average_precision_delta": cv_delta,
            "validation_average_precision_delta": validation_delta,
            "validation_paired_delta": paired,
        },
        "human_explanation": (
            "Recent repayment windows are kept because they improve both train-CV "
            "and validation Average Precision under the same fixed LightGBM protocol."
            if keep
            else "Recent repayment windows are rejected because the improvement did "
            "not hold in both train-CV and validation."
        ),
        "results": results,
    }


def write_feature_ablation_v4(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    output: Path,
    *,
    folds: int = 3,
) -> Path:
    """Write the offline v3-to-v4 recent-behaviour ablation."""
    result = run_feature_ablation_v4(
        baseline_snapshot, challenger_snapshot, folds=folds
    )
    attach_source_hashes(result, challenger_snapshot, output.parent)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output


def write_feature_ablation(
    baseline_snapshot: Path,
    challenger_snapshot: Path,
    output: Path,
    *,
    folds: int = 3,
) -> Path:
    result = run_feature_ablation(baseline_snapshot, challenger_snapshot, folds=folds)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output
