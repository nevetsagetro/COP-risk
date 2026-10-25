"""Offline Optuna benchmark and OOF artifacts for Home Credit v3."""

from __future__ import annotations

import json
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
            class_weight=class_weight,
            n_jobs=1,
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
                scale_pos_weight=float(parameters["scale_pos_weight"]),
                eval_metric="logloss",
                n_jobs=1,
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
                verbose=False,
                thread_count=1,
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
            "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.08),
            "n_estimators": trial.suggest_int("n_estimators", 180, 420, step=60),
            "num_leaves": trial.suggest_int("num_leaves", 15, 63, step=8),
            "max_depth": trial.suggest_int("max_depth", 3, 8),
            "min_child_samples": trial.suggest_int(
                "min_child_samples", 20, 120, step=20
            ),
            "subsample": trial.suggest_float("subsample", 0.75, 1.0),
            "colsample_bytree": trial.suggest_float("colsample_bytree", 0.75, 1.0),
            "reg_lambda": trial.suggest_float("reg_lambda", 0.0, 8.0),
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
            "n_estimators": trial.suggest_int("n_estimators", 180, 420, step=60),
            "max_depth": trial.suggest_int("max_depth", 3, 8),
            "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.08),
            "min_child_weight": trial.suggest_float("min_child_weight", 1.0, 12.0),
            "subsample": trial.suggest_float("subsample", 0.75, 1.0),
            "colsample_bytree": trial.suggest_float("colsample_bytree", 0.75, 1.0),
            "reg_lambda": trial.suggest_float("reg_lambda", 0.0, 8.0),
            "scale_pos_weight": trial.suggest_float("scale_pos_weight", 1.0, 5.0),
            "resampling": trial.suggest_categorical(
                "resampling",
                list(_resampling_options(include_smote_tomek=include_smote_tomek)),
            ),
        }
    return {
        "iterations": trial.suggest_int("iterations", 180, 420, step=60),
        "depth": trial.suggest_int("depth", 4, 8),
        "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.08),
        "l2_leaf_reg": trial.suggest_float("l2_leaf_reg", 1.0, 10.0),
        "random_strength": trial.suggest_float("random_strength", 0.0, 2.0),
        "auto_class_weights": trial.suggest_categorical(
            "auto_class_weights", ["none", "balanced"]
        ),
        "resampling": trial.suggest_categorical(
            "resampling",
            list(_resampling_options(include_smote_tomek=include_smote_tomek)),
        ),
    }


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
    for train_index, fold_index in splitter.split(features, target):
        model = _build_model(data, name, parameters, seed=seed)
        model.fit(features.iloc[train_index], target[train_index])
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
    include_smote_tomek: bool = False,
) -> tuple[dict[str, Any], dict[str, Any]]:
    import optuna

    optuna.logging.set_verbosity(optuna.logging.WARNING)
    study = optuna.create_study(
        direction="maximize", sampler=optuna.samplers.TPESampler(seed=seed)
    )

    def objective(trial: Any) -> float:
        parameters = _suggest(trial, name, include_smote_tomek=include_smote_tomek)
        result, _ = _cv(data, name, parameters, folds=folds, seed=seed)
        trial.set_user_attr("cv_std", result["cross_validation_std"])
        return float(result["cross_validation"]["average_precision"])

    study.optimize(objective, n_trials=trials)
    selected_parameters = dict(study.best_params)
    selected_cv, oof = _cv(
        data,
        name,
        selected_parameters,
        folds=folds,
        include_oof=True,
        seed=seed,
    )
    if oof is None or not np.isfinite(oof).all():
        raise ValueError(f"OOF probabilities are incomplete for {name}")
    return (
        {
            "status": "available",
            "search": "Optuna TPE",
            "trials_requested": trials,
            "trials_completed": len(study.trials),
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
    include_smote_tomek: bool = False,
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
    oof_frame = pd.DataFrame({"SK_ID_CURR": data.train["SK_ID_CURR"]})
    validation_frame = pd.DataFrame({"SK_ID_CURR": data.validation["SK_ID_CURR"]})
    models: dict[str, Any] = {}
    for name in MODEL_NAMES:
        try:
            result, artifacts = _optuna_search(
                data,
                name,
                folds=folds,
                trials=trials,
                seed=seed,
                include_smote_tomek=include_smote_tomek,
            )
        except ImportError as error:
            models[name] = {"status": "unavailable", "reason": str(error)}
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
        models[name] = result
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
                "models": list(models),
            }
        ],
    )
    report.update(
        {
            "feature_version": metadata["feature_version"],
            "primary_metric": "average_precision",
            "models": models,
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
    include_smote_tomek: bool = False,
) -> Path:
    report, oof_frame, validation_frame = run_model_benchmark_v3(
        snapshot_directory,
        folds=folds,
        trials=trials,
        seed=seed,
        include_smote_tomek=include_smote_tomek,
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    oof_frame.to_csv(output.with_name("oof-predictions.csv"), index=False)
    validation_frame.to_csv(output.with_name("validation-predictions.csv"), index=False)
    return output
