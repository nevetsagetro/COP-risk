from __future__ import annotations

import numpy as np
import pandas as pd

from cop.evaluation.error_analysis_v3 import error_segment_report


def test_error_analysis_excludes_protected_inputs_and_reports_segments() -> None:
    train = pd.DataFrame(
        {
            "TARGET": [0, 0, 1, 1],
            "APPLICATION_MISSING_COUNT": [0, 1, 0, 1],
            "AMT_INCOME_TOTAL": [100, 200, 300, 400],
            "AMT_CREDIT": [1000, 2000, 3000, 4000],
        }
    )
    validation = train.copy()
    report = error_segment_report(
        train,
        validation,
        np.array([0.1, 0.6, 0.7, 0.2]),
    )

    assert report["errors"]["false_positives"] == 1
    assert "income_band" in report["segments"]
    assert "CODE_GENDER" in report["excluded_inputs"]
