# Home Credit `features-v3` feature catalog

## Status

Proposed and implemented as an offline feature contract. The v3 snapshot must
be materialized and ablated before its features can be described as an
improvement. The existing `features-v0` and `features-v2` snapshots remain
unchanged.

## Availability and safety contract

All features use the application snapshot and aggregates already computed from
historical Home Credit tables. No `TARGET`, audit-only field, or final-test
row is used. Ratios return missing values for a zero denominator, allowing the
training pipeline to impute them inside each fold. Log features use
`log1p(max(value, 0))` so non-positive source values have deterministic,
non-negative handling.

## Feature families

| Family | Features | Hypothesis |
| --- | --- | --- |
| Financial scale | `APP_CREDIT_TERM_MONTHS`, `APP_GOODS_INCOME_RATIO`, `APP_ANNUITY_CREDIT_RATIO` | Relative affordability and repayment scale are more comparable than raw amounts alone. |
| Stabilised amounts | `LOG_AMT_INCOME_TOTAL`, `LOG_AMT_CREDIT`, `LOG_AMT_ANNUITY`, `LOG_BUREAU_DEBT_SUM`, `LOG_PREVIOUS_CREDIT_SUM` | Log transforms reduce the influence of extreme monetary values. |
| Missingness | `APPLICATION_MISSING_COUNT`, `HISTORY_MISSING_COUNT` | Data availability itself may distinguish sparse from richly observed cases. |
| Bureau behaviour | `BUREAU_DEBT_PER_ACTIVE` | Debt per active account captures concentration not represented by a total alone. |
| Previous applications | `PREVIOUS_REFUSAL_APPROVAL_RATIO`, `PREVIOUS_RECENCY_DAYS` | Prior outcomes and recency add context to the aggregate counts. |
| Installment behaviour | `INSTALLMENT_SHORTFALL_RATE`, `INSTALLMENT_PAYMENT_INCOME_RATIO` | Shortfall and payment scale describe repayment behaviour relative to obligations and income. |
| External-score interactions | `EXT_SOURCE_MEAN_CREDIT_RATIO`, `EXT_SOURCE_MEAN_INCOME_RATIO` | External signal is interpreted relative to application scale, not as a causal effect. |

## Evaluation rule

Each family is compared with the same split, seed, folds, model family, and
primary metric. The report must include train-CV Average Precision, fold
variation, validation Average Precision, support, and a decision. A family
that does not improve the evidence is retained as a negative finding rather
than silently removed from the engineering history.
