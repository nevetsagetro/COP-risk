"""Small, deterministic summaries for repeated train cross-validation."""

from __future__ import annotations

from typing import Any

import numpy as np


def summarize_repeated_metrics(repeats: list[dict[str, Any]]) -> dict[str, Any]:
    """Summarize metric aggregates across independently seeded CV repeats."""
    if not repeats:
        raise ValueError("at least one repeated-CV result is required")
    metric_names = tuple(repeats[0]["cross_validation"])
    if any(tuple(item["cross_validation"]) != metric_names for item in repeats):
        raise ValueError("repeated-CV results must expose the same metrics")
    summary: dict[str, Any] = {}
    for name in metric_names:
        values = np.asarray(
            [float(item["cross_validation"][name]) for item in repeats], dtype=float
        )
        summary[name] = {
            "mean": float(values.mean()),
            "std": float(values.std(ddof=0)),
            "min": float(values.min()),
            "max": float(values.max()),
        }
    return {"repeats": len(repeats), "metrics": summary}
