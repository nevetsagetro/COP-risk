"""Run the offline Optuna Home Credit v3 multi-model benchmark."""

from __future__ import annotations

import argparse
from pathlib import Path

from cop.runtime import configure_local_threads

configure_local_threads()

from cop.evaluation.model_benchmark_v3 import write_model_benchmark_v3  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument("--folds", type=int, default=3)
    parser.add_argument("--trials", type=int, default=50)
    parser.add_argument(
        "--model",
        choices=("logistic_regression", "lightgbm", "xgboost", "catboost"),
        action="append",
        dest="models",
        help="isolate one model family per process; repeat for a controlled batch",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=5,
        help="number of Optuna trials per bounded execution batch",
    )
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--include-smote-tomek",
        action="store_true",
        help="include the slower fold-safe SMOTE-Tomek variant in Optuna search",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/model-benchmark-v3.json"),
    )
    args = parser.parse_args()
    destination = write_model_benchmark_v3(
        args.snapshot,
        args.output,
        folds=args.folds,
        trials=args.trials,
        batch_size=args.batch_size,
        model_names=tuple(args.models)
        if args.models
        else (
            "logistic_regression",
            "lightgbm",
            "xgboost",
            "catboost",
        ),
        seed=args.seed,
        include_smote_tomek=args.include_smote_tomek,
        progress_directory=args.output.parent,
    )
    print(f"created v3 model benchmark report: {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
