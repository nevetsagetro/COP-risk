# ExecPlan 0040: Home Credit Optional ML Explainer Lab

## Estado del documento

- Estado: supersedido por `docs/plans/0052-github-pages-portfolio.md` (capa de presentación).
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-25.
- Responsable: `coordinator`.
- Alcance: replace the current redundant Home Credit mechanics walkthrough
  with an optional, request-driven explainer for non-ML readers.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ExecPlans 0038–0039, and the
  verified Home Credit cached artifacts.

This plan supersedes ExecPlan 0039 only for the optional explainer layer. The
existing chapters 01–09 remain the authoritative academic report and keep all
their content, exact metrics, tables, EDA, tuning, validation, policy, and
limitations. UCI remains a separate project.

## Propósito y resultado observable

The current mechanics layer repeats the academic report: it shows more model
metadata, but does not give a non-technical reader a new mental model. The new
experience must therefore be a separate learning tool at the bottom of the
Home Credit page, closed by default and opened only when requested:

```text
Academic report 01–09
        ↓ optional “How does this work?”
Explainer lab: evidence → transformation → model behavior → review policy
```

When opened, a reviewer should learn through different visual questions:

1. **What changes as data moves through the pipeline?**
   One anonymized application card becomes grouped evidence, then a feature
   vector, then a model score. This is a transformation story, not another
   dataset summary.
2. **Why do we split the evidence?**
   A D3 transition allocates the exact cached population into train,
   validation, and closed test gates, then locks each gate to its allowed use.
3. **How do four model families reason differently?**
   The same feature contract travels through weighted signals, sequential tree
   questions, residual correction, and a boosted categorical-aware ensemble.
4. **What do precision and recall mean?**
   Two 100-card illustrations make their different denominators visible, then
   attach each explanation to a real cached validation metric.
5. **Why do folds matter?**
   Fold windows rotate across train, preserving the selection boundary.
6. **What does reviewing the top 10% do?**
   Ranked anonymous cases meet a supported review capacity and expose selected
   rows, captured positives, false positives, and missed positives.
7. **How should a model be chosen?**
   A model comparison keeps threshold metrics and capacity metrics separate so
   the operational objective—not a decorative winner badge—drives discussion.

The visuals must answer these questions with different encodings. Reusing the
same metric cards, coefficients, tree metadata, or learning curve from
chapters 01–09 is not considered a successful implementation.

## Base verificada

Inspected on 2026-10-25 with `pwd`, `git status --short`, `find`, `AGENTS.md`,
`PLANS.md`, ExecPlans 0038–0039, the current frontend, and cached Home Credit
artifacts.

Verified:

- `app/web/index.html` currently places the v2 guided mechanics inside the
  main `journey-panel`, before the academic chapters; this is the source of
  the current duplication and premature visual density.
- `app/web/app.js` uses Plotly for quantitative charts and has no D3 runtime.
- Chapters 01–09 already provide the authoritative academic evidence for EDA,
  feature construction, tuning, neural benchmarking, v3 improvement,
  validation, policy, and conclusion.
- The cached API provides exact split counts, feature groups, ablation,
  iterations, MLP history, validation, capacity, and test closure.
- The model-representation artifact provides fitted Logistic coefficients, a
  representative LightGBM tree, and MLP layer metadata, but those facts should
  be used as source data for new explanatory encodings rather than repeated as
  additional metadata cards.
- No D3 dependency is currently present.
- No browser automation runtime is available in the repository environment;
  visual review remains a separate required gate.

## Alcance

- Move the optional learning experience below the academic conclusion.
- Make it closed by default and render its heavy visuals only after an
  explicit user action.
- Add a small local D3 runtime only for custom explanatory transitions and
  data joins that Plotly does not express well.
- Keep Plotly for existing statistical charts, exact metric comparisons, and
  hoverable analytical evidence.
- Build seven new visual questions with distinct encodings:
  - prediction pipeline;
  - four model lenses;
  - evidence-gate allocation;
  - precision cards;
  - recall cards;
  - capacity queue;
  - model-choice comparison.
- Add narrative annotations, glossary terms, keyboard controls, reduced
  motion, mobile behavior, and a static fallback for every visual.
- Preserve all existing content, technical chapters, model outputs, EDA,
  tuning results, simulator, language toggle, and Home/UCI isolation.

## Fuera de alcance

- Removing or rewriting chapters 01–09.
- Changing model calculations, cached metrics, seeds, splits, thresholds,
  features, or scientific conclusions.
- Running training, scoring, HPO, or EDA in the browser.
- Showing raw records, IDs, predictions, protected attributes, or test data.
- Presenting a teaching diagram as a literal full model explanation.
- Replacing Plotly throughout the application.
- Adding Three.js or 3D graphics; 3D would add complexity without improving
  these 2D statistical concepts.
- Loading D3 from a CDN. The optional explainer must work local-first with a
  pinned local asset or a project-managed static bundle.
- Mixing Home Credit and UCI content or CSS.

## Decisiones

### Aceptadas y aplicables

- The academic chapters remain the source of truth; the explainer is a
  progressive, optional teaching layer.
- The explainer is placed after the conclusion and is closed by default.
- D3 is restricted to the optional custom explanatory visuals; Plotly remains
  responsible for quantitative charts.
- All visual values come from cached Home Credit API evidence.
- The final test remains visually closed and cannot be used by any animation.
- The explainer must remain useful with reduced motion, keyboard interaction,
  or D3 unavailable: visible text and a static SVG/HTML fallback are required.

### Decisiones pendientes

- Whether the local D3 asset is vendored as `app/web/d3.v7.min.js` or built
  from a pinned package during the frontend asset step; no CDN is allowed.
- The exact maximum number of animated tokens in the feature pipeline at
  mobile width.
- Whether the same-input model lens uses one shared animated viewport or three
  synchronized mini-panels after visual review.

### Propuestas de este plan

- Use D3 for SVG data joins, keyed transitions, fold-window movement, queue
  ordering, and evidence-gate state changes.
- Keep each scene to one question, one dominant visual encoding, and one
  conclusion sentence.
- Use a “Reveal explanation” button with `details` semantics rather than
  autoplay or a persistent sticky stage.
- Make animations short, reversible, and manually step-able with previous /
  next controls so scrolling is optional, not a requirement.
- Use a consistent visual grammar:
  - blue = data/evidence flow;
  - purple = model transformation;
  - teal = selected/allowed evidence;
  - amber = limitation or operating choice;
  - gray = closed/unavailable.

## Seguridad y restricciones

- D3 code must receive sanitized cached values and never fetch raw datasets.
- The feature-pipeline animation must use feature families and examples, not
  expose individual customer records.
- The queue animation must use aggregate or explicitly approved anonymized
  evidence only; it must not imply a live lending decision.
- Fold animation must label train-CV selection separately from validation.
- The test gate must remain visibly closed in every completed state.
- All new selectors must use `.home-explainer-*` and never target UCI
  components.
- A D3 load failure must show the same explanatory text and a static fallback,
  never an empty panel.

## Plan de ejecución

### Wave 01 — Learning contract and duplication audit

1. Map every current v2 visual against chapters 01–09.
2. Remove duplicated explanations from the proposed optional layer without
   deleting the authoritative chapters.
3. Define the five non-ML questions, the evidence field for each, the visual
   encoding, and the limitation sentence.
4. Freeze the optional bottom-of-page interaction contract.

### Wave 02 — D3 runtime and cached evidence adapter

1. Add the pinned local D3 asset only if the repository can serve it locally.
2. Add a small adapter that turns the academic API payload into sanitized
   scene data.
3. Add explicit unavailable and no-D3 fallback states.
4. Add tests proving no raw rows, predictions, IDs, or test data reach the
   explainer payload.

### Wave 03 — New explanatory visual scenes

1. Implement the transformation pipeline visual: source card → aggregated
   evidence → feature families → score, with a before/after token count.
2. Implement the evidence-gate animation: exact counts flow into train,
   validation, and closed test, then each gate receives its allowed action.
3. Implement the same-input model-lens visual: one feature token is weighted,
   questioned by a tree, and transformed across layers, with explicit
   schematic labeling.
4. Implement the cross-validation fold rotation: folds move through fit and
   evaluate roles while a cached score distribution accumulates.
5. Implement the ranking queue: probabilities order anonymous cases, capacity
   selects a prefix, and precision/recall interpretations appear beside the
   marker.

### Wave 04 — Optional bottom integration

1. Add a closed-by-default `details` section after chapter 09 Conclusion.
2. Add `+ Explore how the model works` and `Close explainer` controls.
3. Lazy-render D3 only after opening; preserve stable URL fragments and scroll
   position.
4. Ensure the current 01–09 story does not change its layout or chart state.

### Wave 05 — Accessibility, language, and responsive behavior

1. Add English/Spanish copy for every new question and annotation.
2. Provide text summaries, keyboard previous/next controls, focus management,
   reduced-motion completed states, and D3-unavailable fallback.
3. Test narrow layouts without horizontal overflow or clipped annotations.
4. Confirm Home-only classes and no UCI render side effects.

### Wave 06 — Review and closure

1. Run schema, static/API, lint, type, and full regression checks.
2. Perform a browser review after opening the optional explainer, including
   hard refresh, close/reopen, direct fragment, language toggle, reverse
   navigation, reduced motion, and narrow viewport.
3. Record whether every scene teaches a new concept instead of repeating
   chapters 01–09.
4. Leave commit preparation to explicit human authorization.

## Validación y criterios de aceptación

Required commands:

```bash
git diff --check
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
.venv/bin/pytest
.venv/bin/python scripts/validate_workflow.py docs/workflows/0040-home-credit-optional-ml-explainer-lab.yaml
```

Acceptance criteria:

- The explainer is below the conclusion and closed on initial page load.
- Opening it is an explicit user action and does not alter the 01–09 report.
- Each scene answers a different non-ML question and uses a different visual
  encoding from the academic chapters.
- D3 is used only where keyed SVG transitions materially improve explanation;
  Plotly charts remain unchanged.
- The transformation, split-gate, model-lens, fold-rotation, and ranking-queue
  scenes all show cached values and a concise limitation.
- Every scene has a readable static state with reduced motion and no D3.
- Full tests and static checks pass, and the browser review records actual
  interaction behavior rather than inferred correctness.

## Registro de progreso

- [ ] Wave 01 — learning contract and duplication audit.
- [ ] Wave 02 — D3 runtime and evidence adapter.
- [ ] Wave 03 — new explanatory visual scenes.
- [ ] Wave 04 — optional bottom integration.
- [ ] Wave 05 — accessibility, language, and responsive behavior.
- [ ] Wave 06 — review and closure.

## Hallazgos inesperados

- The current mechanics implementation is technically richer but pedagogically
  redundant because it repeats feature, model, neural, and validation facts
  already available in chapters 01–09.
- The optional explainer must not be placed at the top: it would compete with
  the research report and repeat the same evidence before the user asks for it.
- D3 is appropriate for custom transitions and keyed scene state, but not for
  existing quantitative Plotly charts or simple static metadata.

## Registro de decisiones del plan

- 2026-10-25 — Proposed replacing the current mechanics walkthrough as the
  primary explanation with a closed, bottom-of-page optional explainer.
- 2026-10-25 — Proposed D3 only for custom explanatory SVG transitions and
  local-first asset delivery; no CDN or Three.js.
- 2026-10-25 — Proposed five new questions instead of reproducing chapters
  01–09 with different styling.

## Resultados y retrospectiva

The first implementation pass is present locally. The former seven-scene
mechanics walkthrough is no longer invoked from the academic report. A closed
bottom-of-page `details` section now renders five request-driven scenes with
native data-driven SVG and cached Home Credit values. A local D3 bundle was not
added: the repository has no existing D3 asset, and these scenes do not need a
new runtime dependency to provide keyed static visuals and reduced-motion-safe
fallbacks. Plotly remains unchanged for quantitative charts.

Browser interaction review is still pending because this environment has no
browser runtime. Existing academic content, metrics, and UCI markup remain
protected by the integration contract.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/index.html
- app/web/app.js
- app/web/language.js
- app/web/styles.css
- app/web/d3.v7.min.js
- tests/integration/test_api.py
- tests/unit/
- docs/plans/0040-home-credit-optional-ml-explainer-lab.md
- docs/workflows/0040-home-credit-optional-ml-explainer-lab.yaml
- docs/reviews/0040-home-credit-optional-ml-explainer-lab-review.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- reports/**
- .venv/**

Expected commit message:

- feat(home-credit): add optional ML explainer lab
