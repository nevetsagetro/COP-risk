"""Materialize Home Credit v3 from the verified v2 static snapshot."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.data.hashing import logical_table_hash, sha256_file
from cop.data.home_credit import (
    HOME_CREDIT_FEATURE_VERSION_V3,
    HOME_CREDIT_ID,
    HOME_CREDIT_TARGET,
    add_engineered_features_v3,
)


def materialize(source: Path, output: Path) -> Path:
    """Create an immutable v3 snapshot without changing entity assignments."""
    source = source.resolve(strict=True)
    manifest = json.loads((source / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("feature_version") != "features-v2":
        raise ValueError("v3 materialization requires a verified features-v2 source")
    if output.exists():
        raise FileExistsError(f"output already exists; refusing to overwrite: {output}")

    frame = pd.read_parquet(source / "snapshot.parquet")
    transformed = add_engineered_features_v3(frame)
    if not transformed[HOME_CREDIT_ID].equals(frame[HOME_CREDIT_ID]):
        raise ValueError("v3 transformation changed entity ordering")
    if not transformed[HOME_CREDIT_TARGET].equals(frame[HOME_CREDIT_TARGET]):
        raise ValueError("v3 transformation changed targets")
    output.mkdir(parents=True, exist_ok=False)
    transformed.to_parquet(output / "snapshot.parquet", index=False)
    for split in ("train", "validation", "test"):
        transformed.loc[transformed["split"] == split].to_parquet(
            output / f"{split}.parquet", index=False
        )

    updated: dict[str, Any] = dict(manifest)
    updated["feature_version"] = HOME_CREDIT_FEATURE_VERSION_V3
    updated["model_features"] = [
        column
        for column in transformed.columns
        if column not in {"SK_ID_CURR", "TARGET", "split"}
    ]
    updated["logical_sha256"] = logical_table_hash(
        transformed.drop(columns="split"), (HOME_CREDIT_ID,)
    )
    updated["files"] = {
        split: {
            "path": f"{split}.parquet",
            "rows": int((transformed["split"] == split).sum()),
            "physical_sha256": sha256_file(output / f"{split}.parquet"),
        }
        for split in ("train", "validation", "test")
    }
    updated["snapshot_physical_sha256"] = sha256_file(output / "snapshot.parquet")
    (output / "manifest.json").write_text(
        json.dumps(updated, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source", type=Path, default=Path("data/processed/home-credit-static-v2")
    )
    parser.add_argument(
        "--output", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    args = parser.parse_args()
    print(f"created v3 snapshot: {materialize(args.source, args.output)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
