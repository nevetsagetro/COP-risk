# Read-only review · Home Credit Model Improvement v3

## Review status

Reviewed on 2026-10-25 from the working tree at the v3 implementation
checkpoint. This review is read-only: it does not stage, commit, publish, or
modify generated data.

## Evidence reviewed

- `docs/plans/0036-home-credit-model-improvement-v3.md`
- `docs/workflows/0036-home-credit-model-improvement-v3.yaml`
- v3 feature, evaluation, serving, API, and frontend source files;
- cached reports under `runs/home-credit-static-v3/`;
- integration and unit tests;
- the fixed finisher check.

## Findings

### Scientific boundary — pass

The v3 code loads train and validation through
`load_static_development_data`; the final test is not read by the development
benchmark. Cached reports expose `test_status: unopened`. Feature engineering
does not use the target to construct inputs, and audit-only/protected fields
remain excluded from model features.

### Selection protocol — pass with an explicit compute limitation

Feature ablation, train-CV selection, validation comparison, calibration,
capacity, error/segment analysis, seed stability, and OOF blending are
materialized as separate reports. The cached benchmark uses the lightweight
default protocol. SMOTE-Tomek is implemented and tested inside an imbalanced
learn pipeline, but the extended full-snapshot run is opt-in because of its
runtime cost; the cached report does not claim that SMOTE-Tomek improved a
metric.

### Serving and frontend boundary — pass

The Home Credit service reads cached JSON/CSV artifacts and returns explicit
unavailable states. The frontend renders the Home Credit v3 chapter from that
payload. Dataset tabs and loading paths keep Home Credit and UCI separate; no
training or tuning call is initiated by the browser.

### Reproducibility — pass

Reports carry dataset/feature metadata, split and experiment seeds, fold
counts, parameters, and the closed-test marker. The workflow manifest contains
eight waves and 26 bounded tasks with path allowlists.

## Remaining risk

No Chromium or Node runtime is installed in this environment, so browser-level
visual and responsive interaction was not independently exercised. A temporary
Uvicorn bind and an in-process TestClient smoke attempt were also unavailable
in the sandbox runtime; the automated API integration tests still pass.
Static markup, API payload, chart-container, and dataset-isolation contracts
are covered by the suite. A later UI review should exercise the page in the
supported browser before public presentation.

## Recommendation

Implementation is suitable for the local portfolio MVP and can proceed to
human review. Do not describe it as a production champion or as evidence that
SMOTE-Tomek or neural complexity is superior. Keep the final test closed.
