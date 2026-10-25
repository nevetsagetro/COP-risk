from __future__ import annotations

import numpy as np
import pandas as pd

from cop.evaluation.anchor import fit_ext_source_anchor


def test_ext_source_anchor_fits_only_declared_features() -> None:
    train = pd.DataFrame(
        {
            "EXT_SOURCE_1": [0.1, 0.9, np.nan, 0.8, 0.2, 0.7],
            "EXT_SOURCE_2": [0.2, 0.8, 0.3, 0.7, 0.1, 0.6],
            "EXT_SOURCE_3": [0.1, 0.9, 0.2, np.nan, 0.2, 0.8],
            "TARGET": [1, 0, 1, 0, 1, 0],
            "unrelated_target_leak": [0, 0, 0, 0, 0, 0],
        }
    )
    validation = train.copy()
    report = fit_ext_source_anchor(train, validation)

    assert report["features"] == ["EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3"]
    assert report["test_status"] == "unopened"
    assert report["metrics"]["average_precision"] > 0
