"""Offline Optuna benchmark and OOF artifacts for Home Credit v3."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt
import pandas as pd
from lightgbm import LGBMClassifier
from sklearn.linear_model import LogisticRegression  # type: ignore[import-untyped]
from sklearn.model_selection import StratifiedKFold  # type: ignore[import-untyped]
from sklearn.pipeline import Pipeline  # type: ignore[import-untyped]

from cop.data.hashing import sha256_file
from cop.evaluation.artifacts import attach_source_hashes
from cop.evaluation.binary import binary_classification_metrics
from cop.evaluation.home_credit_v3 import report_contract, reproducibility_metadata
from cop.training.home_credit import (
    HOME_CREDIT_EXPERIMENT_SEED,
    HomeCreditData,
    _positive_probability,
    _preprocessor,
    load_static_development_data,
)

MODEL_NAMES = ("logistic_regression", "lightgbm", "xgboost", "catboost")
SEARCH_SPACE_VERSION = "v4"


def _persistent_study_paths(
    progress_path: Path, name: str, folds: int, seed: int, include_smote_tomek: bool
) -> tuple[Path, str]:
    """Return the isolated Optuna database and stable study identity."""
    storage_path = progress_path.with_name(
        f"{progress_path.stem}-{SEARCH_SPACE_VERSION}.db"
    )
    study_name = (
        f"cop-{name}-{SEARCH_SPACE_VERSION}-folds{folds}-seed{seed}-"
        f"smote{int(include_smote_tomek)}"
    )
    return storage_path, study_name


EARLY_STOPPING_ROUNDS = 30
FoldMatrices = list[
    tuple[Any, Any, npt.NDArray[np.int64], npt.NDArray[np.int64], npt.NDArray[np.int64]]
]


def _local_threads() -> int:
    return max(1, int(os.environ.get("COP_NUM_THREADS", "1")))


def _trial_budgets(total_trials: int) -> dict[str, int]:
    """Distribute one bounded benchmark budget across model families.

    Boosted families receive most of the budget because they expose more
    hyperparameters; Logistic Regression remains a useful low-cost anchor.
    This keeps ``make all`` bounded locally while recording the exact budget
    used for every family in the report.
    """
    if total_trials < len(MODEL_NAMES):
        raise ValueError("total_trials must provide at least one trial per model")
    weights = {
        "logistic_regression": 0.10,
        "lightgbm": 0.40,
        "xgboost": 0.25,
        "catboost": 0.25,
    }
    budgets = {
        name: max(1, int(total_trials * weight)) for name, weight in weights.items()
    }
    remainder = total_trials - sum(budgets.values())
    budgets["lightgbm"] += remainder
    return budgets


def _selected_trial_budgets(
    total_trials: int, models: tuple[str, ...]
) -> dict[str, int]:
    """Allocate a total budget, or all trials when one model is isolated."""
    if not models:
        raise ValueError("at least one model is required")
    unknown = set(models) - set(MODEL_NAMES)
    if unknown:
        raise ValueError(f"unsupported model families: {sorted(unknown)}")
    if len(models) == 1:
        return {models[0]: total_trials}
    all_budgets = _trial_budgets(total_trials)
    return {name: all_budgets[name] for name in models}


def _resampling_options(*, include_smote_tomek: bool = False) -> tuple[str, ...]:
    try:
        import imblearn  # type: ignore[import-untyped]  # noqa: F401
    except ImportError:
        return ("none",)
    return ("none", "smote_tomek") if include_smote_tomek else ("none",)


def _class_weight(value: str | None) -> str | None:
    return None if value in {None, "none"} else value


def _build_model(
    data: HomeCreditData,
    name: str,
    parameters: dict[str, Any],
    *,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
) -> Any:
    features = data.train.loc[:, list(data.feature_columns)]
    class_weight = _class_weight(parameters.get("class_weight"))
    if name == "logistic_regression":
        classifier: Any = LogisticRegression(
            C=float(parameters["C"]),
            class_weight=class_weight,
            max_iter=700,
            solver="liblinear",
            random_state=seed,
        )
        scale_numeric = True
    elif name == "lightgbm":
        classifier = LGBMClassifier(
            learning_rate=float(parameters["learning_rate"]),
            n_estimators=int(parameters["n_estimators"]),
            num_leaves=int(parameters["num_leaves"]),
            max_depth=int(parameters["max_depth"]),
            min_child_samples=int(parameters["min_child_samples"]),
            subsample=float(parameters["subsample"]),
            colsample_bytree=float(parameters["colsample_bytree"]),
            reg_lambda=float(parameters["reg_lambda"]),
            reg_alpha=float(parameters.get("reg_alpha", 0.0)),
            class_weight=class_weight,
            metric="average_precision",
            n_jobs=_local_threads(),
            random_state=seed,
            verbosity=-1,
        )
        scale_numeric = False
    else:
        if name == "xgboost":
            from xgboost import XGBClassifier

            classifier = XGBClassifier(
                n_estimators=int(parameters["n_estimators"]),
                max_depth=int(parameters["max_depth"]),
                learning_rate=float(parameters["learning_rate"]),
                min_child_weight=float(parameters["min_child_weight"]),
                subsample=float(parameters["subsample"]),
                colsample_bytree=float(parameters["colsample_bytree"]),
                reg_lambda=float(parameters["reg_lambda"]),
                reg_alpha=float(parameters.get("reg_alpha", 0.0)),
                scale_pos_weight=float(parameters["scale_pos_weight"]),
                eval_metric="aucpr",
                n_jobs=_local_threads(),
                random_state=seed,
            )
        elif name == "catboost":
            from catboost import CatBoostClassifier  # type: ignore[import-untyped]

            classifier = CatBoostClassifier(
                iterations=int(parameters["iterations"]),
                depth=int(parameters["depth"]),
                learning_rate=float(parameters["learning_rate"]),
                l2_leaf_reg=float(parameters["l2_leaf_reg"]),
                random_strength=float(parameters["random_strength"]),
                auto_class_weights=(
                    None if parameters["auto_class_weights"] == "none" else "Balanced"
                ),
                random_seed=seed,
                loss_function="Logloss",
                eval_metric="PRAUC",
                verbose=False,
                thread_count=_local_threads(),
                allow_writing_files=False,
            )
        else:
            raise ValueError(f"unsupported Home Credit model family: {name}")
        scale_numeric = False
    pipeline_steps: list[tuple[str, Any]] = [
        ("preprocessor", _preprocessor(features, scale_numeric=scale_numeric))
    ]
    if parameters.get("resampling") == "smote_tomek":
        from imblearn import (
            pipeline as imblearn_pipeline,
        )
        from imblearn.combine import SMOTETomek  # type: ignore[import-untyped]

        pipeline_steps.append(("resampler", SMOTETomek(random_state=seed, n_jobs=1)))
        pipeline_steps.append(("classifier", classifier))
        return imblearn_pipeline.Pipeline(steps=pipeline_steps)
    pipeline_steps.append(("classifier", classifier))
    return Pipeline(steps=pipeline_steps)


def _suggest(
    trial: Any, name: str, *, include_smote_tomek: bool = False
) -> dict[str, Any]:
    if name == "logistic_regression":
        return {
            "C": trial.suggest_float("C", 0.03, 3.0, log=True),
            "class_weight": trial.suggest_categorical(
                "class_weight", ["none", "balanced"]
            ),
            "resampling": trial.suggest_categorical(
                "resampling",
                list(_resampling_options(include_smote_tomek=include_smote_tomek)),
            ),
        }
    if name == "lightgbm":
        return {
            # The previous MVP space stopped at 1,000 trees and 0.03 learning
            # rate. This profile lets early stopping decide whether a slower
            # learner continues to add signal instead of truncating it first.
            "learning_rate": trial.suggest_float("learning_rate", 0.01, 0.08, log=True),
            "n_estimators": trial.suggest_int("n_estimators", 400, 2500, step=100),
            "num_leaves": trial.suggest_int("num_leaves", 15, 127),
            "max_depth": trial.suggest_categorical(
                "max_depth", [-1, 3, 4, 5, 6, 7, 8, 10, 12]
            ),
            "min_child_samples": trial.suggest_int(
                "min_child_samples", 20, 240, step=20
            ),
            "subsample": trial.suggest_float("subsample", 0.75, 1.0),
            "colsample_bytree": trial.suggest_float("colsample_bytree", 0.75, 1.0),
            "reg_lambda": trial.suggest_float("reg_lambda", 1e-8, 20.0, log=True),
            "reg_alpha": trial.suggest_float("reg_alpha", 1e-8, 20.0, log=True),
            "class_weight": trial.suggest_categorical(
                "class_weight", ["none", "balanced"]
            ),
            "resampling": trial.suggest_categorical(
                "resampling",
                list(_resampling_options(include_smote_tomek=include_smote_tomek)),
            ),
        }
    if name == "xgboost":
        return {
            "n_estimators": trial.suggest_int("n_estimators", 200, 1000, step=100),
            "max_depth": trial.suggest_int("max_depth", 3, 8),
            "learning_rate": trial.suggest_float("learning_rate", 0.03, 0.12, log=True),
            "min_child_weight": trial.suggest_float("min_child_weight", 1.0, 12.0),
            "subsample": trial.suggest_float("subsample", 0.75, 1.0),
            "colsample_bytree": trial.suggest_float("colsample_bytree", 0.75, 1.0),
            "reg_lambda": trial.suggest_float("reg_lambda", 0.0, 8.0),
            "reg_alpha": trial.suggest_float("reg_alpha", 1e-8, 8.0, log=True),
            "scale_pos_weight": trial.suggest_float("scale_pos_weight", 1.0, 5.0),
            "resampling": trial.suggest_categorical(
                "resampling",
                list(_resampling_options(include_smote_tomek=include_smote_tomek)),
            ),
        }
    return {
        "iterations": trial.suggest_int("iterations", 200, 1000, step=100),
        "depth": trial.suggest_int("depth", 4, 8),
        "learning_rate": trial.suggest_float("learning_rate", 0.03, 0.12, log=True),
        "l2_leaf_reg": trial.suggest_float("l2_leaf_reg", 1.0, 30.0, log=True),
        "random_strength": trial.suggest_float("random_strength", 0.0, 2.0),
        "auto_class_weights": trial.suggest_categorical(
            "auto_class_weights", ["none", "balanced"]
        ),
        "resampling": trial.suggest_categorical(
            "resampling",
            list(_resampling_options(include_smote_tomek=include_smote_tomek)),
        ),
    }


def _fit_fold_with_early_stopping(
    model: Any,
    name: str,
    parameters: dict[str, Any],
    train_features: pd.DataFrame,
    train_target: npt.NDArray[np.int64],
    validation_features: pd.DataFrame,
    validation_target: npt.NDArray[np.int64],
    *,
    seed: int,
) -> int | None:
    """Fit one fold with a fold-local validation set for tree early stopping."""
    if name == "logistic_regression":
        model.fit(train_features, train_target)
        return None
    preprocessor = model.named_steps["preprocessor"]
    train_transformed = preprocessor.fit_transform(train_features, train_target)
    validation_transformed = preprocessor.transform(validation_features)
    if parameters.get("resampling") == "smote_tomek":
        # Resample only the fold's training matrix.  The untouched fold remains
        # the early-stopping and scoring reference, so SMOTE-Tomek cannot leak
        # validation information while the tree still gets its native stopping
        # criterion.
        from imblearn.combine import SMOTETomek

        train_transformed, train_target = SMOTETomek(
            random_state=seed, n_jobs=1
        ).fit_resample(train_transformed, train_target)
    classifier = model.named_steps["classifier"]
    if name == "lightgbm":
        from lightgbm import early_stopping

        classifier.fit(
            train_transformed,
            train_target,
            eval_X=validation_transformed,
            eval_y=validation_target,
            callbacks=[early_stopping(EARLY_STOPPING_ROUNDS, verbose=False)],
        )
    elif name == "xgboost":
        classifier.set_params(early_stopping_rounds=EARLY_STOPPING_ROUNDS)
        classifier.fit(
            train_transformed,
            train_target,
            eval_set=[(validation_transformed, validation_target)],
            verbose=False,
        )
    elif name == "catboost":
        classifier.fit(
            train_transformed,
            train_target,
            eval_set=(validation_transformed, validation_target),
            early_stopping_rounds=EARLY_STOPPING_ROUNDS,
            verbose=False,
        )
    else:
        model.fit(train_features, train_target)
        return None
    best_iteration = getattr(classifier, "best_iteration_", None)
    return int(best_iteration) if best_iteration is not None else None


def _prepare_fold_matrices(
    data: HomeCreditData,
    name: str,
    *,
    folds: int,
    seed: int,
) -> FoldMatrices:
    """Fit each fold preprocessor once and reuse it across Optuna trials."""
    features = data.train.loc[:, list(data.feature_columns)]
    target = data.train["TARGET"].to_numpy(dtype=np.int64)
    splitter = StratifiedKFold(n_splits=folds, shuffle=True, random_state=seed)
    matrices: FoldMatrices = []
    for train_index, fold_index in splitter.split(features, target):
        preprocessor = _preprocessor(
            features, scale_numeric=name == "logistic_regression"
        )
        train_transformed = preprocessor.fit_transform(
            features.iloc[train_index], target[train_index]
        )
        validation_transformed = preprocessor.transform(features.iloc[fold_index])
        matrices.append(
            (
                train_transformed,
                validation_transformed,
                target[train_index],
                target[fold_index],
                fold_index,
            )
        )
    return matrices


def _fit_transformed_classifier(
    classifier: Any,
    name: str,
    train_transformed: Any,
    train_target: npt.NDArray[np.int64],
    validation_transformed: Any,
    validation_target: npt.NDArray[np.int64],
) -> int | None:
    """Fit a classifier on a cached fold matrix with model-native early stopping."""
    if name == "logistic_regression":
        classifier.fit(train_transformed, train_target)
        return None
    if name == "lightgbm":
        from lightgbm import early_stopping

        classifier.fit(
            train_transformed,
            train_target,
            eval_X=validation_transformed,
            eval_y=validation_target,
            callbacks=[early_stopping(EARLY_STOPPING_ROUNDS, verbose=False)],
        )
    elif name == "xgboost":
        classifier.set_params(early_stopping_rounds=EARLY_STOPPING_ROUNDS)
        classifier.fit(
            train_transformed,
            train_target,
            eval_set=[(validation_transformed, validation_target)],
            verbose=False,
        )
    elif name == "catboost":
        classifier.fit(
            train_transformed,
            train_target,
            eval_set=(validation_transformed, validation_target),
            early_stopping_rounds=EARLY_STOPPING_ROUNDS,
            verbose=False,
        )
    else:
        raise ValueError(f"unsupported Home Credit model family: {name}")
    best_iteration = getattr(classifier, "best_iteration_", None)
    return int(best_iteration) if best_iteration is not None else None


def _cv_cached(
    data: HomeCreditData,
    name: str,
    parameters: dict[str, Any],
    fold_matrices: FoldMatrices,
    *,
    include_oof: bool = False,
    seed: int,
) -> tuple[dict[str, Any], npt.NDArray[np.float64] | None]:
    target = data.train["TARGET"].to_numpy(dtype=np.int64)
    oof = np.full(len(target), np.nan, dtype=np.float64) if include_oof else None
    fold_metrics: list[dict[str, float]] = []
    best_iterations: list[int] = []
    for (
        train_transformed,
        validation_transformed,
        train_target,
        validation_target,
        fold_index,
    ) in fold_matrices:
        model = _build_model(data, name, parameters, seed=seed)
        classifier = model.named_steps["classifier"]
        if parameters.get("resampling") == "smote_tomek":
            from imblearn.combine import SMOTETomek

            train_transformed, train_target = SMOTETomek(
                random_state=seed, n_jobs=1
            ).fit_resample(train_transformed, train_target)
            classifier.fit(train_transformed, train_target)
            best_iteration = None
        else:
            best_iteration = _fit_transformed_classifier(
                classifier,
                name,
                train_transformed,
                train_target,
                validation_transformed,
                validation_target,
            )
        if best_iteration is not None:
            best_iterations.append(best_iteration)
        probability = np.asarray(classifier.predict_proba(validation_transformed))[:, 1]
        if oof is not None:
            oof[fold_index] = probability
        metrics = binary_classification_metrics(validation_target, probability)
        fold_metrics.append(
            {
                key: float(metrics[key])
                for key in ("roc_auc", "average_precision", "brier_score", "log_loss")
            }
        )
    aggregate = {
        key: float(np.mean([metric[key] for metric in fold_metrics]))
        for key in fold_metrics[0]
    }
    variation = {
        key: float(np.std([metric[key] for metric in fold_metrics], ddof=0))
        for key in fold_metrics[0]
    }
    return (
        {
            "folds": fold_metrics,
            "cross_validation": aggregate,
            "cross_validation_std": variation,
            "early_stopping": {
                "rounds": EARLY_STOPPING_ROUNDS,
                "best_iterations": best_iterations,
            },
        },
        oof,
    )


def _cv(
    data: HomeCreditData,
    name: str,
    parameters: dict[str, Any],
    *,
    folds: int,
    include_oof: bool = False,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
) -> tuple[dict[str, Any], npt.NDArray[np.float64] | None]:
    features = data.train.loc[:, list(data.feature_columns)]
    target = data.train["TARGET"].to_numpy(dtype=np.int64)
    splitter = StratifiedKFold(n_splits=folds, shuffle=True, random_state=seed)
    fold_metrics: list[dict[str, float]] = []
    oof = np.full(len(target), np.nan, dtype=np.float64) if include_oof else None
    best_iterations: list[int] = []
    for train_index, fold_index in splitter.split(features, target):
        model = _build_model(data, name, parameters, seed=seed)
        best_iteration = _fit_fold_with_early_stopping(
            model,
            name,
            parameters,
            features.iloc[train_index],
            target[train_index],
            features.iloc[fold_index],
            target[fold_index],
            seed=seed,
        )
        if best_iteration is not None:
            best_iterations.append(best_iteration)
        probability = _positive_probability(model, features.iloc[fold_index])
        if oof is not None:
            oof[fold_index] = probability
        metrics = binary_classification_metrics(target[fold_index], probability)
        fold_metrics.append(
            {
                key: float(metrics[key])
                for key in ("roc_auc", "average_precision", "brier_score", "log_loss")
            }
        )
    aggregate = {
        key: float(np.mean([metric[key] for metric in fold_metrics]))
        for key in fold_metrics[0]
    }
    variation = {
        key: float(np.std([metric[key] for metric in fold_metrics], ddof=0))
        for key in fold_metrics[0]
    }
    return (
        {
            "folds": fold_metrics,
            "cross_validation": aggregate,
            "cross_validation_std": variation,
            "early_stopping": {
                "rounds": EARLY_STOPPING_ROUNDS,
                "best_iterations": best_iterations,
            },
        },
        oof,
    )


def _optuna_search(
    data: HomeCreditData,
    name: str,
    *,
    folds: int,
    trials: int,
    seed: int,
    batch_size: int = 5,
    progress_path: Path | None = None,
    include_smote_tomek: bool = False,
) -> tuple[dict[str, Any], dict[str, Any]]:
    import optuna

    optuna.logging.set_verbosity(optuna.logging.WARNING)
    storage: str | None = None
    study_name: str | None = None
    if progress_path is not None:
        # Keep Optuna's state beside the progress file.  A journal/database per
        # family makes an interrupted heavy model resumable without sharing
        # locks or state with the other families.
        storage_path, study_name = _persistent_study_paths(
            progress_path, name, folds, seed, include_smote_tomek
        )
        storage = f"sqlite:///{storage_path.resolve()}"
    fold_matrices = _prepare_fold_matrices(data, name, folds=folds, seed=seed)
    resume_offset = 0
    if storage is not None and storage_path.exists():
        try:
            existing = optuna.load_study(study_name=study_name, storage=storage)
            resume_offset = len(existing.trials)
        except Exception:  # pragma: no cover - only reached for a new/partial DB
            resume_offset = 0
    study = optuna.create_study(
        direction="maximize",
        sampler=optuna.samplers.TPESampler(seed=seed + resume_offset),
        storage=storage,
        study_name=study_name,
        load_if_exists=storage is not None,
    )

    def objective(trial: Any) -> float:
        parameters = _suggest(trial, name, include_smote_tomek=include_smote_tomek)
        result, _ = _cv_cached(data, name, parameters, fold_matrices, seed=seed)
        trial.set_user_attr("cv_std", result["cross_validation_std"])
        return float(result["cross_validation"]["average_precision"])

    if batch_size < 1:
        raise ValueError("batch_size must be at least one")
    completed = sum(
        trial.state == optuna.trial.TrialState.COMPLETE for trial in study.trials
    )
    while completed < trials:
        current_batch = min(batch_size, trials - completed)
        study.optimize(objective, n_trials=current_batch)
        completed = sum(
            trial.state == optuna.trial.TrialState.COMPLETE for trial in study.trials
        )
        if progress_path is not None:
            progress_path.parent.mkdir(parents=True, exist_ok=True)
            temporary = progress_path.with_suffix(progress_path.suffix + ".tmp")
            temporary.write_text(
                json.dumps(
                    {
                        "model": name,
                        "status": "running",
                        "trials_completed": completed,
                        "trials_requested": trials,
                        "best_value": study.best_value,
                        "study_name": study.study_name,
                        "storage": str(storage_path) if storage else None,
                    },
                    indent=2,
                )
                + "\n"
            )
            temporary.replace(progress_path)
    selected_parameters = dict(study.best_params)
    selected_cv, oof = _cv_cached(
        data, name, selected_parameters, fold_matrices, include_oof=True, seed=seed
    )
    if oof is None or not np.isfinite(oof).all():
        raise ValueError(f"OOF probabilities are incomplete for {name}")
    return (
        {
            "status": "available",
            "search": "Optuna TPE",
            "search_space_version": SEARCH_SPACE_VERSION,
            "sampler_seed": seed + resume_offset,
            "trials_requested": trials,
            "trials_completed": sum(
                trial.state == optuna.trial.TrialState.COMPLETE
                for trial in study.trials
            ),
            "trials_failed": sum(
                trial.state == optuna.trial.TrialState.FAIL for trial in study.trials
            ),
            "parameters": selected_parameters,
            **selected_cv,
            "trial_history": [
                {
                    "number": trial.number,
                    "state": trial.state.name,
                    "value": trial.value,
                    "parameters": trial.params,
                }
                for trial in study.trials
            ],
        },
        {"oof": oof},
    )


def run_model_benchmark_v3(
    snapshot_directory: Path,
    *,
    folds: int = 3,
    trials: int = 3,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
    batch_size: int = 5,
    include_smote_tomek: bool = False,
    model_names: tuple[str, ...] = MODEL_NAMES,
    progress_directory: Path | None = None,
) -> tuple[dict[str, Any], pd.DataFrame, pd.DataFrame]:
    """Tune four classical families on train-CV and evaluate once on validation."""
    snapshot_directory = snapshot_directory.resolve(strict=True)
    data = load_static_development_data(snapshot_directory)
    manifest = json.loads(
        (snapshot_directory / "manifest.json").read_text(encoding="utf-8")
    )
    fingerprint = sha256_file(snapshot_directory / "manifest.json")
    validation_features = data.validation.loc[:, list(data.feature_columns)]
    validation_target = data.validation["TARGET"].to_numpy(dtype=np.int64)
    oof_frame = pd.DataFrame(
        {"SK_ID_CURR": data.train["SK_ID_CURR"], "TARGET": data.train["TARGET"]}
    )
    validation_frame = pd.DataFrame(
        {
            "SK_ID_CURR": data.validation["SK_ID_CURR"],
            "TARGET": data.validation["TARGET"],
        }
    )
    model_results: dict[str, Any] = {}
    trial_budgets = _selected_trial_budgets(trials, model_names)
    for name in model_names:
        try:
            result, artifacts = _optuna_search(
                data,
                name,
                folds=folds,
                trials=trial_budgets[name],
                seed=seed,
                batch_size=batch_size,
                progress_path=(
                    progress_directory / f"{name}-progress.json"
                    if progress_directory is not None
                    else None
                ),
                include_smote_tomek=include_smote_tomek,
            )
        except ImportError as error:
            model_results[name] = {"status": "unavailable", "reason": str(error)}
            continue
        selected_model = _build_model(data, name, result["parameters"], seed=seed)
        selected_model.fit(
            data.train.loc[:, list(data.feature_columns)],
            data.train["TARGET"].to_numpy(dtype=np.int64),
        )
        validation_probability = _positive_probability(
            selected_model, validation_features
        )
        oof_frame[f"{name}_probability"] = artifacts["oof"]
        validation_frame[f"{name}_probability"] = validation_probability
        result["validation"] = binary_classification_metrics(
            validation_target, validation_probability
        )
        result["benchmark_budget"] = {
            "total_trials": trials,
            "model_trials": trial_budgets[name],
            "allocation": "logistic 10%, LightGBM 40%, XGBoost 25%, CatBoost 25%",
        }
        model_results[name] = result
    metadata = reproducibility_metadata(
        dataset_fingerprint=fingerprint,
        feature_version=str(manifest.get("feature_version", "features-v3")),
        split_seed=int(manifest.get("split_seed", 42)),
        experiment_seed=seed,
        cross_validation_folds=folds,
        model_family="multi_model_classical_benchmark",
    )
    report = report_contract(
        reproducibility=metadata,
        findings=[
            {
                "hypothesis": (
                    "Tuning should improve train-CV ranking without opening test."
                ),
                "decision": "compare_candidates_on_oof_then_validate_once",
                "models": list(model_results),
            }
        ],
    )
    report.update(
        {
            "feature_version": metadata["feature_version"],
            "primary_metric": "average_precision",
            "models": model_results,
            "resampling": {
                "smote_tomek": (
                    "available_and_fold_safe"
                    if "smote_tomek"
                    in _resampling_options(include_smote_tomek=include_smote_tomek)
                    else "unavailable_optional_dependency"
                ),
                "default_protocol": (
                    "included_in_search"
                    if include_smote_tomek
                    else "excluded_from_default_mvp_budget"
                ),
                "class_weight": "included_in_search_space",
            },
            "human_explanation": (
                "Train cross-validation selects the candidate by ranking quality. "
                "The selected candidate is then fit on all train rows and checked "
                "once on validation; the final test remains unopened."
            ),
        }
    )
    return report, oof_frame, validation_frame


def write_model_benchmark_v3(
    snapshot_directory: Path,
    output: Path,
    *,
    folds: int = 3,
    trials: int = 3,
    seed: int = HOME_CREDIT_EXPERIMENT_SEED,
    batch_size: int = 5,
    include_smote_tomek: bool = False,
    model_names: tuple[str, ...] = MODEL_NAMES,
    progress_directory: Path | None = None,
) -> Path:
    report, oof_frame, validation_frame = run_model_benchmark_v3(
        snapshot_directory,
        folds=folds,
        trials=trials,
        seed=seed,
        batch_size=batch_size,
        include_smote_tomek=include_smote_tomek,
        model_names=model_names,
        progress_directory=progress_directory or output.parent,
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    attach_source_hashes(report, snapshot_directory, output.parent)
    output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    oof_frame.to_csv(output.with_name("oof-predictions.csv"), index=False)
    validation_frame.to_csv(output.with_name("validation-predictions.csv"), index=False)
    return output
