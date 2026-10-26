"""Materialize a strong, low-cost Home Credit feature anchor."""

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
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/ext-source-anchor-v3.json"),
    )
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    configure_local_threads()
    import pandas as pd

    from cop.evaluation.anchor import fit_ext_source_anchor
    from cop.evaluation.artifacts import attach_source_hashes

    train = pd.read_parquet(args.snapshot / "train.parquet")
    validation = pd.read_parquet(args.snapshot / "validation.parquet")
    report = fit_ext_source_anchor(train, validation, seed=args.seed)
    manifest = json.loads((args.snapshot / "manifest.json").read_text(encoding="utf-8"))
    report["feature_version"] = manifest["feature_version"]
    report["reproducibility"] = {
        "dataset_fingerprint": sha256_file(args.snapshot / "manifest.json"),
        "split_seed": manifest["split_seed"],
        "experiment_seed": args.seed,
    }
    attach_source_hashes(report, args.snapshot, args.output.parent)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(f"created feature anchor report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
