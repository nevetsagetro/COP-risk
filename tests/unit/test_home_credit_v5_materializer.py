from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest
from scripts.materialize_home_credit_v5 import main


def test_materializer_reuses_complete_v5_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    output = tmp_path / "home-credit-static-v5"
    output.mkdir()
    (output / "manifest.json").write_text(
        json.dumps({"feature_version": "features-v5"}), encoding="utf-8"
    )
    for split in ("snapshot", "train", "validation", "test"):
        (output / f"{split}.parquet").touch()

    monkeypatch.setattr(
        sys,
        "argv",
        ["materialize_home_credit_v5.py", "--output", str(output)],
    )

    assert main() == 0
