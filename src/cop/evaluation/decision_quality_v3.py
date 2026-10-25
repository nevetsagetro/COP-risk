"""Calibration and capacity evidence from cached Home Credit probabilities."""

from __future__ import annotations

from typing import Any

import numpy as np
import numpy.typing as npt
from sklearn.linear_model import LogisticRegression  # type: ignore[import-untyped]

from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.calibration import calibration_bins
from cop.evaluation.policy import capacity_metrics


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
    raw_metrics = binary_classification_metrics(
        validation_target, validation_probability
    )
    calibrated_metrics = binary_classification_metrics(validation_target, calibrated)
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
        "human_explanation": (
            "Average Precision measures ranking quality, while calibration asks "
            "whether probabilities resemble observed rates. Capacity metrics "
            "show what changes when only a fixed review fraction is available."
        ),
    }
