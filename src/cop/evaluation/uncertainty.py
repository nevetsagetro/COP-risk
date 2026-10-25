"""Low-cost uncertainty estimates for cached validation predictions."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Any

import numpy as np
import numpy.typing as npt
from sklearn.metrics import average_precision_score  # type: ignore[import-untyped]


def _capacity_metrics(
    target: npt.NDArray[np.int8], score: npt.NDArray[np.float64], capacity: float
) -> tuple[float, float]:
    """Return precision and recall for the highest-ranked validation cases."""
    count = max(1, int(np.ceil(target.size * capacity)))
    selected = np.argpartition(score, -count)[-count:]
    positives = float(target[selected].sum())
    total_positives = float(target.sum())
    return positives / count, positives / total_positives if total_positives else 0.0


def validation_uncertainty(
    target: npt.ArrayLike,
    predictions: Mapping[str, npt.ArrayLike],
    *,
    seed: int = 42,
    resamples: int = 250,
    capacities: Sequence[float] = (0.05, 0.10, 0.20),
) -> dict[str, Any]:
    """Estimate validation AP and capacity uncertainty with a paired bootstrap.

    Only frozen predictions are consumed. No model is fitted and no test data is
    opened. Intervals describe uncertainty on this validation population, not
    temporal or production confidence.
    """
    if resamples < 20:
        raise ValueError("resamples must be at least 20")
    actual = np.asarray(target, dtype=np.int8)
    if actual.ndim != 1 or actual.size == 0 or np.unique(actual).size < 2:
        raise ValueError("target must contain both classes")
    scores: dict[str, npt.NDArray[np.float64]] = {
        name: np.asarray(values, dtype=np.float64)
        for name, values in predictions.items()
    }
    if not scores or any(values.shape != actual.shape for values in scores.values()):
        raise ValueError("predictions must be non-empty and match target length")

    rng = np.random.default_rng(seed)
    positive_indices = np.flatnonzero(actual == 1)
    negative_indices = np.flatnonzero(actual == 0)
    positive_samples = rng.choice(
        positive_indices, size=(resamples, positive_indices.size), replace=True
    )
    negative_samples = rng.choice(
        negative_indices, size=(resamples, negative_indices.size), replace=True
    )
    indices = np.concatenate((positive_samples, negative_samples), axis=1)
    models: dict[str, Any] = {}
    for name, score in scores.items():
        point_ap = float(average_precision_score(actual, score))
        ap_samples = np.empty(resamples, dtype=float)
        capacity_samples = {
            float(capacity): np.empty(resamples, dtype=float)
            for capacity in capacities
        }
        for index, sample in enumerate(indices):
            sample_target = actual[sample]
            sample_score = score[sample]
            ap_samples[index] = average_precision_score(sample_target, sample_score)
            for capacity, values in capacity_samples.items():
                values[index] = _capacity_metrics(
                    sample_target, sample_score, capacity
                )[0]
        capacity_report: dict[str, Any] = {}
        for capacity, values in capacity_samples.items():
            point_precision, point_recall = _capacity_metrics(actual, score, capacity)
            capacity_report[f"{capacity:.2f}"] = {
                "precision_at_capacity": point_precision,
                "recall_at_capacity": point_recall,
                "precision_ci_95": [
                    float(np.quantile(values, 0.025)),
                    float(np.quantile(values, 0.975)),
                ],
            }
        models[name] = {
            "average_precision": point_ap,
            "average_precision_ci_95": [
                float(np.quantile(ap_samples, 0.025)),
                float(np.quantile(ap_samples, 0.975)),
            ],
            "capacity": capacity_report,
        }
    comparisons: list[dict[str, Any]] = []
    model_names = list(models)
    for index, left_name in enumerate(model_names):
        left_interval = models[left_name]["average_precision_ci_95"]
        for right_name in model_names[index + 1 :]:
            right_interval = models[right_name]["average_precision_ci_95"]
            overlaps = max(left_interval[0], right_interval[0]) <= min(
                left_interval[1], right_interval[1]
            )
            comparisons.append(
                {
                    "left": left_name,
                    "right": right_name,
                    "intervals_overlap": overlaps,
                    "verdict": "not_conclusive" if overlaps else "separated",
                }
            )
    return {
        "status": "available",
        "report_version": 1,
        "authorized_use": "academic_static_benchmark_only",
        "fit_split": "train",
        "evaluation_split": "validation",
        "primary_metric": "average_precision",
        "method": "paired bootstrap over frozen validation predictions",
        "resamples": resamples,
        "seed": seed,
        "test_status": "unopened",
        "human_explanation": (
            "The interval shows how much the validation estimate changes when the "
            "observed validation cases are resampled. Overlapping intervals mean a "
            "small model difference should not be presented as a proven win."
        ),
        "models": models,
        "comparisons": comparisons,
    }
