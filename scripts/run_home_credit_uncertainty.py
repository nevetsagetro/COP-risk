"""Materialize bounded uncertainty evidence from cached Home Credit predictions."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from cop.data.hashing import sha256_file
from cop.runtime import configure_local_threads


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument(
        "--predictions",
        type=Path,
        default=Path(
            "runs/home-credit-static-v3/validation-predictions-with-blend.csv"
        ),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/uncertainty-v3.json"),
    )
    parser.add_argument("--resamples", type=int, default=250)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    configure_local_threads()
    import pandas as pd

    from cop.evaluation.artifacts import attach_source_hashes
    from cop.evaluation.uncertainty import validation_uncertainty

    validation = pd.read_parquet(args.snapshot / "validation.parquet")
    predictions = pd.read_csv(args.predictions)
    if "TARGET" not in predictions.columns:
        raise ValueError("prediction CSV must contain TARGET for auditability")
    if not validation["TARGET"].equals(predictions["TARGET"]):
        raise ValueError("prediction TARGET does not match the snapshot")
    if not validation["SK_ID_CURR"].equals(predictions["SK_ID_CURR"]):
        raise ValueError("validation rows and prediction rows are not aligned")
    model_columns = {
        column.removesuffix("_probability"): predictions[column].to_numpy()
        for column in predictions.columns
        if column.endswith("_probability")
    }
    report = validation_uncertainty(
        validation["TARGET"].to_numpy(),
        model_columns,
        seed=args.seed,
        resamples=args.resamples,
    )
    manifest = json.loads((args.snapshot / "manifest.json").read_text(encoding="utf-8"))
    report["feature_version"] = manifest["feature_version"]
    report["reproducibility"] = {
        "dataset_fingerprint": sha256_file(args.snapshot / "manifest.json"),
        "split_seed": manifest["split_seed"],
        "experiment_seed": args.seed,
    }
    attach_source_hashes(
        report, args.snapshot, args.predictions.parent, args.predictions.name
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(f"created uncertainty report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
