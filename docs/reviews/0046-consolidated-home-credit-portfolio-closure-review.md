# Read-only review 0046: consolidated Home Credit portfolio closure

## Scope

This review covers the cumulative local Home Credit evidence chain represented
by ExecPlan 0046. It is a read-only review: it does not stage, commit, publish,
open the final test, or start model training.

## Evidence inspected

- `make all` was executed with the repository default budget. The published
  v3 chain returned `reuse`; the four v5 breadth families returned `skip`; only
  the cache-backed v3-to-v5 comparison was regenerated.
- The v3 benchmark report and v5 breadth comparison both preserve
  `test_status: unopened`.
- The published v3 report source hashes match its snapshot and run files.
  The v5 comparison uses its documented flat source-hash map, and the serving
  layer validates each declared baseline and breadth file explicitly before
  returning the report.
- The full test suite completed with `169 passed`.
- Ruff format, Ruff lint, mypy over `src tests scripts`, and `git diff --check`
  completed successfully.
- `scripts/finish_milestone.py --plan docs/plans/0046-consolidated-home-credit-portfolio-closure.md --check`
  returned `ok: true`, with no out-of-scope paths and `staged: []`.
- The existing browser review for the Home/UCI separation, reload behavior,
  responsive layout, language toggle, and Home-only mechanics is recorded in
  `docs/reviews/0039-home-credit-model-mechanics-visualization-review.md`.

## Findings

### Passed

- Heavy classical families remain available: Logistic Regression, LightGBM,
  XGBoost, and CatBoost.
- Local execution is bounded, isolated by family, observable through logs and
  checkpoints, and resumable through persisted Optuna studies.
- The one-command path is cache-reusable at the published `THREADS=2` budget;
  `THREADS=1` is an explicit lower-budget fresh reproduction.
- The browser consumes cached evidence and does not train, tune, or open the
  final test.
- Home Credit and UCI remain separate at the API and frontend boundaries.
- Generated data, runs, caches, and Optuna databases remain excluded from
  version control.

### Limitations retained intentionally

- This is a local academic portfolio benchmark, not a production credit
  decision system.
- The final test remains unopened.
- XGBoost and CatBoost mechanics visuals are explicitly schematic where raw
  fitted internals are not materialized.
- A commit and push were not performed because this review does not grant
  version-control authorization.

## Recommendation

The consolidated implementation is suitable for human review and can proceed
to the authorized commit step. No technical validation failure was found in
the reviewed scope.
