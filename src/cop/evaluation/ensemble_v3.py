"""OOF-only blending for the Home Credit v3 benchmark."""

from __future__ import annotations

from typing import Any

import numpy as np
import numpy.typing as npt

from cop.evaluation.binary import binary_classification_metrics


def select_blend_weight(
    target: npt.ArrayLike,
    lightgbm_probability: npt.ArrayLike,
    xgboost_probability: npt.ArrayLike,
    *,
    step: float = 0.05,
) -> dict[str, Any]:
    """Select the LightGBM weight using train OOF AP only."""
    if not 0 < step <= 0.5:
        raise ValueError("blend weight step must be in (0, 0.5]")
    target_array = np.asarray(target, dtype=np.int64)
    lightgbm = np.asarray(lightgbm_probability, dtype=np.float64)
    xgboost = np.asarray(xgboost_probability, dtype=np.float64)
    if target_array.shape != lightgbm.shape or target_array.shape != xgboost.shape:
        raise ValueError("blend vectors must be aligned")
    candidates: list[dict[str, float]] = []
    weight = 0.0
    while weight <= 1.0 + 1e-9:
        probability = weight * lightgbm + (1.0 - weight) * xgboost
        metrics = binary_classification_metrics(target_array, probability)
        candidates.append(
            {
                "lightgbm_weight": round(weight, 10),
                "xgboost_weight": round(1.0 - weight, 10),
                "average_precision": float(metrics["average_precision"]),
            }
        )
        weight += step
    selected = max(candidates, key=lambda item: item["average_precision"])
    return {"selected": selected, "candidates": candidates}


def evaluate_blend(
    target: npt.ArrayLike,
    lightgbm_probability: npt.ArrayLike,
    xgboost_probability: npt.ArrayLike,
    *,
    lightgbm_weight: float,
) -> dict[str, Any]:
    """Evaluate a fixed OOF-selected blend on one declared split."""
    lightgbm = np.asarray(lightgbm_probability, dtype=np.float64)
    xgboost = np.asarray(xgboost_probability, dtype=np.float64)
    probability = lightgbm_weight * lightgbm + (1.0 - lightgbm_weight) * xgboost
    return {
        "lightgbm_weight": lightgbm_weight,
        "xgboost_weight": 1.0 - lightgbm_weight,
        "metrics": binary_classification_metrics(target, probability),
    }
