# Home Credit v3 Academic Model-Improvement Card

## Status and intended use

This is a local, static academic benchmark for the public anonymized Home
Credit Default Risk dataset. It is portfolio evidence of model-development
practice, not a production model and not authorization for lending decisions.

The browser reads materialized reports. It does not train, tune, calibrate,
blend, or evaluate the final test split.

## Development boundary

- Feature version: `features-v3`.
- Selection split: train cross-validation with three stratified folds.
- Evaluation split: validation, evaluated after candidate selection.
- Final test: `unopened`.
- Primary ranking metric: Average Precision because the target is imbalanced.
- Reproducibility: fixed split and experiment seeds are stored in each report.
- Audit-only and protected attributes are excluded from model inputs.

## Engineering changes

The v3 candidate adds documented, target-independent feature families:

- financial ratios and safe log transforms;
- missingness indicators;
- static aggregation and recency-style summaries;
- bounded interaction features.

Feature families are compared with a common train-CV protocol. Logistic
Regression, LightGBM, XGBoost, and CatBoost are compared with bounded Optuna
search. Class weighting is part of the default search. SMOTE-Tomek is an
optional fold-safe variant and is only enabled explicitly with
`--include-smote-tomek` because it is substantially more expensive on the full
snapshot.

The report also contains calibration, review-capacity, threshold-stability,
aggregate error, permitted-segment, seed-stability, and OOF blend evidence.
The MLP remains a separate neural challenger and is not silently promoted.

## Cached findings

The cached v3 reports record:

- v3 validation AP: 25.82% versus 25.35% for the v2 comparison;
- selected classical CV AP: XGBoost 25.16%, LightGBM 25.04%, CatBoost 24.88%,
  Logistic Regression 23.78%;
- selected CatBoost validation AP: 25.88%;
- OOF-selected LightGBM/XGBoost blend: 0.45/0.55 weight and 25.89%
  validation AP.

The explicit LightGBM resampling comparison found lower validation AP with
SMOTE-Tomek (25.05%) than without it (25.83%). The default cached protocol
therefore keeps SMOTE-Tomek out for this snapshot; this is a dataset-specific
finding, not a general claim against resampling.

These values describe this fixed academic snapshot only. They are not claims
of production performance, calibration, fairness, temporal robustness, or
operational benefit.

## Limitations

Validation is a single development check and cannot establish future or
production performance. Segment reports are descriptive error summaries, not
fairness analyses. A higher AP does not automatically define the best review
policy; capacity, calibration, threshold stability, and error costs must be
read separately. The untouched final test remains closed.
