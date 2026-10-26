import json
from pathlib import Path

from scripts.merge_home_credit_stability import MODEL_NAMES, merge_stability

from cop.evaluation.artifacts import attach_source_hashes


def test_merge_stability_keeps_each_heavy_model_and_hashes_sources(
    tmp_path: Path,
) -> None:
    snapshot = tmp_path / "snapshot"
    run = tmp_path / "run"
    stability = run / "stability"
    snapshot.mkdir()
    stability.mkdir(parents=True)
    (snapshot / "manifest.json").write_text("{}\n", encoding="utf-8")
    (snapshot / "train.parquet").write_bytes(b"train")
    (snapshot / "validation.parquet").write_bytes(b"validation")

    for model in MODEL_NAMES:
        payload: dict[str, object] = {
            "test_status": "unopened",
            "reproducibility": {"cross_validation_folds": 3},
            "seed_count": 2,
            "models": {
                model: {
                    "mean_average_precision": 0.25,
                    "std_average_precision": 0.001,
                    "seeds": [{"seed": 42}, {"seed": 43}],
                }
            },
        }
        attach_source_hashes(payload, snapshot, run)
        (stability / f"{model}.json").write_text(json.dumps(payload), encoding="utf-8")

    output = run / "stability-v3.json"
    merge_stability(run, snapshot, output)
    merged = json.loads(output.read_text(encoding="utf-8"))

    assert merged["test_status"] == "unopened"
    assert set(merged["models"]) == set(MODEL_NAMES)
    assert merged["source_hashes"]
