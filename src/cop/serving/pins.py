"""Load the pinned runs that the API serves and the static site exports."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, cast

import yaml

from cop.data.hashing import sha256_file
from cop.data.yaml import UniqueKeyLoader

PINS_VERSION = 1


@dataclass(frozen=True)
class PinnedRun:
    """A run directory plus the hash of one file that identifies its content."""

    path: Path
    verify: str
    sha256: str

    def verify_hash(self) -> None:
        """Raise when the pinned file is missing or its content changed."""
        target = self.path / self.verify
        if not target.is_file():
            raise FileNotFoundError(f"pinned evidence file is missing: {target}")
        actual = sha256_file(target)
        if actual != self.sha256:
            raise ValueError(
                f"pinned evidence changed: {target} has sha256 {actual}, "
                f"expected {self.sha256}"
            )


@dataclass(frozen=True)
class EvidencePins:
    uci_training_config: Path
    uci_run: PinnedRun
    uci_study: PinnedRun
    home_credit_run: PinnedRun
    home_credit_comparison_run: PinnedRun
    home_credit_final_test_run: PinnedRun

    def runs(self) -> dict[str, PinnedRun]:
        return {
            "uci_run": self.uci_run,
            "uci_study": self.uci_study,
            "home_credit_run": self.home_credit_run,
            "home_credit_comparison_run": self.home_credit_comparison_run,
            "home_credit_final_test_run": self.home_credit_final_test_run,
        }

    def verify_all(self) -> None:
        for run in self.runs().values():
            run.verify_hash()


def _section(raw: dict[str, Any], name: str) -> dict[str, Any]:
    value = raw.get(name)
    if not isinstance(value, dict):
        raise ValueError(f"pins section {name!r} must be a mapping")
    return cast(dict[str, Any], value)


def _text(section: dict[str, Any], key: str) -> str:
    value = section.get(key)
    if not isinstance(value, str) or not value:
        raise ValueError(f"pins field {key!r} must be a non-empty string")
    return value


def _run(section: dict[str, Any], key: str, root: Path) -> PinnedRun:
    digest = _text(section, f"{key}_sha256")
    if len(digest) != 64 or any(char not in "0123456789abcdef" for char in digest):
        raise ValueError(f"pins field {key}_sha256 must be a lowercase sha256")
    verify = _text(section, f"{key}_verify")
    if Path(verify).is_absolute() or ".." in Path(verify).parts:
        raise ValueError(f"pins field {key}_verify must be a relative file name")
    return PinnedRun(
        path=_resolve(_text(section, key), root), verify=verify, sha256=digest
    )


def _resolve(value: str, root: Path) -> Path:
    path = Path(value)
    return path if path.is_absolute() else root / path


def load_evidence_pins(path: Path, root: Path) -> EvidencePins:
    """Parse the pins file; paths are resolved against ``root``."""
    loaded = yaml.load(path.read_text(encoding="utf-8"), Loader=UniqueKeyLoader)
    if not isinstance(loaded, dict):
        raise ValueError("pins file root must be a mapping")
    raw = cast(dict[str, Any], loaded)
    if raw.get("version") != PINS_VERSION:
        raise ValueError(f"pins version must be {PINS_VERSION}")
    uci = _section(raw, "uci")
    home_credit = _section(raw, "home_credit")
    return EvidencePins(
        uci_training_config=_resolve(_text(uci, "training_config"), root),
        uci_run=_run(uci, "run", root),
        uci_study=_run(uci, "study", root),
        home_credit_run=_run(home_credit, "run", root),
        home_credit_comparison_run=_run(home_credit, "comparison_run", root),
        home_credit_final_test_run=_run(home_credit, "final_test_run", root),
    )
