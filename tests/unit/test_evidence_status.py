from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace
from typing import cast

import pytest

from cop.serving.academic import select_uci_run
from cop.serving.evidence_status import (
    HOME_CREDIT_CLAIM_FILE,
    UCI_CLAIM_FILE,
    final_test_status,
)
from cop.serving.home_credit import HomeCreditService
from cop.training.config import BaselineConfig


def test_status_is_unopened_without_claim(tmp_path: Path) -> None:
    assert final_test_status(tmp_path, UCI_CLAIM_FILE) == "unopened"
    assert final_test_status(None, UCI_CLAIM_FILE) == "unopened"


def test_status_is_consumed_when_claim_exists(tmp_path: Path) -> None:
    (tmp_path / UCI_CLAIM_FILE).write_text("{}", encoding="utf-8")

    assert final_test_status(tmp_path, UCI_CLAIM_FILE) == "consumed"
    assert final_test_status(tmp_path, HOME_CREDIT_CLAIM_FILE) == "unopened"


def _config(run_root: Path, file_sha: str, canonical_sha: str) -> BaselineConfig:
    return cast(
        BaselineConfig,
        SimpleNamespace(
            run_root=run_root, file_sha256=file_sha, canonical_sha256=canonical_sha
        ),
    )


def _run(root: Path, name: str, file_sha: str, canonical_sha: str) -> Path:
    directory = root / name
    directory.mkdir()
    manifest = {"config": {"file_sha256": file_sha, "canonical_sha256": canonical_sha}}
    (directory / "run-manifest.json").write_text(json.dumps(manifest))
    return directory


def test_uci_run_selection_uses_config_hash_not_directory_order(
    tmp_path: Path,
) -> None:
    # "zzz" sorts last but belongs to an older config.
    expected = _run(tmp_path, "aaa", "new-file", "new-canonical")
    _run(tmp_path, "zzz", "old-file", "old-canonical")

    selected = select_uci_run(_config(tmp_path, "new-file", "new-canonical"))

    assert selected == expected.resolve()


def test_uci_run_selection_rejects_missing_and_ambiguous_runs(
    tmp_path: Path,
) -> None:
    with pytest.raises(FileNotFoundError):
        select_uci_run(_config(tmp_path, "file", "canonical"))

    _run(tmp_path, "one", "file", "canonical")
    _run(tmp_path, "two", "file", "canonical")
    with pytest.raises(ValueError, match="Several UCI runs"):
        select_uci_run(_config(tmp_path, "file", "canonical"))


def test_home_credit_claim_wins_over_missing_report(tmp_path: Path) -> None:
    snapshot = tmp_path / "snapshot"
    run = tmp_path / "run"
    v6_snapshot = tmp_path / "v6-snapshot"
    v6_run = tmp_path / "v6-run"
    for directory in (snapshot, run, v6_snapshot, v6_run):
        directory.mkdir()
    service = HomeCreditService(
        snapshot, run, v6_snapshot_directory=v6_snapshot, v6_run_directory=v6_run
    )

    assert service.final_test_status() == "unopened"
    assert service._final_test_evidence()["test_status"] == "unopened"

    (v6_run / HOME_CREDIT_CLAIM_FILE).write_text("{}", encoding="utf-8")

    evidence = service._final_test_evidence()
    assert service.final_test_status() == "consumed"
    assert evidence["status"] == "unavailable"
    assert evidence["test_status"] == "consumed"
