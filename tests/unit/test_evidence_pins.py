from __future__ import annotations

import hashlib
from pathlib import Path

import pytest

from cop.serving.pins import load_evidence_pins

RUN_KEYS = {
    "uci": ("run", "study"),
    "home_credit": ("run", "comparison_run", "final_test_run"),
}


def _write_pins(root: Path, digest: str | None = None) -> Path:
    lines = ["version: 1"]
    for section, keys in RUN_KEYS.items():
        lines.append(f"{section}:")
        if section == "uci":
            lines.append("  training_config: configs/uci.yaml")
        for key in keys:
            run = root / "runs" / section / key
            run.mkdir(parents=True)
            payload = f"{section}-{key}".encode()
            (run / "evidence.json").write_bytes(payload)
            lines += [
                f"  {key}: runs/{section}/{key}",
                f"  {key}_verify: evidence.json",
                f'  {key}_sha256: "{digest or hashlib.sha256(payload).hexdigest()}"',
            ]
    path = root / "pins.yaml"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def test_pins_resolve_against_root_and_verify(tmp_path: Path) -> None:
    pins = load_evidence_pins(_write_pins(tmp_path), tmp_path)

    assert pins.uci_run.path == tmp_path / "runs/uci/run"
    assert pins.uci_training_config == tmp_path / "configs/uci.yaml"
    pins.verify_all()


def test_pins_detect_changed_evidence(tmp_path: Path) -> None:
    pins = load_evidence_pins(_write_pins(tmp_path, digest="0" * 64), tmp_path)

    with pytest.raises(ValueError, match="pinned evidence changed"):
        pins.home_credit_run.verify_hash()


def test_pins_reject_bad_hash_and_version(tmp_path: Path) -> None:
    path = _write_pins(tmp_path, digest="not-a-hash")
    with pytest.raises(ValueError, match="sha256"):
        load_evidence_pins(path, tmp_path)

    path.write_text("version: 2\n", encoding="utf-8")
    with pytest.raises(ValueError, match="version"):
        load_evidence_pins(path, tmp_path)


def test_repository_pins_match_local_evidence() -> None:
    root = Path(__file__).resolve().parents[2]
    pins = load_evidence_pins(root / "configs/static-site.yaml", root)
    if not pins.home_credit_run.path.exists():
        pytest.skip("local run artifacts are not materialized")

    pins.verify_all()
