"""Leakage-aware static Home Credit snapshot and feature contracts."""

from __future__ import annotations

import hashlib
from typing import Any

import numpy as np
import pandas as pd

HOME_CREDIT_TARGET = "TARGET"
HOME_CREDIT_ID = "SK_ID_CURR"
HOME_CREDIT_SPLIT_SEED = 42
HOME_CREDIT_FEATURE_VERSION_V0 = "features-v0"
HOME_CREDIT_FEATURE_VERSION_V2 = "features-v2"
HOME_CREDIT_FEATURE_VERSION_V3 = "features-v3"
HOME_CREDIT_FEATURE_VERSION_V4 = "features-v4"
HOME_CREDIT_FEATURE_VERSION_V5 = "features-v5"
HOME_CREDIT_FEATURE_VERSION_V6 = "features-v6"

HOME_CREDIT_AUDIT_ONLY_COLUMNS = (
    "CODE_GENDER",
    "DAYS_BIRTH",
    "FLAG_OWN_CAR",
    "FLAG_OWN_REALTY",
    "NAME_EDUCATION_TYPE",
    "NAME_FAMILY_STATUS",
    "NAME_HOUSING_TYPE",
)

HOME_CREDIT_APPLICATION_FEATURES = (
    "NAME_CONTRACT_TYPE",
    "AMT_INCOME_TOTAL",
    "AMT_CREDIT",
    "AMT_ANNUITY",
    "AMT_GOODS_PRICE",
    "NAME_INCOME_TYPE",
    "NAME_TYPE_SUITE",
    "REGION_POPULATION_RELATIVE",
    "DAYS_EMPLOYED",
    "DAYS_REGISTRATION",
    "DAYS_ID_PUBLISH",
    "FLAG_MOBIL",
    "FLAG_EMP_PHONE",
    "FLAG_WORK_PHONE",
    "FLAG_PHONE",
    "FLAG_EMAIL",
    "CNT_FAM_MEMBERS",
    "REGION_RATING_CLIENT",
    "REGION_RATING_CLIENT_W_CITY",
    "REG_CITY_NOT_LIVE_CITY",
    "REG_CITY_NOT_WORK_CITY",
    "EXT_SOURCE_1",
    "EXT_SOURCE_2",
    "EXT_SOURCE_3",
    "AMT_REQ_CREDIT_BUREAU_HOUR",
    "AMT_REQ_CREDIT_BUREAU_DAY",
    "AMT_REQ_CREDIT_BUREAU_WEEK",
    "AMT_REQ_CREDIT_BUREAU_MON",
    "AMT_REQ_CREDIT_BUREAU_QRT",
    "AMT_REQ_CREDIT_BUREAU_YEAR",
)

HOME_CREDIT_DERIVED_FEATURES = (
    "BUREAU_COUNT",
    "BUREAU_ACTIVE_COUNT",
    "BUREAU_OVERDUE_MAX",
    "BUREAU_CREDIT_SUM",
    "BUREAU_DEBT_SUM",
    "PREVIOUS_APPLICATION_COUNT",
    "PREVIOUS_APPROVED_COUNT",
    "PREVIOUS_REFUSED_COUNT",
    "PREVIOUS_CREDIT_SUM",
    "PREVIOUS_DAYS_DECISION_MIN",
    "INSTALLMENT_COUNT",
    "INSTALLMENT_LATE_COUNT",
    "INSTALLMENT_SHORTFALL_SUM",
    "INSTALLMENT_PAYMENT_SUM",
    "INSTALLMENT_AMOUNT_DUE_SUM",
)

HOME_CREDIT_ENGINEERED_FEATURES_V2 = (
    "APP_CREDIT_INCOME_RATIO",
    "APP_ANNUITY_INCOME_RATIO",
    "APP_GOODS_CREDIT_RATIO",
    "APP_INCOME_PER_FAMILY",
    "EXT_SOURCE_MEAN",
    "EXT_SOURCE_MIN",
    "EXT_SOURCE_MAX",
    "EXT_SOURCE_STD",
    "EXT_SOURCE_MISSING_COUNT",
    "BUREAU_DEBT_CREDIT_RATIO",
    "BUREAU_ACTIVE_RATIO",
    "BUREAU_OVERDUE_FLAG",
    "PREVIOUS_APPROVAL_RATE",
    "PREVIOUS_REFUSAL_RATE",
    "PREVIOUS_CREDIT_MEAN",
    "INSTALLMENT_LATE_RATE",
    "INSTALLMENT_PAYMENT_COVERAGE",
)

HOME_CREDIT_ENGINEERED_FEATURES_V3 = (
    "APP_CREDIT_TERM_MONTHS",
    "APP_GOODS_INCOME_RATIO",
    "APP_ANNUITY_CREDIT_RATIO",
    "LOG_AMT_INCOME_TOTAL",
    "LOG_AMT_CREDIT",
    "LOG_AMT_ANNUITY",
    "LOG_BUREAU_DEBT_SUM",
    "LOG_PREVIOUS_CREDIT_SUM",
    "APPLICATION_MISSING_COUNT",
    "HISTORY_MISSING_COUNT",
    "BUREAU_DEBT_PER_ACTIVE",
    "PREVIOUS_REFUSAL_APPROVAL_RATIO",
    "PREVIOUS_RECENCY_DAYS",
    "INSTALLMENT_SHORTFALL_RATE",
    "INSTALLMENT_PAYMENT_INCOME_RATIO",
    "EXT_SOURCE_MEAN_CREDIT_RATIO",
    "EXT_SOURCE_MEAN_INCOME_RATIO",
)

HOME_CREDIT_ENGINEERED_FEATURES_V4 = tuple(
    f"INSTALLMENT_RECENT_{window}_DAYS_{metric}"
    for window in (90, 180, 365)
    for metric in ("LATE_RATE", "SHORTFALL_RATE", "PAYMENT_COVERAGE")
) + (
    "INSTALLMENT_LATE_ACCELERATION_90_365",
    "INSTALLMENT_SHORTFALL_ACCELERATION_90_365",
)

HOME_CREDIT_HISTORICAL_FEATURES_V5 = (
    "BUREAU_BALANCE_LOAN_COUNT",
    "BUREAU_BALANCE_RECORD_COUNT",
    "BUREAU_BALANCE_STATUS_0_RATE_MEAN",
    "BUREAU_BALANCE_STATUS_LATE_RATE_MEAN",
    "BUREAU_BALANCE_STATUS_LATE_RATE_MAX",
    "BUREAU_BALANCE_RECENCY_MONTHS",
    "POS_CASH_LOAN_COUNT",
    "POS_CASH_RECORD_COUNT",
    "POS_CASH_DPD_MEAN",
    "POS_CASH_DPD_MAX",
    "POS_CASH_DPD_STD",
    "POS_CASH_DPD_DEF_MEAN",
    "POS_CASH_INSTALLMENT_FUTURE_MEAN",
    "POS_CASH_DPD_RANGE_MEAN",
    "POS_CASH_RECENCY_MONTHS",
    "CREDIT_CARD_LOAN_COUNT",
    "CREDIT_CARD_RECORD_COUNT",
    "CREDIT_CARD_BALANCE_MEAN",
    "CREDIT_CARD_BALANCE_MAX",
    "CREDIT_CARD_BALANCE_STD",
    "CREDIT_CARD_UTILIZATION_MEAN",
    "CREDIT_CARD_DRAWINGS_MEAN",
    "CREDIT_CARD_PAYMENT_MEAN",
    "CREDIT_CARD_DPD_MEAN",
    "CREDIT_CARD_DPD_MAX",
    "CREDIT_CARD_RECENCY_MONTHS",
)


def validate_application_frame(frame: pd.DataFrame) -> None:
    """Validate the application contract before any feature engineering."""
    required = {HOME_CREDIT_ID, HOME_CREDIT_TARGET, *HOME_CREDIT_APPLICATION_FEATURES}
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"application frame missing required columns: {missing}")
    if frame[HOME_CREDIT_ID].isna().any() or not frame[HOME_CREDIT_ID].is_unique:
        raise ValueError("application entity IDs must be present and unique")
    target = set(frame[HOME_CREDIT_TARGET].dropna().unique())
    if target != {0, 1} or frame[HOME_CREDIT_TARGET].isna().any():
        raise ValueError("TARGET must be complete and contain both binary classes")
    if set(HOME_CREDIT_AUDIT_ONLY_COLUMNS) & set(HOME_CREDIT_APPLICATION_FEATURES):
        raise ValueError("audit-only columns cannot be model features")


def _numeric(frame: pd.DataFrame, column: str) -> pd.Series[Any]:
    return pd.to_numeric(frame[column], errors="coerce")


def aggregate_bureau(frame: pd.DataFrame) -> pd.DataFrame:
    """Aggregate bureau history available at or before the application snapshot."""
    required = {
        HOME_CREDIT_ID,
        "CREDIT_ACTIVE",
        "DAYS_CREDIT",
        "CREDIT_DAY_OVERDUE",
        "AMT_CREDIT_SUM",
        "AMT_CREDIT_SUM_DEBT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"bureau frame missing required columns: {missing}")
    historical = frame[_numeric(frame, "DAYS_CREDIT").fillna(0) <= 0].copy()
    historical["_overdue"] = _numeric(historical, "CREDIT_DAY_OVERDUE")
    historical["_credit"] = _numeric(historical, "AMT_CREDIT_SUM")
    historical["_debt"] = _numeric(historical, "AMT_CREDIT_SUM_DEBT")
    historical["_active"] = historical["CREDIT_ACTIVE"].eq("Active").astype(int)
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        BUREAU_COUNT=(HOME_CREDIT_ID, "size"),
        BUREAU_ACTIVE_COUNT=("_active", "sum"),
        BUREAU_OVERDUE_MAX=("_overdue", "max"),
        BUREAU_CREDIT_SUM=("_credit", "sum"),
        BUREAU_DEBT_SUM=("_debt", "sum"),
    )


def aggregate_previous_applications(frame: pd.DataFrame) -> pd.DataFrame:
    """Aggregate prior applications using their relative decision date."""
    required = {
        HOME_CREDIT_ID,
        "DAYS_DECISION",
        "NAME_CONTRACT_STATUS",
        "AMT_CREDIT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(
            f"previous application frame missing required columns: {missing}"
        )
    historical = frame[_numeric(frame, "DAYS_DECISION").fillna(0) <= 0].copy()
    historical["_credit"] = _numeric(historical, "AMT_CREDIT")
    historical["_approved"] = (
        historical["NAME_CONTRACT_STATUS"].eq("Approved").astype(int)
    )
    historical["_refused"] = (
        historical["NAME_CONTRACT_STATUS"].eq("Refused").astype(int)
    )
    historical["_days_decision"] = _numeric(historical, "DAYS_DECISION")
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        PREVIOUS_APPLICATION_COUNT=(HOME_CREDIT_ID, "size"),
        PREVIOUS_APPROVED_COUNT=("_approved", "sum"),
        PREVIOUS_REFUSED_COUNT=("_refused", "sum"),
        PREVIOUS_CREDIT_SUM=("_credit", "sum"),
        PREVIOUS_DAYS_DECISION_MIN=("_days_decision", "min"),
    )


def aggregate_installments(frame: pd.DataFrame) -> pd.DataFrame:
    """Aggregate prior installment behavior without using future-relative rows."""
    required = {
        HOME_CREDIT_ID,
        "DAYS_INSTALMENT",
        "DAYS_ENTRY_PAYMENT",
        "AMT_INSTALMENT",
        "AMT_PAYMENT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"installments frame missing required columns: {missing}")
    installment_days = _numeric(frame, "DAYS_INSTALMENT")
    payment_days = _numeric(frame, "DAYS_ENTRY_PAYMENT")
    historical = frame[
        (installment_days.fillna(0) <= 0) & (payment_days.fillna(0) <= 0)
    ].copy()
    amount_due = _numeric(historical, "AMT_INSTALMENT").fillna(0)
    amount_paid = _numeric(historical, "AMT_PAYMENT").fillna(0)
    historical["_late"] = (
        payment_days.loc[historical.index] > installment_days.loc[historical.index]
    ).astype(int)
    historical["_amount_due"] = amount_due
    historical["_shortfall"] = (amount_due - amount_paid).clip(lower=0)
    historical["_payment"] = amount_paid
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        INSTALLMENT_COUNT=(HOME_CREDIT_ID, "size"),
        INSTALLMENT_LATE_COUNT=("_late", "sum"),
        INSTALLMENT_SHORTFALL_SUM=("_shortfall", "sum"),
        INSTALLMENT_PAYMENT_SUM=("_payment", "sum"),
        INSTALLMENT_AMOUNT_DUE_SUM=("_amount_due", "sum"),
    )


def aggregate_bureau_rich(frame: pd.DataFrame) -> pd.DataFrame:
    """Preserve distributional bureau history beyond sums and counts.

    The statistics are computed only from rows available before the
    application snapshot.  ``std`` is intentionally calculated across bureau
    accounts, so the model can distinguish concentrated debt from distributed
    debt rather than seeing only the applicant total.
    """
    required = {
        HOME_CREDIT_ID,
        "CREDIT_ACTIVE",
        "DAYS_CREDIT",
        "CREDIT_DAY_OVERDUE",
        "AMT_CREDIT_SUM",
        "AMT_CREDIT_SUM_DEBT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"bureau frame missing required columns: {missing}")
    historical = frame[_numeric(frame, "DAYS_CREDIT").fillna(0) <= 0].copy()
    historical["_overdue"] = _numeric(historical, "CREDIT_DAY_OVERDUE")
    historical["_credit"] = _numeric(historical, "AMT_CREDIT_SUM")
    historical["_debt"] = _numeric(historical, "AMT_CREDIT_SUM_DEBT")
    historical["_active"] = historical["CREDIT_ACTIVE"].eq("Active").astype(float)
    historical["_age_days"] = _numeric(historical, "DAYS_CREDIT").abs()
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        BUREAU_CREDIT_MEAN=("_credit", "mean"),
        BUREAU_CREDIT_MAX=("_credit", "max"),
        BUREAU_CREDIT_STD=("_credit", "std"),
        BUREAU_DEBT_MEAN=("_debt", "mean"),
        BUREAU_DEBT_MAX=("_debt", "max"),
        BUREAU_DEBT_STD=("_debt", "std"),
        BUREAU_OVERDUE_MEAN=("_overdue", "mean"),
        BUREAU_OVERDUE_RATE=("_overdue", lambda values: float((values > 0).mean())),
        BUREAU_ACTIVE_RATE=("_active", "mean"),
        BUREAU_RECENCY_DAYS=("_age_days", "min"),
    )


def aggregate_previous_applications_rich(frame: pd.DataFrame) -> pd.DataFrame:
    """Add spread, recency and outcome rates for prior applications."""
    required = {HOME_CREDIT_ID, "DAYS_DECISION", "NAME_CONTRACT_STATUS", "AMT_CREDIT"}
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(
            f"previous application frame missing required columns: {missing}"
        )
    historical = frame[_numeric(frame, "DAYS_DECISION").fillna(0) <= 0].copy()
    historical["_credit"] = _numeric(historical, "AMT_CREDIT")
    historical["_age_days"] = _numeric(historical, "DAYS_DECISION").abs()
    historical["_approved"] = (
        historical["NAME_CONTRACT_STATUS"].eq("Approved").astype(float)
    )
    historical["_refused"] = (
        historical["NAME_CONTRACT_STATUS"].eq("Refused").astype(float)
    )
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        PREVIOUS_CREDIT_MEAN_RICH=("_credit", "mean"),
        PREVIOUS_CREDIT_MAX_RICH=("_credit", "max"),
        PREVIOUS_CREDIT_STD_RICH=("_credit", "std"),
        PREVIOUS_APPROVAL_RATE_RICH=("_approved", "mean"),
        PREVIOUS_REFUSAL_RATE_RICH=("_refused", "mean"),
        PREVIOUS_RECENCY_DAYS_RICH=("_age_days", "min"),
    )


def aggregate_installments_rich(frame: pd.DataFrame) -> pd.DataFrame:
    """Summarize payment dispersion and shortfall severity leakage-safely."""
    required = {
        HOME_CREDIT_ID,
        "DAYS_INSTALMENT",
        "DAYS_ENTRY_PAYMENT",
        "AMT_INSTALMENT",
        "AMT_PAYMENT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"installments frame missing required columns: {missing}")
    installment_days = _numeric(frame, "DAYS_INSTALMENT")
    payment_days = _numeric(frame, "DAYS_ENTRY_PAYMENT")
    historical = frame[
        (installment_days.fillna(0) <= 0) & (payment_days.fillna(0) <= 0)
    ].copy()
    due = _numeric(historical, "AMT_INSTALMENT").fillna(0)
    paid = _numeric(historical, "AMT_PAYMENT").fillna(0)
    historical["_shortfall"] = (due - paid).clip(lower=0)
    historical["_coverage"] = paid / due.mask(due == 0)
    historical["_late"] = (
        payment_days.loc[historical.index] > installment_days.loc[historical.index]
    ).astype(float)
    historical["_age_days"] = installment_days.loc[historical.index].abs()
    return historical.groupby(HOME_CREDIT_ID, as_index=False).agg(
        INSTALLMENT_RICH_COUNT=(HOME_CREDIT_ID, "size"),
        INSTALLMENT_SHORTFALL_SUM_RICH=("_shortfall", "sum"),
        INSTALLMENT_SHORTFALL_MEAN_RICH=("_shortfall", "mean"),
        INSTALLMENT_SHORTFALL_MAX_RICH=("_shortfall", "max"),
        INSTALLMENT_SHORTFALL_SQ_SUM_RICH=(
            "_shortfall",
            lambda values: float((values**2).sum()),
        ),
        INSTALLMENT_COVERAGE_SUM_RICH=("_coverage", "sum"),
        INSTALLMENT_COVERAGE_SQ_SUM_RICH=(
            "_coverage",
            lambda values: float((values**2).sum()),
        ),
        INSTALLMENT_PAYMENT_COVERAGE_MEAN_RICH=("_coverage", "mean"),
        INSTALLMENT_PAYMENT_COVERAGE_STD_RICH=("_coverage", "std"),
        INSTALLMENT_LATE_SUM_RICH=("_late", "sum"),
        INSTALLMENT_LATE_RATE_RICH=("_late", "mean"),
        INSTALLMENT_RECENCY_DAYS_RICH=("_age_days", "min"),
    )


def _history_window(frame: pd.DataFrame, month_column: str) -> pd.DataFrame:
    """Keep only records available at or before the application snapshot."""
    months = _numeric(frame, month_column)
    return frame[months.fillna(0) <= 0].copy()


def aggregate_bureau_balance(frame: pd.DataFrame, bureau: pd.DataFrame) -> pd.DataFrame:
    """Aggregate bureau status history through its bureau-loan key.

    ``bureau_balance`` has no applicant key. The static join therefore maps
    ``SK_ID_BUREAU`` through the historical bureau table before aggregating.
    Positive relative months are excluded before any statistics are computed.
    """
    required_balance = {"SK_ID_BUREAU", "MONTHS_BALANCE", "STATUS"}
    required_bureau = {HOME_CREDIT_ID, "SK_ID_BUREAU"}
    missing_balance = sorted(required_balance - set(frame.columns))
    missing_bureau = sorted(required_bureau - set(bureau.columns))
    if missing_balance or missing_bureau:
        raise ValueError(
            "bureau balance contract missing columns: "
            f"{missing_balance + missing_bureau}"
        )
    mapping = bureau.loc[:, ["SK_ID_BUREAU", HOME_CREDIT_ID]].drop_duplicates()
    if mapping["SK_ID_BUREAU"].duplicated().any():
        raise ValueError("bureau mapping must contain one applicant per bureau loan")
    historical = _history_window(frame, "MONTHS_BALANCE").merge(
        mapping, on="SK_ID_BUREAU", how="inner", validate="many_to_one"
    )
    historical["_status_zero"] = historical["STATUS"].eq("0").astype(float)
    historical["_status_late"] = (
        historical["STATUS"].isin(("1", "2", "3", "4", "5")).astype(float)
    )
    historical["_month"] = _numeric(historical, "MONTHS_BALANCE")
    loan = historical.groupby([HOME_CREDIT_ID, "SK_ID_BUREAU"], as_index=False).agg(
        _records=("SK_ID_BUREAU", "size"),
        _status_zero=("_status_zero", "mean"),
        _status_late=("_status_late", "mean"),
        _recency=("_month", "max"),
    )
    return loan.groupby(HOME_CREDIT_ID, as_index=False).agg(
        BUREAU_BALANCE_LOAN_COUNT=("SK_ID_BUREAU", "nunique"),
        BUREAU_BALANCE_RECORD_COUNT=("_records", "sum"),
        BUREAU_BALANCE_STATUS_0_RATE_MEAN=("_status_zero", "mean"),
        BUREAU_BALANCE_STATUS_LATE_RATE_MEAN=("_status_late", "mean"),
        BUREAU_BALANCE_STATUS_LATE_RATE_MAX=("_status_late", "max"),
        BUREAU_BALANCE_RECENCY_MONTHS=("_recency", "max"),
    )


def aggregate_pos_cash(frame: pd.DataFrame) -> pd.DataFrame:
    """Aggregate POS cash history per previous loan and then applicant."""
    required = {
        HOME_CREDIT_ID,
        "SK_ID_PREV",
        "MONTHS_BALANCE",
        "CNT_INSTALMENT_FUTURE",
        "SK_DPD",
        "SK_DPD_DEF",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"POS cash frame missing required columns: {missing}")
    historical = _history_window(frame, "MONTHS_BALANCE")
    historical["_month"] = _numeric(historical, "MONTHS_BALANCE")
    for column in ("CNT_INSTALMENT_FUTURE", "SK_DPD", "SK_DPD_DEF"):
        historical[f"_{column}"] = _numeric(historical, column)
    loan = historical.groupby([HOME_CREDIT_ID, "SK_ID_PREV"], as_index=False).agg(
        _records=("SK_ID_PREV", "size"),
        _dpd=("_SK_DPD", "mean"),
        _dpd_max=("_SK_DPD", "max"),
        _dpd_std=("_SK_DPD", "std"),
        _dpd_def=("_SK_DPD_DEF", "mean"),
        _future=("_CNT_INSTALMENT_FUTURE", "mean"),
        _recency=("_month", "max"),
    )
    loan["_dpd_range"] = loan["_dpd_max"] - loan["_dpd"]
    return loan.groupby(HOME_CREDIT_ID, as_index=False).agg(
        POS_CASH_LOAN_COUNT=("SK_ID_PREV", "nunique"),
        POS_CASH_RECORD_COUNT=("_records", "sum"),
        POS_CASH_DPD_MEAN=("_dpd", "mean"),
        POS_CASH_DPD_MAX=("_dpd_max", "max"),
        POS_CASH_DPD_STD=("_dpd", "std"),
        POS_CASH_DPD_DEF_MEAN=("_dpd_def", "mean"),
        POS_CASH_INSTALLMENT_FUTURE_MEAN=("_future", "mean"),
        POS_CASH_DPD_RANGE_MEAN=("_dpd_range", "mean"),
        POS_CASH_RECENCY_MONTHS=("_recency", "max"),
    )


def aggregate_credit_card(frame: pd.DataFrame) -> pd.DataFrame:
    """Aggregate credit-card history per previous loan and then applicant."""
    required = {
        HOME_CREDIT_ID,
        "SK_ID_PREV",
        "MONTHS_BALANCE",
        "AMT_BALANCE",
        "AMT_CREDIT_LIMIT_ACTUAL",
        "AMT_DRAWINGS_CURRENT",
        "AMT_PAYMENT_CURRENT",
        "SK_DPD",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"credit card frame missing required columns: {missing}")
    historical = _history_window(frame, "MONTHS_BALANCE")
    historical["_month"] = _numeric(historical, "MONTHS_BALANCE")
    for column in (
        "AMT_BALANCE",
        "AMT_CREDIT_LIMIT_ACTUAL",
        "AMT_DRAWINGS_CURRENT",
        "AMT_PAYMENT_CURRENT",
        "SK_DPD",
    ):
        historical[f"_{column}"] = _numeric(historical, column)
    limit = historical["_AMT_CREDIT_LIMIT_ACTUAL"].mask(
        historical["_AMT_CREDIT_LIMIT_ACTUAL"] == 0
    )
    historical["_utilization"] = historical["_AMT_BALANCE"] / limit
    loan = historical.groupby([HOME_CREDIT_ID, "SK_ID_PREV"], as_index=False).agg(
        _records=("SK_ID_PREV", "size"),
        _balance=("_AMT_BALANCE", "mean"),
        _balance_max=("_AMT_BALANCE", "max"),
        _balance_std=("_AMT_BALANCE", "std"),
        _utilization=("_utilization", "mean"),
        _drawings=("_AMT_DRAWINGS_CURRENT", "mean"),
        _payment=("_AMT_PAYMENT_CURRENT", "mean"),
        _dpd=("_SK_DPD", "mean"),
        _dpd_max=("_SK_DPD", "max"),
        _recency=("_month", "max"),
    )
    return loan.groupby(HOME_CREDIT_ID, as_index=False).agg(
        CREDIT_CARD_LOAN_COUNT=("SK_ID_PREV", "nunique"),
        CREDIT_CARD_RECORD_COUNT=("_records", "sum"),
        CREDIT_CARD_BALANCE_MEAN=("_balance", "mean"),
        CREDIT_CARD_BALANCE_MAX=("_balance_max", "max"),
        CREDIT_CARD_BALANCE_STD=("_balance", "std"),
        CREDIT_CARD_UTILIZATION_MEAN=("_utilization", "mean"),
        CREDIT_CARD_DRAWINGS_MEAN=("_drawings", "mean"),
        CREDIT_CARD_PAYMENT_MEAN=("_payment", "mean"),
        CREDIT_CARD_DPD_MEAN=("_dpd", "mean"),
        CREDIT_CARD_DPD_MAX=("_dpd_max", "max"),
        CREDIT_CARD_RECENCY_MONTHS=("_recency", "max"),
    )


def add_engineered_features_v2(frame: pd.DataFrame) -> pd.DataFrame:
    """Add documented ratios and missingness signals to the frozen v0 frame."""
    result = frame.copy()

    def ratio(numerator: str, denominator: str) -> pd.Series[Any]:
        denominator_values = _numeric(result, denominator)
        denominator_values = denominator_values.mask(denominator_values == 0)
        return _numeric(result, numerator) / denominator_values

    result["APP_CREDIT_INCOME_RATIO"] = ratio("AMT_CREDIT", "AMT_INCOME_TOTAL")
    result["APP_ANNUITY_INCOME_RATIO"] = ratio("AMT_ANNUITY", "AMT_INCOME_TOTAL")
    result["APP_GOODS_CREDIT_RATIO"] = ratio("AMT_GOODS_PRICE", "AMT_CREDIT")
    family = _numeric(result, "CNT_FAM_MEMBERS").clip(lower=1)
    result["APP_INCOME_PER_FAMILY"] = _numeric(result, "AMT_INCOME_TOTAL") / family

    external = result[["EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3"]].apply(
        pd.to_numeric, errors="coerce"
    )
    result["EXT_SOURCE_MEAN"] = external.mean(axis=1)
    result["EXT_SOURCE_MIN"] = external.min(axis=1)
    result["EXT_SOURCE_MAX"] = external.max(axis=1)
    result["EXT_SOURCE_STD"] = external.std(axis=1, ddof=0)
    result["EXT_SOURCE_MISSING_COUNT"] = external.isna().sum(axis=1).astype(float)

    result["BUREAU_DEBT_CREDIT_RATIO"] = ratio("BUREAU_DEBT_SUM", "BUREAU_CREDIT_SUM")
    result["BUREAU_ACTIVE_RATIO"] = ratio("BUREAU_ACTIVE_COUNT", "BUREAU_COUNT")
    result["BUREAU_OVERDUE_FLAG"] = (
        _numeric(result, "BUREAU_OVERDUE_MAX").fillna(0) > 0
    ).astype(float)
    result["PREVIOUS_APPROVAL_RATE"] = ratio(
        "PREVIOUS_APPROVED_COUNT", "PREVIOUS_APPLICATION_COUNT"
    )
    result["PREVIOUS_REFUSAL_RATE"] = ratio(
        "PREVIOUS_REFUSED_COUNT", "PREVIOUS_APPLICATION_COUNT"
    )
    result["PREVIOUS_CREDIT_MEAN"] = ratio(
        "PREVIOUS_CREDIT_SUM", "PREVIOUS_APPLICATION_COUNT"
    )
    result["INSTALLMENT_LATE_RATE"] = ratio(
        "INSTALLMENT_LATE_COUNT", "INSTALLMENT_COUNT"
    )
    result["INSTALLMENT_PAYMENT_COVERAGE"] = ratio(
        "INSTALLMENT_PAYMENT_SUM", "INSTALLMENT_AMOUNT_DUE_SUM"
    )
    return result


def add_engineered_features_v3(frame: pd.DataFrame) -> pd.DataFrame:
    """Add versioned, target-independent v3 features to the v2 contract.

    All values are derived from the static application snapshot and historical
    aggregates already present in ``frame``. Ratios return missing values when
    their denominator is zero; logarithms clip non-positive values to zero
    before applying ``log1p``. This keeps preprocessing responsible for
    imputation while making the feature behavior deterministic.
    """
    result = add_engineered_features_v2(frame)

    def numeric(column: str) -> pd.Series[Any]:
        return _numeric(result, column)

    def ratio(numerator: str, denominator: str) -> pd.Series[Any]:
        denominator_values = numeric(denominator).mask(numeric(denominator) == 0)
        return numeric(numerator) / denominator_values

    def log_positive(column: str) -> pd.Series[Any]:
        return numeric(column).clip(lower=0).map(lambda value: float(np.log1p(value)))

    result["APP_CREDIT_TERM_MONTHS"] = ratio("AMT_CREDIT", "AMT_ANNUITY")
    result["APP_GOODS_INCOME_RATIO"] = ratio("AMT_GOODS_PRICE", "AMT_INCOME_TOTAL")
    result["APP_ANNUITY_CREDIT_RATIO"] = ratio("AMT_ANNUITY", "AMT_CREDIT")
    result["LOG_AMT_INCOME_TOTAL"] = log_positive("AMT_INCOME_TOTAL")
    result["LOG_AMT_CREDIT"] = log_positive("AMT_CREDIT")
    result["LOG_AMT_ANNUITY"] = log_positive("AMT_ANNUITY")
    result["LOG_BUREAU_DEBT_SUM"] = log_positive("BUREAU_DEBT_SUM")
    result["LOG_PREVIOUS_CREDIT_SUM"] = log_positive("PREVIOUS_CREDIT_SUM")

    application_columns = [
        column
        for column in HOME_CREDIT_APPLICATION_FEATURES
        if column in result.columns
    ]
    history_columns = [
        *HOME_CREDIT_DERIVED_FEATURES,
        *HOME_CREDIT_ENGINEERED_FEATURES_V2,
    ]
    result["APPLICATION_MISSING_COUNT"] = (
        result[application_columns].isna().sum(axis=1).astype(float)
    )
    result["HISTORY_MISSING_COUNT"] = (
        result[[column for column in history_columns if column in result.columns]]
        .isna()
        .sum(axis=1)
        .astype(float)
    )
    result["BUREAU_DEBT_PER_ACTIVE"] = ratio("BUREAU_DEBT_SUM", "BUREAU_ACTIVE_COUNT")
    result["PREVIOUS_REFUSAL_APPROVAL_RATIO"] = ratio(
        "PREVIOUS_REFUSED_COUNT", "PREVIOUS_APPROVED_COUNT"
    )
    result["PREVIOUS_RECENCY_DAYS"] = numeric("PREVIOUS_DAYS_DECISION_MIN").abs()
    result["INSTALLMENT_SHORTFALL_RATE"] = ratio(
        "INSTALLMENT_SHORTFALL_SUM", "INSTALLMENT_AMOUNT_DUE_SUM"
    )
    result["INSTALLMENT_PAYMENT_INCOME_RATIO"] = ratio(
        "INSTALLMENT_PAYMENT_SUM", "AMT_INCOME_TOTAL"
    )
    result["EXT_SOURCE_MEAN_CREDIT_RATIO"] = ratio("EXT_SOURCE_MEAN", "AMT_CREDIT")
    result["EXT_SOURCE_MEAN_INCOME_RATIO"] = ratio(
        "EXT_SOURCE_MEAN", "AMT_INCOME_TOTAL"
    )
    return result


def aggregate_recent_installments(
    frame: pd.DataFrame, *, windows: tuple[int, ...] = (90, 180, 365)
) -> pd.DataFrame:
    """Aggregate repayment behaviour in relative lookback windows.

    Home Credit dates are relative to the application snapshot. Only rows with
    non-positive relative dates are admitted, and the window is applied to the
    installment date. This is a static recency signal, not a temporal
    deployment claim.
    """
    required = {
        HOME_CREDIT_ID,
        "DAYS_INSTALMENT",
        "DAYS_ENTRY_PAYMENT",
        "AMT_INSTALMENT",
        "AMT_PAYMENT",
    }
    missing = sorted(required - set(frame.columns))
    if missing:
        raise ValueError(f"installments frame missing required columns: {missing}")
    installment_days = _numeric(frame, "DAYS_INSTALMENT")
    payment_days = _numeric(frame, "DAYS_ENTRY_PAYMENT")
    historical = frame[
        (installment_days.fillna(0) <= 0) & (payment_days.fillna(0) <= 0)
    ].copy()
    historical["_installment_days_abs"] = installment_days.loc[historical.index].abs()
    amount_due = _numeric(historical, "AMT_INSTALMENT").fillna(0)
    amount_paid = _numeric(historical, "AMT_PAYMENT").fillna(0)
    historical["_late"] = (
        payment_days.loc[historical.index] > installment_days.loc[historical.index]
    ).astype(int)
    historical["_amount_due"] = amount_due
    historical["_shortfall"] = (amount_due - amount_paid).clip(lower=0)
    historical["_payment"] = amount_paid
    result: pd.DataFrame | None = None
    for window in windows:
        if window <= 0:
            raise ValueError("lookback windows must be positive")
        recent = historical[historical["_installment_days_abs"] <= window]
        grouped = recent.groupby(HOME_CREDIT_ID)
        aggregate = (
            grouped[["_late", "_shortfall", "_payment", "_amount_due"]]
            .sum(numeric_only=True)
            .reset_index()
        )
        aggregate = aggregate.rename(
            columns={
                "_late": f"INSTALLMENT_RECENT_{window}_DAYS_LATE_COUNT",
                "_shortfall": f"INSTALLMENT_RECENT_{window}_DAYS_SHORTFALL_SUM",
                "_payment": f"INSTALLMENT_RECENT_{window}_DAYS_PAYMENT_SUM",
                "_amount_due": f"INSTALLMENT_RECENT_{window}_DAYS_AMOUNT_DUE_SUM",
            }
        )
        counts = (
            grouped.size()
            .rename(f"INSTALLMENT_RECENT_{window}_DAYS_COUNT")
            .reset_index()
        )
        aggregate = counts.merge(
            aggregate, on=HOME_CREDIT_ID, how="left", validate="one_to_one"
        )
        result = (
            aggregate
            if result is None
            else result.merge(
                aggregate, on=HOME_CREDIT_ID, how="outer", validate="one_to_one"
            )
        )
    if result is None:
        return pd.DataFrame(columns=[HOME_CREDIT_ID])
    return result


def add_engineered_features_v4(frame: pd.DataFrame) -> pd.DataFrame:
    """Add recent-vs-lifetime repayment signals to the v3 snapshot."""
    result = add_engineered_features_v3(frame)

    def numeric(column: str) -> pd.Series[Any]:
        return _numeric(result, column)

    def ratio(numerator: str, denominator: str) -> pd.Series[Any]:
        denominator_values = numeric(denominator).mask(numeric(denominator) == 0)
        return numeric(numerator) / denominator_values

    for window in (90, 180, 365):
        count = f"INSTALLMENT_RECENT_{window}_DAYS_COUNT"
        late = f"INSTALLMENT_RECENT_{window}_DAYS_LATE_COUNT"
        shortfall = f"INSTALLMENT_RECENT_{window}_DAYS_SHORTFALL_SUM"
        paid = f"INSTALLMENT_RECENT_{window}_DAYS_PAYMENT_SUM"
        due = f"INSTALLMENT_RECENT_{window}_DAYS_AMOUNT_DUE_SUM"
        result[f"INSTALLMENT_RECENT_{window}_DAYS_LATE_RATE"] = ratio(late, count)
        result[f"INSTALLMENT_RECENT_{window}_DAYS_SHORTFALL_RATE"] = ratio(
            shortfall, due
        )
        result[f"INSTALLMENT_RECENT_{window}_DAYS_PAYMENT_COVERAGE"] = ratio(paid, due)
    result["INSTALLMENT_LATE_ACCELERATION_90_365"] = ratio(
        "INSTALLMENT_RECENT_90_DAYS_LATE_RATE",
        "INSTALLMENT_RECENT_365_DAYS_LATE_RATE",
    )
    result["INSTALLMENT_SHORTFALL_ACCELERATION_90_365"] = ratio(
        "INSTALLMENT_RECENT_90_DAYS_SHORTFALL_RATE",
        "INSTALLMENT_RECENT_365_DAYS_SHORTFALL_RATE",
    )
    return result


def build_static_feature_frame_v2(
    application: pd.DataFrame,
    *,
    bureau: pd.DataFrame | None = None,
    previous_applications: pd.DataFrame | None = None,
    installments: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Build the v0 contract and append only the versioned v2 features."""
    return add_engineered_features_v2(
        build_static_feature_frame(
            application,
            bureau=bureau,
            previous_applications=previous_applications,
            installments=installments,
        )
    )


def build_static_feature_frame_v3(
    application: pd.DataFrame,
    *,
    bureau: pd.DataFrame | None = None,
    previous_applications: pd.DataFrame | None = None,
    installments: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Build the immutable v0 contract with v2 and v3 feature families."""
    return add_engineered_features_v3(
        build_static_feature_frame(
            application,
            bureau=bureau,
            previous_applications=previous_applications,
            installments=installments,
        )
    )


def build_static_feature_frame(
    application: pd.DataFrame,
    *,
    bureau: pd.DataFrame | None = None,
    previous_applications: pd.DataFrame | None = None,
    installments: pd.DataFrame | None = None,
    bureau_balance: pd.DataFrame | None = None,
    pos_cash: pd.DataFrame | None = None,
    credit_card: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Build a static entity-level snapshot from application and prior tables."""
    validate_application_frame(application)
    columns = [HOME_CREDIT_ID, HOME_CREDIT_TARGET, *HOME_CREDIT_APPLICATION_FEATURES]
    result = application.loc[:, columns].copy()
    aggregates = (
        aggregate_bureau(bureau) if bureau is not None else None,
        aggregate_previous_applications(previous_applications)
        if previous_applications is not None
        else None,
        aggregate_installments(installments) if installments is not None else None,
        aggregate_bureau_balance(bureau_balance, bureau)
        if bureau_balance is not None and bureau is not None
        else None,
        aggregate_pos_cash(pos_cash) if pos_cash is not None else None,
        aggregate_credit_card(credit_card) if credit_card is not None else None,
    )
    for aggregate in aggregates:
        if aggregate is not None:
            result = result.merge(
                aggregate, on=HOME_CREDIT_ID, how="left", validate="one_to_one"
            )
    return result


def build_static_feature_frame_v5(
    application: pd.DataFrame,
    *,
    bureau: pd.DataFrame,
    previous_applications: pd.DataFrame,
    installments: pd.DataFrame,
    bureau_balance: pd.DataFrame,
    pos_cash: pd.DataFrame,
    credit_card: pd.DataFrame,
) -> pd.DataFrame:
    """Build v3-style inputs plus the three previously unused history tables."""
    result = build_static_feature_frame(
        application,
        bureau=bureau,
        previous_applications=previous_applications,
        installments=installments,
        bureau_balance=bureau_balance,
        pos_cash=pos_cash,
        credit_card=credit_card,
    )
    return add_engineered_features_v3(result)


def stable_entity_split(
    frame: pd.DataFrame,
    *,
    seed: int = HOME_CREDIT_SPLIT_SEED,
    train_fraction: float = 0.70,
    validation_fraction: float = 0.15,
) -> pd.DataFrame:
    """Create deterministic entity-disjoint static splits using hashed IDs."""
    validate_application_frame(frame)
    if not 0 < train_fraction < 1 or not 0 < validation_fraction < 1:
        raise ValueError("split fractions must be between zero and one")
    if train_fraction + validation_fraction >= 1:
        raise ValueError("train and validation fractions must leave test rows")
    result = frame[[HOME_CREDIT_ID, HOME_CREDIT_TARGET]].copy()
    threshold_train = int(train_fraction * 10_000)
    threshold_validation = int((train_fraction + validation_fraction) * 10_000)

    def assign(identifier: int) -> str:
        digest = hashlib.sha256(
            f"cop-home-credit-static-v1:{seed}:{identifier}".encode()
        ).hexdigest()
        bucket = int(digest[:8], 16) % 10_000
        if bucket < threshold_train:
            return "train"
        if bucket < threshold_validation:
            return "validation"
        return "test"

    result["split"] = [assign(int(identifier)) for identifier in result[HOME_CREDIT_ID]]
    if result[HOME_CREDIT_ID].duplicated().any():
        raise ValueError("entity IDs must be unique before splitting")
    counts = result.groupby("split")[HOME_CREDIT_TARGET].nunique()
    if set(counts.index) != {"train", "validation", "test"} or (counts < 2).any():
        raise ValueError("each static split must contain both target classes")
    return result
