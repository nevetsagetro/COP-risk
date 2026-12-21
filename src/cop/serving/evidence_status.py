"""Derive final-test status from the recorded one-shot claim files.

Run manifests are immutable and keep the status they had when development
froze, so they cannot report a later consumption. The claim file written
before the final test is opened is the authoritative record.
"""

from __future__ import annotations

from pathlib import Path
from typing import Literal

from cop.training.uci_baseline import CLAIM_FILE as UCI_CLAIM_FILE

HOME_CREDIT_CLAIM_FILE = "final-test.claim"

TestStatus = Literal["unopened", "consumed"]

__all__ = [
    "HOME_CREDIT_CLAIM_FILE",
    "UCI_CLAIM_FILE",
    "TestStatus",
    "final_test_status",
]


def final_test_status(run_directory: Path | None, claim_file: str) -> TestStatus:
    """Return ``consumed`` when the run recorded a final-test claim."""
    if run_directory is not None and (run_directory / claim_file).is_file():
        return "consumed"
    return "unopened"
