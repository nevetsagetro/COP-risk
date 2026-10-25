from __future__ import annotations

import numpy as np
import pandas as pd

from cop.evaluation.model_benchmark_v3 import _build_model, _resampling_options
from cop.training.home_credit import HomeCreditData


def _small_data() -> HomeCreditData:
    train = pd.DataFrame(
        {
            "SK_ID_CURR": np.arange(24),
            "TARGET": [0] * 18 + [1] * 6,
            "feature_a": np.linspace(0.0, 1.0, 24),
            "split": ["train"] * 24,
        }
    )
    validation = train.iloc[:2].copy()
    validation["split"] = "validation"
    return HomeCreditData(train, validation, ("feature_a",))


def test_smote_tomek_is_an_optional_fold_safe_benchmark_variant() -> None:
    assert "none" in _resampling_options()
    assert "smote_tomek" not in _resampling_options()
    assert "smote_tomek" in _resampling_options(include_smote_tomek=True)

    model = _build_model(
        _small_data(),
        "logistic_regression",
        {
            "C": 1.0,
            "class_weight": "none",
            "resampling": "smote_tomek",
        },
    )

    assert model.named_steps["resampler"].__class__.__name__ == "SMOTETomek"
    model.fit(
        _small_data().train[["feature_a"]],
        _small_data().train["TARGET"],
    )


def test_smote_tomek_uses_one_neighbor_worker() -> None:
    model = _build_model(
        _small_data(),
        "lightgbm",
        {
            "learning_rate": 0.05,
            "n_estimators": 5,
            "num_leaves": 15,
            "max_depth": 4,
            "min_child_samples": 5,
            "subsample": 1.0,
            "colsample_bytree": 1.0,
            "reg_lambda": 1.0,
            "class_weight": "none",
            "resampling": "smote_tomek",
        },
    )

    assert model.named_steps["resampler"].n_jobs == 1
