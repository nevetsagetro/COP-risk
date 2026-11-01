"""Run bounded repeated train-CV evidence from cached selected parameters."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from cop.data.hashing import sha256_file
from cop.evaluation.model_benchmark_v3 import MODEL_NAMES, _cv
from cop.evaluation.repeated_cv import summarize_repeated_metrics
from cop.runtime import configure_local_threads
from cop.training.home_credit import load_static_development_data

configure_local_threads()


def _report_path(root: Path, model: str) -> Path:
    directory = "lightgbm-rich" if model == "lightgbm" else model
    return root / "benchmarks" / directory / "model-benchmark-v3.json"


def run(
    snapshot: Path,
    run_directory: Path,
    output: Path,
    *,
    models: tuple[str, ...],
    seeds: tuple[int, ...],
    folds: int,
) -> Path:
    """Materialize repeated-CV report without fitting on validation or test."""
    if not seeds or folds < 2:
        raise ValueError("repeated CV requires seeds and at least two folds")
    data = load_static_development_data(snapshot.resolve(strict=True))
    model_reports: dict[str, Any] = {}
    source_hashes: dict[str, str] = {
        "snapshot/manifest.json": sha256_file(snapshot / "manifest.json"),
        "snapshot/train.parquet": sha256_file(snapshot / "train.parquet"),
    }
    for model in models:
        report_path = _report_path(run_directory, model)
        if not report_path.is_file():
            raise FileNotFoundError(f"selected benchmark is missing: {report_path}")
        report = json.loads(report_path.read_text(encoding="utf-8"))
        selected = report["models"].get(model)
        if not isinstance(selected, dict) or selected.get("status") != "available":
            raise ValueError(f"selected benchmark is unavailable for {model}")
        parameters = dict(selected["parameters"])
        repeats: list[dict[str, Any]] = []
        for seed in seeds:
            result, _ = _cv(
                data,
                model,
                parameters,
                folds=folds,
                seed=seed,
            )
            repeats.append({"seed": seed, **result})
        model_reports[model] = {
            "status": "available",
            "parameters": parameters,
            "source_benchmark": str(report_path),
            "repeated": repeats,
            "summary": summarize_repeated_metrics(repeats),
        }
        source_hashes[f"run/{report_path.relative_to(run_directory)}"] = sha256_file(
            report_path
        )
    existing: dict[str, Any] = {}
    if output.is_file():
        existing = json.loads(output.read_text(encoding="utf-8"))
    merged_models = dict(existing.get("models", {}))
    merged_models.update(model_reports)
    merged_hashes = dict(existing.get("source_hashes", {}))
    merged_hashes.update(source_hashes)
    result = {
        "report_version": "repeated-cv-v1",
        "status": "available",
        "feature_version": "features-v6",
        "fit_split": "train",
        "selection_split": "train cross-validation",
        "evaluation_split": "not evaluated in this job",
        "folds": folds,
        "fold_seeds": list(seeds),
        "models": merged_models,
        "test_status": "unopened",
        "source_hashes": merged_hashes,
        "human_explanation": (
            "Each selected parameter set is refit on independently shuffled train "
            "folds. Validation and the final test are not used by this stability job."
        ),
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v6")
    )
    parser.add_argument(
        "--run-directory", type=Path, default=Path("runs/home-credit-static-v6")
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("runs/home-credit-static-v6/repeated-cv-v7.json"),
    )
    parser.add_argument("--folds", type=int, default=3)
    parser.add_argument("--seeds", type=int, nargs="+", default=[42, 43, 44])
    parser.add_argument("--model", choices=MODEL_NAMES, action="append", dest="models")
    args = parser.parse_args()
    output = run(
        args.snapshot,
        args.run_directory,
        args.output,
        models=tuple(args.models or ("lightgbm", "xgboost", "catboost")),
        seeds=tuple(args.seeds),
        folds=args.folds,
    )
    print(f"created repeated-CV report: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
