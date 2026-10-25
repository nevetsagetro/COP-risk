"""Run the explicit fold-safe LightGBM resampling comparison."""

from __future__ import annotations

import argparse
from pathlib import Path

from cop.runtime import configure_local_threads


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument(
        "--benchmark",
        type=Path,
        default=Path("runs/home-credit-static-v3/model-benchmark-v3.json"),
    )
    parser.add_argument("--folds", type=int, default=3)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/resampling-comparison-v3.json"),
    )
    args = parser.parse_args()
    configure_local_threads()
    from cop.evaluation.resampling_v3 import write_resampling_comparison

    destination = write_resampling_comparison(
        args.snapshot,
        args.benchmark,
        args.output,
        folds=args.folds,
        seed=args.seed,
    )
    print(f"created v3 resampling comparison report: {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
