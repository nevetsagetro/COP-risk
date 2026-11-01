from __future__ import annotations

from pathlib import Path
from typing import Any, cast

import numpy as np
import numpy.typing as npt
import optuna
from pytest import MonkeyPatch

from cop.evaluation import model_benchmark_v3


def test_optuna_search_resumes_completed_trials(
    tmp_path: Path, monkeypatch: MonkeyPatch
) -> None:
    calls = 0

    def fake_suggest(
        trial: Any, name: str, *, include_smote_tomek: bool
    ) -> dict[str, float]:
        del name, include_smote_tomek
        return {"x": trial.suggest_float("x", 0.0, 1.0)}

    def fake_cv(
        *args: object, include_oof: bool = False, **kwargs: object
    ) -> tuple[dict[str, object], npt.NDArray[np.float64] | None]:
        nonlocal calls
        del args, kwargs
        calls += 1
        result: dict[str, object] = {
            "folds": [],
            "cross_validation": {"average_precision": 0.5, "roc_auc": 0.5},
            "cross_validation_std": {"average_precision": 0.0, "roc_auc": 0.0},
        }
        return result, np.array([0.1, 0.2], dtype=np.float64) if include_oof else None

    monkeypatch.setattr(model_benchmark_v3, "_suggest", fake_suggest)
    monkeypatch.setattr(
        model_benchmark_v3,
        "_prepare_fold_matrices",
        lambda *args, **kwargs: [],
    )
    monkeypatch.setattr(model_benchmark_v3, "_cv_cached", fake_cv)

    progress = tmp_path / "lightgbm-progress.json"
    data = cast(Any, object())
    first, _ = model_benchmark_v3._optuna_search(
        data,
        "lightgbm",
        folds=3,
        trials=2,
        seed=42,
        progress_path=progress,
    )
    second, _ = model_benchmark_v3._optuna_search(
        data,
        "lightgbm",
        folds=3,
        trials=3,
        seed=42,
        progress_path=progress,
    )

    assert first["trials_completed"] == 2
    assert second["trials_completed"] == 3
    assert calls == 3 + 2  # three trials plus one OOF fit per invocation
    assert progress.with_name("lightgbm-progress-v4.db").is_file()
    study = optuna.load_study(
        study_name="cop-lightgbm-v4-folds3-seed42-smote0",
        storage=f"sqlite:///{progress.with_name('lightgbm-progress-v4.db')}",
    )
    values = [trial.params["x"] for trial in study.trials if trial.value is not None]
    assert len(values) == len(set(values))
