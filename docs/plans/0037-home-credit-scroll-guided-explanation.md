# ExecPlan 0037: Home Credit Scroll-Guided Explanation

## Estado del documento

- Estado: supersedido por `docs/plans/0052-github-pages-portfolio.md` (capa de presentación).
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-25.
- Responsable: `coordinator`.
- Alcance: una capa guiada de scrollytelling para explicar el flujo de
  desarrollo de Home Credit a personas no técnicas sin eliminar el contenido
  académico existente.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0031, ADR-0032, ADR-0034 y
  el contrato del ExecPlan 0036.

This plan is intentionally separate from the completed Home Credit v3 model
improvement milestone. It proposes a presentation layer only: the browser
replays cached evidence and never trains, tunes, recalculates, or opens test.
UCI remains a separate project and is not included in this narrative.

## Propósito y resultado observable

A non-technical reviewer should be able to follow the actual engineering
sequence by making small scroll movements:

```text
source data
  → engineered features
  → same input, different model families
  → cached tuning trials
  → validation and decision policy
  → bounded conclusion
```

The current academic content, metrics, tables, charts, and technical metadata
remain visible. The new layer adds a guided interpretation around them:

- each scene asks one human-readable question;
- a short explanation states what changed;
- a small scroll movement advances the visual state;
- the relevant existing or cached chart is highlighted;
- a concise conclusion and limitation remain visible;
- `Technical detail` exposes the exact metric, split, seed, or artifact.

The end of the story contains a non-mandatory `+ Follow the model development`
walkthrough. It is an explanation of this project flow, not a statistics
course or a replacement for the existing academic sections.

## Base verificada

Inspected on 2026-10-25 with `pwd`, `git status --short`, `find`, and the
repository documentation and frontend sources.

Verified in the working tree:

- the completed v3 implementation is committed at `d74a99a` on branch
  `feat/home-credit-model-improvement-v3`;
- `app/web/index.html` already contains Home Credit chapters for context, data
  boundary, features, model iterations, MLP challenger, v3 improvement,
  validation, policy, and conclusion;
- `app/web/app.js` already renders cached Plotly evidence and has a
  Home-Credit-only story observer;
- `app/web/styles.css` already contains the story-stage and chart layout
  conventions, including reduced-motion handling;
- `/api/home-credit/academic` exposes cached feature, benchmark, stability,
  resampling, error, calibration, blend, and policy evidence;
- the frontend uses Plotly and no new charting dependency is required;
- the frontend and API contract tests cover Home Credit/UCI separation and
  cached evidence availability;
- the final test is represented as `unopened` and must remain unopened;
- no browser automation runtime is verified in the repository environment, so
  human browser review remains a required acceptance step.

Implementation is in progress on branch `feat/home-credit-scroll-explanation`.
The v3 commit remains the immutable baseline; this branch currently contains
the uncommitted guided-walkthrough changes and this plan.

## Alcance

- Home Credit story markup for scroll-guided scenes.
- Reusable frontend primitives for scene progress, explanatory copy,
  highlighted evidence, and technical detail disclosure.
- Scroll-progress animation using existing browser APIs and CSS/SVG/Plotly
  overlays where appropriate.
- Cached replay of model trials, feature groups, probabilities, thresholds,
  validation, capacity, stability, and error evidence.
- Reduced-motion, keyboard, focus, responsive, loading, and unavailable
  states.
- Static frontend and contract tests for scene order, dataset isolation, and
  cache-only behavior.
- Documentation of the narrative contract and final visual-review findings.

## Fuera de alcance

- Changing model formulas, feature engineering, metrics, thresholds, or
  cached artifacts.
- Training, tuning, calibration, blending, or statistical computation in the
  browser.
- Adding a new model or claiming that a schematic animation is the literal
  learned structure.
- Replacing Plotly, introducing a frontend framework, or adding dependencies
  without a separately accepted decision.
- Changes to UCI routes, UCI charts, UCI language, or UCI simulator behavior.
- Removing current explanations, tables, charts, model cards, limitations, or
  reproducibility metadata.
- Autoplay motion, decorative animation, parallax unrelated to evidence, or
  animation that changes scientific values.
- Production serving, live inference, MLflow, Prefect, deployment, or cloud
  infrastructure.

## Decisiones

### Aceptadas y aplicables

- The browser is a read-only consumer of materialized local evidence.
- Home Credit and UCI must remain separate in routes, DOM scopes, labels, and
  styles.
- Existing Plotly charts remain independent components; scroll orchestration
  must not resize, recreate, or mutate unrelated charts.
- The final test remains closed.
- Technical identifiers and exact values remain available behind progressive
  disclosure.
- Motion must degrade to stable final states for `prefers-reduced-motion` and
  environments without `IntersectionObserver`.

### Decisiones pendientes

- Exact scene copy and the final number of scenes.
- Whether the guided walkthrough is expanded by default or opened explicitly
  at the end of the story.
- Whether the model-family visualizations use CSS/SVG schematics or a static
  Plotly-compatible diagram.
- The exact scroll progress thresholds and mobile composition.
- Whether human browser review will use the existing local server or a
  separately documented preview command.

### Propuestas de este plan

- Use five guided scenes: `Data`, `Features`, `Models`, `Evidence`, and
  `Decision`.
- Use a sticky visual stage with progress-driven state changes and text blocks
  that remain in normal document flow.
- Label model-family illustrations as `Schematic explanation`; only animate
  literal cached values, trials, probabilities, and metrics as factual data.
- Keep the current story unchanged by default and make the full walkthrough an
  explicit `+ Follow the model development` disclosure after the conclusion.
- Use one focused commit per implementation wave, with tests passing before
  each commit and no mixed model/data changes.

## Seguridad y restricciones

- Use only public anonymized or synthetic data already accepted by the
  repository.
- Do not expose raw rows, PII, protected attributes, secrets, or new
  customer-level records to the browser.
- Do not use protected or audit-only attributes as model inputs or visual
  evidence of fairness.
- Do not describe schematic model animations as explanations of individual
  predictions unless the underlying artifact supports that claim.
- Keep all static artifact paths local and fixed; clients must not provide
  arbitrary filesystem paths.
- Avoid unbounded scroll listeners: use a passive listener plus
  `requestAnimationFrame`, or an equivalent bounded progress mechanism.
- Ensure keyboard users can reach the walkthrough controls and skip motion.

## Plan de ejecución

### Wave 01 — Narrative and evidence contract

Define the five-scene story, the human-readable question for each scene, the
controlled change it describes, the exact cached evidence it may reference,
and its limitation. No frontend behavior changes in this wave.

Tasks:

- `HC37-001` (`product`): write the scene storyboard and copy contract.
- `HC37-002` (`data_ml`): map each scene to existing cached fields and verify
  that no new statistical computation is implied.
- `HC37-003` (`reviewer`): review scientific wording, model schematics, and
  Home Credit/UCI boundaries.

Exit criteria: the storyboard answers “what changed, what evidence supports
it, and what remains uncertain” for every scene; pending copy decisions are
recorded rather than silently implemented.

Suggested commit: `docs(home-credit): define scroll explanation contract`

### Wave 02 — Scroll-story component primitives

Implement reusable, dataset-scoped frontend primitives without changing the
existing charts or model logic.

Tasks:

- `HC37-004` (`frontend`): add scene markers, progress state, sticky-stage
  hooks, and a reduced-motion fallback.
- `HC37-005` (`frontend`): add reusable `What changed`, `Result`, `Limitation`,
  and `Technical detail` blocks.
- `HC37-006` (`frontend`): add keyboard/focus/skip controls and responsive
  markup tests.
- `HC37-007` (`reviewer`): read-only review of DOM scope and chart isolation.

Exit criteria: a scene can be advanced by small scroll movements, stopped,
reversed, skipped, or rendered directly at its final state; UCI is untouched;
existing Plotly instances remain independent.

Suggested commit: `feat(frontend): add scroll explanation primitives`

### Wave 03 — Data, features, and model scenes

Build the first three guided scenes using cached evidence and clearly marked
schematics.

Tasks:

- `HC37-008` (`frontend`): implement `Data → Features` transformation with
  existing feature groups and audit-only boundary.
- `HC37-009` (`frontend`): implement the same-input comparison for Logistic
  Regression, LightGBM, and MLP schematic explanations.
- `HC37-010` (`frontend`): replay cached tuning trials as a controlled
  parameter/evidence sequence; do not run Optuna.
- `HC37-011` (`reviewer`): verify that animations do not imply literal tree,
  coefficient, or neural internals unsupported by artifacts.

Exit criteria: the user can see what changes between raw data, engineered
features, model families, and trials; exact values and technical details are
still accessible.

Suggested commit: `feat(frontend): add cached model development scenes`

### Wave 04 — Evidence and decision scenes

Connect threshold, validation, calibration, capacity, stability, resampling,
error, and conclusion evidence into the final two guided scenes.

Tasks:

- `HC37-012` (`frontend`): animate score ordering and threshold movement using
  existing cached policy values.
- `HC37-013` (`frontend`): connect validation, calibration, stability, and
  resampling evidence with explicit split labels.
- `HC37-014` (`frontend`): connect error/segment analysis and bounded final
  conclusion without presenting a production recommendation.
- `HC37-015` (`data_ml`): review every displayed number against its cached
  report and test boundary.

Exit criteria: the story demonstrates the full path from candidate selection to
decision quality, including rejected or limited findings; no chart or metric
is recomputed at runtime.

Suggested commit: `feat(frontend): add evidence and decision walkthrough`

### Wave 05 — Integration, accessibility, and regression protection

Integrate the walkthrough as a non-mandatory `+ Follow the model development`
section after the current conclusion and protect the existing experience.

Tasks:

- `HC37-016` (`frontend`): add the final disclosure, navigation, and mobile
  layout while preserving the existing story as the default route.
- `HC37-017` (`frontend`): add static/API contract tests for scene order,
  cached-only rendering, exact chart IDs, and Home/UCI isolation.
- `HC37-018` (`reviewer`): perform read-only visual and interaction review at
  desktop, narrow, hard-refresh, keyboard, and reduced-motion states.

Exit criteria: the walkthrough is optional, understandable without technical
background, academically precise, and does not regress existing Home Credit or
UCI behavior.

Suggested commit: `test(frontend): protect scroll explanation regressions`

### Wave 06 — Validation and milestone closure

Run fixed validations, record human-review results, and prepare the plan for
closure. The finisher does not create a commit automatically.

Tasks:

- `HC37-019` (`coordinator`): run frontend/API and repository validations.
- `HC37-020` (`reviewer`): confirm no scientific, accessibility, or dataset
  boundary regression.
- `HC37-021` (`milestone_finisher`): validate the allowlist and prepare the
  closure report.

Exit criteria: all wave acceptance criteria have evidence; the plan records
browser limitations or unresolved risks; a human can review the app locally.

Suggested commit: `docs(frontend): close scroll explanation milestone`

## Política de commits

- Work on a dedicated branch from the committed v3 baseline:
  `feat/home-credit-scroll-explanation`.
- One focused commit per wave; do not mix data/model changes with frontend
  presentation changes.
- Before each commit run the wave-specific tests and `git diff --check`.
- Stage only paths in the active wave allowlist; never use `git add .`.
- Commit messages use imperative Conventional Commit format and reference the
  wave in the body when useful.
- Do not push or open a PR unless explicitly requested.
- If a wave fails review, fix it in a follow-up commit rather than amending a
  previously reviewed commit.

## Validación y criterios de aceptación

Focused checks during implementation:

```bash
.venv/bin/pytest -q tests/integration/test_api.py
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
git diff --check
```

Final checks:

```bash
.venv/bin/python scripts/validate_workflow.py \
  docs/workflows/0037-home-credit-scroll-guided-explanation.yaml
.venv/bin/pytest -q
.venv/bin/python scripts/finish_milestone.py \
  --plan docs/plans/0037-home-credit-scroll-guided-explanation.md --check
```

Human review must verify:

- small scroll movements advance the intended scene and do not autoplay;
- reverse scrolling restores prior states;
- `Skip walkthrough` and reduced-motion show the stable final state;
- existing Plotly charts remain readable and independently resizable;
- hard refresh preserves Home/UCI selection and does not show stale evidence;
- the walkthrough never displays unavailable data as if it were computed;
- exact values, split labels, limitations, and technical details remain
  accessible;
- no UCI content appears inside the Home Credit walkthrough.

## Registro de progreso

- [x] Wave 01 — narrative and evidence contract; implemented in this plan,
  review pending.
- [x] Wave 02 — scroll-story component primitives; implementation complete,
  validation pending.
- [x] Wave 03 — data, features, and model scenes; implementation complete,
  validation pending.
- [x] Wave 04 — evidence and decision scenes; implementation complete,
  validation pending.
- [x] Wave 05 — integration, accessibility, and regression protection;
  implementation complete, human browser review pending.
- [ ] Wave 06 — validation and milestone closure.

## Hallazgos inesperados

- The current story already contains the required cached evidence, so this
  plan does not require new model runs or new datasets.
- The existing story uses IntersectionObserver for chapter visibility; a
  scroll-progress mechanism must be added without replacing that observer or
  changing chart lifecycle behavior.
- Model-family animations are explanatory metaphors unless backed by literal
  learned artifacts; this distinction must remain visible in the UI.
- Browser automation is not currently verified in the local environment;
  human review is therefore a required acceptance gate.

## Registro de decisiones del plan

- 2026-10-25 — Proposed a separate plan so the completed v3 model milestone
  remains immutable and auditable.
- 2026-10-25 — Chose progressive disclosure at the end of the existing story
  instead of replacing or shortening the academic narrative.
- 2026-10-25 — Chose cached replay for all factual animation states so browser
  interaction cannot alter scientific results or CPU usage.
- 2026-10-25 — Kept model-family visuals explicitly schematic until a future
  artifact contract proves literal internal visualizations are justified.

## Resultados y retrospectiva

The first implementation pass is complete: the optional walkthrough is
rendered from the existing academic payload, uses scroll-progress states,
supports skip/reduced-motion behavior, and keeps the current charts and UCI
panel outside its DOM scope. Validation completed on 2026-10-25 with the
workflow validator, Ruff, mypy, `git diff --check`, focused API/frontend tests
(`9 passed`), and the full repository suite (`155 passed`). The local server
also returned Home Credit HTML, JS, and academic payloads with
`v3_model_improvement.status=available` and `test_status=unopened`. Human
browser review remains before closure because no Chromium/Node automation is
available in this environment.

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0037-home-credit-scroll-guided-explanation.md
- docs/workflows/0037-home-credit-scroll-guided-explanation.yaml
- docs/reviews/0037-home-credit-scroll-guided-explanation-review.md
- app/web/index.html
- app/web/app.js
- app/web/language.js
- app/web/styles.css
- tests/integration/test_api.py
- tests/unit/
- README.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- .venv/**
- .git/**

Expected commit message:

- `feat(frontend): add scroll-guided Home Credit explanation`
