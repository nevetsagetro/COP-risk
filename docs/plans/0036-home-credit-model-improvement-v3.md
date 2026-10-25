# ExecPlan 0036: Home Credit Model Improvement v3

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-25.
- Responsable: `coordinator`.
- Alcance: siguiente milestone del vertical Home Credit, desde feature
  engineering v3 hasta blending, análisis de errores y presentación
  scrollytelling.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0031, ADR-0032, ADR-0033,
  ADR-0034 y el roadmap solicitado por el usuario.

This plan does not replace the completed classical benchmark or the completed
MLP milestone. It extends them with a controlled search and decision-quality
study. The UCI reference remains a separate project and is out of scope.

## Propósito y resultado observable

The portfolio reviewer should be able to follow a verifiable engineering
sequence:

```text
v2 baseline
  → feature hypotheses
  → v3 feature-family ablation
  → train-CV Optuna search
  → frozen validation comparison
  → calibration and capacity analysis
  → error and permitted-segment analysis
  → OOF LightGBM/XGBoost blend
  → final academic report
```

The Home Credit frontend will add one evidence beat for every completed wave.
Each beat must state, in human-readable language:

1. the hypothesis or engineering question;
2. the controlled change;
3. the evidence produced by train cross-validation and validation;
4. the decision, including when the evidence rejects the change;
5. the reproducibility metadata and the remaining limitation.

The browser will only display materialized JSON/CSV artifacts. No feature
construction, tuning, calibration, blending, or test evaluation runs at
request time.

## Base verificada

Inspected on 2026-10-25 with `pwd`, `git status --short`, `find`, and the
repository documentation and source files.

Verified in the working tree:

- Home Credit has cached v0/v2 evidence, feature-family ablation, classical
  benchmark evidence, policy analysis, EDA, and a completed cached MLP
  challenger.
- The FastAPI service reads cached artifacts; the static Plotly frontend is a
  read-only consumer.
- `features-v0` and `features-v2` are preserved as prior evidence.
- Logistic Regression and LightGBM are references; CatBoost and XGBoost are
  available through the optional model-lab dependency boundary.
- Optuna is an accepted technology and an existing classical benchmark script
  already materializes a bounded search report.
- The final test is represented as `test_status: unopened` and must remain
  unopened throughout this plan.
- The existing MLP is a completed academic challenger, not proof that neural
  complexity is superior and not a production model.
- The frontend already contains Home Credit chapters for context, data
  boundary, features, iterations, neural challenger, validation, policy, and
  conclusion. This plan adds evidence to that existing story rather than
  mixing it with UCI.

The v3 feature families, OOF probabilities for all available tuned challengers,
calibration and capacity reports, permitted-segment error report, seed
stability report, and LightGBM/XGBoost blend report are now implemented as
offline artifacts. SMOTE-Tomek is implemented as an optional fold-safe
benchmark variant. The default MVP protocol excludes it because a
full-snapshot run is materially slower; it is enabled explicitly with
`--include-smote-tomek` when that longer experiment is intended.

## Alcance

- Versioned Home Credit feature snapshot `features-v3`, preserving v0 and v2.
- Leakage-safe ratios, log transforms, missingness indicators, recency and
  aggregation features, and explicitly documented interactions.
- Feature-family ablation with a common split, seed, folds, and primary metric.
- Seeded Optuna benchmark for Logistic Regression, LightGBM, XGBoost, and
  CatBoost where the dependency gate passes.
- Class weighting is in the default search; SMOTE-Tomek is an explicit,
  fold-safe extended comparison fitted inside training folds when enabled.
- OOF Average Precision selection followed by one validation evaluation.
- Calibration, precision/recall at review capacity, threshold stability, and
  model-ranking evidence.
- False-positive/false-negative analysis and non-protected segments such as
  missingness, income bands, and credit-size bands.
- OOF probability blending for LightGBM and XGBoost, evaluated against each
  component under the same protocol.
- Explicit cached LightGBM comparison with and without fold-safe SMOTE-Tomek.
- Cached API contracts and Home Credit scrollytelling evidence for every wave.
- Reproducible documentation, tests, read-only review, and milestone closure.

## Fuera de alcance

- UCI features, metrics, charts, routes, or copy.
- Opening or inspecting the final test for selection, tuning, calibration,
  thresholding, explainability, blending, or segment decisions.
- Live training from FastAPI, JavaScript, or the browser.
- Automatic champion promotion, lending decisions, fairness claims, causal
  claims, temporal-stability claims, or production readiness.
- FT-Transformer, a larger neural architecture, or switching to TensorFlow
  merely to claim additional expertise. The existing MLP remains a controlled
  comparator.
- MLflow, Prefect, feature stores, cloud deployment, or a new serving
  topology. Those remain separate accepted/pending decisions.

## Decisiones

### Aceptadas y aplicables

- Average Precision is the primary ranking metric for the imbalanced target.
- Train cross-validation is used for selection; validation is evaluated once
  after the candidate protocol is frozen.
- The final test remains closed.
- Preprocessing and SMOTE-Tomek, when used, are fitted within each training
  fold.
- Audit-only and protected attributes remain outside model inputs.
- All expensive work is offline and cached; the app is a flat report viewer.
- The existing MLP evidence is retained as a separate neural challenger.

### Pendientes

- Exact Optuna trial budget and CPU/time budget.
- Exact number of stability seeds and bootstrap resamples.
- Quantitative acceptance gate for an AP improvement and for calibration or
  capacity improvements.
- Final permitted segment definitions and minimum segment sizes.
- Calibration method and whether calibration is allowed to alter the selected
  ranking model or is reported only as a decision-quality comparator.
- Blend search space and acceptance rule for the LightGBM/XGBoost mixture.
- Whether optional CatBoost/XGBoost dependencies are installed in the target
  local environment for the full benchmark.

### Propuestas

- Use a fixed Optuna sampler seed and persist the complete study summary,
  including rejected trials, not only the winner.
- Compare feature families using identical folds before increasing model
  complexity.
- Select on mean OOF AP with fold variation visible; reject a change when its
  apparent gain is not stable or does not survive validation.
- Report calibration and capacity as separate decision-quality dimensions;
  never call the highest AP model automatically “best”.
- Fit the blend weight only from train OOF predictions and evaluate the chosen
  weight once on validation.
- Use a minimum-count rule for segments and show absolute support alongside
  rates so small groups cannot create misleading conclusions.

## Seguridad y restricciones

- Only public anonymized or synthetic data may be used.
- Generated datasets, model files, predictions, and reports under `runs/` and
  `data/` remain local and are not staged by the milestone finisher.
- Feature availability and source-table aggregation must be documented before
  a feature is admitted to v3.
- Ratios must define denominator handling; logs must define clipping or
  non-positive-value handling; missingness indicators must be created without
  using the target.
- Recency features must use only information available in the static source
  snapshot and must not imply temporal validity that the source cannot support.
- Every report records dataset fingerprint, feature version, split seed,
  experiment seed, folds, parameters, library versions, and `test_status`.
- No individual identifiers or PII may enter frontend artifacts.

## Plan de ejecución

The executable wave/task manifest is
`docs/workflows/0036-home-credit-model-improvement-v3.yaml`. Tasks are
assignable to separate agents, but the coordinator must enforce dependencies
and the read-only reviewer must run before the finisher.

1. Close the v3 contract and dependency gates before generating artifacts.
2. Implement and ablate one feature family at a time; preserve every prior
   snapshot and record negative findings.
3. Run the bounded multi-model Optuna benchmark on train only.
4. Freeze the candidate protocol, then evaluate selected candidates once on
   validation.
5. Add calibration, capacity, threshold stability, errors, and permitted
   segments as separate cached reports.
6. Fit and evaluate the OOF LightGBM/XGBoost blend without opening test.
7. Integrate the evidence into Home Credit-only API/frontend chapters, keeping
   the existing UCI tab and assets independent.
8. Run read-only scientific review, fixed validations, and the milestone
   finisher. Commit only after explicit human authorization.

## Validación y criterios de aceptación

At minimum, each implementation wave runs:

```bash
.venv/bin/python scripts/validate_workflow.py \
  docs/workflows/0036-home-credit-model-improvement-v3.yaml
.venv/bin/python -m scripts.workflow_status \
  docs/workflows/0036-home-credit-model-improvement-v3.yaml --json
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
.venv/bin/pytest -q
git diff --check
```

Acceptance requires:

- v3 feature schemas and leakage tests pass, with v0/v2 unchanged;
- each feature family has an ablation row containing hypothesis, support,
  train-CV AP, fold variation, validation AP, and decision;
- every selected trial has reproducible parameters and OOF evidence;
- validation is not used to tune or choose among repeated candidate changes;
- calibration, capacity, threshold, error, segment, and blend reports expose
  their split and limitations;
- the API returns explicit cached/unavailable states and never starts work;
- the frontend renders a Home Credit-only evolution chapter for each finding,
  with technical values and a human explanation;
- the MLP remains visible as a fair comparator without being silently promoted;
- all Home Credit and UCI routes continue to render independently;
- `test_status: unopened` is present in every generated report;
- the read-only reviewer and milestone finisher complete their checks.

## Registro de progreso

- [x] Wave 01 — v3 contract and reproducibility gate implementation; review pending.
- [x] Wave 02 — feature engineering v3 and ablation; review pending.
- [x] Wave 03 — Optuna benchmark and OOF selection; review pending.
- [x] Wave 04 — calibration and decision quality; review pending.
- [x] Wave 05 — error, segment, and robustness analysis; review pending.
- [x] Wave 06 — OOF ensemble; review pending.
- [x] Wave 07 — Home Credit scrollytelling/API integration; review pending.
- [ ] Wave 08 — read-only review and milestone closure.

## Hallazgos inesperados

- The repository’s earlier roadmap still describes deep learning as deferred,
  while the current tree contains a completed MLP plan and cached report. This
  plan treats the MLP milestone as completed evidence and does not rewrite
  historical plans.
- Existing classical benchmark evidence is useful as a baseline but is not a
  substitute for the v3 OOF, calibration, segment, and blend contracts.
- A higher validation AP alone is insufficient to call a model better for a
  bounded review policy; the frontend must show this distinction explicitly.

## Registro de decisiones del plan

- 2026-10-25 — Proposed a new plan instead of modifying the historical v2/MLP
  plans, preserving the audit trail.
- 2026-10-25 — Kept the MLP as a comparator and did not make neural complexity
  a prerequisite for model improvement.
- 2026-10-25 — Made every wave produce both a machine-readable artifact and a
  scrollytelling finding, including negative findings.
- 2026-10-25 — Left compute budgets, quantitative gates, calibration method,
  and segment thresholds pending rather than silently inventing them.
- 2026-10-25 — Materialized the v3 snapshot from the verified v2 snapshot after
  the raw rebuild exceeded the local process window; the transformation is
  target-independent and preserves the original entity assignments.
- 2026-10-25 — The local three-trial benchmark completed for all four classical
  families. The default search keeps SMOTE-Tomek out of the MVP compute budget;
  the optional dependency and fold-safe pipeline are covered by a focused
  test and can be activated explicitly.

## Resultados y retrospectiva

The local v3 artifacts are materialized and exposed through the Home Credit
read-only API. The ablation report shows full v3 validation AP of 25.82% versus
25.35% for v2, with financial-scale features the strongest isolated family.
The three-trial benchmark reports CV AP of 25.16% for XGBoost, 25.04% for
LightGBM, 24.88% for CatBoost, and 23.78% for Logistic Regression. CatBoost has
the highest validation AP at 25.88%; the LightGBM/XGBoost blend selected its
0.45/0.55 weight from train OOF AP and reached 25.89% validation AP. Decision
quality, aggregate errors, permitted segments, and test-closed metadata are
also cached. These are static academic results and not a production winner.
The selected-parameter seed check reports XGBoost CV AP of 25.16% and 25.21%
for seeds 42 and 43 respectively (spread 0.03 percentage points), while
LightGBM reports 25.04% and 25.03%. This supports stability across these
declared train-CV seeds only; it is not temporal or production robustness.

The cached benchmark was produced with the lightweight default protocol before
the optional SMOTE-Tomek dependency was installed. Its metadata records that
distinction explicitly; no cached metric was relabeled as a resampling result.
The extended resampling search is reproducible through the explicit CLI flag
and remains outside the default portfolio demo budget.

The explicit resampling comparison has now completed on the full v3 snapshot.
SMOTE-Tomek reduced LightGBM validation AP from 25.83% to 25.05% and train-CV
AP from 25.04% to 24.31%; the recorded decision is to keep the default without
SMOTE-Tomek for this dataset and configuration.

Validation completed on 2026-10-25: workflow validation passed, all v3 report
test-closure checks passed, Ruff format/lint passed, mypy passed, and the full
repository suite passed with 155 tests. API and frontend contract checks passed
with the v3 chapter present. JavaScript execution in a browser was not
available in this environment because no Chromium/Node runtime is installed;
the static API tests verify the markup and cached payload contract.

All offline model entry points now apply a conservative one-thread default
before numerical libraries are imported. A deliberate local run can opt into
an explicit bounded value with `COP_NUM_THREADS`, while estimators and the
fold-safe SMOTE-Tomek path keep their own worker settings at one. This avoids
silently saturating the host when a new model or experiment is added.

The V3 scrollytelling chapter now gives stability, resampling, and permitted
segment-error analysis their own cached Plotly views. The existing ablation,
tuning, blend, validation, calibration, and capacity views remain in the
same Home Credit-only chapter; UCI is not mixed into this evidence chain.

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0036-home-credit-model-improvement-v3.md
- docs/workflows/0036-home-credit-model-improvement-v3.yaml
- docs/model-cards/
- docs/decisions/
- docs/datasets/
- docs/reviews/
- src/cop/data/
- src/cop/features/
- src/cop/evaluation/
- src/cop/training/
- src/cop/serving/
- src/cop/runtime.py
- src/cop/api.py
- scripts/
- app/web/
- tests/
- README.md
- CHANGELOG.md
- .gitignore
- pyproject.toml

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- .mypy_cache/**
- .pytest_cache/**
- .ruff_cache/**

Expected commit message:

- feat(home-credit): implement v3 model improvement milestone
