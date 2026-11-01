from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from scripts.compare_home_credit_tuning import compare


def test_tuning_comparison_requires_aligned_evidence(tmp_path: Path) -> None:
    rows = pd.DataFrame(
        {
            "SK_ID_CURR": range(12),
            "TARGET": [0, 1] * 6,
            "lightgbm_probability": [0.1, 0.9, 0.2, 0.8, 0.3, 0.7] * 2,
        }
    )
    baseline_predictions = tmp_path / "baseline.csv"
    challenger_predictions = tmp_path / "challenger.csv"
    rows.to_csv(baseline_predictions, index=False)
    rows.assign(lightgbm_probability=rows["lightgbm_probability"] + 0.01).to_csv(
        challenger_predictions, index=False
    )
    baseline_report = tmp_path / "baseline.json"
    challenger_report = tmp_path / "challenger.json"
    baseline_report.write_text(json.dumps({"feature_version": "features-v5"}))
    challenger_report.write_text(json.dumps({"feature_version": "features-v6"}))
    output = tmp_path / "comparison.json"

    compare(
        baseline_predictions,
        challenger_predictions,
        baseline_report,
        challenger_report,
        output,
        resamples=20,
    )

    result = json.loads(output.read_text())
    assert result["test_status"] == "unopened"
    assert result["challenger_feature_version"] == "features-v6"
    assert "baseline_predictions" in result["source_hashes"]


def test_tuning_comparison_rejects_misaligned_rows(tmp_path: Path) -> None:
    frame = pd.DataFrame(
        {
            "SK_ID_CURR": [1, 2, 3, 4],
            "TARGET": [0, 1, 0, 1],
            "lightgbm_probability": [0.1, 0.9, 0.2, 0.8],
        }
    )
    baseline = tmp_path / "baseline.csv"
    challenger = tmp_path / "challenger.csv"
    frame.to_csv(baseline, index=False)
    frame.assign(SK_ID_CURR=[1, 2, 3, 5]).to_csv(challenger, index=False)
    baseline_report = tmp_path / "baseline.json"
    challenger_report = tmp_path / "challenger.json"
    baseline_report.write_text(json.dumps({"feature_version": "features-v5"}))
    challenger_report.write_text(json.dumps({"feature_version": "features-v6"}))

    try:
        compare(
            baseline,
            challenger,
            baseline_report,
            challenger_report,
            tmp_path / "out.json",
        )
    except ValueError as error:
        assert "do not align" in str(error)
    else:
        raise AssertionError("misaligned validation rows must be rejected")
