# ExecPlan 0038: Home Credit Scroll Deep Dive v2

## Estado del documento

- Estado: supersedido por `docs/plans/0052-github-pages-portfolio.md` (capa de presentación).
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-25.
- Responsable: `coordinator`.
- Alcance: replace the first scroll-guided Home Credit walkthrough with a
  clearer, always-oriented workflow and a factual ML deep-dive layer.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ExecPlan 0037, ADR-0031,
  ADR-0032 y ADR-0034.

This plan supersedes the presentation approach proposed in ExecPlan 0037 only
for the guided walkthrough layer. It does not supersede the Home Credit v3
model milestone, change cached artifacts, or alter the UCI project.

## Propósito y resultado observable

The first viewport of the Home Credit walkthrough must make the complete
engineering workflow understandable before the user scrolls:

```text
data boundary → feature construction → candidate training → model selection
              → neural challenger → validation → bounded review policy
```

Small scroll movements should advance one controlled step within the current
stage. The user should always be able to answer:

- where they are in the workflow;
- what changed at this step;
- which cached evidence supports the change;
- what the model is learning or being compared on;
- what the evidence does not prove.

The ML deep dive must separate explanatory schematics from factual results:

- a schematic explains the role of Logistic Regression, LightGBM, and MLP;
- cached charts show feature ablation, trial selection, validation, and the
  MLP learning curve;
- no animation claims to reveal literal learned coefficients, tree splits, or
  neural weights unless a corresponding artifact exists.

The real representation path is model-specific:

- Logistic Regression: materialized encoded feature names and fitted
  coefficients, shown as signed standardized contributions at the global model
  level.
- LightGBM: materialized booster metadata, tree count/depth/leaf structure,
  and gain/split importance for the fitted ensemble; a single tree is shown
  only as a structural sample, never as the whole model.
- MLP: materialized architecture, layer dimensions, parameter count,
  activation/dropout configuration, and cached learning history. Individual
  weights are not presented as human explanations; per-case attribution needs
  a separate offline attribution artifact.

This keeps “real representation” distinct from “human interpretation.” A
coefficient, split gain, or neural weight is a fitted model artifact, not a
causal explanation. Per-case explanations may be added only through a
versioned offline attribution report with its own validation and privacy gate.

Chart animation is useful when it makes the analytical operation visible. In
this plan, animation is an explanatory state transition, not decoration:

- bars or points enter in the same order as the workflow step they represent;
- a feature-family comparison first shows the baseline, then reveals the
  challenger delta;
- candidate trials appear before the selected point is highlighted;
- the MLP curve reveals epochs progressively, then marks the best internal
  holdout epoch and the separate validation result;
- policy points move along the capacity axis only when the narrative explains
  the precision/recall trade-off.

Every animated chart must remain truthful at rest, on reverse scroll, after a
hard refresh, and with reduced motion enabled. Exact values must be available
through hover, labels, or adjacent text.

The existing technical story, tables, metrics, limitations, and exact values
remain available. The new walkthrough is a clearer guided layer, not a
replacement for the academic report.

## Base verificada

Inspected on 2026-10-25 with `pwd`, `git status --short`, `find`, the
repository documentation, ExecPlan 0037, the current frontend, and cached
reports.

Verified in the working tree:

- ExecPlan 0037 exists and its implementation is uncommitted on branch
  `feat/home-credit-scroll-explanation`.
- `app/web/index.html` places the current walkthrough after the Home Credit
  story inside an optional `<details>` disclosure.
- `app/web/app.js` renders five scenes with CSS/SVG-like schematics, a global
  scroll listener, threshold-based visual states, and a small continuous
  progress bar.
- `app/web/styles.css` provides sticky scene stages and responsive rules, but
  the current walkthrough does not establish the full workflow at its start.
- `/api/home-credit/academic` is designed to serve cached evidence only.
- `runs/home-credit-static-v2/deep-learning/deep-learning-results.json`
  contains an 11-step learning curve, best epoch, early-stopping split,
  parameter count, and validation metrics.
- `runs/home-credit-static-v2/feature-ablation-results.json` contains the
  baseline/challenger feature contract and ablation results.
- `runs/home-credit-static-v3/model-benchmark-v3.json` contains model trial
  history, train-CV evidence, validation evidence, search metadata, and
  human-readable findings.
- `runs/home-credit-static-v3/decision-quality-v3.json`,
  `ensemble-v3.json`, `error-analysis-v3.json`, and `stability-v3.json` contain
  cached decision-quality and robustness evidence.
- The final test remains `unopened` and must remain closed.
- No browser automation runtime is verified in the repository environment;
  human browser review remains mandatory for visual and interaction claims.

The v2 implementation is now present in the working tree: it adds the visible
Home Credit workflow spine, reversible scene state, cached Plotly reveals, and
an artifact-backed representation payload. Browser rendering still requires
human visual review before milestone closure.

## Alcance

- Home Credit-only walkthrough information architecture and entry point.
- A persistent workflow spine visible from the first viewport.
- Scroll-driven scene progression with explicit stage and substep state.
- A factual ML deep-dive composition using existing cached evidence.
- Scroll-controlled chart animations that reveal analytical operations in a
  deterministic order and settle on the complete static chart.
- Separate schematic and evidence regions with clear labels.
- Artifact-backed model representation panels for Logistic Regression,
  LightGBM, and the MLP, with global versus per-case interpretation clearly
  separated.
- Cached Plotly charts for learning history, trial selection, ablation,
  validation, and policy interpretation where the artifact supports them.
- Human-readable annotations, metric definitions, split labels, limitations,
  unavailable states, keyboard access, reduced motion, and responsive layout.
- Static/API contract tests and documentation for Home Credit/UCI isolation.

## Fuera de alcance

- Retraining, retuning, recalibration, new datasets, or new model artifacts.
- Live extraction of coefficients, trees, weights, or attributions in the
  browser.
- Changing model formulas, features, thresholds, metrics, seeds, or cached
  experiment results.
- Exposing raw rows, PII, protected attributes, or audit-only inputs.
- Presenting schematic model diagrams as literal explanations of learned
  internals.
- Mixing UCI content, routes, language copy, charts, or CSS selectors with
  Home Credit.
- Replacing Plotly or introducing a frontend framework or dependency.
- Autoplay, decorative parallax, motion without evidence, or hidden essential
  information.
- Production serving, MLflow, Prefect, deployment, or cloud infrastructure.

## Decisiones

### Aceptadas y aplicables

- The browser remains a read-only consumer of materialized local evidence.
- Home Credit and UCI remain separate in DOM scopes, routes, copy, and styles.
- Existing Plotly charts remain independent components and are not recreated
  by the scroll controller.
- The final test remains closed.
- The technical report remains the source of exact values; the walkthrough
  adds interpretation and controlled emphasis.
- Chart motion may reveal, emphasize, or connect cached values, but may not
  invent intermediate observations or alter statistical meaning.
- All factual animation states must be derived from the academic API payload.
- `prefers-reduced-motion`, keyboard navigation, and direct fragment access
  must resolve to a stable readable state.

### Decisiones pendientes

- Whether the walkthrough replaces the current optional disclosure or becomes
  a dedicated Home Credit subview alongside the technical story.
- Exact number of scenes and substeps after the content contract review.
- Whether the factual deep-dive charts use Plotly small multiples or a
  composed SVG/HTML figure around Plotly plots.
- The final responsive breakpoint behavior for the sticky workflow spine.

### Propuestas de este plan

- Make the walkthrough a visible Home Credit section with a compact “Start
  here” header; do not hide the orientation layer behind a collapsed details
  element.
- Use a fixed/sticky workflow spine with seven numbered stages and a separate
  active substep indicator.
- Use one coherent scene structure: `Question → Change → Evidence → Limit`.
- Use chart animation as a narrative grammar:
  `baseline → change → comparison → selected evidence → limitation`.
- Make the ML deep dive a paired factual figure:
  `candidate selection` (CV AP ± fold variation and validation AP) plus
  `training history` (train loss and internal holdout AP in separate panels,
  with best epoch and early stopping annotated).
- Keep model-family diagrams explicitly schematic and place them beside, not
  instead of, the factual charts.
- Animate Plotly traces through controlled visibility or precomputed frames;
  never run training or recompute metrics in the browser.
- Drive continuous progress with `requestAnimationFrame`; use discrete state
  changes only for narrative milestones and model selection markers.
- Preserve one focused commit per wave and never stage with `git add .`.

## Seguridad y restricciones

- Use only existing public anonymized Home Credit artifacts.
- Do not expose raw application records or create new browser-side samples.
- Do not use protected or audit-only attributes as model inputs or evidence.
- Do not infer causal explanations from feature ablations or correlations.
- Mark learning-curve holdout as `train-internal holdout`, not validation.
- Mark validation as a post-selection check and test as closed.
- Keep unavailable cached evidence visibly unavailable; never synthesize data.
- Use explicit Home Credit class names such as `.home-guided-v2-*` to prevent
  CSS collisions with UCI components.
- Avoid unbounded scroll work: passive listeners plus one scheduled animation
  frame, with cleanup on re-render and tab changes.
- Keep all charts independently resizeable and avoid measuring one chart to
  set another chart's height.

## Plan de ejecución

### Wave 01 — Workflow narrative and evidence contract

Define the new story from first viewport to conclusion before touching the
frontend. Replace the vague five-scene model with an explicit stage/substep
contract and map every factual statement to cached fields.

Tasks:

- `HC38-001` (`coordinator`): write the seven-stage storyboard with one
  question, controlled change, evidence, and limitation per stage.
- `HC38-002` (`data_ml`): map trial history, ablation, validation, MLP
  learning curve, stability, calibration, errors, and policy fields to the
  storyboard; record unavailable fields and terminology boundaries.
- `HC38-003` (`reviewer`): review the narrative for ML correctness, leakage
  boundaries, test closure, and Home Credit/UCI separation.

Exit criteria: a reviewer can trace each visual claim to an existing cached
field, and the first viewport explicitly shows the whole workflow.

Suggested commit: `docs(home-credit): define scroll deep-dive v2 contract`

### Wave 02 — Orientation spine and scene state machine

Replace the current optional, weakly oriented interaction with a persistent
workflow spine and deterministic scene/substep state.

Tasks:

- `HC38-004` (`frontend`): implement the Home Credit-only workflow spine,
  stage labels, active state, progress semantics, and direct fragment support.
- `HC38-005` (`frontend`): implement scene state transitions that advance and
  reverse from small scroll movements without autoplay or chart recreation.
- `HC38-006` (`frontend`): preserve keyboard, skip, reduced-motion, loading,
  unavailable, and responsive states.
- `HC38-007` (`reviewer`): inspect DOM scoping, focus order, chart lifecycle,
  and hard-refresh behavior read-only.

Exit criteria: a reviewer sees the entire workflow immediately, knows the
active stage at all times, and can navigate forward/backward without losing
the technical story or UCI panel.

Suggested commit: `feat(frontend): add Home Credit workflow spine`

### Wave 03 — Factual ML deep-dive visuals

Build the visual explanation of model development from cached evidence rather
than relying on generic model glyphs.

Tasks:

- `HC38-008` (`frontend`): build the `input → feature vector → candidate`
  explanatory figure and label all model-family diagrams as schematic.
- `HC38-009` (`frontend`): add the candidate-selection chart showing train-CV
  AP, fold variation, selected marker, and validation AP with a clear split
  boundary and human-readable annotation. Reveal trials first, then the
  selected candidate, then the validation check.
- `HC38-010` (`frontend`): add the MLP training-history chart as separate
  loss/AP panels with best epoch, internal holdout, validation point, and
  early-stopping explanation. Reveal epochs progressively and settle on the
  complete cached curve.
- `HC38-011` (`frontend`): add feature-ablation and model-improvement links
  so the user can see the baseline first, then what changed before tuning and
  what did not improve.
- `HC38-012` (`data_ml`): materialize a versioned model-representation report
  from the existing fitted artifacts: Logistic Regression coefficients,
  LightGBM gain/split metadata and bounded tree structure, and MLP architecture
  metadata. Do not expose raw rows or full opaque weight dumps.
- `HC38-013` (`frontend`): render the artifact-backed representation panels
  and connect their chart animations to the corresponding deep-dive step.
- `HC38-014` (`data_ml`): verify every chart value, denominator, split label,
  fitted-artifact field, and terminology against the cached reports.
- `HC38-015` (`reviewer`): review whether the visual language distinguishes
  schematic intuition from measured evidence and avoids false interpretability
  claims.

Exit criteria: the deep dive explains how an ML engineer compares candidates,
reads learning behavior, selects on train-CV, and checks validation using
actual cached values.

Suggested commit: `feat(frontend): add cached Home Credit ML deep dive`

### Wave 04 — Evidence-to-decision continuation

Connect the deep dive to validation, robustness, and bounded review policy so
the narrative does not stop at a model score.

Tasks:

- `HC38-016` (`frontend`): connect validation, calibration, seed stability,
  resampling, and ensemble findings with explicit evidence roles.
- `HC38-017` (`frontend`): connect capacity, errors, and permitted segment
  summaries to a bounded academic conclusion.
- `HC38-018` (`frontend`): add “what changed / what we learned / what remains
  unknown” annotations at each transition.
- `HC38-019` (`data_ml`): audit the complete visual sequence against test
  closure and the cached report versions.
- `HC38-020` (`reviewer`): check that no ranking, calibration, or policy result
  is presented as an automatic production recommendation.

Exit criteria: the user can follow the whole engineering loop from source
data through decision quality, including negative findings and limitations.

Suggested commit: `feat(frontend): connect Home Credit evidence to policy`

### Wave 05 — Regression, accessibility, and visual integration

Protect the existing academic application while integrating the new story.

Tasks:

- `HC38-021` (`frontend`): add static/API contract tests for stage order,
  cached-only rendering, deep-dive chart IDs, unavailable states, and UCI
  isolation.
- `HC38-022` (`frontend`): refine responsive layout, chart sizing, focus
  visibility, keyboard controls, and reduced-motion final states.
- `HC38-023` (`reviewer`): perform read-only desktop, narrow viewport,
  hard-refresh, language toggle, reduced-motion, and direct-fragment review.

Exit criteria: no existing Home Credit or UCI chart, simulator, explanation,
or metric regresses, and the walkthrough remains readable without motion.

Suggested commit: `test(frontend): protect Home Credit deep-dive regressions`

### Wave 06 — Validation and milestone closure

Run repository validations and prepare a reviewable commit without creating a
commit automatically.

Tasks:

- `HC38-024` (`coordinator`): update README, plan progress, and review notes
  with verified behavior only.
- `HC38-025` (`reviewer`): complete the scientific and product read-only
  review; record unresolved risks rather than hiding them.
- `HC38-026` (`milestone_finisher`): validate the allowlist and run fixed
  repository checks through `scripts/finish_milestone.py --check`.

Exit criteria: every wave has evidence, the plan records human-review status,
the final test is still unopened, and the branch is ready for explicit human
commit authorization.

Suggested commit: `docs(frontend): close Home Credit deep-dive milestone`

## Validación y criterios de aceptación

Focused checks during implementation:

```bash
.venv/bin/pytest -q tests/integration/test_api.py tests/unit/test_validate_workflow.py
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
git diff --check
```

Workflow validation:

```bash
.venv/bin/python scripts/validate_workflow.py \
  docs/workflows/0038-home-credit-scroll-deep-dive-v2.yaml
```

Final closure:

```bash
.venv/bin/pytest -q
.venv/bin/python scripts/finish_milestone.py \
  --plan docs/plans/0038-home-credit-scroll-deep-dive-v2.md --check
```

Human review must verify:

- the full workflow is visible before the first scroll movement;
- every small scroll movement produces a legible state change;
- reverse scrolling restores the prior state;
- the candidate-selection chart explains CV versus validation;
- the MLP chart explains epoch, loss, internal holdout AP, best epoch, and
  why validation is separate;
- chart animation reveals baseline, change, comparison, selection, and
  limitation in that order without changing any values;
- reverse scrolling, hard refresh, reduced motion, and direct final-state
  rendering leave every chart complete and readable;
- fitted coefficients, booster metadata, and MLP architecture shown in the
  deep dive match the offline representation artifact;
- the UI never calls joblib, LightGBM, PyTorch, SHAP, or model training code;
- schematic model diagrams are clearly marked and never imply literal
  coefficients, tree splits, or neural weights;
- UCI content remains absent from the Home Credit walkthrough;
- hard refresh, language toggle, narrow layout, keyboard, and reduced motion
  preserve readable content;
- exact values and unavailable states remain truthful;
- final test remains shown as closed/unopened.

## Registro de progreso

- [x] Wave 01 — workflow narrative and evidence contract.
- [x] Wave 02 — orientation spine and scene state machine (implementation pending visual review).
- [x] Wave 03 — factual ML deep-dive visuals (implementation pending scientific and visual review).
- [ ] Wave 04 — evidence-to-decision continuation.
- [ ] Wave 05 — regression, accessibility, and visual integration.
- [ ] Wave 06 — validation and milestone closure.

## Hallazgos inesperados

- The current walkthrough is optional and begins after the technical story;
  this is the main reason it does not orient the reviewer from the beginning.
- The current model visual is mostly schematic even though the API already
  exposes factual trial and learning-curve evidence.
- The MLP report contains a learning curve with two different quantities;
  separate panels are preferable to a dual-axis chart for readability.
- The repository has no verified browser automation runtime, so interaction
  and visual acceptance cannot be proven by static tests alone.

## Registro de decisiones del plan

- 2026-10-25 — Proposed a separate v2 plan instead of silently expanding
  ExecPlan 0037, because the information architecture and evidence hierarchy
  need to change, not only the animation timing.
- 2026-10-25 — Chose a persistent workflow spine so the user knows the full
  process before scrolling.
- 2026-10-25 — Chose separate factual learning-curve panels to avoid mixing
  loss and AP on one visually ambiguous scale.
- 2026-10-25 — Kept schematic model-family diagrams as explanatory metaphors
  until literal model-internal artifact contracts exist.

## Resultados y retrospectiva

The existing technical story remains the stable primary presentation. The
artifact-backed model mechanics panel is now implemented separately at the
end of the Home Credit story, so it does not replace or destabilize the
academic chapters. The panel provides factual Logistic Regression, LightGBM,
and MLP views plus explicitly schematic XGBoost/CatBoost views. The broader
always-oriented scroll-deep-dive replacement described by this plan remains
unclosed and is not claimed as implemented.

## Version-control allowlist

Tracked files or directories allowed:

- README.md
- app/web/index.html
- app/web/app.js
- app/web/language.js
- app/web/styles.css
- tests/integration/test_api.py
- tests/unit/
- scripts/materialize_home_credit_model_representation.py
- src/cop/serving/home_credit.py
- docs/plans/0038-home-credit-scroll-deep-dive-v2.md
- docs/reviews/0038-home-credit-scroll-deep-dive-v2-review.md
- docs/workflows/0038-home-credit-scroll-deep-dive-v2.yaml

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- .venv/**
- .git/**

Expected commit message:

- feat(frontend): implement Home Credit scroll deep dive v2
