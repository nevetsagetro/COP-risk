"""Run a cached multi-seed stability check for selected Home Credit models."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from cop.runtime import configure_local_threads

configure_local_threads()

import numpy as np  # noqa: E402

from cop.evaluation.artifacts import (  # noqa: E402
    attach_source_hashes,
)
from cop.evaluation.home_credit_v3 import (  # noqa: E402
    report_contract,
)
from cop.evaluation.model_benchmark_v3 import (  # noqa: E402
    _cv_cached,
    _prepare_fold_matrices,
)
from cop.training.home_credit import (  # noqa: E402
    load_static_development_data,
)


def run(
    benchmark: Path,
    snapshot: Path,
    *,
    seeds: tuple[int, ...] = (42, 43),
    models_to_check: tuple[str, ...] = ("lightgbm",),
) -> dict[str, Any]:
    benchmark_report = json.loads(benchmark.read_text(encoding="utf-8"))
    data = load_static_development_data(snapshot)
    models: dict[str, Any] = {}
    for name in models_to_check:
        payload = benchmark_report["models"].get(name, {})
        if payload.get("status") != "available":
            continue
        records: list[dict[str, Any]] = []
        for seed in seeds:
            fold_matrices = _prepare_fold_matrices(
                data,
                name,
                folds=int(
                    benchmark_report["reproducibility"]["cross_validation_folds"]
                ),
                seed=seed,
            )
            result, _ = _cv_cached(
                data, name, payload["parameters"], fold_matrices, seed=seed
            )
            print(f"[stability] {name} seed={seed}", flush=True)
            records.append(
                {
                    "seed": seed,
                    "average_precision": result["cross_validation"][
                        "average_precision"
                    ],
                    "roc_auc": result["cross_validation"]["roc_auc"],
                    "fold_std_average_precision": result["cross_validation_std"][
                        "average_precision"
                    ],
                }
            )
        models[name] = {
            "parameters": payload["parameters"],
            "seeds": records,
            "mean_average_precision": float(
                np.mean([record["average_precision"] for record in records])
            ),
            "std_average_precision": float(
                np.std([record["average_precision"] for record in records], ddof=0)
            ),
            "human_explanation": (
                "The same selected parameters are rerun with different train-CV "
                "seeds. A small spread is evidence of stability, not proof of "
                "temporal or production robustness."
            ),
        }
    result = report_contract(
        reproducibility=benchmark_report["reproducibility"],
        findings=[
            {
                "hypothesis": (
                    "The selected candidate should not depend on one random "
                    "split of train folds."
                ),
                "decision": "report_seed_spread_before_claiming_robustness",
                "seeds": list(seeds),
            }
        ],
    )
    result.update(
        {
            "models": models,
            "seed_count": len(seeds),
            "primary_metric": "average_precision",
        }
    )
    attach_source_hashes(result, snapshot, benchmark.parent, benchmark.name)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--benchmark",
        type=Path,
        default=Path("runs/home-credit-static-v3/model-benchmark-v3.json"),
    )
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument("--seeds", type=int, nargs="+", default=[42, 43, 44, 45, 46])
    parser.add_argument(
        "--model",
        choices=("lightgbm", "xgboost", "catboost"),
        action="append",
        dest="models",
        default=None,
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v3/stability-v3.json"),
    )
    args = parser.parse_args()
    result = run(
        args.benchmark,
        args.snapshot,
        seeds=tuple(args.seeds),
        models_to_check=tuple(args.models) if args.models else ("lightgbm",),
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    print(f"created stability report: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
