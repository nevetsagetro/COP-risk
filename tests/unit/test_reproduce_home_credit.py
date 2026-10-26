from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest
from scripts import reproduce_home_credit


def _write_checkpoint(path: Path, *, status: str, threads: str | None = "2") -> None:
    payload = {"status": status}
    if threads is not None:
        payload["threads"] = threads
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_make_default_uses_published_thread_budget() -> None:
    """The one-command path must reuse the published bounded evidence."""
    makefile = Path(__file__).resolve().parents[2] / "Makefile"
    contents = makefile.read_text(encoding="utf-8")

    assert "THREADS ?= 2" in contents
    assert "THREADS ?= 1" not in contents


def test_published_chain_reuse_requires_matching_thread_budget(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    run = tmp_path / "run"
    v4_run = tmp_path / "v4"
    snapshot = tmp_path / "snapshot"
    v4_snapshot = tmp_path / "v4-snapshot"
    (run / "checkpoints").mkdir(parents=True)
    v4_run.mkdir()
    snapshot.mkdir()
    v4_snapshot.mkdir()

    reports = (
        "model-benchmark-v3.json",
        "ensemble-v3.json",
        "decision-quality-v3.json",
        "stability-v3.json",
        "error-analysis-v3.json",
        "uncertainty-v3.json",
        "ext-source-anchor-v3.json",
        "feature-ablation-results.json",
    )
    for report in reports:
        (run / report).write_text("{}", encoding="utf-8")
    (v4_run / "feature-ablation-results.json").write_text("{}", encoding="utf-8")
    for name in reports:
        _write_checkpoint(
            run / "checkpoints" / name.replace(".json", ".checkpoint.json"),
            status="completed",
        )
    _write_checkpoint(
        run / "checkpoints" / "resampling.json",
        status="skipped_optional",
        threads=None,
    )

    monkeypatch.setattr(
        reproduce_home_credit,
        "_is_report_complete",
        lambda report, source_snapshot, source_run: True,
    )

    assert reproduce_home_credit._published_chain_is_reusable(
        run=run,
        snapshot=snapshot,
        v4_run=v4_run,
        v4_snapshot=v4_snapshot,
        threads=2,
        include_resampling=False,
    )
    assert not reproduce_home_credit._published_chain_is_reusable(
        run=run,
        snapshot=snapshot,
        v4_run=v4_run,
        v4_snapshot=v4_snapshot,
        threads=1,
        include_resampling=False,
    )


def test_resume_repairs_stale_checkpoint_when_report_is_valid(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    staging = tmp_path / "staging"
    output = staging / "report.json"
    checkpoint = staging / "checkpoints" / "stage.json"
    output.parent.mkdir(parents=True)
    checkpoint.parent.mkdir(parents=True)
    output.write_text("{}", encoding="utf-8")
    checkpoint.write_text(
        json.dumps({"status": "running", "threads": "2"}), encoding="utf-8"
    )
    monkeypatch.setattr(
        reproduce_home_credit, "_is_report_complete", lambda *args: True
    )

    reproduce_home_credit._run_stage(
        name="stage",
        command=[sys.executable, "-c", "raise SystemExit(99)"],
        output=output,
        snapshot=tmp_path / "snapshot",
        run=staging,
        staging=staging,
        environment={"COP_NUM_THREADS": "2"},
        timeout_seconds=1,
    )

    repaired = json.loads(checkpoint.read_text(encoding="utf-8"))
    assert repaired["status"] == "completed"
    assert repaired["reused_cached_report"] is True
