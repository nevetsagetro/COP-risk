"""Merge isolated Home Credit model checkpoints into one atomic benchmark."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.evaluation.artifacts import (
    attach_source_hashes,
    source_hashes_match,
)

MODEL_NAMES = ("logistic_regression", "lightgbm", "xgboost", "catboost")


def merge_benchmark(run: Path, snapshot: Path, output: Path) -> Path:
    reports: dict[str, dict[str, Any]] = {}
    oof_frames: list[pd.DataFrame] = []
    validation_frames: list[pd.DataFrame] = []
    source_files: list[str] = []
    for model in MODEL_NAMES:
        relative = Path("benchmarks") / model
        report_path = run / relative / "model-benchmark-v3.json"
        oof_path = run / relative / "oof-predictions.csv"
        validation_path = run / relative / "validation-predictions.csv"
        if not all(path.is_file() for path in (report_path, oof_path, validation_path)):
            raise FileNotFoundError(f"incomplete checkpoint for {model}")
        report = json.loads(report_path.read_text(encoding="utf-8"))
        if report.get("test_status") != "unopened":
            raise ValueError(f"checkpoint for {model} does not keep test unopened")
        if not source_hashes_match(report, snapshot, run / relative):
            raise ValueError(f"stale source hashes in checkpoint for {model}")
        oof = pd.read_csv(oof_path)
        validation = pd.read_csv(validation_path)
        for frame, label in ((oof, "OOF"), (validation, "validation")):
            required = {"SK_ID_CURR", "TARGET", f"{model}_probability"}
            if not required.issubset(frame.columns):
                raise ValueError(f"{label} checkpoint for {model} lacks {required}")
        reports[model] = report["models"][model]
        oof_frames.append(oof)
        validation_frames.append(validation)
        source_files.extend(
            str(relative / name)
            for name in (
                "model-benchmark-v3.json",
                "oof-predictions.csv",
                "validation-predictions.csv",
            )
        )

    def combine(frames: list[pd.DataFrame]) -> pd.DataFrame:
        base = frames[0][["SK_ID_CURR", "TARGET"]].copy()
        for frame in frames:
            if not base[["SK_ID_CURR", "TARGET"]].equals(
                frame[["SK_ID_CURR", "TARGET"]]
            ):
                raise ValueError("model checkpoints disagree on IDs or TARGET")
            probability_columns = [
                column for column in frame.columns if column.endswith("_probability")
            ]
            if len(probability_columns) != 1:
                raise ValueError(
                    "checkpoint must contain exactly one probability column"
                )
            base[probability_columns[0]] = frame[probability_columns[0]]
        return base

    first_report = json.loads(
        (run / "benchmarks" / MODEL_NAMES[0] / "model-benchmark-v3.json").read_text(
            encoding="utf-8"
        )
    )
    first_report["models"] = reports
    first_report["findings"][0]["models"] = list(MODEL_NAMES)
    first_report["benchmark_execution"] = {
        "isolated_model_processes": True,
        "model_checkpoints": [str(Path("benchmarks") / model) for model in MODEL_NAMES],
        "test_status": "unopened",
    }
    run.mkdir(parents=True, exist_ok=True)
    attach_source_hashes(first_report, snapshot, run, *source_files)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(first_report, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    combine(oof_frames).to_csv(output.with_name("oof-predictions.csv"), index=False)
    combine(validation_frames).to_csv(
        output.with_name("validation-predictions.csv"), index=False
    )
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    parser.add_argument("--snapshot", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    print(merge_benchmark(args.run, args.snapshot, args.output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
