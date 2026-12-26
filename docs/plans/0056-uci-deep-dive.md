# ExecPlan 0056: UCI technical deep dive

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-12-26.
- Última actualización: 2026-12-26.
- Responsable: `coordinator`.
- Alcance: accuracy, conclusions, length and Spanish of the UCI deep dive.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0035, the audit accepted by
  the owner on 2026-12-26. Builds on ExecPlan 0055.

## Propósito y resultado observable

An ML reviewer opens the deep dive and first reads what the evidence supports
and what it does not, then finds every metric, chart and method behind it, in
English or Spanish.

## Base verificada

Inspection on 2026-12-26 of `main` at `bfb2a15`:

- ROC-AUC, average precision and Brier recalculated from the saved validation
  predictions match the page.
- The model search reports the test as unopened, but its claim is consumed.
- The search tunes a LightGBM that no other panel uses, and this is not said.
- Logistic Regression shows 0% precision at 0.90, where it raises no alerts.
- Plotly 3 ignores axis titles written as plain strings, so none is visible.
- The UCI test set was read more than once: two baseline runs on 2026-08-02
  with the same model configuration and identical scores, and a challenger with
  derived features on 2026-10-24.
- The section is about 7,900 px tall at 1280 px and mostly English in Spanish.

## Alcance

UCI serving evidence and its static export, the UCI deep dive in `app/web/`,
the asset list in `src/cop/api.py`, tests, the UCI model card, `CHANGELOG.md`,
this plan and its review.

## Fuera de alcance

Training, tuning, opening the test set, the 0.25 alert line used by the story,
Home Credit (its charts also miss their axis titles), and dependencies.

## Decisiones

- Aceptadas aplicables: committed aggregates only (ADR-0035).
- Pendientes: no final gate, winner or champion is declared here.
- Propuestas: none.

## Seguridad y restricciones

Only aggregates from the pinned run are published. Test results are read from
the frozen report; nothing is evaluated again. The page says the test set was
opened more than once.

## Plan de ejecución

1. Evidence: test metrics, no-skill references, paired interval for the model
   gap, recorded test status and undefined precision; new static export.
2. Page: findings first, then metrics, methods, model search, charts,
   threshold and capacity; EN/ES copy; collapsed trial table; axis titles.
3. Tests, gates, independent read-only review and closure.

## Validación y criterios de aceptación

- `ruff check`, `ruff format --check`, `mypy` and `pytest` pass, and
  `export_static_evidence.py --check` reports a current export.
- Every result in the text is calculated from the evidence in the browser. The
  fixed set-up (trees, folds, trials, test openings) is written by hand.
- No untranslated text in Spanish, apart from established ML terms.
- No horizontal scroll from 320 px; the section is clearly shorter.
- The story above and Home Credit render as before, except the shared footer,
  which no longer says that both final tests were used once.

## Registro de progreso

- 2026-12-26 — Implementation, tests and browser checks: completado.
- 2026-12-26 — Independent review, fixes and closure: completado.

## Hallazgos inesperados

- The repeated use of the test set was found while preparing its results.

## Registro de decisiones del plan

- 2026-12-26: the story keeps the 0.25 line; the deep dive explains that it was
  chosen on validation data.
- 2026-12-26: test results are shown as a consistency check, not as an
  untouched holdout.

## Resultados y retrospectiva

- `ruff`, `mypy`, the full `pytest` suite (259 tests) and the export check
  pass. The section went from about 7,860 to 5,090 px at 1280 px.
- The independent review confirmed every published figure. Its two medium and
  eight low findings are fixed: `docs/reviews/0056-uci-deep-dive-review.md`.
- Remaining risks: no test runs the JavaScript; the seven second sweep has no
  pause button, although moving the slider or choosing a preset stops it; and
  Home Credit charts still miss their axis titles.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/
- src/cop/api.py
- src/cop/serving/academic.py
- static-evidence/
- tests/
- docs/model-card-uci-baseline.md
- docs/plans/0056-uci-deep-dive.md
- docs/reviews/0056-uci-deep-dive-review.md
- CHANGELOG.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- _site/**
- reports/**

Expected commit message:

- docs(uci): close the deep dive milestone
