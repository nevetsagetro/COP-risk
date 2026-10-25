"""Materialize safe, artifact-backed Home Credit model representations.

This script reads the already-fitted local academic artifacts and writes a
small JSON report for the read-only frontend. It never reads the closed test,
does not include raw rows, and does not train or score a model.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import joblib  # type: ignore[import-untyped]
import numpy as np

DEFAULT_ROOT = Path("runs/home-credit-static-v2")
DEFAULT_OUTPUT = DEFAULT_ROOT / "model-representation.json"


def _json_number(value: Any) -> float:
    return float(np.asarray(value).item())


def _model_run(root: Path) -> Path:
    candidates = sorted(root.glob("home-credit-static-*/"))
    if len(candidates) != 1:
        raise ValueError(
            f"expected exactly one v2 fitted-model directory, found {len(candidates)}"
        )
    return candidates[0]


def _feature_names(pipeline: Any) -> list[str]:
    names = pipeline.named_steps["preprocessor"].get_feature_names_out()
    return [str(name) for name in names]


def _top_coefficients(
    pipeline: Any, names: list[str], limit: int = 12
) -> dict[str, Any]:
    coefficients = np.asarray(pipeline.named_steps["classifier"].coef_[0], dtype=float)
    rows: list[dict[str, Any]] = [
        {"feature": name, "coefficient": _json_number(value)}
        for name, value in zip(names, coefficients, strict=True)
    ]
    rows.sort(key=lambda row: abs(row["coefficient"]), reverse=True)
    positive = sorted(
        (row for row in rows if row["coefficient"] > 0),
        key=lambda row: row["coefficient"],
        reverse=True,
    )[:limit]
    negative = sorted(
        (row for row in rows if row["coefficient"] < 0),
        key=lambda row: row["coefficient"],
    )[:limit]
    return {
        "representation": "fitted_linear_coefficients",
        "feature_space": "one-hot encoded and standardized numeric features",
        "feature_count": len(names),
        "positive": positive,
        "negative": negative,
        "interpretation": (
            "The sign shows the fitted direction in the transformed feature space; "
            "it is not a causal effect or a decision rule."
        ),
    }


def _tree_depth(tree: dict[str, Any], depth: int = 0) -> int:
    left = tree.get("left_child")
    right = tree.get("right_child")
    if not isinstance(left, dict) or not isinstance(right, dict):
        return depth
    return max(_tree_depth(left, depth + 1), _tree_depth(right, depth + 1))


def _tree_split_gain(tree: dict[str, Any]) -> float:
    if "split_gain" not in tree:
        return 0.0
    return (
        float(tree["split_gain"])
        + _tree_split_gain(tree["left_child"])
        + _tree_split_gain(tree["right_child"])
    )


def _tree_node(
    tree: dict[str, Any], names: list[str], depth: int, display_depth: int
) -> dict[str, Any]:
    if "leaf_index" in tree:
        return {
            "kind": "leaf",
            "node_id": f"leaf-{int(tree['leaf_index'])}",
            "leaf_value": _json_number(tree["leaf_value"]),
        }
    feature_index = int(tree["split_feature"])
    if depth >= display_depth:
        return {
            "kind": "continuation",
            "node_id": f"subtree-{int(tree['split_index'])}",
            "source_depth": depth,
        }
    return {
        "kind": "split",
        "node_id": f"split-{int(tree['split_index'])}",
        "feature": names[feature_index],
        "threshold": _json_number(tree["threshold"]),
        "decision_type": str(tree["decision_type"]),
        "split_gain": _json_number(tree["split_gain"]),
        "default_left": bool(tree["default_left"]),
        "left": _tree_node(tree["left_child"], names, depth + 1, display_depth),
        "right": _tree_node(tree["right_child"], names, depth + 1, display_depth),
    }


def _representative_tree(
    tree_info: list[dict[str, Any]], names: list[str], display_depth: int = 3
) -> dict[str, Any]:
    candidates = [
        tree
        for tree in tree_info
        if isinstance(tree, dict) and isinstance(tree.get("tree_structure"), dict)
    ]
    if not candidates:
        raise ValueError("fitted LightGBM booster contains no tree structures")
    selected = max(
        candidates,
        key=lambda tree: (
            _tree_split_gain(tree["tree_structure"]),
            -int(tree.get("tree_index", 0)),
        ),
    )
    structure = selected["tree_structure"]
    return {
        "tree_index": int(selected["tree_index"]),
        "num_leaves": int(selected["num_leaves"]),
        "shrinkage": _json_number(selected["shrinkage"]),
        "source_depth": _tree_depth(structure),
        "display_depth": display_depth,
        "total_split_gain": _json_number(_tree_split_gain(structure)),
        "structure": _tree_node(structure, names, 0, display_depth),
        "interpretation": (
            "This is one fitted tree displayed to depth three as a structural "
            "sample. The complete LightGBM score is the additive ensemble, not "
            "this tree alone; thresholds are model internals, not business rules."
        ),
    }


def _lightgbm_representation(
    pipeline: Any, names: list[str], limit: int = 12
) -> dict[str, Any]:
    booster = pipeline.named_steps["classifier"].booster_
    gain = np.asarray(booster.feature_importance(importance_type="gain"), dtype=float)
    split = np.asarray(booster.feature_importance(importance_type="split"), dtype=float)
    rows: list[dict[str, Any]] = [
        {
            "feature": name,
            "gain": _json_number(gain[index]),
            "split_count": int(split[index]),
        }
        for index, name in enumerate(names)
    ]
    rows.sort(key=lambda row: float(row["gain"]), reverse=True)
    model_dump = booster.dump_model()
    tree_info = model_dump.get("tree_info", [])
    depths = [
        _tree_depth(tree["tree_structure"])
        for tree in tree_info
        if isinstance(tree, dict) and isinstance(tree.get("tree_structure"), dict)
    ]
    return {
        "representation": "fitted_gradient_boosted_tree_ensemble",
        "feature_space": "one-hot encoded features without numeric scaling",
        "feature_count": len(names),
        "tree_count": int(booster.num_trees()),
        "max_depth": max(depths, default=0),
        "mean_depth": _json_number(np.mean(depths)) if depths else 0.0,
        "representative_tree": _representative_tree(tree_info, names),
        "top_features": rows[:limit],
        "interpretation": (
            "Gain and split counts describe how the fitted ensemble used input "
            "features; they are global importance summaries, not causal effects."
        ),
    }


def _mlp_representation(root: Path) -> dict[str, Any]:
    report_path = root / "deep-learning" / "deep-learning-results.json"
    report = json.loads(report_path.read_text(encoding="utf-8"))
    architecture = [int(value) for value in report["architecture"]]
    encoded_features = int(report["encoded_feature_count"])
    layers = [
        {
            "index": 0,
            "role": "input",
            "units": encoded_features,
            "activation": "identity",
        }
    ]
    layers.extend(
        {
            "index": index,
            "role": "hidden",
            "units": units,
            "activation": "ReLU",
            "dropout": float(report["hyperparameters"]["dropout"]),
        }
        for index, units in enumerate(architecture, start=1)
    )
    layers.append(
        {
            "index": len(layers),
            "role": "output",
            "units": 1,
            "activation": "logit",
        }
    )
    return {
        "representation": "fitted_tabular_mlp",
        "architecture": report["architecture"],
        "layers": layers,
        "raw_feature_count": report["raw_feature_count"],
        "encoded_feature_count": report["encoded_feature_count"],
        "parameter_count": report["parameter_count"],
        "best_epoch": report["best_epoch"],
        "epochs_completed": report["hyperparameters"]["epochs_completed"],
        "dropout": report["hyperparameters"]["dropout"],
        "learning_rate": report["hyperparameters"]["learning_rate"],
        "early_stopping_split": report["early_stopping_split"],
        "interpretation": (
            "The architecture and training history are factual. Individual neural "
            "weights are not presented as human-readable feature explanations."
        ),
    }


def materialize(root: Path, output: Path) -> Path:
    run = _model_run(root)
    logistic = joblib.load(run / "logistic_regression.joblib")
    lightgbm = joblib.load(run / "lightgbm.joblib")
    names = _feature_names(logistic)
    lightgbm_names = _feature_names(lightgbm)
    if names != lightgbm_names:
        raise ValueError("fitted models expose different encoded feature spaces")
    results = json.loads((run / "results.json").read_text(encoding="utf-8"))
    report = {
        "status": "available",
        "authorized_use": "academic_static_benchmark_only",
        "test_status": "unopened",
        "source_run": str(run),
        "feature_version": results["feature_version"],
        "models": {
            "logistic_regression": _top_coefficients(logistic, names),
            "lightgbm": _lightgbm_representation(lightgbm, names),
            "mlp": _mlp_representation(root),
        },
        "privacy_note": (
            "No raw rows, IDs, protected attributes, or predictions are included."
        ),
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    print(materialize(args.root, args.output))


if __name__ == "__main__":
    main()
