"""Run an isolated breadth benchmark for the Home Credit v5 snapshot."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from cop.evaluation.artifacts import source_hashes_match

MODEL_NAMES = ("logistic_regression", "lightgbm", "xgboost", "catboost")


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n")
    temporary.replace(path)


def _run_model(
    model: str,
    snapshot: Path,
    run: Path,
    *,
    trials: int,
    folds: int,
    batch_size: int,
    threads: int,
    timeout: int,
) -> None:
    model_run = run / "benchmarks" / model
    output = model_run / "model-benchmark-v3.json"
    checkpoint = run / "checkpoints" / f"benchmark-{model}.json"
    log = run / "logs" / f"benchmark-{model}.log"
    model_run.mkdir(parents=True, exist_ok=True)
    log.parent.mkdir(parents=True, exist_ok=True)
    existing = json.loads(checkpoint.read_text()) if checkpoint.exists() else {}
    if (
        existing.get("status") == "completed"
        and output.is_file()
        and source_hashes_match(json.loads(output.read_text()), snapshot, model_run)
    ):
        print(f"[skip] breadth benchmark {model}", flush=True)
        return
    started = _now()
    _write_json(
        checkpoint,
        {
            "stage": f"benchmark-{model}",
            "model": model,
            "status": "running",
            "started_at": started,
            "threads": threads,
            "trials_requested": trials,
        },
    )
    command = [
        sys.executable,
        "scripts/run_home_credit_model_benchmark_v3.py",
        "--snapshot",
        str(snapshot),
        "--model",
        model,
        "--trials",
        str(trials),
        "--folds",
        str(folds),
        "--batch-size",
        str(batch_size),
        "--output",
        str(output),
    ]
    environment = {
        **os.environ,
        "COP_NUM_THREADS": str(threads),
        "PYTHONUNBUFFERED": "1",
    }
    started_clock = time.monotonic()
    try:
        with log.open("w", encoding="utf-8") as stream:
            subprocess.run(
                command,
                check=True,
                env=environment,
                stdout=stream,
                stderr=subprocess.STDOUT,
                timeout=timeout,
            )
        report = json.loads(output.read_text())
        if report.get("test_status") != "unopened" or not source_hashes_match(
            report, snapshot, model_run
        ):
            raise RuntimeError(f"invalid breadth report: {output}")
    except Exception as error:
        _write_json(
            checkpoint,
            {
                "stage": f"benchmark-{model}",
                "model": model,
                "status": "failed",
                "started_at": started,
                "failed_at": _now(),
                "elapsed_seconds": round(time.monotonic() - started_clock, 3),
                "threads": threads,
                "error": repr(error),
                "log": str(log),
            },
        )
        raise
    _write_json(
        checkpoint,
        {
            "stage": f"benchmark-{model}",
            "model": model,
            "status": "completed",
            "started_at": started,
            "completed_at": _now(),
            "elapsed_seconds": round(time.monotonic() - started_clock, 3),
            "threads": threads,
            "trials_requested": trials,
            "output": str(output),
            "log": str(log),
        },
    )
    print(f"[done] breadth benchmark {model}", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot", type=Path, default=Path("data/processed/home-credit-static-v5")
    )
    parser.add_argument("--run", type=Path, default=Path("runs/home-credit-static-v5"))
    parser.add_argument("--trials", type=int, default=3)
    parser.add_argument("--folds", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=1)
    parser.add_argument("--threads", type=int, default=1)
    parser.add_argument("--timeout", type=int, default=15 * 60)
    args = parser.parse_args()
    if args.trials < 1 or args.threads < 1 or args.threads > 2:
        raise ValueError("trials must be positive and threads must be 1 or 2")
    args.snapshot = args.snapshot.resolve(strict=True)
    args.run = args.run.resolve()
    args.run.mkdir(parents=True, exist_ok=True)
    for model in MODEL_NAMES:
        _run_model(
            model,
            args.snapshot,
            args.run,
            trials=args.trials,
            folds=args.folds,
            batch_size=args.batch_size,
            threads=args.threads,
            timeout=args.timeout,
        )
    merge_output = args.run / "model-benchmark-v3.json"
    subprocess.run(
        [
            sys.executable,
            "scripts/merge_home_credit_benchmark.py",
            "--snapshot",
            str(args.snapshot),
            "--run",
            str(args.run),
            "--output",
            str(merge_output),
        ],
        check=True,
        env={**os.environ, "COP_NUM_THREADS": str(args.threads)},
    )
    print(f"created breadth benchmark: {merge_output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
