"""Materialize bounded recent-installment features from the local archive."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from cop.runtime import configure_local_threads


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument(
        "--installments",
        type=Path,
        default=Path("data/raw/home-credit/installments_payments.csv"),
    )
    parser.add_argument(
        "--output", type=Path, default=Path("data/processed/home-credit-static-v4")
    )
    parser.add_argument("--chunk-size", type=int, default=250_000)
    args = parser.parse_args()
    configure_local_threads()
    import pandas as pd

    from cop.data.hashing import logical_table_hash, sha256_file
    from cop.data.home_credit import (
        HOME_CREDIT_FEATURE_VERSION_V4,
        HOME_CREDIT_ID,
        HOME_CREDIT_TARGET,
        add_engineered_features_v4,
        aggregate_recent_installments,
    )

    if args.output.exists():
        raise FileExistsError(
            f"output already exists; refusing to overwrite: {args.output}"
        )
    source_manifest = json.loads(
        (args.source / "manifest.json").read_text(encoding="utf-8")
    )
    if source_manifest.get("feature_version") != "features-v3":
        raise ValueError("v4 requires the verified features-v3 snapshot")
    snapshot = pd.read_parquet(args.source / "snapshot.parquet")
    columns = [
        HOME_CREDIT_ID,
        "DAYS_INSTALMENT",
        "DAYS_ENTRY_PAYMENT",
        "AMT_INSTALMENT",
        "AMT_PAYMENT",
    ]
    pieces = [
        aggregate_recent_installments(chunk)
        for chunk in pd.read_csv(
            args.installments, usecols=columns, chunksize=args.chunk_size
        )
    ]
    recent = (
        pd.concat(pieces, ignore_index=True)
        .groupby(HOME_CREDIT_ID, as_index=False)
        .sum(numeric_only=True)
    )
    transformed = snapshot.merge(
        recent, on=HOME_CREDIT_ID, how="left", validate="one_to_one"
    )
    transformed = add_engineered_features_v4(transformed)
    if not transformed[HOME_CREDIT_ID].equals(snapshot[HOME_CREDIT_ID]):
        raise ValueError("v4 transformation changed entity ordering")
    if not transformed[HOME_CREDIT_TARGET].equals(snapshot[HOME_CREDIT_TARGET]):
        raise ValueError("v4 transformation changed targets")
    args.output.mkdir(parents=True, exist_ok=False)
    transformed.to_parquet(args.output / "snapshot.parquet", index=False)
    for split in ("train", "validation", "test"):
        transformed.loc[transformed["split"] == split].to_parquet(
            args.output / f"{split}.parquet", index=False
        )
    manifest = dict(source_manifest)
    manifest["feature_version"] = HOME_CREDIT_FEATURE_VERSION_V4
    manifest["model_features"] = [
        column
        for column in transformed.columns
        if column not in {HOME_CREDIT_ID, HOME_CREDIT_TARGET, "split"}
    ]
    manifest["logical_sha256"] = logical_table_hash(
        transformed.drop(columns="split"), (HOME_CREDIT_ID,)
    )
    manifest["files"] = {
        split: {
            "path": f"{split}.parquet",
            "rows": int((transformed["split"] == split).sum()),
            "physical_sha256": sha256_file(args.output / f"{split}.parquet"),
        }
        for split in ("train", "validation", "test")
    }
    manifest["snapshot_physical_sha256"] = sha256_file(args.output / "snapshot.parquet")
    (args.output / "manifest.json").write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(f"created v4 snapshot: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
