# COP · Credit Risk Model Labs

COP is a local-first portfolio project for demonstrating a reproducible credit-risk machine-learning workflow: data contracts, controlled splits, feature engineering, model comparison, threshold policies, model serving, and human-readable analysis.

> **Scope:** COP is an academic and portfolio demonstration. It is not approved for real credit decisions. Use only public anonymized or synthetic data. Do not use its outputs to approve, deny, or modify credit.

## Static portfolio site

The same frontend can be published as a static site on GitHub Pages
(ADR-0035, ExecPlan 0052). It is a presentation of cached evidence only:

- it reads the committed aggregate JSON in `static-evidence/`, never `data/`,
  `runs/` or model files;
- it has no server, no live predictor, no CDN and no tracking;
- `.github/workflows/pages.yml` tests and deploys it on pushes to `main`.

Once Pages is enabled for the repository (Settings → Pages → Source: GitHub
Actions), the site is served at `https://nevetsagetro.github.io/COP-risk/`.

Refresh and check it locally:

```bash
make static-evidence   # re-export from the pinned runs; review the diff
make site              # contract + sub-path smoke tests, then build _site/
python3 -m http.server --directory _site 8080
```

The exported runs are pinned with SHA-256 hashes in `configs/static-site.yaml`.

## Current status

The repository currently contains two separate academic data verticals:

| Vertical | Purpose | Current interface |
| --- | --- | --- |
| **Home Credit** | Model-development evidence: feature construction, trials, validation, policy analysis, and the cached MLP challenger | FastAPI + static Plotly frontend |
| **UCI Default of Credit Card Clients** | Reproducible baseline with Logistic Regression and LightGBM, threshold analysis, and review-capacity comparison | FastAPI + static Plotly frontend; Streamlit fallback |

The frontend keeps both projects separate. It reads local cached artifacts and does not train models, tune parameters, or open the final test while the application is running. The Home Credit final test is consumed only by the explicit pre-registered one-shot command described below.

Implemented and verified in the repository:

- Python package and local API under `src/cop`;
- public anonymized UCI baseline with train/validation development and a closed final test;
- Home Credit cached academic artifacts for feature engineering, ablation, cross-validation, tuning, classical challengers, policy analysis, and the MLP milestone;
- Home Credit v3 cached evidence for leakage-safe feature families, multi-model Optuna search, OOF probabilities, calibration, capacity, error/segment analysis, and an OOF LightGBM/XGBoost blend;
- bounded bootstrap uncertainty for cached validation Average Precision and review-capacity estimates, shown in the Home Credit model-development story;
- repeated train-CV stability evidence for LightGBM, XGBoost, and CatBoost across independently shuffled fold seeds, with validation and test kept closed;
- explicit cached review-policy cost sensitivity showing how false negatives, unnecessary reviews, and review capacity change the academic trade-off under documented relative assumptions;
- a strong `EXT_SOURCE_1/2/3` anchor comparison showing whether engineered features add signal beyond a compact reference;
- a bounded v4 challenger using 90-, 180- and 365-day relative installment windows, with a cached v3-to-v4 ablation;
- a cached v5 historical-breadth challenger using `bureau_balance`, `POS_CASH_balance`, and `credit_card_balance`, with paired v3-to-v5 validation deltas and resource checkpoints;
- a pre-registered one-shot Home Credit v6 final evaluation: LightGBM on train plus validation, evaluated once on the reserved test, with hashes and target-bearing predictions stored locally;
- an interactive Home Credit model demo that lets a reader change model and review capacity while keeping the technical evidence drilldown available;
- FastAPI endpoints and an English-first static HTML/Plotly frontend with an optional `EN / ES` toggle;
- reproducible CLI jobs, tests, linting, and type checking;
- synthetic data generation and split utilities kept isolated from the UCI pipeline.

Not production-ready or approved by this repository:

- no production champion, promotion, rollback, or lending authorization;
- no live retraining from the browser;
- no MLflow persistence, Prefect orchestration, Evidently monitoring, Grafana dashboard, or cloud deployment as an operational system (the optional GitHub Pages site is static presentation only);
- no fairness or real-world performance claim.

## Quick start

Requirements: Python 3.12, Git, and the development dependencies declared in `pyproject.toml`.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -e '.[dev,api]'
python3 -m uvicorn cop.api:app --reload --port 8000
```

Open `http://127.0.0.1:8000`.

The API is read-only with respect to model development: it serves local reports and model artifacts. Opening the application never retrains a model or runs tuning.

Useful endpoints:

```text
/health
/api/overview
/api/metrics
/api/roc
/api/probabilities
/api/calibration
/api/examples
/api/threshold-sweep?model=lightgbm
/api/model-lab
/api/home-credit
/api/home-credit/academic
/api/predict
```

## Product structure

The frontend presents the two datasets as independent labs.

### Home Credit Decision Lab

This is the model-development story. It explains:

1. what the source `TARGET` represents;
2. which train, validation, and test evidence is open;
3. how application data becomes aggregated features;
4. how Logistic Regression, LightGBM, CatBoost, XGBoost, and the MLP challenger are compared;
5. how cross-validation and validation are interpreted;
6. how review capacity changes precision, recall, and lift;
7. why the result remains an academic static benchmark.

Home Credit results are materialized offline under `runs/`. The browser only presents those cached JSON/CSV artifacts.

The static frontend is split into explicit local modules rather than using
`app.js` as a second backend. `app/web/app.js` is only the bootstrap entrypoint.
Shared runtime state and formatting live in `app/web/core/`, the cached model
lab in `app/web/shared/model-lab.js`, and the two dataset boundaries are kept
independent in `app/web/home/` and `app/web/uci/`. The browser loads these
scoped classic modules in a fixed order through the FastAPI allowlist; this
keeps the local deployment dependency-free while preventing Home and UCI
rendering state from being mixed. None of these modules trains a model or
fetches a CDN asset.

The Home Credit panel presents the cached model-development evidence and its
optional Data Audit / EDA tab. The UCI panel presents the compact baseline,
threshold lab and review-capacity comparison. Both are read-only in the browser
and use only materialized artifacts.

The optional Data Audit / EDA tab is also cache-backed. Materialize it before
opening the tab:

```bash
python3 scripts/run_home_credit_eda.py
```

It reports target prevalence, train-split missingness, selected feature
contrasts by target, Pearson correlations for a documented numeric subset, and
the audit-only boundary. It is descriptive evidence, not feature importance,
causal analysis, or a live computation.

### UCI Reference Baseline

This is the original academic baseline. It uses the 19 frozen UCI variables and compares Logistic Regression with LightGBM. The final test remains closed unless explicitly finalized through the documented CLI.

The page no longer includes the what-if simulator. The local API still offers
`/api/examples` and `/api/predict` for public anonymized validation cases
(`UCI-VAL-####`), and the Streamlit fallback keeps its prediction form.

## Reproducible model development

### UCI baseline

```bash
python3 scripts/train_uci_baseline.py
python3 scripts/run_mvp_demo.py
```

The development flow fits on train, evaluates selected candidates on validation, and keeps the final test outside selection. To explicitly finalize the test, use the separate command below only when that action is intended:

```bash
python3 scripts/train_uci_baseline.py --finalize-test
```

The finalization is explicit and cannot be reopened or overwritten. UCI results are descriptive academic benchmark results; they do not select a production champion.

### Home Credit model-improvement milestone

Home Credit experiments are executed offline and cached:

- feature engineering and feature-family ablation;
- reproducible train cross-validation;
- classical model trials;
- Optuna-based parameter search where the cached experiment supports it;
- validation comparison;
- review-capacity policy analysis;
- cached MLP challenger evidence as a separate intermediate milestone.

The v3 improvement chain is also offline and cache-backed:

```bash
python3 scripts/materialize_home_credit_v3.py
python3 scripts/run_home_credit_feature_ablation_v3.py
python3 scripts/run_home_credit_model_benchmark_v3.py
python3 scripts/run_home_credit_resampling_comparison.py
python3 scripts/run_home_credit_decision_quality.py
python3 scripts/run_home_credit_ensemble_v3.py
python3 scripts/run_home_credit_error_analysis.py
python3 scripts/run_home_credit_stability.py
python3 scripts/run_home_credit_uncertainty.py
python3 scripts/run_home_credit_anchor.py
python3 scripts/materialize_home_credit_v4.py
python3 scripts/run_home_credit_feature_ablation_v4.py
```

The default benchmark is the lightweight reproducible MVP protocol. The
fold-safe SMOTE-Tomek comparison is available as an explicit longer run:

```bash
python3 scripts/run_home_credit_model_benchmark_v3.py \
  --include-smote-tomek
```

The browser reads the resulting reports only. Feature families are selected
with train cross-validation, selected candidates are checked once on
validation, and the final test is opened only by the explicit finalization
command after selection. The current local report
records the blend and segment evidence as academic analysis, not as a lending
model or production champion.

The uncertainty report uses 250 stratified bootstrap resamples of frozen
validation predictions by default. Its intervals describe uncertainty on this
validation population; overlapping intervals are not evidence of a conclusive
model win, and the job does not retrain models or inspect the final test.

The v5 breadth experiment is also offline and cache-backed. It keeps the four
classical families, runs them in isolated bounded processes, records per-model
logs/checkpoints, and compares the wider history against the v3 predictions on
the same validation rows:

```bash
make breadth THREADS=2 BREADTH_TRIALS=3
make breadth-report
```

The frontend shows the cached v3-to-v5 comparison and execution evidence. It
does not start these jobs, and the final test remains unopened.

After all model, calibration, policy and uncertainty decisions are frozen, the
Home Credit final test can be consumed exactly once:

```bash
COP_NUM_THREADS=2 .venv/bin/python scripts/finalize_home_credit_test.py --open-test
```

This command requires the checked-in pre-registration at
`configs/home-credit-final-v7.json`, writes a claim before reading the test,
stores target-bearing predictions and hashes, and cannot be retried for the
same run. The resulting metric is a final academic check, not a production or
future-performance guarantee.

The v6 rich-history challenger is a separate, local-only experiment. It keeps
v5 intact and adds distributional statistics to the existing bureau, previous
application, and installment aggregates. It is materialized in chunks so the
browser remains cache-only:

```bash
COP_NUM_THREADS=2 .venv/bin/python scripts/materialize_home_credit_v6.py
COP_NUM_THREADS=2 .venv/bin/python scripts/run_home_credit_model_benchmark_v3.py \
  --snapshot data/processed/home-credit-static-v6 --model lightgbm \
  --trials 3 --folds 3 --batch-size 5 \
  --output runs/home-credit-static-v6/benchmarks/lightgbm/model-benchmark-v3.json
```

The first controlled LightGBM check improved cross-validation AP from 26.16%
to 26.30%, but the frozen validation AP was 27.12% versus 27.11% for v5; the
paired interval crossed zero. v6 is therefore retained as an honest challenger,
not promoted as a more accurate model.

The separate LightGBM tuning profile uses a wider search space and lower
learning rates while retaining fold-local early stopping. Its eleven completed
trials reached 27.52% validation AP versus 27.12% for the v5 candidate. The
paired interval still crosses zero, so this is promising evidence rather than
a final model-selection claim. One additional trial was interrupted under the
CPU budget and is recorded as failed; it is not hidden or treated as a result:

```bash
COP_NUM_THREADS=2 .venv/bin/python scripts/run_home_credit_model_benchmark_v3.py \
  --snapshot data/processed/home-credit-static-v6 --model lightgbm \
  --trials 5 --folds 3 --batch-size 1 \
  --output runs/home-credit-static-v6/benchmarks/lightgbm-rich/model-benchmark-v3.json
```

XGBoost was also checked on the same v6 snapshot with ten bounded trials. It
reached 27.35% validation AP versus 27.31% for its v5 baseline, but the paired
interval crosses zero, so the apparent +0.04 percentage-point change is not
conclusive. Both comparisons are shown in the Home Credit evidence panel;
neither family is promoted automatically.

CatBoost was checked under the same protocol with ten completed trials and
reached 27.08% versus 27.23% for v5. The current three-family comparison is
therefore: LightGBM 27.52%, XGBoost 27.35%, and CatBoost 27.08% AP on
validation. These are cached academic results,
not evidence of a production winner.

The v7 quality artifacts are also cache-backed. Sigmoid calibration is fitted
only on train OOF probabilities and then evaluated on validation. The current
frontend compares raw and calibrated Brier scores without implying that
calibration improves ranking. The current LightGBM error analysis uses the
10% review-capacity queue, derives its threshold from the ranked scores, and
reports false positives/negatives by permitted observable segments. These
reports are explanatory evidence, not fairness certification or an automatic
credit decision.

Reproduction requires the recorded dataset fingerprint, feature version, split seed, experiment seed, and model parameters. The final test remains closed during development.

### Controlled Home Credit evidence chain

For the complete Home Credit evidence chain, including the historical-breadth
challenger, use the single resumable command:

```bash
make all THREADS=2 TRIALS=50 BATCH_SIZE=5
```

The command runs offline and publishes only validated cached artifacts. Each
model family—Logistic Regression, LightGBM, XGBoost, and CatBoost—runs in its
own process with early stopping, a bounded thread count, a per-model timeout,
logs, and checkpoints. `TRIALS=50` is an experiment ceiling, not a promise to
consume the whole budget: the controlled local profile caps the families at
3/8/5/5 trials respectively (21 total) so the heavy families remain
observable and reproducible without monopolising the machine. Stability for
the heavy boosted families is also isolated per model and merged only after
source hashes match. Re-running the command first validates the published
chain and returns without training when its hashes, resource budget, and test
status still match; otherwise it resumes from checkpoints and retries only
incomplete or incompatible stages. If a model is interrupted inside Optuna,
its completed trials are kept in an isolated local study database for that
family and search-space version, so the next run continues the trial budget
instead of silently starting that family again.

Generated execution evidence is stored under `runs/` and is not committed.
The browser consumes the published JSON/CSV reports only; it never launches
this command or trains a model. The optional resampling comparison is not part
of the default fast chain. Run it as a separate bounded evidence job; it has
a 30-minute timeout by default, writes a checkpoint, and resumes after an
interruption:

```bash
make resampling-report THREADS=2 RESAMPLING_TIMEOUT=1800
```

The browser only shows the comparison after this job produces a hash-valid
report compatible with the current benchmark.

### Local compute guard

Offline experiments are bounded to at most two numerical threads so a
benchmark cannot silently consume every CPU core. The one-command
reproducibility path uses the same bounded budget as the published evidence;
set `THREADS=1` for an explicit lower-budget fresh run. This applies before
NumPy, scikit-learn, LightGBM, XGBoost, CatBoost, or PyTorch are imported;
model estimators and SMOTE-Tomek also use explicit single-worker settings.
For a deliberate local run, set a bounded value explicitly, for example:

```bash
COP_NUM_THREADS=2 python3 scripts/run_home_credit_model_benchmark_v3.py
```

The browser never trains a model. It reads the cached reports produced by
these commands, so normal app usage remains lightweight.

### Academic model lab

```bash
python3 scripts/run_academic_model_lab.py
```

The lab compares Logistic Regression, LightGBM, and KNN candidates using cross-validation over train. KNN is included as an academic benchmark with scaled numeric variables; its presence does not imply that it is the selected model. Candidates are compared by the declared metric and then checked on validation.

## Data and methodological contract

- Only public anonymized or synthetic data is allowed.
- Splits are reproducible and must prevent target leakage and temporal leakage.
- Resampling and preprocessing are fit inside training folds only.
- The final test remains outside feature selection, hyperparameter search, calibration, early stopping, and threshold selection.
- Protected or audit-only attributes are physically separated and never used as model inputs.
- Metrics are reported with their split and role: train-CV supports selection; validation checks the selected candidate; test is reserved for explicit final evaluation.
- Synthetic results do not support claims about real credit performance, calibration, fairness, or usefulness.

## Optional Streamlit fallback

```bash
python3 -m pip install -e '.[demo]'
python3 -m streamlit run app/streamlit_app.py
```

Streamlit is retained as a fallback presentation for the UCI baseline. The FastAPI/static frontend is the primary experience because it keeps the Home Credit and UCI labs separated and presents cached model evidence without live computation.

## Validation

Run the focused checks before submitting a change:

```bash
python3 -m ruff format --check .
python3 -m ruff check .
python3 -m mypy src tests
python3 -m pytest
git diff --check
```

The integration tests verify the API contract, static frontend, dataset separation, cached academic evidence, and regression-sensitive chart structure.

## Synthetic demonstration vertical

The synthetic generator is isolated from the UCI and Home Credit model paths. It is useful for demonstrating data contracts and reproducible splits, not for making claims about real credit.

```bash
python3 scripts/generate_synthetic_snapshot.py \
  --config configs/data/synthetic-v1-approved.yaml

python3 scripts/generate_synthetic_snapshot.py \
  --verify data/raw/synthetic/<snapshot_id>

python3 scripts/create_synthetic_splits.py \
  --snapshot data/raw/synthetic/<snapshot_id>
```

Generated data remains outside Git. The accepted methodology is documented in `docs/synthetic-data-specification.md` and the corresponding dataset decision files.

## Documentation map

- `AGENTS.md` — repository rules and accepted technical decisions;
- `docs/plans/` — execution plans and milestone scope;
- `docs/decisions/` — accepted architectural decisions;
- `docs/datasets/uci-default-credit-card.md` — UCI provenance and limitations;
- `docs/datasets/home-credit-candidate.md` — Home Credit dataset contract;
- `docs/model-card-uci-baseline.md` — UCI academic model card;
- `docs/evaluation-protocol.md` — split and evaluation rules;
- `docs/workflows/` — wave and task definitions for planned work.

## Roadmap

The first portfolio milestone is the classical Home Credit model-development story plus the cached frontend presentation. Deep learning is deliberately a separate follow-up sprint even though the current UI can present the cached MLP challenger evidence.

Future work remains explicitly planned rather than implied as production capability:

1. complete the classical benchmark and documentation gates;
2. deepen explainability, calibration, error and segment analysis;
3. run the dedicated deep-learning benchmark;
4. add controlled monitoring and artifact tracking;
5. define human approval, promotion, rollback, and operational deployment contracts.

Prefect, MLflow, Evidently, Grafana, Docker Compose topology, cloud deployment, feature storage, promotion authority, and backup procedures remain subject to their accepted ADRs and later implementation milestones.

## Milestone closure

Each technical milestone has an ExecPlan with a version-control allowlist. The finisher validates only that allowlist and never authorizes commits, pushes, resets, deletion, or rebases automatically.

```bash
python3 scripts/finish_milestone.py \
  --plan docs/plans/<plan>.md --check

python3 scripts/finish_milestone.py \
  --plan docs/plans/<plan>.md --stage
```
