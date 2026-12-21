<div align="center">

<img src="app/web/favicon.svg" alt="COP logo" width="72" height="72" />

# COP · Credit-Risk Scoring

**Ranks loan applications by default risk, so a review team with limited capacity knows where to look first.**<br/>
Built and tested end to end on public data, with leakage-safe validation and a single pre-registered final test.

[![Live portfolio](https://img.shields.io/badge/Live_portfolio-nevetsagetro.github.io%2FCOP--risk-2563EB?style=for-the-badge&logo=githubpages&logoColor=white)](https://nevetsagetro.github.io/COP-risk/)

[![Deploy static portfolio](https://github.com/nevetsagetro/COP-risk/actions/workflows/pages.yml/badge.svg)](https://github.com/nevetsagetro/COP-risk/actions/workflows/pages.yml)
![Python 3.12](https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white)
![Status](https://img.shields.io/badge/status-academic_portfolio-64748B)

**Machine learning & data**<br/>
![pandas](https://img.shields.io/badge/pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![LightGBM](https://img.shields.io/badge/LightGBM-2C6E49?style=flat-square)
![XGBoost](https://img.shields.io/badge/XGBoost-1F6FB2?style=flat-square)
![CatBoost](https://img.shields.io/badge/CatBoost-F2B400?style=flat-square&logoColor=black)
![Optuna](https://img.shields.io/badge/Optuna-002C76?style=flat-square)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)
![imbalanced-learn](https://img.shields.io/badge/imbalanced--learn-5A6B7B?style=flat-square)

**Serving & visualization**<br/>
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Plotly](https://img.shields.io/badge/Plotly-3F4F75?style=flat-square&logo=plotly&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit_%28fallback%29-FF4B4B?style=flat-square&logo=streamlit&logoColor=white)

**Quality & delivery**<br/>
![pytest](https://img.shields.io/badge/pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)
![Ruff](https://img.shields.io/badge/Ruff-D7FF64?style=flat-square&logo=ruff&logoColor=black)
![mypy](https://img.shields.io/badge/mypy-typed-2A6DB2?style=flat-square)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=githubpages&logoColor=white)

[Live portfolio](https://nevetsagetro.github.io/COP-risk/) ·
[Reproducibility guide](docs/reproducibility.md) ·
[Evaluation protocol](docs/evaluation-protocol.md) ·
[Architecture decisions](docs/decisions/)

</div>

> [!IMPORTANT]
> Academic and portfolio work only. **Not approved for real credit decisions.**
> It uses public, anonymized data and no real customer data or PII.

---

## At a glance

| | |
| --- | --- |
| **Problem** | Rank 307,511 public Home Credit applications by default risk (8.1% defaults) |
| **Result** | Reviewing the top 10% of the queue finds **3.7× more defaults** than random picks (29.9% vs 8.1%, validation) |
| **Final test** | LightGBM, evaluated **once** on a held-out set after every choice was frozen: **ROC-AUC 0.775**, Average Precision 26.8% |
| **Delivery** | Static portfolio on GitHub Pages built from hash-pinned, aggregate-only evidence, plus a read-only FastAPI service for local use |

## How the model improved

Validation Average Precision (AP; random ranking ≈ 8.1%). Each step changed one thing.

| Step | What changed | Validation AP | Precision, top 10% |
| --- | --- | ---: | ---: |
| Anchor | Three external credit scores only | 20.6% | 23.9% |
| v3 | Engineered features from applications, bureau, previous loans and installments | 25.8% | 28.0% |
| v5 | Wider credit history (bureau balance, POS cash, credit cards) | 27.1% | 29.5% |
| v6 | Optuna-tuned LightGBM on richer history | **27.5%** | **29.9%** |

The last step is reported honestly: its paired bootstrap interval crosses zero,
so v6 is a promising challenger, not a proven winner. Most of the gain came
from features, not tuning.

## Pipeline

```mermaid
flowchart LR
    A["Public data<br/>Home Credit · 7 tables"] --> B["Leakage-safe features<br/>v0 → v6"]
    B --> C["Train cross-validation<br/>+ Optuna search"]
    C --> D["Validation<br/>calibration · capacity · bootstrap"]
    D --> E["Final test<br/>opened once, pre-registered"]
    D --> F["Static evidence<br/>aggregate JSON, hash-pinned"]
    E --> F
    F --> G["GitHub Pages<br/>portfolio site"]
```

## What this demonstrates

- **Leakage control.** Train, validation and test splits are entity-disjoint.
  Preprocessing and resampling are fitted inside training folds only.
  Protected attributes are kept as audit-only and never used as model inputs.
- **Honest selection.** Models are chosen by train cross-validation and
  checked on validation. The final test is opened exactly once, by a
  pre-registered command that writes a claim file first and refuses to rerun.
- **Model breadth.** Logistic Regression, LightGBM, XGBoost and CatBoost are
  tuned with Optuna. A PyTorch MLP challenger and an out-of-fold blend are
  compared on validation.
- **Decision framing.** A review-capacity policy reports precision, recall and
  lift for several review budgets, plus calibration, cost sensitivity, error
  analysis and bootstrap uncertainty.
- **Engineering.** Typed Python package (`src/cop`), a read-only FastAPI
  service, and unit and integration tests with ruff and mypy. CI re-tests the
  static-site contract before every deploy.

## Tech stack

| Area | Tools |
| --- | --- |
| Data & features | Python 3.12, pandas, NumPy, PyArrow |
| Modelling | scikit-learn, LightGBM, XGBoost, CatBoost, PyTorch (MLP challenger), imbalanced-learn (SMOTE-Tomek check) |
| Search & evaluation | Optuna, stratified cross-validation, bootstrap intervals, calibration |
| Serving & UI | FastAPI, Uvicorn, Plotly, vanilla JS with no build step, Streamlit fallback |
| Quality | pytest, Ruff, mypy |
| Delivery | GitHub Actions, GitHub Pages |

## Repository map

| Path | Contents |
| --- | --- |
| [`src/cop/`](src/cop/) | Data contracts, features, training, evaluation, serving |
| [`scripts/`](scripts/) | Offline CLI jobs: training, benchmarks, final test, static export |
| [`app/web/`](app/web/) | Portfolio frontend; it never trains or predicts in the browser |
| [`static-evidence/`](static-evidence/) | Aggregate JSON published to GitHub Pages (no row-level data) |
| [`configs/`](configs/) | Experiment, pre-registration and evidence-pin configs |
| [`tests/`](tests/) | Unit and integration tests |
| [`docs/`](docs/) | ADRs, execution plans, dataset and evaluation docs |

The repository also has a reference **UCI credit-card baseline**: 19 frozen
features, Logistic Regression vs LightGBM, and a threshold lab. It appears in
its own tab on the site.

## Quick start

Requires Python 3.12.

```bash
python3 -m venv .venv && source .venv/bin/activate
python3 -m pip install -e '.[dev,api]'
python3 -m uvicorn cop.api:app --port 8000   # http://127.0.0.1:8000
python3 -m pytest                            # full test suite
```

The app serves cached evidence from `runs/`, which is generated offline and not
committed. To rebuild the evidence, export the static site, or run the one-shot
final test, see the **[reproducibility guide](docs/reproducibility.md)**.

## Limitations

- **Static benchmark.** The source data has no application timestamp, so there
  are no claims about temporal stability or future performance.
- **Validation was used during development.** It guided work from v0 to v6, so
  it is not a pristine holdout. Only the single final test is.
- **Not operational.** There is no fairness certification, production
  champion, monitoring or retraining loop. MLflow, Prefect, Evidently and
  Grafana are accepted roadmap decisions, not implemented systems.

## Documentation

| Document | Purpose |
| --- | --- |
| [Reproducibility guide](docs/reproducibility.md) | Commands, evidence chain, compute guard |
| [Evaluation protocol](docs/evaluation-protocol.md) | Split and evaluation rules |
| [Home Credit data contract](docs/datasets/home-credit-candidate.md) | Dataset provenance and boundaries |
| [UCI model card](docs/model-card-uci-baseline.md) | Reference baseline model card |
| [Architecture decisions](docs/decisions/) | Accepted ADRs |
| [AGENTS.md](AGENTS.md) | Repository rules and accepted technical decisions |
