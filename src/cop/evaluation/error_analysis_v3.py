"""Aggregate errors and permitted segment evidence for Home Credit v3."""

from __future__ import annotations

from typing import Any

import numpy as np
import numpy.typing as npt
import pandas as pd

from cop.evaluation.binary import binary_classification_metrics


def _segment_metrics(
    target: npt.NDArray[np.int64],
    probability: npt.NDArray[np.float64],
    *,
    threshold: float,
) -> dict[str, Any]:
    predicted = probability >= threshold
    result: dict[str, Any] = {
        "cases": int(target.size),
        "positive_rate": float(target.mean()) if target.size else 0.0,
        "predicted_positive_rate": float(predicted.mean()) if target.size else 0.0,
        "false_positives": int(((predicted == 1) & (target == 0)).sum()),
        "false_negatives": int(((predicted == 0) & (target == 1)).sum()),
    }
    if target.size and set(target) == {0, 1}:
        result["metrics"] = binary_classification_metrics(target, probability)
    else:
        result["metrics"] = None
    return result


def _bands(
    train_values: pd.Series[Any],
    validation_values: pd.Series[Any],
    prefix: str,
) -> pd.Series[Any]:
    numeric_train = pd.to_numeric(train_values, errors="coerce")
    numeric_validation = pd.to_numeric(validation_values, errors="coerce")
    edges = numeric_train.quantile([0.0, 0.5, 0.9, 1.0]).to_numpy(dtype=np.float64)
    edges = np.unique(edges)
    if len(edges) < 2:
        return pd.Series([f"{prefix}_all"] * len(validation_values), dtype="string")
    labels = [f"{prefix}_{index + 1}" for index in range(len(edges) - 1)]
    values = numeric_validation.to_numpy(dtype=np.float64)
    result = pd.Series(
        [
            f"{prefix}_missing"
            if not np.isfinite(value)
            else labels[min(int(np.digitize(value, edges[1:-1])), len(labels) - 1)]
            for value in values
        ],
        dtype="string",
    )
    return result


def error_segment_report(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    probability: npt.ArrayLike,
    *,
    threshold: float = 0.5,
) -> dict[str, Any]:
    """Describe errors by non-protected, support-preserving feature segments."""
    if not 0 < threshold < 1:
        raise ValueError("error-analysis threshold must be between zero and one")
    target = validation["TARGET"].to_numpy(dtype=np.int64)
    score = np.asarray(probability, dtype=np.float64)
    if score.shape != target.shape:
        raise ValueError("validation probabilities and target are not aligned")
    segments = pd.DataFrame(
        {
            "missingness": np.where(
                validation["APPLICATION_MISSING_COUNT"].fillna(0).to_numpy() > 0,
                "missing_present",
                "complete_application",
            ),
            "income_band": _bands(
                train["AMT_INCOME_TOTAL"], validation["AMT_INCOME_TOTAL"], "income"
            ),
            "credit_band": _bands(
                train["AMT_CREDIT"], validation["AMT_CREDIT"], "credit"
            ),
        }
    )
    predicted = score >= threshold
    errors = {
        "threshold": threshold,
        "cases": int(target.size),
        "false_positives": int(((predicted == 1) & (target == 0)).sum()),
        "false_negatives": int(((predicted == 0) & (target == 1)).sum()),
        "true_positives": int(((predicted == 1) & (target == 1)).sum()),
        "true_negatives": int(((predicted == 0) & (target == 0)).sum()),
    }
    by_segment: dict[str, dict[str, Any]] = {}
    for column in segments.columns:
        values = segments[column].astype("string")
        by_segment[column] = {}
        for raw_value in values.dropna().unique().tolist():
            value = str(raw_value)
            mask = values.to_numpy() == value
            by_segment[column][value] = _segment_metrics(
                target[mask], score[mask], threshold=threshold
            )
    return {
        "threshold": threshold,
        "errors": errors,
        "segments": by_segment,
        "excluded_inputs": [
            "CODE_GENDER",
            "DAYS_BIRTH",
            "FLAG_OWN_CAR",
            "FLAG_OWN_REALTY",
            "NAME_EDUCATION_TYPE",
            "NAME_FAMILY_STATUS",
            "NAME_HOUSING_TYPE",
        ],
        "human_explanation": (
            "False positives are non-target cases raised by the fixed threshold; "
            "false negatives are target cases missed. Segment summaries describe "
            "error concentration and are not fairness claims."
        ),
    }
