"""Calibration and capacity evidence from cached Home Credit probabilities."""

from __future__ import annotations

from typing import Any

import numpy as np
import numpy.typing as npt
from sklearn.linear_model import LogisticRegression  # type: ignore[import-untyped]

from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.calibration import calibration_bins
from cop.evaluation.policy import capacity_metrics

DEFAULT_COST_SCENARIOS: dict[str, dict[str, float | str]] = {
    "review_priority": {
        "label": "Review priority",
        "false_negative_cost": 1.0,
        "false_positive_cost": 0.05,
        "review_cost": 0.02,
    },
    "balanced": {
        "label": "Balanced sensitivity",
        "false_negative_cost": 1.0,
        "false_positive_cost": 0.25,
        "review_cost": 0.02,
    },
    "strict": {
        "label": "Strict review budget",
        "false_negative_cost": 1.0,
        "false_positive_cost": 0.75,
        "review_cost": 0.02,
    },
}


def _cost_curve(
    target: npt.ArrayLike,
    probability: npt.ArrayLike,
    capacities: tuple[float, ...],
    *,
    false_negative_cost: float,
    false_positive_cost: float,
    review_cost: float,
) -> list[dict[str, Any]]:
    """Price a ranked review queue under explicit academic assumptions.

    A selected negative is counted as a false positive for the review queue,
    not as an automatic credit rejection. The values are sensitivity-analysis
    units, not currency or a production loss model.
    """
    actual = np.asarray(target, dtype=np.int64)
    score = np.asarray(probability, dtype=np.float64)
    order = np.argsort(-score, kind="mergesort")
    total_positive = int(actual.sum())
    rows: list[dict[str, Any]] = []
    for capacity in capacities:
        reviewed = max(1, int(np.ceil(actual.size * capacity)))
        selected = order[:reviewed]
        true_positive = int(actual[selected].sum())
        false_positive = reviewed - true_positive
        false_negative = total_positive - true_positive
        expected_cost = (
            false_negative * false_negative_cost
            + false_positive * false_positive_cost
            + reviewed * review_cost
        )
        rows.append(
            {
                "capacity": float(capacity),
                "reviewed_rows": reviewed,
                "true_positive": true_positive,
                "false_positive": false_positive,
                "false_negative": false_negative,
                "expected_cost": float(expected_cost),
                "cost_per_validation_case": float(expected_cost / actual.size),
            }
        )
    return rows


def cost_policy_report(
    target: npt.ArrayLike,
    probability: npt.ArrayLike,
    *,
    capacities: tuple[float, ...] = (0.01, 0.05, 0.10, 0.20, 0.30, 0.50),
    scenarios: dict[str, dict[str, float | str]] | None = None,
) -> dict[str, Any]:
    """Return cached sensitivity curves for a capacity-based review policy."""
    actual = np.asarray(target, dtype=np.int64)
    score = np.asarray(probability, dtype=np.float64)
    if actual.ndim != 1 or score.ndim != 1 or actual.shape != score.shape:
        raise ValueError("target and probability must be aligned vectors")
    if actual.size == 0 or set(actual) != {0, 1}:
        raise ValueError("target must be a non-empty binary vector with both classes")
    active_scenarios = scenarios or DEFAULT_COST_SCENARIOS
    model_scenarios: dict[str, Any] = {}
    for name, definition in active_scenarios.items():
        fn_cost = float(definition["false_negative_cost"])
        fp_cost = float(definition["false_positive_cost"])
        review_cost = float(definition["review_cost"])
        curve = _cost_curve(
            actual,
            score,
            capacities,
            false_negative_cost=fn_cost,
            false_positive_cost=fp_cost,
            review_cost=review_cost,
        )
        best = min(curve, key=lambda row: row["expected_cost"])
        model_scenarios[name] = {
            "label": str(definition["label"]),
            "assumptions": {
                "false_negative_cost": fn_cost,
                "false_positive_cost": fp_cost,
                "review_cost": review_cost,
            },
            "curve": curve,
            "lowest_cost_capacity": best["capacity"],
            "lowest_cost": best["expected_cost"],
        }
    return {
        "status": "available",
        "evaluation_split": "validation",
        "primary_scenario": "review_priority",
        "scenarios": model_scenarios,
        "human_explanation": (
            "The queue is ranked by score and evaluated at fixed review capacities. "
            "The primary scenario makes a missed observed positive 20 times more "
            "costly than an unnecessary review, while retaining two sensitivity "
            "scenarios. These are explicit academic assumptions, not lending losses."
        ),
    }


def _logit(probability: npt.ArrayLike) -> npt.NDArray[np.float64]:
    score = np.asarray(probability, dtype=np.float64)
    clipped = np.clip(score, 1e-6, 1.0 - 1e-6)
    return np.log(clipped / (1.0 - clipped))


def sigmoid_calibration(
    train_target: npt.ArrayLike,
    train_probability: npt.ArrayLike,
    validation_probability: npt.ArrayLike,
) -> npt.NDArray[np.float64]:
    """Fit a sigmoid calibrator on train OOF probabilities only."""
    target = np.asarray(train_target, dtype=np.int64)
    features = _logit(train_probability).reshape(-1, 1)
    calibrator = LogisticRegression(solver="lbfgs", random_state=42)
    calibrator.fit(features, target)
    return np.asarray(
        calibrator.predict_proba(_logit(validation_probability).reshape(-1, 1))[:, 1],
        dtype=np.float64,
    )


def _capacity_cutoff(probability: npt.ArrayLike, capacity: float) -> float:
    """Return the score cutoff for a ranked queue at a fixed capacity."""
    score = np.asarray(probability, dtype=np.float64)
    if score.ndim != 1 or score.size == 0 or not 0 < capacity <= 1:
        raise ValueError("probability must be non-empty and capacity must be in (0, 1]")
    reviewed = max(1, int(np.ceil(score.size * capacity)))
    return float(np.sort(score)[::-1][reviewed - 1])


def decision_quality_report(
    train_target: npt.ArrayLike,
    validation_target: npt.ArrayLike,
    train_probability: npt.ArrayLike,
    validation_probability: npt.ArrayLike,
    *,
    capacities: tuple[float, ...] = (0.05, 0.10, 0.20, 0.30),
    thresholds: tuple[float, ...] = (0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50),
) -> dict[str, Any]:
    """Compare raw and OOF-calibrated probabilities without selecting test."""
    calibrated = sigmoid_calibration(
        train_target, train_probability, validation_probability
    )
    calibrated_train = sigmoid_calibration(
        train_target, train_probability, train_probability
    )
    raw_metrics = binary_classification_metrics(
        validation_target, validation_probability
    )
    calibrated_metrics = binary_classification_metrics(validation_target, calibrated)
    cost_policy = cost_policy_report(validation_target, calibrated)
    train_cost_policy = cost_policy_report(train_target, calibrated_train)
    primary_train_policy = train_cost_policy["scenarios"][
        train_cost_policy["primary_scenario"]
    ]
    selected_capacity = float(primary_train_policy["lowest_cost_capacity"])
    selected_cutoff = _capacity_cutoff(calibrated_train, selected_capacity)
    oof_selected_policy = {
        "selection_split": "train_oof",
        "method": "lowest_relative_cost_under_primary_scenario",
        "primary_scenario": train_cost_policy["primary_scenario"],
        "assumptions": primary_train_policy["assumptions"],
        "selected_capacity": selected_capacity,
        "train_oof_cutoff": selected_cutoff,
        "validation_capacity_metrics": capacity_metrics(
            validation_target, calibrated, capacity=selected_capacity
        ),
        "test_status": "unopened",
        "human_explanation": (
            "The operating point is selected on calibrated train OOF evidence "
            "under declared relative costs, then evaluated once on validation. "
            "It is not a universal probability threshold or an approval rule."
        ),
    }
    return {
        "calibration_method": "sigmoid_fit_on_train_oof_only",
        "raw_validation": raw_metrics,
        "calibrated_validation": calibrated_metrics,
        "raw_reliability": calibration_bins(
            validation_target, validation_probability, bins=10
        ),
        "calibrated_reliability": calibration_bins(
            validation_target, calibrated, bins=10
        ),
        "raw_capacity": [
            capacity_metrics(validation_target, validation_probability, capacity=value)
            for value in capacities
        ],
        "calibrated_capacity": [
            capacity_metrics(validation_target, calibrated, capacity=value)
            for value in capacities
        ],
        "raw_thresholds": [
            {
                "threshold": threshold,
                **{
                    key: value
                    for key, value in binary_classification_metrics(
                        validation_target, validation_probability, threshold=threshold
                    ).items()
                    if key in {"precision", "recall", "f1"}
                },
            }
            for threshold in thresholds
        ],
        "calibrated_thresholds": [
            {
                "threshold": threshold,
                **{
                    key: value
                    for key, value in binary_classification_metrics(
                        validation_target, calibrated, threshold=threshold
                    ).items()
                    if key in {"precision", "recall", "f1"}
                },
            }
            for threshold in thresholds
        ],
        "cost_policy": cost_policy,
        "oof_selected_policy": oof_selected_policy,
        "human_explanation": (
            "Average Precision measures ranking quality, while calibration asks "
            "whether probabilities resemble observed rates. Capacity metrics "
            "show what changes when only a fixed review fraction is available."
        ),
    }
