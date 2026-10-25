from __future__ import annotations

import os

import pytest

from cop.runtime import THREAD_ENVIRONMENT_VARIABLES, configure_local_threads


def test_configure_local_threads_applies_one_budget(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    for variable in THREAD_ENVIRONMENT_VARIABLES:
        monkeypatch.setenv(variable, "32")

    assert configure_local_threads() == 1
    assert all(os.environ[variable] == "1" for variable in THREAD_ENVIRONMENT_VARIABLES)


def test_configure_local_threads_rejects_zero() -> None:
    with pytest.raises(ValueError, match="at least one"):
        configure_local_threads(0)
