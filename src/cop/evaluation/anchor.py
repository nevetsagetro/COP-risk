"""Strong, interpretable anchors for Home Credit model comparisons."""

from __future__ import annotations

from typing import Any

import numpy as np
import numpy.typing as npt
import pandas as pd
from sklearn.impute import SimpleImputer  # type: ignore[import-untyped]
from sklearn.linear_model import LogisticRegression  # type: ignore[import-untyped]
from sklearn.pipeline import Pipeline  # type: ignore[import-untyped]
from sklearn.preprocessing import StandardScaler  # type: ignore[import-untyped]

from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.policy import capacity_metrics

EXT_SOURCE_FEATURES = ("EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3")


def fit_ext_source_anchor(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    *,
    seed: int = 42,
) -> dict[str, Any]:
    """Fit a leakage-safe three-score logistic anchor on train only."""
    missing = [
        column
        for column in (*EXT_SOURCE_FEATURES, "TARGET")
        if column not in train or column not in validation
    ]
    if missing:
        raise ValueError(f"anchor columns missing: {missing}")
    pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="median", add_indicator=True),
            ),
            ("scaler", StandardScaler()),
            (
                "classifier",
                LogisticRegression(
                    class_weight="balanced", max_iter=300, random_state=seed
                ),
            ),
        ]
    )
    train_features = train.loc[:, list(EXT_SOURCE_FEATURES)]
    validation_features = validation.loc[:, list(EXT_SOURCE_FEATURES)]
    target = train["TARGET"].to_numpy(dtype=np.int64)
    validation_target: npt.NDArray[np.int64] = validation["TARGET"].to_numpy(
        dtype=np.int64
    )
    pipeline.fit(train_features, target)
    probability = pipeline.predict_proba(validation_features)[:, 1]
    metrics = binary_classification_metrics(validation_target, probability)
    capacity = capacity_metrics(validation_target, probability, capacity=0.10)
    return {
        "status": "available",
        "model": "ext_source_only_logistic",
        "features": list(EXT_SOURCE_FEATURES),
        "feature_count": len(EXT_SOURCE_FEATURES),
        "fit_split": "train",
        "evaluation_split": "validation",
        "metrics": metrics,
        "capacity_10_percent": capacity,
        "validation_prevalence": float(validation_target.mean()),
        "test_status": "unopened",
        "human_explanation": (
            "This anchor uses only the three external score inputs and a fixed "
            "logistic pipeline. It tests how much signal the broader engineered "
            "feature set adds beyond a strong, simple reference."
        ),
    }
