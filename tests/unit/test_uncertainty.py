from __future__ import annotations

import numpy as np

from cop.evaluation.uncertainty import validation_uncertainty


def test_validation_uncertainty_is_reproducible_and_closed() -> None:
    target = np.array([0, 1, 0, 1, 0, 0, 1, 0, 1, 0])
    scores = np.array([0.1, 0.9, 0.2, 0.8, 0.3, 0.4, 0.7, 0.05, 0.6, 0.15])
    first = validation_uncertainty(target, {"lightgbm": scores}, resamples=30)
    second = validation_uncertainty(target, {"lightgbm": scores}, resamples=30)

    assert first == second
    assert first["test_status"] == "unopened"
    assert first["models"]["lightgbm"]["average_precision"] > 0.0
    assert "0.10" in first["models"]["lightgbm"]["capacity"]
    assert first["comparisons"] == []
