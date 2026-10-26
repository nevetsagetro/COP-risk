# Read-only review · Home Credit model mechanics visualization

## Review status

Reviewed on 2026-10-26 from the current working tree. This review is
read-only: it does not stage, commit, publish, retrain, or alter generated
artifacts.

## Evidence reviewed

- `docs/plans/0039-home-credit-model-mechanics-visualization.md`;
- `docs/workflows/0039-home-credit-model-mechanics-visualization.yaml`;
- `app/web/home/mechanics.js`, `app/web/index.html`, and the scoped styles;
- the materialized representation report;
- API and frontend integration tests;
- Chromium desktop and 390px mobile audits on port 8013.

## Findings

### Factual boundary — pass

Logistic Regression uses fitted transformed coefficients, LightGBM uses one
materialized fitted tree, and the MLP uses its materialized layer contract.
XGBoost and CatBoost are explicitly labelled schematic because their fitted
internals are not materialized. The visual does not claim to expose all
weights or all trees.

### Interaction — pass

The optional panel is closed by default. Opening it exposes four scroll-guided
steps—inputs, signals, calculation, and output—with click and keyboard
equivalents. The active step updates the sticky stage and remains reversible.
Reduced motion disables decorative loops while retaining the readable state.

### Dataset isolation — pass

The panel is rendered only by the Home Credit module. UCI has no dependency on
the mechanics DOM, representation artifact, or scoped CSS classes.

### Browser and responsive behavior — pass

Chromium checks confirmed model tabs, scroll interaction, hard refresh, Home
and UCI switching, Spanish copy, and 390px layout. No console errors, failed
requests, or 404 responses were observed; document width remained equal to the
viewport on mobile.

### Verification — pass

`materialize_home_credit_model_representation.py`, workflow validation, Ruff,
mypy, diff check, targeted integration tests, and the full suite passed. The
full suite result was `168 passed`.

## Remaining risk

The scroll guide explains the materialized representation but does not expose
raw learned weights for neural or boosted challengers; showing those would
require a separate artifact contract and would not automatically improve
human interpretability.

## Recommendation

The mechanics milestone is ready for human review and finisher checks. Keep
the panel optional and preserve the distinction between factual artifacts and
conceptual schematics.
