import json
from pathlib import Path

import pandas as pd
from scripts.merge_home_credit_benchmark import MODEL_NAMES, merge_benchmark

from cop.evaluation.artifacts import (
    attach_source_hashes,
)


def test_merge_requires_matching_checkpoint_rows_and_preserves_target(
    tmp_path: Path,
) -> None:
    snapshot = tmp_path / "snapshot"
    run = tmp_path / "run"
    snapshot.mkdir()
    (snapshot / "manifest.json").write_text("{}\n", encoding="utf-8")
    pd.DataFrame({"x": [1]}).to_parquet(snapshot / "train.parquet")
    pd.DataFrame({"x": [1]}).to_parquet(snapshot / "validation.parquet")

    base = pd.DataFrame({"SK_ID_CURR": [1, 2], "TARGET": [0, 1]})
    for offset, model in enumerate(MODEL_NAMES):
        model_run = run / "benchmarks" / model
        model_run.mkdir(parents=True)
        report: dict[str, object] = {
            "test_status": "unopened",
            "models": {model: {"validation": {"average_precision": 0.2 + offset}}},
            "findings": [{}],
        }
        attach_source_hashes(report, snapshot, model_run)
        (model_run / "model-benchmark-v3.json").write_text(
            json.dumps(report), encoding="utf-8"
        )
        frame = base.copy()
        frame[f"{model}_probability"] = [0.1 + offset, 0.8 + offset]
        frame.to_csv(model_run / "oof-predictions.csv", index=False)
        frame.to_csv(model_run / "validation-predictions.csv", index=False)

    output = run / "model-benchmark-v3.json"
    merge_benchmark(run, snapshot, output)

    merged = json.loads(output.read_text(encoding="utf-8"))
    assert merged["test_status"] == "unopened"
    assert set(merged["models"]) == set(MODEL_NAMES)
    validation = pd.read_csv(run / "validation-predictions.csv")
    assert "TARGET" in validation
    assert set(validation.columns) == {
        "SK_ID_CURR",
        "TARGET",
        *(f"{model}_probability" for model in MODEL_NAMES),
    }
