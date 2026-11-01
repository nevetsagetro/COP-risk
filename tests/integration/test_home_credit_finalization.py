from __future__ import annotations

import json
from pathlib import Path

import pytest
from scripts.finalize_home_credit_test import finalize


def test_finalization_requires_explicit_test_flag(tmp_path: Path) -> None:
    config = tmp_path / "config.json"
    config.write_text(json.dumps({"test_status": "unopened"}))
    with pytest.raises(ValueError, match="--open-test"):
        finalize(config, tmp_path / "report.json", open_test=False)
