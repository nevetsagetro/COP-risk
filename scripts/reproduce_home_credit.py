"""Run the cache-backed Home Credit evidence chain with resumable checkpoints."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from cop.evaluation.artifacts import source_hashes_match

MODEL_NAMES = ("logistic_regression", "lightgbm", "xgboost", "catboost")
MODEL_TRIAL_CAPS = {
    "logistic_regression": 3,
    "lightgbm": 8,
    "xgboost": 5,
    "catboost": 5,
}
MODEL_TIMEOUT_SECONDS = 15 * 60
DEFAULT_RESAMPLING_TIMEOUT_SECONDS = 30 * 60


def _trial_budgets(total: int) -> dict[str, int]:
    if total < len(MODEL_NAMES):
        raise ValueError("trials must provide at least one trial per model")
    weights = {
        "logistic_regression": 0.10,
        "lightgbm": 0.40,
        "xgboost": 0.25,
        "catboost": 0.25,
    }
    budgets = {
        name: min(
            MODEL_TRIAL_CAPS[name],
            max(1, int(total * weight)),
        )
        for name, weight in weights.items()
    }
    return budgets


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n")
    temporary.replace(path)


def _checkpoint_path(staging: Path, name: str) -> Path:
    return staging / "checkpoints" / f"{name}.json"


def _is_report_complete(report: Path, snapshot: Path, run: Path) -> bool:
    if not report.is_file():
        return False
    try:
        payload = json.loads(report.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False
    return bool(
        payload.get("test_status") == "unopened"
        and source_hashes_match(payload, snapshot, run)
    )


def _published_chain_is_reusable(
    *,
    run: Path,
    snapshot: Path,
    v4_run: Path,
    v4_snapshot: Path,
    threads: int,
    include_resampling: bool,
) -> bool:
    """Return whether a published chain can be reused without retraining."""
    if include_resampling:
        return False
    required_reports = (
        "model-benchmark-v3.json",
        "ensemble-v3.json",
        "decision-quality-v3.json",
        "stability-v3.json",
        "error-analysis-v3.json",
        "uncertainty-v3.json",
        "ext-source-anchor-v3.json",
        "feature-ablation-results.json",
    )
    if not all(
        _is_report_complete(run / report, snapshot, run) for report in required_reports
    ):
        return False
    if not _is_report_complete(
        v4_run / "feature-ablation-results.json", v4_snapshot, v4_run
    ):
        return False
    checkpoints = list((run / "checkpoints").glob("*.json"))
    if not checkpoints:
        return False
    for checkpoint in checkpoints:
        payload = json.loads(checkpoint.read_text(encoding="utf-8"))
        if checkpoint.name == "resampling.json":
            if payload.get("status") != "skipped_optional":
                return False
            continue
        if payload.get("status") != "completed":
            return False
        if str(payload.get("threads")) != str(threads):
            return False
    return True


def _run_stage(
    *,
    name: str,
    command: list[str],
    output: Path,
    snapshot: Path,
    run: Path,
    staging: Path,
    environment: dict[str, str],
    timeout_seconds: int | None = None,
) -> None:
    checkpoint = _checkpoint_path(staging, name)
    existing = {}
    if checkpoint.is_file():
        existing = json.loads(checkpoint.read_text(encoding="utf-8"))
    cached_report_is_valid = _is_report_complete(output, snapshot, run)
    if (
        existing.get("status") == "completed"
        and str(existing.get("threads")) == environment["COP_NUM_THREADS"]
        and cached_report_is_valid
    ):
        print(f"[skip] {name}: completed checkpoint is valid", flush=True)
        return
    if existing.get("status") in {"running", "interrupted"} and cached_report_is_valid:
        # A process can be interrupted after publishing a valid report but
        # before its checkpoint is atomically marked completed.  Trust the
        # stronger artifact contract and repair the checkpoint instead of
        # retraining the stage during a resume.
        _write_json(
            checkpoint,
            {
                "stage": name,
                "status": "completed",
                "completed_at": _now(),
                "threads": environment["COP_NUM_THREADS"],
                "output": str(output),
                "reused_cached_report": True,
            },
        )
        print(f"[skip] {name}: valid report repaired stale checkpoint", flush=True)
        return
    log = staging / "logs" / f"{name}.log"
    started = _now()
    _write_json(
        checkpoint,
        {
            "stage": name,
            "status": "running",
            "started_at": started,
            "threads": environment["COP_NUM_THREADS"],
        },
    )
    print(f"[start] {name}", flush=True)
    started_clock = time.monotonic()
    try:
        log.parent.mkdir(parents=True, exist_ok=True)
        with log.open("w", encoding="utf-8") as stream:
            subprocess.run(
                command,
                check=True,
                env=environment,
                stdout=stream,
                stderr=subprocess.STDOUT,
                timeout=timeout_seconds,
            )
    except KeyboardInterrupt as error:
        _write_json(
            checkpoint,
            {
                "stage": name,
                "status": "interrupted",
                "started_at": started,
                "interrupted_at": _now(),
                "elapsed_seconds": round(time.monotonic() - started_clock, 3),
                "threads": environment["COP_NUM_THREADS"],
                "error": repr(error),
                "log": str(log),
            },
        )
        print(f"[interrupted] {name}; checkpoint preserved", flush=True)
        raise
    except Exception as error:
        _write_json(
            checkpoint,
            {
                "stage": name,
                "status": "failed",
                "started_at": started,
                "failed_at": _now(),
                "elapsed_seconds": round(time.monotonic() - started_clock, 3),
                "threads": environment["COP_NUM_THREADS"],
                "error": repr(error),
                "log": str(log),
            },
        )
        print(f"[failed] {name}; see {log}", flush=True)
        raise
    if not _is_report_complete(output, snapshot, run):
        raise RuntimeError(f"stage {name} finished without a valid report: {output}")
    completed_trials: int | None = None
    try:
        completed_payload = json.loads(output.read_text(encoding="utf-8"))
        model_payload = next(iter(completed_payload.get("models", {}).values()))
        completed_trials = model_payload.get("trials_completed")
    except (OSError, StopIteration, TypeError, AttributeError, json.JSONDecodeError):
        pass
    _write_json(
        checkpoint,
        {
            "stage": name,
            "status": "completed",
            "started_at": started,
            "completed_at": _now(),
            "elapsed_seconds": round(time.monotonic() - started_clock, 3),
            "threads": environment["COP_NUM_THREADS"],
            "trials_completed": completed_trials,
            "output": str(output),
            "log": str(log),
        },
    )
    print(f"[done] {name} ({time.monotonic() - started_clock:.1f}s)", flush=True)


def _publish(staging: Path, public: Path) -> None:
    if not staging.is_dir():
        raise FileNotFoundError(f"staging directory is missing: {staging}")
    if public.exists():
        backup = public.with_name(f"{public.name}.previous-{time.time_ns()}")
        public.replace(backup)
    staging.replace(public)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--trials", type=int, default=50)
    parser.add_argument("--batch-size", type=int, default=5)
    parser.add_argument(
        "--threads", type=int, default=int(os.environ.get("COP_NUM_THREADS", "1"))
    )
    parser.add_argument("--folds", type=int, default=3)
    parser.add_argument(
        "--include-resampling",
        action="store_true",
        help="run the optional, slower resampling comparison stage",
    )
    parser.add_argument(
        "--resampling-timeout",
        type=int,
        default=DEFAULT_RESAMPLING_TIMEOUT_SECONDS,
        help="maximum seconds for the optional resampling stage",
    )
    parser.add_argument("--stability-seeds", type=int, nargs="+", default=[42, 43])
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument("--run", type=Path, default=Path("runs/home-credit-static-v3"))
    args = parser.parse_args()
    if args.trials < 50:
        raise ValueError("reproduce requires at least 50 total trials")
    if args.threads < 1 or args.threads > 2:
        raise ValueError("threads must be 1 or 2 for the controlled local run")
    if args.batch_size < 1:
        raise ValueError("batch-size must be at least one")
    if args.resampling_timeout < 60:
        raise ValueError("resampling-timeout must be at least 60 seconds")
    args.snapshot = args.snapshot.resolve(strict=True)
    args.run = args.run.resolve()
    staging = args.run.parent / f".{args.run.name}.staging"
    v4_public = args.run.parent / "home-credit-static-v4"
    v4_staging = args.run.parent / ".home-credit-static-v4.staging"

    v4_snapshot = Path("data/processed/home-credit-static-v4").resolve()
    if _published_chain_is_reusable(
        run=args.run,
        snapshot=args.snapshot,
        v4_run=v4_public,
        v4_snapshot=v4_snapshot,
        threads=args.threads,
        include_resampling=args.include_resampling,
    ):
        print(
            "[reuse] published Home Credit chain is valid; no model training required",
            flush=True,
        )
        return 0

    if args.run.is_dir() and not staging.exists():
        shutil.copytree(args.run, staging)
    if v4_public.is_dir() and not v4_staging.exists():
        shutil.copytree(v4_public, v4_staging)
    staging.mkdir(parents=True, exist_ok=True)
    environment = {
        **os.environ,
        "COP_NUM_THREADS": str(args.threads),
        "PYTHONUNBUFFERED": "1",
    }
    python = sys.executable
    budgets = _trial_budgets(args.trials)

    for model in MODEL_NAMES:
        model_run = staging / "benchmarks" / model
        _run_stage(
            name=f"benchmark-{model}",
            command=[
                python,
                "scripts/run_home_credit_model_benchmark_v3.py",
                "--snapshot",
                str(args.snapshot),
                "--model",
                model,
                "--trials",
                str(budgets[model]),
                "--folds",
                str(args.folds),
                "--batch-size",
                str(args.batch_size),
                "--output",
                str(model_run / "model-benchmark-v3.json"),
            ],
            output=model_run / "model-benchmark-v3.json",
            snapshot=args.snapshot,
            run=model_run,
            staging=staging,
            environment=environment,
            timeout_seconds=MODEL_TIMEOUT_SECONDS,
        )

    _run_stage(
        name="benchmark-merge",
        command=[
            python,
            "scripts/merge_home_credit_benchmark.py",
            "--snapshot",
            str(args.snapshot),
            "--run",
            str(staging),
            "--output",
            str(staging / "model-benchmark-v3.json"),
        ],
        output=staging / "model-benchmark-v3.json",
        snapshot=args.snapshot,
        run=staging,
        staging=staging,
        environment=environment,
        timeout_seconds=10 * 60,
    )

    downstream: list[tuple[str, list[str], Path]] = [
        (
            "ensemble",
            [
                "scripts/run_home_credit_ensemble_v3.py",
                "--snapshot",
                str(args.snapshot),
                "--benchmark",
                str(staging / "model-benchmark-v3.json"),
                "--output",
                str(staging / "ensemble-v3.json"),
            ],
            staging / "ensemble-v3.json",
        ),
        (
            "decision-quality",
            [
                "scripts/run_home_credit_decision_quality.py",
                "--snapshot",
                str(args.snapshot),
                "--benchmark",
                str(staging / "model-benchmark-v3.json"),
                "--output",
                str(staging / "decision-quality-v3.json"),
            ],
            staging / "decision-quality-v3.json",
        ),
        *[
            (
                f"stability-{model}",
                [
                    "scripts/run_home_credit_stability.py",
                    "--snapshot",
                    str(args.snapshot),
                    "--benchmark",
                    str(staging / "model-benchmark-v3.json"),
                    "--seeds",
                    *map(str, args.stability_seeds),
                    "--model",
                    model,
                    "--output",
                    str(staging / "stability" / f"{model}.json"),
                ],
                staging / "stability" / f"{model}.json",
            )
            for model in ("lightgbm", "xgboost", "catboost")
        ],
        (
            "stability-merge",
            [
                "scripts/merge_home_credit_stability.py",
                "--snapshot",
                str(args.snapshot),
                "--run",
                str(staging),
                "--output",
                str(staging / "stability-v3.json"),
            ],
            staging / "stability-v3.json",
        ),
        (
            "error-analysis",
            [
                "scripts/run_home_credit_error_analysis.py",
                "--snapshot",
                str(args.snapshot),
                "--ensemble",
                str(staging / "ensemble-v3.json"),
                "--output",
                str(staging / "error-analysis-v3.json"),
            ],
            staging / "error-analysis-v3.json",
        ),
        (
            "uncertainty",
            [
                "scripts/run_home_credit_uncertainty.py",
                "--snapshot",
                str(args.snapshot),
                "--predictions",
                str(staging / "validation-predictions-with-blend.csv"),
                "--output",
                str(staging / "uncertainty-v3.json"),
            ],
            staging / "uncertainty-v3.json",
        ),
        (
            "anchor",
            [
                "scripts/run_home_credit_anchor.py",
                "--snapshot",
                str(args.snapshot),
                "--output",
                str(staging / "ext-source-anchor-v3.json"),
            ],
            staging / "ext-source-anchor-v3.json",
        ),
        (
            "feature-ablation-v3",
            [
                "scripts/run_home_credit_feature_ablation_v3.py",
                "--baseline",
                "data/processed/home-credit-static-v2",
                "--challenger",
                str(args.snapshot),
                "--output",
                str(staging / "feature-ablation-results.json"),
            ],
            staging / "feature-ablation-results.json",
        ),
    ]
    if args.include_resampling:
        downstream.insert(
            3,
            (
                "resampling",
                [
                    "scripts/run_home_credit_resampling_comparison.py",
                    "--snapshot",
                    str(args.snapshot),
                    "--benchmark",
                    str(staging / "model-benchmark-v3.json"),
                    "--output",
                    str(staging / "resampling-comparison-v3.json"),
                ],
                staging / "resampling-comparison-v3.json",
            ),
        )
    else:
        _write_json(
            _checkpoint_path(staging, "resampling"),
            {
                "stage": "resampling",
                "status": "skipped_optional",
                "completed_at": _now(),
                "reason": "optional slower comparison not included in make all",
            },
        )
    for name, command, output in downstream:
        _run_stage(
            name=name,
            command=[python, *command],
            output=output,
            snapshot=args.snapshot,
            run=staging,
            staging=staging,
            environment=environment,
            timeout_seconds=(
                args.resampling_timeout if name == "resampling" else 10 * 60
            ),
        )

    v4_staging.mkdir(parents=True, exist_ok=True)
    if not (v4_snapshot / "manifest.json").is_file():
        subprocess.run(
            [
                python,
                "scripts/materialize_home_credit_v4.py",
                "--output",
                str(v4_snapshot),
            ],
            check=True,
            env=environment,
        )
    _run_stage(
        name="feature-ablation-v4",
        command=[
            python,
            "scripts/run_home_credit_feature_ablation_v4.py",
            "--baseline",
            str(args.snapshot),
            "--challenger",
            str(v4_snapshot),
            "--output",
            str(v4_staging / "feature-ablation-results.json"),
        ],
        output=v4_staging / "feature-ablation-results.json",
        snapshot=v4_snapshot,
        run=v4_staging,
        staging=v4_staging,
        environment=environment,
        timeout_seconds=10 * 60,
    )

    _publish(staging, args.run)
    _publish(v4_staging, v4_public)
    print("Home Credit evidence chain published from isolated checkpoints.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
