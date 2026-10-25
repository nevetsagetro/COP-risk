from __future__ import annotations

import json
from pathlib import Path

import pytest

from cop.evaluation.resampling_v3 import run_resampling_comparison


def test_resampling_comparison_requires_cached_lightgbm(tmp_path: Path) -> None:
    snapshot = tmp_path / "snapshot"
    snapshot.mkdir()
    (snapshot / "manifest.json").write_text(
        json.dumps({"feature_version": "features-v3", "split_seed": 42}),
        encoding="utf-8",
    )
    benchmark = tmp_path / "benchmark.json"
    benchmark.write_text(
        json.dumps({"models": {"lightgbm": {"status": "unavailable"}}}),
        encoding="utf-8",
    )

    with pytest.raises(ValueError, match="cached LightGBM benchmark"):
        run_resampling_comparison(snapshot, benchmark)
