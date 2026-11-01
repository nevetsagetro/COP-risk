from __future__ import annotations

import numpy as np

from cop.evaluation.decision_quality_v3 import (
    decision_quality_report,
    sigmoid_calibration,
)


def test_sigmoid_calibration_uses_train_probabilities() -> None:
    target = np.array([0, 0, 1, 1, 0, 1])
    probability = np.array([0.05, 0.10, 0.60, 0.80, 0.20, 0.70])

    calibrated = sigmoid_calibration(target, probability, probability)

    assert calibrated.shape == probability.shape
    assert np.isfinite(calibrated).all()
    assert ((calibrated >= 0) & (calibrated <= 1)).all()


def test_decision_quality_contains_calibration_capacity_and_thresholds() -> None:
    target = np.array([0, 0, 1, 1, 0, 1])
    probability = np.array([0.05, 0.10, 0.60, 0.80, 0.20, 0.70])

    result = decision_quality_report(
        target,
        target,
        probability,
        probability,
        capacities=(0.5,),
        thresholds=(0.5,),
    )

    assert result["calibration_method"] == "sigmoid_fit_on_train_oof_only"
    assert len(result["raw_capacity"]) == 1
    assert len(result["calibrated_thresholds"]) == 1
    assert result["cost_policy"]["primary_scenario"] == "review_priority"
    curve = result["cost_policy"]["scenarios"]["review_priority"]["curve"]
    assert len(curve) == 6
    assert all(row["false_negative"] >= 0 for row in curve)
    assert all(row["expected_cost"] >= 0 for row in curve)
    selected = result["oof_selected_policy"]
    assert selected["selection_split"] == "train_oof"
    assert 0 < selected["selected_capacity"] <= 1
    assert 0 < selected["train_oof_cutoff"] < 1
