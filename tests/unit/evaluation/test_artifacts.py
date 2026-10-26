from pathlib import Path

from cop.evaluation.artifacts import attach_source_hashes, source_hashes_match


def test_report_source_hashes_detect_input_changes(tmp_path: Path) -> None:
    snapshot = tmp_path / "snapshot"
    run = tmp_path / "run"
    snapshot.mkdir()
    run.mkdir()
    manifest = snapshot / "manifest.json"
    report = run / "report.json"
    manifest.write_text('{"feature_version":"features-v3"}\n', encoding="utf-8")
    (snapshot / "train.parquet").write_bytes(b"train")
    (snapshot / "validation.parquet").write_bytes(b"validation")

    payload: dict[str, object] = {"status": "available"}
    attach_source_hashes(payload, snapshot, run)

    assert source_hashes_match(payload, snapshot, run)
    manifest.write_text('{"feature_version":"features-v4"}\n', encoding="utf-8")
    assert not source_hashes_match(payload, snapshot, run)

    report.write_text("not part of the source contract\n", encoding="utf-8")
