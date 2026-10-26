"""Materialize a breadth-only Home Credit snapshot from local history tables."""

from __future__ import annotations

import argparse
import gc
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.runtime import configure_local_threads


def _write_snapshot(
    frame: pd.DataFrame,
    source_manifest: dict[str, Any],
    output: Path,
    feature_version: str,
    source_tables: list[str],
) -> None:
    from cop.data.hashing import logical_table_hash, sha256_file

    output.mkdir(parents=True, exist_ok=False)
    frame.to_parquet(output / "snapshot.parquet", index=False)
    for split in ("train", "validation", "test"):
        frame.loc[frame["split"] == split].to_parquet(
            output / f"{split}.parquet", index=False
        )
    manifest = dict(source_manifest)
    manifest.update(
        {
            "feature_version": feature_version,
            "parent_feature_version": source_manifest.get("feature_version"),
            "source_tables": source_tables,
            "history_families": [
                "bureau_balance",
                "POS_CASH_balance",
                "credit_card_balance",
            ],
            "model_features": [
                column
                for column in frame.columns
                if column not in {"SK_ID_CURR", "TARGET", "split"}
            ],
            "logical_sha256": logical_table_hash(
                frame.drop(columns="split"), ("SK_ID_CURR",)
            ),
        }
    )
    manifest["files"] = {
        split: {
            "path": f"{split}.parquet",
            "rows": int((frame["split"] == split).sum()),
            "physical_sha256": sha256_file(output / f"{split}.parquet"),
        }
        for split in ("train", "validation", "test")
    }
    manifest["snapshot_physical_sha256"] = sha256_file(output / "snapshot.parquet")
    (output / "manifest.json").write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source", type=Path, default=Path("data/processed/home-credit-static-v3")
    )
    parser.add_argument("--raw", type=Path, default=Path("data/raw/home-credit"))
    parser.add_argument(
        "--output", type=Path, default=Path("data/processed/home-credit-static-v5")
    )
    args = parser.parse_args()
    configure_local_threads()
    from cop.data.home_credit import (
        HOME_CREDIT_HISTORICAL_FEATURES_V5,
        aggregate_bureau_balance,
        aggregate_credit_card,
        aggregate_pos_cash,
    )

    if args.output.exists():
        manifest_path = args.output / "manifest.json"
        expected_files = [
            manifest_path,
            *(
                args.output / f"{split}.parquet"
                for split in ("snapshot", "train", "validation", "test")
            ),
        ]
        if all(path.is_file() for path in expected_files):
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            if manifest.get("feature_version") == "features-v5":
                print(f"reusing materialized v5 breadth snapshot: {args.output}")
                return 0
        raise FileExistsError(
            f"output exists but is not a complete features-v5 snapshot: {args.output}"
        )
    source_manifest = json.loads(
        (args.source / "manifest.json").read_text(encoding="utf-8")
    )
    if source_manifest.get("feature_version") != "features-v3":
        raise ValueError("v5 breadth snapshot requires the verified features-v3 source")
    snapshot = pd.read_parquet(args.source / "snapshot.parquet")
    bureau = pd.read_csv(
        args.raw / "bureau.csv", usecols=["SK_ID_CURR", "SK_ID_BUREAU"]
    )

    bureau_balance = pd.read_csv(
        args.raw / "bureau_balance.csv",
        usecols=["SK_ID_BUREAU", "MONTHS_BALANCE", "STATUS"],
    )
    aggregates = [aggregate_bureau_balance(bureau_balance, bureau)]
    del bureau_balance
    gc.collect()

    pos_cash = pd.read_csv(
        args.raw / "POS_CASH_balance.csv",
        usecols=[
            "SK_ID_CURR",
            "SK_ID_PREV",
            "MONTHS_BALANCE",
            "CNT_INSTALMENT_FUTURE",
            "SK_DPD",
            "SK_DPD_DEF",
        ],
    )
    aggregates.append(aggregate_pos_cash(pos_cash))
    del pos_cash
    gc.collect()

    credit_card = pd.read_csv(
        args.raw / "credit_card_balance.csv",
        usecols=[
            "SK_ID_CURR",
            "SK_ID_PREV",
            "MONTHS_BALANCE",
            "AMT_BALANCE",
            "AMT_CREDIT_LIMIT_ACTUAL",
            "AMT_DRAWINGS_CURRENT",
            "AMT_PAYMENT_CURRENT",
            "SK_DPD",
        ],
    )
    aggregates.append(aggregate_credit_card(credit_card))
    del credit_card, bureau
    gc.collect()

    transformed = snapshot
    for aggregate in aggregates:
        transformed = transformed.merge(
            aggregate, on="SK_ID_CURR", how="left", validate="one_to_one"
        )
    missing = sorted(set(HOME_CREDIT_HISTORICAL_FEATURES_V5) - set(transformed.columns))
    if missing:
        raise ValueError(f"v5 aggregation did not produce features: {missing}")
    if not transformed["SK_ID_CURR"].equals(snapshot["SK_ID_CURR"]):
        raise ValueError("v5 transformation changed entity ordering")
    if not transformed["TARGET"].equals(snapshot["TARGET"]):
        raise ValueError("v5 transformation changed targets")
    _write_snapshot(
        transformed,
        source_manifest,
        args.output,
        "features-v5",
        [
            "application_train.csv",
            "bureau.csv",
            "bureau_balance.csv",
            "previous_application.csv",
            "installments_payments.csv",
            "POS_CASH_balance.csv",
            "credit_card_balance.csv",
        ],
    )
    print(f"created v5 breadth snapshot: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
