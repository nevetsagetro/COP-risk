"""Runtime safeguards for local offline experiments."""

from __future__ import annotations

import os

THREAD_ENVIRONMENT_VARIABLES = (
    "OMP_NUM_THREADS",
    "MKL_NUM_THREADS",
    "OPENBLAS_NUM_THREADS",
    "BLIS_NUM_THREADS",
    "NUMEXPR_NUM_THREADS",
)


def configure_local_threads(threads: int | None = None) -> int:
    """Set a bounded thread budget before numerical libraries are imported.

    ``COP_NUM_THREADS`` can override the safe default for a deliberate local
    run. The value is applied consistently to common BLAS/OpenMP backends so
    a new model script does not silently use every CPU core.
    """
    if threads is None:
        threads = int(os.environ.get("COP_NUM_THREADS", "1"))
    if threads < 1:
        raise ValueError("threads must be at least one")
    for variable in THREAD_ENVIRONMENT_VARIABLES:
        os.environ[variable] = str(threads)
    return threads
