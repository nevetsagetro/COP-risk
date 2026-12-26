# ExecPlan 0055: UCI case study

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-12-26.
- Última actualización: 2026-12-26.
- Responsable: `coordinator`.
- Alcance: UCI top section, animation introduction, and a closing reflection.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0035, owner design feedback of
  2026-12-26. Builds on ExecPlan 0054.

## Propósito y resultado observable

The UCI page reads as a portfolio case study: does the model help, what happens
when the decision changes, what was learned, and how it was validated.

## Base verificada

Inspection on 2026-12-26 of the built site in headless Chromium: the right side
of the UCI top section was empty, the animation had no business context, and
the deep dive followed it directly. The branch starts from
`feat/uci-client-groups`.

## Alcance

UCI markup, scripts, styles and copy in `app/web/`, the asset list in
`src/cop/api.py`, tests, `CHANGELOG.md`, this plan and its review.

## Fuera de alcance

Home Credit, header navigation, the design of the three headline figures, the
technical deep dive, evidence files, models and dependencies.

## Decisiones

- Aceptadas aplicables: committed aggregates only (ADR-0035).
- Pendientes: none are resolved here. "What I'd test next" states intent;
  no fairness evaluation or monitoring is claimed.
- Propuestas: none.

## Seguridad y restricciones

Aggregate validation evidence only. "Not approved for real credit decisions"
and the validation notes stay visible. The early support scenario is introduced
as imaginary.

## Plan de ejecución

1. Top section: two columns (55/45) with the random and model comparison.
2. Animation: business context, dot guide and a live total of flagged clients.
3. Reflection: two rows of two unboxed blocks, findings first and judgment
   second, separated by one line.
4. Spacing, tests, gates, independent read-only review and closure.

## Validación y criterios de aceptación

- `ruff check`, `ruff format --check`, `mypy` and `pytest` pass.
- About 2 of 10 and 7 of 10, and 26, 68 and 12 flagged, come from the evidence.
- No horizontal scroll from 320 px; no height change during playback.
- Home Credit renders as before.

## Registro de progreso

- 2026-12-26 — Implementation, tests and browser checks: completado.
- 2026-12-26 — Independent review (two passes), fixes and closure: completado.

## Hallazgos inesperados

- Rounded to ten clients, 7 against 2 suggests 3.5×, while the measured lift is
  3.1×. The comparison says "about" and notes the rounding.

## Registro de decisiones del plan

- 2026-12-26: identified clients are green in the comparison too, so green
  means the same thing across the page.
- 2026-12-26: at the owner's request the reflection became a two by two layout.
  Its two findings are new to the page: 74% of the riskiest 5% missed a payment
  against 47% of the riskiest 30%, and about 1 in 6 of the extra alerts in
  Catch more was right, against 1 in 2 at Balanced.

## Resultados y retrospectiva

- `ruff`, `mypy` and the full `pytest` suite (254 tests) pass. Home Credit
  renders pixel-identical to `origin/main` in English at 1280 and 390 px.
- The independent review ended with "ready to close" on its second pass. Its
  medium finding and all but one low finding are fixed:
  `docs/reviews/0055-uci-case-study-review.md`.
- Remaining risks: no test runs the JavaScript, and after a failed load the
  page must be reloaded to retry.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/
- src/cop/api.py
- tests/
- docs/plans/0055-uci-case-study.md
- docs/reviews/0055-uci-case-study-review.md
- CHANGELOG.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- _site/**
- reports/**

Expected commit message:

- docs(uci): close the case study milestone
