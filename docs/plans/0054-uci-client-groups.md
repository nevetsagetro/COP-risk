# ExecPlan 0054: UCI client groups

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-12-26.
- Última actualización: 2026-12-26.
- Responsable: `coordinator`.
- Alcance: the `#uci-decision` section of the UCI view only.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0035, owner design feedback of
  2026-12-26. Supersedes the alert line component of ExecPlan 0053.

## Propósito y resultado observable

A visitor understands within five seconds, without clicking, that flagging more
clients finds more missed payments and causes more false alarms.

## Base verificada

Inspection on 2026-12-26 with `git status`, `git log`, `grep` and headless
Chromium. The alert line section was 1,098 px tall at 1280 px and 1,544 px at
390 px. The fixes in `fix/uci-review-findings` were not in `main`, so this work
starts from that branch.

## Alcance

`app/web/uci/client-groups.js` (replaces `alert-line.js`), its markup, styles
and asset entry, tests, `CHANGELOG.md` and this plan.

## Fuera de alcance

Navigation, hero, headline metrics, dataset switcher, technical deep dive, Home
Credit, evidence files, models and dependencies.

## Decisiones

- Aceptadas aplicables: committed aggregates only (ADR-0035).
- Pendientes: none are resolved here. The scenarios are an explanation, not an
  operating threshold.
- Propuestas: none.

## Seguridad y restricciones

Aggregate validation evidence only. The validation note and "Not approved for
real credit decisions" stay visible.

## Plan de ejecución

1. Replace the component with two groups of fixed, equal dots.
2. Remove the alert line, legend, metric cards, badges and callout.
3. Update tests, changelog and asset versions; run all gates.
4. Independent read-only review, fixes, and closure with the finisher.

## Validación y criterios de aceptación

- `ruff check`, `ruff format --check`, `mypy` and `pytest` pass.
- Counts from the cached sweep: 20 of 22 and 48 of 78, 13 and 13, 8 and 4.
- Side by side on desktop, stacked on narrow screens, no horizontal scroll.
- About 40% shorter than the alert line section.
- Autoplay: Balanced, Catch more, Be selective, Balanced; 4 s each; stops.

## Registro de progreso

- 2026-12-26 — Component, tests and browser checks: completado.
- 2026-12-26 — Independent review, fixes and closure: completado.

## Hallazgos inesperados

- None.

## Registro de decisiones del plan

- 2026-12-26: lit dots fill each group from the start instead of being
  scattered, so the share can be read at a glance. Dot order has no meaning.
- 2026-12-26: groups stack up to 960 px, where side by side labels wrap.

## Resultados y retrospectiva

- The section is 649 px tall at 1280 px (before: 1,098) and 766 px at 390 px
  (before: 1,544).
- The independent review found no logic defects. Its two medium and six low
  findings, all visual, accessibility or test details, are fixed:
  `docs/reviews/0054-uci-client-groups-review.md`.
- Remaining risk: no test runs the JavaScript, because the repository has no
  JavaScript test runner. Behaviour was checked in headless Chromium.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/
- src/cop/api.py
- tests/
- docs/plans/0054-uci-client-groups.md
- docs/reviews/0054-uci-client-groups-review.md
- CHANGELOG.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- _site/**
- reports/**

Expected commit message:

- docs(uci): close the client groups milestone
