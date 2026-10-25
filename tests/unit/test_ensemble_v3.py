from __future__ import annotations

import numpy as np

from cop.evaluation.ensemble_v3 import evaluate_blend, select_blend_weight


def test_blend_weight_is_selected_from_oof_ap() -> None:
    target = np.array([0, 0, 1, 1])
    lightgbm = np.array([0.05, 0.20, 0.80, 0.70])
    xgboost = np.array([0.10, 0.25, 0.75, 0.65])

    result = select_blend_weight(target, lightgbm, xgboost, step=0.5)

    assert result["selected"]["lightgbm_weight"] in {0.0, 0.5, 1.0}
    assert len(result["candidates"]) == 3


def test_blend_evaluation_preserves_weights_and_metrics() -> None:
    target = np.array([0, 0, 1, 1])
    result = evaluate_blend(
        target,
        np.array([0.05, 0.20, 0.80, 0.70]),
        np.array([0.10, 0.25, 0.75, 0.65]),
        lightgbm_weight=0.75,
    )

    assert result["lightgbm_weight"] == 0.75
    assert result["xgboost_weight"] == 0.25
    assert 0 <= result["metrics"]["average_precision"] <= 1
