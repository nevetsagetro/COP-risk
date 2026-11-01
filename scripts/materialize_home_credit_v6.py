"""Materialize richer, leakage-safe history features from the local archive."""

from __future__ import annotations

import argparse
import gc
import json
from pathlib import Path
from typing import Any

import pandas as pd

from cop.runtime import configure_local_threads


def _write_snapshot(
    frame: pd.DataFrame, source_manifest: dict[str, Any], output: Path
) -> None:
    from cop.data.hashing import logical_table_hash, sha256_file

    output.mkdir(parents=True, exist_ok=True)
    frame.to_parquet(output / "snapshot.parquet", index=False)
    for split in ("train", "validation", "test"):
        frame.loc[frame["split"] == split].to_parquet(
            output / f"{split}.parquet", index=False
        )
    manifest = dict(source_manifest)
    manifest.update(
        {
            "feature_version": "features-v6",
            "parent_feature_version": source_manifest.get("feature_version"),
            "history_families": ["bureau", "previous_application", "installments"],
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
        for split in ("snapshot", "train", "validation", "test")
    }
    manifest["snapshot_physical_sha256"] = sha256_file(output / "snapshot.parquet")
    (output / "manifest.json").write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source", type=Path, default=Path("data/processed/home-credit-static-v5")
    )
    parser.add_argument("--raw", type=Path, default=Path("data/raw/home-credit"))
    parser.add_argument(
        "--output", type=Path, default=Path("data/processed/home-credit-static-v6")
    )
    parser.add_argument("--chunk-size", type=int, default=250_000)
    args = parser.parse_args()
    configure_local_threads()
    from cop.data.home_credit import (
        aggregate_bureau_rich,
        aggregate_installments_rich,
        aggregate_previous_applications_rich,
    )

    if args.output.exists():
        manifest = args.output / "manifest.json"
        if (
            manifest.is_file()
            and json.loads(manifest.read_text()).get("feature_version") == "features-v6"
        ):
            print(f"reusing materialized v6 snapshot: {args.output}")
            return 0
        partial_snapshot = args.output / "snapshot.parquet"
        if partial_snapshot.is_file() and not manifest.exists():
            source_manifest = json.loads((args.source / "manifest.json").read_text())
            if source_manifest.get("feature_version") != "features-v5":
                raise ValueError("v6 requires the verified features-v5 snapshot")
            _write_snapshot(
                pd.read_parquet(partial_snapshot), source_manifest, args.output
            )
            print(f"finalized existing v6 snapshot: {args.output}")
            return 0
        raise FileExistsError(
            f"output exists but is not a complete features-v6 snapshot: {args.output}"
        )
    source_manifest = json.loads((args.source / "manifest.json").read_text())
    if source_manifest.get("feature_version") != "features-v5":
        raise ValueError("v6 requires the verified features-v5 snapshot")
    snapshot = pd.read_parquet(args.source / "snapshot.parquet")

    bureau = pd.read_csv(
        args.raw / "bureau.csv",
        usecols=[
            "SK_ID_CURR",
            "CREDIT_ACTIVE",
            "DAYS_CREDIT",
            "CREDIT_DAY_OVERDUE",
            "AMT_CREDIT_SUM",
            "AMT_CREDIT_SUM_DEBT",
        ],
    )
    previous = pd.read_csv(
        args.raw / "previous_application.csv",
        usecols=["SK_ID_CURR", "DAYS_DECISION", "NAME_CONTRACT_STATUS", "AMT_CREDIT"],
    )
    aggregates = [
        aggregate_bureau_rich(bureau),
        aggregate_previous_applications_rich(previous),
    ]
    del bureau, previous
    gc.collect()

    installment_columns = [
        "SK_ID_CURR",
        "DAYS_INSTALMENT",
        "DAYS_ENTRY_PAYMENT",
        "AMT_INSTALMENT",
        "AMT_PAYMENT",
    ]
    pieces = []
    for chunk in pd.read_csv(
        args.raw / "installments_payments.csv",
        usecols=installment_columns,
        chunksize=args.chunk_size,
    ):
        pieces.append(aggregate_installments_rich(chunk))
    installments = pd.concat(pieces, ignore_index=True)
    grouped = installments.groupby("SK_ID_CURR", as_index=False)
    combined = grouped.agg(
        INSTALLMENT_RICH_COUNT=("INSTALLMENT_RICH_COUNT", "sum"),
        INSTALLMENT_SHORTFALL_SUM_RICH=("INSTALLMENT_SHORTFALL_SUM_RICH", "sum"),
        INSTALLMENT_SHORTFALL_MAX_RICH=("INSTALLMENT_SHORTFALL_MAX_RICH", "max"),
        INSTALLMENT_SHORTFALL_SQ_SUM_RICH=("INSTALLMENT_SHORTFALL_SQ_SUM_RICH", "sum"),
        INSTALLMENT_COVERAGE_SUM_RICH=("INSTALLMENT_COVERAGE_SUM_RICH", "sum"),
        INSTALLMENT_COVERAGE_SQ_SUM_RICH=("INSTALLMENT_COVERAGE_SQ_SUM_RICH", "sum"),
        INSTALLMENT_LATE_SUM_RICH=("INSTALLMENT_LATE_SUM_RICH", "sum"),
        INSTALLMENT_RECENCY_DAYS_RICH=("INSTALLMENT_RECENCY_DAYS_RICH", "min"),
    )
    count = combined["INSTALLMENT_RICH_COUNT"].replace(0, pd.NA)
    combined["INSTALLMENT_SHORTFALL_MEAN_RICH"] = (
        combined["INSTALLMENT_SHORTFALL_SUM_RICH"] / count
    )
    combined["INSTALLMENT_PAYMENT_COVERAGE_MEAN_RICH"] = (
        combined["INSTALLMENT_COVERAGE_SUM_RICH"] / count
    )
    combined["INSTALLMENT_LATE_RATE_RICH"] = (
        combined["INSTALLMENT_LATE_SUM_RICH"] / count
    )
    coverage_variance = (
        combined["INSTALLMENT_COVERAGE_SQ_SUM_RICH"] / count
        - combined["INSTALLMENT_PAYMENT_COVERAGE_MEAN_RICH"] ** 2
    )
    combined["INSTALLMENT_PAYMENT_COVERAGE_STD_RICH"] = coverage_variance.clip(
        lower=0
    ).pow(0.5)
    combined = combined.drop(
        columns=[
            "INSTALLMENT_SHORTFALL_SUM_RICH",
            "INSTALLMENT_COVERAGE_SUM_RICH",
            "INSTALLMENT_COVERAGE_SQ_SUM_RICH",
            "INSTALLMENT_LATE_SUM_RICH",
        ]
    )
    aggregates.append(combined)

    transformed = snapshot
    for aggregate in aggregates:
        transformed = transformed.merge(
            aggregate, on="SK_ID_CURR", how="left", validate="one_to_one"
        )
    if not transformed["SK_ID_CURR"].equals(snapshot["SK_ID_CURR"]):
        raise ValueError("v6 transformation changed entity ordering")
    if not transformed["TARGET"].equals(snapshot["TARGET"]):
        raise ValueError("v6 transformation changed targets")
    _write_snapshot(transformed, source_manifest, args.output)
    print(f"created v6 rich-history snapshot: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
