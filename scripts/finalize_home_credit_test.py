"""Open Home Credit test once for the pre-registered academic candidate."""

from __future__ import annotations

import argparse
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import joblib  # type: ignore[import-untyped]
import numpy as np
import pandas as pd
from sklearn.metrics import (  # type: ignore[import-untyped]
    average_precision_score,
    brier_score_loss,
    log_loss,
    roc_auc_score,
)

from cop.data.hashing import sha256_file
from cop.evaluation.model_benchmark_v3 import _build_model
from cop.training.home_credit import HomeCreditData, _positive_probability


def _write(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n")
    temporary.replace(path)


def _claim_path(output: Path) -> Path:
    return output.parent / "final-test.claim"


def _claim(
    claim_path: Path,
    *,
    config_path: Path,
    snapshot: Path,
    benchmark: Path,
    repeated_cv: Path,
) -> dict[str, Any]:
    if claim_path.exists():
        raise RuntimeError(f"final test claim already exists: {claim_path}")
    claim = {
        "claimed_at": datetime.now(UTC).isoformat(),
        "purpose": "one-shot academic Home Credit final evaluation",
        "config_sha256": sha256_file(config_path),
        "snapshot_manifest_sha256": sha256_file(snapshot / "manifest.json"),
        "train_sha256": sha256_file(snapshot / "train.parquet"),
        "validation_sha256": sha256_file(snapshot / "validation.parquet"),
        "test_sha256": sha256_file(snapshot / "test.parquet"),
        "benchmark_sha256": sha256_file(benchmark),
        "repeated_cv_sha256": sha256_file(repeated_cv),
        "status": "claimed",
    }
    claim_path.parent.mkdir(parents=True, exist_ok=True)
    claim_path.write_text(json.dumps(claim, indent=2, sort_keys=True) + "\n")
    return claim


def finalize(config_path: Path, output: Path, *, open_test: bool) -> Path:
    config_path = config_path.resolve(strict=True)
    config = json.loads(config_path.read_text(encoding="utf-8"))
    if config.get("test_status") != "unopened":
        raise ValueError("pre-registration must declare test_status=unopened")
    if not open_test:
        raise ValueError("pass --open-test to consume the final test explicitly")

    snapshot = Path(config["feature_snapshot"]).resolve(strict=True)
    benchmark = Path(config["benchmark_report"]).resolve(strict=True)
    repeated_cv = Path(config["repeated_cv_report"]).resolve(strict=True)
    benchmark_payload = json.loads(benchmark.read_text(encoding="utf-8"))
    repeated_payload = json.loads(repeated_cv.read_text(encoding="utf-8"))
    model_name = str(config["candidate_model"])
    selected = repeated_payload["models"][model_name]
    parameters = dict(selected["parameters"])
    if repeated_payload.get("test_status") != "unopened":
        raise ValueError("repeated-CV evidence is not unopened")
    if benchmark_payload.get("test_status") != "unopened":
        raise ValueError("benchmark evidence is not unopened")

    claim_path = _claim_path(output)
    claim = _claim(
        claim_path,
        config_path=config_path,
        snapshot=snapshot,
        benchmark=benchmark,
        repeated_cv=repeated_cv,
    )

    train = pd.read_parquet(snapshot / "train.parquet")
    validation = pd.read_parquet(snapshot / "validation.parquet")
    development = pd.concat([train, validation], ignore_index=True)
    feature_columns = tuple(
        column
        for column in development.columns
        if column not in {"SK_ID_CURR", "TARGET", "split"}
    )
    development_data = HomeCreditData(development, validation, feature_columns)
    model = _build_model(development_data, model_name, parameters)
    model.fit(
        development.loc[:, list(feature_columns)],
        development["TARGET"].to_numpy(dtype=np.int64),
    )

    # The test is read only after the irreversible claim has been written.
    test = pd.read_parquet(snapshot / "test.parquet")
    probability = _positive_probability(model, test.loc[:, list(feature_columns)])
    target = test["TARGET"].to_numpy(dtype=np.int64)
    predictions = pd.DataFrame(
        {
            "SK_ID_CURR": test["SK_ID_CURR"].to_numpy(),
            "TARGET": target,
            f"{model_name}_probability": probability,
        }
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    predictions_path = output.parent / "final-test-predictions.csv"
    predictions.to_csv(predictions_path, index=False, lineterminator="\n")
    joblib.dump(model, output.parent / f"{model_name}-final.joblib")
    metrics = {
        "average_precision": float(average_precision_score(target, probability)),
        "roc_auc": float(roc_auc_score(target, probability)),
        "brier_score": float(brier_score_loss(target, probability)),
        "log_loss": float(log_loss(target, np.clip(probability, 1e-7, 1 - 1e-7))),
        "prevalence": float(np.mean(target)),
    }
    report = {
        "report_version": "home-credit-final-test-v1",
        "status": "available",
        "authorized_use": "academic_static_benchmark_only",
        "candidate_model": model_name,
        "feature_version": json.loads((snapshot / "manifest.json").read_text())[
            "feature_version"
        ],
        "feature_count": len(feature_columns),
        "selection_rule": config["selection_rule"],
        "fit_split": "train + validation after selection",
        "evaluation_split": "test",
        "test_status": "consumed",
        "claim": claim,
        "parameters": parameters,
        "metrics": metrics,
        "source_hashes": {
            "config.json": sha256_file(config_path),
            "snapshot/manifest.json": sha256_file(snapshot / "manifest.json"),
            "snapshot/train.parquet": sha256_file(snapshot / "train.parquet"),
            "snapshot/validation.parquet": sha256_file(snapshot / "validation.parquet"),
            "snapshot/test.parquet": sha256_file(snapshot / "test.parquet"),
            "run/benchmark.json": sha256_file(benchmark),
            "run/repeated-cv.json": sha256_file(repeated_cv),
            "run/final-test-predictions.csv": sha256_file(predictions_path),
        },
        "human_explanation": (
            "This is the single pre-registered final evaluation of the selected "
            "academic candidate. It was not used to tune features, parameters, "
            "calibration, thresholds, or the review policy. It does not establish "
            "temporal stability, reject inference, fairness, or production validity."
        ),
    }
    _write(output, report)
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open-test", action="store_true")
    parser.add_argument(
        "--config", type=Path, default=Path("configs/home-credit-final-v7.json")
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v6/final-test-report.json"),
    )
    args = parser.parse_args()
    print(finalize(args.config, args.output, open_test=args.open_test))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
