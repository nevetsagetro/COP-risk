# COP · Credit-risk scoring, built and tested end to end

[![Deploy static portfolio](https://github.com/nevetsagetro/COP-risk/actions/workflows/pages.yml/badge.svg)](https://github.com/nevetsagetro/COP-risk/actions/workflows/pages.yml)

**Live portfolio: https://nevetsagetro.github.io/COP-risk/**

A Python machine-learning project that ranks loan applications by default risk,
so a review team with limited capacity knows where to look first. It uses
public, anonymized data. Every result comes from leakage-safe validation and a
single pre-registered final test.

> **Scope:** academic and portfolio work only. Not approved for real credit
> decisions. No real customer data or PII is used.

## In 30 seconds

| | |
| --- | --- |
| **Problem** | Ranking 307,511 public Home Credit applications by default risk (8.1% defaults) |
| **Result** | Reviewing the top 10% of the queue finds **3.7× more defaults** than random picks (29.9% vs 8.1%, validation) |
| **Final test** | LightGBM, evaluated **once** on a held-out set after all choices were frozen: **ROC-AUC 0.775**, Average Precision 26.8% |
| **Stack** | Python · pandas · scikit-learn · LightGBM · XGBoost · CatBoost · Optuna · PyTorch · FastAPI · Plotly · pytest · GitHub Actions |

## How the model improved

Validation Average Precision (AP; random ranking ≈ 8.1%). Each step changed one thing:

| Step | What changed | Validation AP | Precision, top 10% |
| --- | --- | --- | --- |
| Anchor | Three external credit scores only | 20.6% | 23.9% |
| v3 | Engineered features from applications, bureau, previous loans and installments | 25.8% | 28.0% |
| v5 | Wider credit history (bureau balance, POS cash, credit cards) | 27.1% | 29.5% |
| v6 | Optuna-tuned LightGBM on richer history | 27.5% | 29.9% |

The last step is reported honestly: its paired bootstrap interval crosses zero,
so v6 is a promising challenger, not a proven winner. Most of the gain came
from features, not tuning.

## What this demonstrates

- **Leakage control.** Entity-disjoint train / validation / test splits.
  Preprocessing and resampling are fitted inside training folds only.
  Protected attributes are kept as audit-only and never used as inputs.
- **Honest selection.** Models are chosen by train cross-validation and
  checked on validation. The final test is opened exactly once, by a
  pre-registered command that writes a claim file first and refuses to rerun.
- **Model breadth.** Logistic Regression, LightGBM, XGBoost and CatBoost are
  tuned with Optuna. A PyTorch MLP challenger and an out-of-fold blend are
  compared on validation.
- **Decision framing.** The review-capacity policy reports precision, recall
  and lift for several review budgets, plus calibration, cost sensitivity, error
  analysis and bootstrap uncertainty.
- **Engineering.** Typed Python package (`src/cop`) and a read-only FastAPI
  service. 232 pytest tests, plus ruff and mypy. CI re-tests the static-site
  contract before each deploy. The site is built from hash-pinned,
  aggregate-only evidence.

## Repository map

| Path | Contents |
| --- | --- |
| `src/cop/` | Data contracts, features, training, evaluation, serving |
| `scripts/` | Offline CLI jobs: training, benchmarks, final test, static export |
| `app/web/` | Plotly frontend; it never trains or predicts in the browser |
| `static-evidence/` | Aggregate JSON published to GitHub Pages (no row-level data) |
| `configs/` | Experiment, pre-registration and evidence-pin configs |
| `tests/` | Unit and integration tests |
| `docs/` | Decisions (ADRs), execution plans, dataset and evaluation docs |

The repository also has a reference **UCI credit-card baseline**: 19 frozen
features, Logistic Regression vs LightGBM, plus a threshold lab. It is shown in
its own tab on the site.

## Run it locally

Requires Python 3.12.

```bash
python3 -m venv .venv && source .venv/bin/activate
python3 -m pip install -e '.[dev,api]'
python3 -m uvicorn cop.api:app --port 8000   # http://127.0.0.1:8000
python3 -m pytest                            # full test suite
```

The app serves cached evidence from `runs/`, which is generated offline and not
committed. To rebuild the evidence, export the static site, or run the one-shot
final test, see **[docs/reproducibility.md](docs/reproducibility.md)**.

## Limitations

- Static benchmark: the source data has no application timestamp, so there are
  no claims about temporal stability or future performance.
- Validation guided development from v0 to v6, so it is not a pristine holdout.
  Only the single final test is.
- No fairness certification, production champion, monitoring or retraining
  loop. MLflow, Prefect, Evidently and Grafana are accepted roadmap decisions,
  not implemented systems.

## Documentation

- [docs/reproducibility.md](docs/reproducibility.md): commands, evidence chain, compute guard
- [docs/evaluation-protocol.md](docs/evaluation-protocol.md): split and evaluation rules
- [docs/datasets/home-credit-candidate.md](docs/datasets/home-credit-candidate.md): Home Credit data contract
- [docs/model-card-uci-baseline.md](docs/model-card-uci-baseline.md): UCI model card
- [docs/decisions/](docs/decisions/): architecture decision records
- [AGENTS.md](AGENTS.md): repository rules and accepted technical decisions
