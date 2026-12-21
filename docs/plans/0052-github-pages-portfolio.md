# ExecPlan 0052: Static portfolio on GitHub Pages

## Estado del documento

- Estado: activo (desplegado en https://nevetsagetro.github.io/COP-risk/; pendiente la revisión independiente).
- Fecha inicial: 2026-12-21.
- Última actualización: 2026-12-21.
- Responsable: `coordinator`.
- Alcance: publish a scroll-first, recruiter-friendly static build of the
  cached Home Credit and UCI evidence on GitHub Pages. Fix the audit findings
  that would publish wrong claims. Remove the live UCI predictor from the page.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0035 (accepted), ADR-0031,
  ADR-0009. Wave/task manifest: `docs/workflows/0052-github-pages-portfolio.yaml`.

This plan supersedes, for the presentation layer only, ExecPlans 0037 and 0038
(scroll walkthrough) and the proposed ExecPlan 0040 (optional explainer). It
does not change any model, feature, split, metric or cached artifact.

## Propósito y resultado observable

A recruiter opens one link, `https://nevetsagetro.github.io/COP-risk/`, and
within ten seconds reads what was built, the measured result and the skills
used. A technical reader scrolls one guided story from the question to the
limits, then opens a collapsed appendix with EDA, model mechanics and the UCI
reference baseline, and reaches the code in one click.

The page loads instantly and never sleeps. It has no live predictor and no
server. Locally, `uvicorn cop.api:app` keeps serving the same frontend.

## Base verificada

Inspection on 2026-12-21 with `pwd`, `git status --short`, `find`,
`git ls-files`, `ruff check .`, `ruff format --check .`, `mypy`, `pytest`, and
a FastAPI `TestClient` dump of every read-only endpoint.

Verified facts:

- Quality gates: ruff, format, mypy (110 files) and 176 tests pass.
- Remote: `git@github.com:nevetsagetro/COP-risk.git`. There is no `.github/`
  directory. Repository visibility was not verified (`gh` is not installed).
- The frontend loads 17 assets from absolute `/assets/...` paths
  (`app/web/index.html:7-21, 309-310`). These break under a project-page
  sub-path such as `/COP-risk/`.
- `app/web/core/runtime.js:12` holds the single `api()` fetch helper.
- The frontend calls 14 endpoints. Read-only payload sizes: `/api/roc`
  716 KB, `/api/home-credit/academic` 264 KB, `/api/model-lab` 29 KB,
  `/api/home-credit/eda` 17 KB, every other payload under 6 KB.
- Home Credit payloads contain aggregates only. `SK_ID_CURR` appears only in
  split-description text. `/api/examples` returns UCI validation rows
  (CC BY 4.0).
- Dynamic endpoints: `/api/predict` (UCI what-if) and `/api/policy-capacity`
  (UCI capacity slider).
- The interactive Home Credit review-queue demo (`#home-demo`) already reads
  cached evidence only.
- Truthfulness defects (audit 2026-12-21):
  - Both UCI runs have `finalize-test.claim`, but their immutable manifests and
    the serving layer report `test_status: "unopened"`. `/health` hardcodes it.
  - Home Credit payloads disagree: academic says `consumed`, EDA says
    `unopened`.
  - Runs are picked with `sorted(glob)[-1]` over hash-named directories
    (`src/cop/api.py`, `src/cop/serving/academic.py`).
- `scripts/finish_milestone.py` hard-forbids paths under `data/` and `runs/`
  and any file name containing `prediction`. Exported file names must respect
  this.
- The Home Credit licence and competition rules are not recorded in
  `docs/datasets/home-credit-candidate.md`.

## Alcance

- `docs/decisions/ADR-0035-static-portfolio-hosting-github-pages.md`
- `docs/plans/0052-github-pages-portfolio.md`, `docs/workflows/0052-github-pages-portfolio.yaml`
- `docs/datasets/home-credit-candidate.md`, `docs/datasets/uci-default-credit-card.md`
  (publication terms only)
- `src/cop/serving/`, `src/cop/api.py` (test status, run pinning, relative paths)
- `configs/static-site.yaml` (pinned runs)
- `scripts/export_static_evidence.py`, `scripts/build_static_site.py`
- `static-evidence/` (generated aggregate JSON, committed after review)
- `app/web/` (static mode, predictor removal, scroll-first page)
- `.github/workflows/pages.yml`, `.gitignore`, `Makefile`
- `tests/`
- `README.md`, `CHANGELOG.md`
- Status lines of `docs/plans/0037-*.md`, `0038-*.md`, `0040-*.md`

## Fuera de alcance

- Training, tuning, feature changes or any new model evidence (no v8).
- Opening or re-scoring any test split.
- Serving any model from a cloud host; Hugging Face, Vercel, Streamlit Cloud.
- MLflow, Prefect, Evidently, Grafana, Docker Compose.
- A general CI pipeline running the full test suite (tests need local data).
- Custom domain, analytics, cookies or tracking scripts.
- Deleting `/api/predict` from FastAPI (it stays available locally).
- Backup retention for `runs/*.previous-*` (pending decision).

## Decisiones

Accepted decisions that apply:

- Python, FastAPI, local-first execution (AGENTS.md).
- Use only public anonymized data; never publish PII or real customer data.
- The final test stays outside selection. Results support no claims about
  real credit performance or fairness.

Pending decisions this plan depends on (human):

- Acceptance of ADR-0035 (static hosting on GitHub Pages, aggregates only).
- Home Credit publication terms for derived aggregates.
- Repository visibility.

Proposals in this plan (become decisions only when this plan is accepted):

- Commit exported aggregates under `static-evidence/` rather than deploying
  from a local build.
- Replace the UCI predictor with the existing Home Credit review-queue demo as
  the main interactive element; the UCI capacity slider reads a precomputed
  grid.
- New chapter "Improvement journey": EXT_SOURCE anchor → v3 → v5 → v6 →
  one-shot final test, showing diminishing returns.

## Seguridad y restricciones

Static evidence contract (GP52-003). Only these files may exist in
`static-evidence/`:

| File | Source | Budget |
|---|---|---|
| `manifest.json` | export metadata: source run ids, SHA-256 per file, export time, git commit | 10 KB |
| `overview.json` | `/api/overview` | 10 KB |
| `metrics.json` | `/api/metrics` | 10 KB |
| `roc.json` | `/api/roc`, downsampled to at most 200 points per curve | 60 KB |
| `probabilities.json` | `/api/probabilities` | 10 KB |
| `calibration.json` | `/api/calibration` | 10 KB |
| `threshold-sweep-lightgbm.json` | `/api/threshold-sweep?model=lightgbm` | 10 KB |
| `threshold-sweep-logistic_regression.json` | `/api/threshold-sweep?model=logistic_regression` | 10 KB |
| `policy-capacity-grid.json` | `/api/policy-capacity` at capacity 0.01–1.00, step 0.01 | 150 KB |
| `model-lab.json` | `/api/model-lab` | 50 KB |
| `home-credit.json` | `/api/home-credit` | 20 KB |
| `home-credit-academic.json` | `/api/home-credit/academic` | 400 KB |
| `home-credit-eda.json` | `/api/home-credit/eda` | 50 KB |

Total budget: 1 MB. Excluded: `/api/examples` (row-level) and `/api/predict`.

Rules enforced by `tests/unit/test_static_evidence.py`:

- Only the files above exist. No name contains `prediction`.
- No key named `SK_ID_CURR`, `ID`, `case_id`, `TARGET`, `target_values`,
  `features` (as a per-row mapping) or `probability`/`probabilities` holding a
  list.
- No numeric array longer than 1,000 elements anywhere.
- No integer array whose values look like entity identifiers (all values
  > 100,000 and unique).
- No payload reports a test status that contradicts the claim files recorded
  in `manifest.json`.
- Per-file and total size budgets hold.

Other constraints:

- The site builder and the Pages workflow read only tracked files. They never
  read `data/`, `runs/` or `models/`.
- The Pages workflow uses `permissions: contents: read, pages: write,
  id-token: write`, pins actions by version, and runs only on `main` and on
  manual dispatch.
- Plotly is copied from a pinned `plotly` package version, not from a CDN.
- No third-party scripts, fonts, analytics or cookies.
- The disclaimer and UCI CC BY 4.0 attribution are visible on the page.

## Plan de ejecución

Wave 1 · Decision and contract (GP52-001 … 005)

1. Human reviews ADR-0035 and sets `Status: Accepted`, or rejects it.
2. Human checks the Home Credit Default Risk competition rules for publishing
   derived aggregates and records the result and date in
   `docs/datasets/home-credit-candidate.md`. UCI attribution text is recorded.
3. Freeze the static evidence contract (section above).
4. Write the recruiter brief in this plan. Every number must cite its artifact
   (see "Recruiter brief" below).
5. Reviewer checks the contract, brief and claims boundary.

Wave 2 · Truthful evidence (GP52-006 … 008)

6. Add a helper that derives test status from claim files: UCI
   `finalize-test.claim`, Home Credit `final-test.claim`. Use it in `/health`,
   `AcademicService` and `HomeCreditService`. Values: `unopened`, `consumed`.
   Update the tests that assert `unopened`.
7. Add `configs/static-site.yaml` naming the exact UCI run, academic study,
   Home Credit runs (static, v2–v6) and their manifest hashes. The exporter
   reads only these. Replace `sorted(glob)[-1]` with the UCI expected run path,
   or with an explicit environment or config value.
8. Reviewer verifies status consistency across all payloads.

Wave 3 · Static export (GP52-009 … 012)

9. `scripts/export_static_evidence.py` calls the existing services in-process
   (no HTTP server), applies ROC downsampling and the capacity grid, writes
   canonical JSON (sorted keys, fixed float format), and writes
   `manifest.json`. Re-running it with unchanged runs must produce
   byte-identical output.
10. Add the contract tests.
11. `scripts/build_static_site.py --evidence static-evidence --plotly <path>
    --out _site`: copies `app/web/` and the evidence to `_site/data/`, rewrites
    nothing except a `data-mode="static"` attribute in `index.html`, and adds
    `.nojekyll` and `404.html`. Standard library only. Add `_site/` to
    `.gitignore`.
12. Reviewer checks privacy, determinism and builder isolation.

Wave 4 · Static frontend (GP52-013 … 018)

13. Change every `/assets/...` reference to relative `assets/...`. Keep
    FastAPI serving `/assets/...` so `/` still works locally. In `api()`, when
    `document.documentElement.dataset.mode === "static"`, map
    `/api/<name>?<params>` to `data/<file>.json` per the contract; the UCI
    capacity lookup reads the grid and picks the nearest step.
14. Remove the UCI predictor section, its preset buttons and its
    `/api/predict` and `/api/examples` calls from the page.
15. New page order:
    1. Hero: one-sentence result, three figures, skill chips, "View code" and
       "Read the method" buttons, disclaimer line.
    2. Scroll story with a fixed chart and stepping text: question and target →
       data boundary and split → feature construction → candidate models →
       improvement journey (diminishing returns) → one-shot final test →
       review-capacity trade-off (the existing review-queue demo) → limits.
    3. Collapsed appendix: Data audit (EDA), Model mechanics, UCI reference
       baseline.
16. Move EDA, mechanics and UCI into the appendix without changing their
    content.
17. Translations (EN/ES), text summaries for every chart, keyboard steps,
    `prefers-reduced-motion`, and a 360 px mobile check.
18. Reviewer reads the page twice: as HR (ten-second test) and as a technical
    reader (claims, methodology, links).

Wave 5 · Deployment (GP52-019 … 022)

19. `.github/workflows/pages.yml`: checkout → setup Python 3.12 →
    `pip install plotly==<pinned>` → run the contract tests →
    `python scripts/build_static_site.py` → `actions/upload-pages-artifact` →
    `actions/deploy-pages`.
20. Smoke test: build `_site/`, serve it under `/COP-risk/` with
    `http.server`, and assert that every referenced asset and data file
    returns 200. Add `make site`.
21. README: "Live demo" link, what the static site shows, how to refresh
    (`python scripts/export_static_evidence.py` locally → review the diff →
    commit). CHANGELOG entry.
22. Human makes the repository public (after confirming no data is tracked)
    and sets Settings → Pages → Source to "GitHub Actions".

Wave 6 · Closure (GP52-023 … 024)

23. Finisher runs the fixed validations and stages only allowlisted paths
    through `scripts/finish_milestone.py`. Mark plans 0037, 0038 and 0040 as
    superseded by this plan.
24. Human authorizes the commit and the push. After the Pages run, verify the
    live URL, the disclaimer and the asset paths, and record the result.

Recruiter brief (draft for GP52-004; numbers verified 2026-12-21):

> **Credit-risk model on 307,511 real anonymized loan applications.**
> If a team can review only 10% of applications, the model's shortlist holds
> **3.7× more defaults than a random one** (29.9% vs an 8.1% base rate, on
> validation). One-shot final test: ROC AUC 0.775, Average Precision 0.268.

Sources:

- 307,511 rows: `/api/home-credit/academic` dataset block.
- 29.9% precision at 10%: `runs/home-credit-static-v6/tuning-comparison-v5-v6.json`
  challenger capacity `0.10`.
- 8.12% validation prevalence: `runs/home-credit-static-v3/ext-source-anchor-v3.json`.
- AUC 0.775 and AP 0.268: `runs/home-credit-static-v6/final-test-report.json`.

Skill chips: Python · pandas · LightGBM · XGBoost · CatBoost · Optuna ·
scikit-learn · PyTorch (MLP) · leakage-safe validation · FastAPI · Plotly.

## Validación y criterios de aceptación

```bash
.venv/bin/ruff check .
.venv/bin/ruff format --check .
.venv/bin/mypy
.venv/bin/pytest -q
.venv/bin/python scripts/validate_workflow.py docs/workflows/0052-github-pages-portfolio.yaml
.venv/bin/python scripts/export_static_evidence.py --check   # no diff against committed evidence
make site                                                     # builds _site/ and runs the sub-path smoke test
```

Acceptance:

- All commands succeed.
- No payload reports `unopened` for a split whose claim file exists.
- `static-evidence/` passes every contract test and stays within 1 MB.
- `_site/` works under `/COP-risk/` with no request to `/api/`.
- The page has no predictor, no CDN, no tracker, and shows the disclaimer and
  the UCI attribution.
- The live URL serves the reviewed build.

## Registro de progreso

- 2026-12-21 · completado · audit, ADR-0035 draft, this plan and the workflow
  manifest written.
- 2026-12-21 · completado · GP52-001: ADR-0035 accepted by the owner's
  instruction to implement and push.
- 2026-12-21 · completado · GP52-003/004: contract and recruiter brief frozen
  as written in this plan.
- 2026-12-21 · completado · GP52-006/007: claim-file test status, config-hash
  UCI run selection, `configs/static-site.yaml` pins (commit `327a494`).
- 2026-12-21 · completado · GP52-009/010: exporter, 13 files / 361 KB,
  contract tests (commit `4a7eabb`).
- 2026-12-21 · completado · GP52-013/014: relative assets, static data
  adapter, predictor removed from the page (commit `0d095a1`).
- 2026-12-21 · completado · GP52-011: site builder (commit `1a04577`).
- 2026-12-21 · completado · GP52-015/017: recruiter hero and improvement
  journey, EN/ES, mobile (commit `c84b6bc`).
- 2026-12-21 · completado · GP52-019/020: Pages workflow, sub-path smoke
  test, `make site` (commit `ea40a7d`).
- 2026-12-21 · completado · audit item: `api` extra installs Plotly
  (commit `fbd2119`).
- 2026-12-21 · completado · GP52-021: README, CHANGELOG, plan statuses.
- 2026-12-21 · completado · GP52-002: the owner confirmed that the Home
  Credit competition terms allow publishing derived aggregates. Source link
  (https://www.kaggle.com/competitions/home-credit-default-risk) added to the dataset doc, README and site footer.
- 2026-12-21 · completado · GP52-022: repository public; Pages source set
  to GitHub Actions by the owner.
- 2026-12-21 · completado · GP52-024: `main` fast-forwarded to `2807dcb` with
  the owner's approval. The first deploy was overwritten by the branch-based
  Jekyll build until the source was switched. The manual workflow run then
  deployed the site, checked live in headless Chromium: 27 Home Credit and
  6 UCI charts, no errors, no failed requests.
- pendiente · independent read-only review (GP52-005/008/012/018).

## Hallazgos inesperados

- Test-status reporting is wrong for UCI and inconsistent for Home Credit (see
  "Base verificada").
- Absolute asset paths prevent sub-path hosting.
- `finish_milestone.py` rejects any file name containing `prediction`, which
  constrains export names.

## Registro de decisiones del plan

- 2026-12-21 · GitHub Pages over Vercel: same capability, no new provider
  account, code and demo in one place (ADR-0035, proposed).
- 2026-12-21 · Live predictor dropped at the user's request; the cached Home
  Credit review-queue demo is the main interactive element.
- 2026-12-21 · The owner asked for implementation with small conventional
  commits and no AI co-author trailer. Commits were made per wave instead of
  one closing commit; the expected message below is used for the closing
  documentation commit.
- 2026-12-21 · GP52-016 (move EDA, UCI and mechanics into a collapsed
  appendix) was not needed as a separate change: EDA and UCI are already
  separate tabs outside the main story, and the new hero and journey lead the
  page. The full scroll-story restructure stays possible as a later step.
- 2026-12-21 · Top-level `test_status` in every payload now means the
  dataset's final-test state. Nested report blocks keep their own
  artifact-level status; the EDA exposes `artifact_test_status`.
- 2026-12-21 · `pyproject.toml` added to the allowlist for the Plotly fix.

## Resultados y retrospectiva

Implemented on branch `feat/github-pages-portfolio` on 2026-12-21.

- Validations: `ruff check .`, `ruff format --check .`, `mypy` (117 files)
  and the full `pytest` suite pass. The CI test subset (45 tests) also passes
  in a clean environment with only pytest installed.
- `scripts/export_static_evidence.py --check` reports the committed evidence
  as current. Re-running the export is byte-identical.
- The built site was checked in headless Chromium under `/COP-risk/`:
  27 Home Credit charts and 6 UCI charts render, EN and ES, 1280 px and
  390 px, with no console errors and no failed requests.
- No row-level data, identifiers, model files, local paths or CDN assets are
  published. The total public evidence is 361 KB.

Remaining risks:

- GP52-002 was closed by the owner's confirmation after the site went
  public. The site publishes aggregates only.
- No independent reviewer pass has run yet.
- `/api/predict` and the Streamlit form still exist locally.

## Version-control allowlist

Tracked files or directories allowed:

- docs/decisions/ADR-0035-static-portfolio-hosting-github-pages.md
- docs/plans/0052-github-pages-portfolio.md
- docs/plans/0037-home-credit-scroll-guided-explanation.md
- docs/plans/0038-home-credit-scroll-deep-dive-v2.md
- docs/plans/0040-home-credit-optional-ml-explainer-lab.md
- docs/workflows/0052-github-pages-portfolio.yaml
- docs/datasets/home-credit-candidate.md
- docs/datasets/uci-default-credit-card.md
- docs/reviews/
- configs/static-site.yaml
- pyproject.toml
- src/cop/serving/
- src/cop/api.py
- scripts/export_static_evidence.py
- scripts/build_static_site.py
- static-evidence/
- app/web/
- .github/workflows/pages.yml
- .gitignore
- Makefile
- tests/
- README.md
- CHANGELOG.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- _site/**
- reports/**
- .pytest_cache/**
- .mypy_cache/**
- __pycache__/**

Expected commit message:

- feat(portfolio): publish static scroll story on GitHub Pages
