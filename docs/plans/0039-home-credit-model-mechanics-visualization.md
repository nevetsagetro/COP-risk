# ExecPlan 0039: Home Credit Model Mechanics Visualization

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-25.
- Responsable: `coordinator`.
- Alcance: extend the Home Credit scroll deep dive with factual model-family
  visuals and an animated dataset-split explanation.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ExecPlan 0038 and the verified
  local Home Credit artifacts.

This plan extends ExecPlan 0038. It does not replace the existing scroll
story, change cached metrics, retrain a model, or alter the independent UCI
reference project.

## Propósito y resultado observable

The first Home Credit deep-dive stages should show not only the names of the
model families, but also what each fitted family actually represents:

```text
source dataset → train / validation / closed test
              → fitted coefficients
              → fitted tree structure + ensemble
              → fitted neural layers
              → cross-validation and validation evidence
```

After this plan, a reviewer can see:

- the exact split counts being allocated from the Home Credit snapshot;
- Logistic Regression's signed fitted coefficients in the encoded feature
  space and the relationship to the logit score;
- a deterministic structural sample of a real fitted LightGBM tree, together
  with the fact that the complete model contains 250 trees;
- the MLP's actual input, hidden-layer, dropout, activation, and output
  structure animated as a neural forward pass;
- which parts are literal fitted artifacts and which parts are explanatory
  abstractions;
- the same final static state after reverse scroll, refresh, keyboard access,
  or reduced motion.

The animation remains a read-only presentation of materialized local
evidence. It never trains, scores, samples raw rows, or invents intermediate
metrics in the browser.

## Base verificada

Inspected on 2026-10-25 with `pwd`, `git status --short`, `find`, `AGENTS.md`,
`PLANS.md`, ExecPlan 0038, the current frontend, and the local artifacts.

Verified:

- `app/web/index.html` loads Plotly but no D3 runtime.
- `app/web/app.js` already has a Home-only seven-stage scroll controller and
  a schematic model-family stage.
- `scripts/materialize_home_credit_model_representation.py` already reads the
  fitted Logistic Regression and LightGBM pipelines without retraining.
- The representation artifact already contains 77 encoded features, signed
  Logistic coefficients, LightGBM gain/split summaries, 250 fitted trees,
  depth statistics, and the MLP architecture `[128, 64]` with 18,305
  parameters.
- The fitted LightGBM booster exposes `dump_model()` and therefore can provide
  a deterministic tree sample without exposing raw rows.
- `runs/home-credit-static-v2/deep-learning/mlp-state.pt` and
  `deep-learning-results.json` exist; the results report contains the MLP
  hyperparameters and learning history.
- The frontend currently does not show an actual tree structure, an explicit
  layer graph, or an animated split-count allocation in the new v2 stage.
- The final test remains unopened and must not enter any browser artifact.

Verified repository state is separate from the following proposed changes.

## Alcance

- Extend the cached representation artifact with a safe split-flow contract,
  one deterministic fitted LightGBM tree sample, and an explicit MLP layer
  contract.
- Expose those cached fields through the existing Home Credit academic API.
- Replace the generic v2 model-family visual with three factual, model-specific
  SVG/HTML components.
- Add an animated dataset boundary component driven by the existing split
  counts.
- Reuse the current scroll state machine, Home-only CSS namespace, language
  toggle, accessibility patterns, and reduced-motion behavior.
- Add schema/static/API regression tests and update the active workflow records.

## Fuera de alcance

- Retraining, retuning, changing seeds, features, thresholds, metrics, or
  cached experiment results.
- Rendering every one of the 250 LightGBM trees or every neural connection.
- Presenting a representative tree as the whole LightGBM model.
- Presenting coefficients, gains, or weights as causal effects or per-case
  explanations.
- Exposing raw rows, IDs, predictions, protected attributes, or audit-only
  fields.
- Adding D3 solely for simple diagrams. Native SVG/DOM plus CSS transitions
  is the default because it is already available, cache-safe, and sufficient.
  D3 may be reconsidered only if a measured interaction requires data joins
  that cannot be maintained clearly with the existing code.
- Mixing Home Credit and UCI routes, data, selectors, copy, or chart state.
- Replacing Plotly for existing analytical charts.

## Decisiones

### Aceptadas y aplicables

- The browser consumes cached JSON only; all model introspection runs offline.
- The final test remains closed.
- Exact model artifacts are shown with explicit labels such as `fitted`,
  `representative tree`, `global summary`, and `schematic layer view`.
- SVG/HTML diagrams are independent components and do not share dimensions or
  lifecycle with Plotly charts.
- Motion is scroll-controlled and reversible, never autoplay, and settles to
  the complete representation at rest.
- `prefers-reduced-motion` displays the completed static representation.

### Decisiones pendientes

- The deterministic rule for choosing the representative LightGBM tree is
  highest total split gain, with the lowest tree index breaking ties.
- The final maximum number of coefficient and tree nodes shown at mobile
  widths must be fixed after visual review.
- Whether the feature-name display uses the existing technical identifiers or
  a second human-readable label alongside them; the identifiers themselves
  must remain intact.

### Propuestas de este plan

- Use a 4-state split animation: `snapshot → train → validation → test
  unopened`, with exact counts visible in every settled state.
- Use signed horizontal coefficient bars for Logistic Regression and show the
  equation `logit(p) = intercept + Σ coefficient × transformed feature`.
- Use an actual tree sample with nodes containing split feature, threshold,
  gain, and leaf value, followed by a compact ensemble badge for all 250
  trees.
- Use an actual MLP layer graph showing `77 → 128 → 64 → 1`, ReLU and
  dropout metadata, with pulses that indicate forward flow but do not imply
  literal learned weights.
- Prefer small multiples of the three model representations over one blended
  chart because their geometries encode different objects.

## Seguridad y restricciones

- The materializer must read only fitted artifacts and metadata already in the
  local run; it must not open the final test or read raw application rows.
- Tree thresholds and leaf values are model internals, not business rules;
  the UI must say so.
- Coefficient signs are valid in the transformed standardized feature space
  only; no causal or individual-case claim is allowed.
- Neural pulses are an animation of layer order, not a visualization of every
  learned weight.
- Every unavailable artifact must result in an explicit unavailable panel,
  never fabricated nodes or values.
- New classes must use the `.home-mechanics-*` namespace to avoid UCI CSS
  collisions.

## Plan de ejecución

### Wave 01 — Evidence contract

1. Confirm the available fitted-artifact fields and choose/document the
   deterministic LightGBM representative-tree rule.
2. Define the JSON schema for split flow, Logistic coefficients, tree sample,
   and MLP layers.
3. Add tests that reject raw rows, IDs, predictions, and closed-test fields.

### Wave 02 — Offline model-representation materialization

1. Extend `scripts/materialize_home_credit_model_representation.py` to emit
   only the approved schema.
2. Materialize the artifact locally and inspect exact values against the
   fitted pipelines and deep-learning report.
3. Add service/API assertions for availability and `test_status: unopened`.

### Wave 03 — Factual SVG/DOM visual components

1. Implement the dataset split allocation animation with exact counts and a
   stable final state.
2. Implement the Logistic coefficient view with signed bars, feature names,
   equation, and global-summary limitation.
3. Implement the LightGBM representative-tree view with split nodes, leaf
   values, ensemble context, and representative-tree limitation.
4. Implement the MLP layer view with actual dimensions, activation/dropout
   metadata, progressive forward-flow animation, and schematic limitation.

### Wave 04 — Scroll integration and UX

1. Replace only the v2 schematic model stage; preserve the existing Plotly
   evidence charts and technical report.
2. Connect the four visuals to scroll substeps and reverse-scroll state.
3. Add English/Spanish copy, keyboard labels, visible text fallbacks, mobile
   layout, reduced-motion behavior, and unavailable states.
4. Ensure charts and diagrams remain independent and Home-only.

### Wave 05 — Review and closure

1. Run static/API, schema, lint, type, and full regression tests.
2. Perform a read-only browser review for hard refresh, forward/reverse scroll,
   direct fragments, tab changes, language toggle, and narrow viewport.
3. Record a reviewer report and update this plan/workflow with evidence.
4. Leave commit preparation to explicit human authorization.

## Validación y criterios de aceptación

Required commands:

```bash
git diff --check
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
.venv/bin/pytest
.venv/bin/python scripts/materialize_home_credit_model_representation.py
.venv/bin/python scripts/validate_workflow.py docs/workflows/0039-home-credit-model-mechanics-visualization.yaml
```

Acceptance criteria:

- The first split visual displays 307,511 source applications and settles on
  215,024 train, 46,281 validation, and 46,206 closed test rows.
- Logistic Regression visibly uses signed fitted coefficients and preserves
  the transformed-feature limitation.
- LightGBM visibly uses a real fitted tree sample and separately identifies
  the 250-tree ensemble.
- The MLP visibly shows its factual 77→128→64→1 layer contract, ReLU/dropout
  metadata, and a controlled forward-flow animation.
- No diagram claims to represent the entire fitted model when it does not.
- All exact values remain available in text or hover, and no test data or raw
  rows are exposed.
- Existing ablation, cross-validation, validation, policy, EDA, simulator,
  and UCI behavior remains intact.
- Full regression checks pass and browser review records any environment
  limitation rather than claiming unverified visual success.

## Registro de progreso

- [x] Wave 01 — evidence contract.
- [x] Wave 02 — offline representation materialization (pending review).
- [x] Wave 03 — model mechanics SVG/DOM components and artifact-backed Home
  panel.
- [x] Wave 04 — scroll and UX integration.
- [x] Wave 05 — read-only review; finisher pending because the cumulative
  worktree contains changes outside this plan's allowlist.

## Hallazgos inesperados

- The existing v2 plan already promised a representative tree, but the current
  artifact contains only tree-depth metadata and feature importance; the tree
  sample is therefore a real remaining implementation item.
- No D3 dependency is present. Adding it would increase the static asset and
  lifecycle surface without being necessary for these four diagrams.
- The MLP report contains architecture and training history but not a
  human-readable per-feature attribution; this plan intentionally does not
  invent one.

## Registro de decisiones del plan

- 2026-10-25 — Proposed native SVG/DOM instead of D3 for the first version:
  the project has no D3 dependency, the diagrams are small and deterministic,
  and avoiding a new browser dependency reduces cache and regression risk.
- 2026-10-25 — Proposed a representative LightGBM tree plus ensemble context,
  not all trees, to preserve truthfulness and readability.
- 2026-10-25 — Proposed explicit limitations beside every model visual so
  motion does not become a misleading explanation of learned internals.
- 2026-10-25 — Accepted highest total split gain as the representative-tree
  selection rule, with tree index as the deterministic tie-breaker.

## Resultados y retrospectiva

The representation artifact includes a deterministic LightGBM tree sample and
explicit MLP layers. `app/web/home/mechanics.js` now consumes that payload in
an optional Home-only panel: Logistic Regression coefficients, the
representative LightGBM tree, and MLP layer dimensions are factual; XGBoost
and CatBoost use clearly labelled conceptual schematics because no fitted
internal representation is materialized for those families. The panel is
keyboard-selectable, collapsed by default, reduced-motion aware, and keeps
UCI outside its DOM and CSS scope. Chromium validation confirmed all five
views render without console errors or 404s at desktop and 390px mobile.

The optional panel now includes a four-step scroll guide with keyboard and
click equivalents. A sticky stage follows the active step and keeps the
artifact-backed model visual visible while the reader moves through inputs,
signals, calculation, and output. The stage remains Home-only and does not
recreate the quantitative Plotly charts. The read-only review is recorded in
`docs/reviews/0039-home-credit-model-mechanics-visualization-review.md` and
the required workflow, static, type, test, and Chromium checks passed.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/index.html
- app/web/home/mechanics.js
- app/web/home/academic.js
- app/web/home/controller.js
- app/web/app.js
- app/web/language.js
- app/web/styles.css
- scripts/materialize_home_credit_model_representation.py
- src/cop/serving/home_credit.py
- tests/integration/test_api.py
- tests/unit/
- docs/plans/0039-home-credit-model-mechanics-visualization.md
- docs/workflows/0039-home-credit-model-mechanics-visualization.yaml
- docs/reviews/0039-home-credit-model-mechanics-visualization-review.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- reports/**
- .venv/**

Expected commit message:

- feat(home-credit): visualize fitted model mechanics
