# ExecPlan 0053: UCI plain-language story

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-12-26.
- Última actualización: 2026-12-26.
- Responsable: `coordinator`.
- Alcance: presentation layer of the UCI view only.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ADR-0009, ADR-0035.

## Propósito y resultado observable

A non-technical visitor who opens `/?dataset=uci` understands within about 30
seconds what changes when a risk model is stricter or more lenient, without
reading the words threshold, precision or recall. The technical evidence stays
available in a collapsed deep dive.

## Base verificada

Inspection on 2026-12-26 with `pwd`, `git status --short`, `grep`, the
committed `static-evidence/` files and headless Chromium on the public site:

- Both datasets shared one top section. UCI showed the Home Credit title,
  animation, KPIs and buttons, and three of four header links led to Home Credit.
- UCI content started 1,340 px down (2,612 px at 390 px wide) and kept seven
  technical panels open.
- "Seek balance" (0.25) highlighted "Capture more cases". "Be more selective"
  (0.90) found 5 of 995 defaults.
- The cached LightGBM threshold sweep has 4,500 validation rows, 995 defaults.

## Alcance

UCI markup, scripts and styles in `app/web/`, the server-side `?dataset=uci`
markup in `src/cop/api.py`, tests, this plan and `CHANGELOG.md`.

## Fuera de alcance

Training, tuning, scoring, new evidence, new dependencies, the final test,
Home Credit content, serving, promotion and any approval claim.

## Decisiones

- Aceptadas aplicables: UCI and Home Credit stay independent; the public site
  serves committed aggregates only (ADR-0035).
- Pendientes: none are resolved here. The alert positions are an explanation,
  not an operating threshold.
- Propuestas: none.

## Seguridad y restricciones

Aggregate validation evidence only: no rows, identifiers or protected
attributes. "Not approved for real credit decisions" stays visible. The page
states that counts are scaled to 100 and that the order inside each group is
illustrative.

## Plan de ejecución

1. Page structure: UCI top section, header links, collapsed deep dive, button
   fixes.
2. Decision component without motion: 100 fixed dots, alert line, three
   scenarios, counters, takeaways, EN/ES.
3. Story and motion: three-stage intro, moving line, deltas, one autoplay
   demonstration, pause, replay, reduced motion.
4. Tests, quality gates, browser checks, read-only review, changelog.

## Validación y criterios de aceptación

- `.venv/bin/ruff check .`, `.venv/bin/ruff format --check .`,
  `.venv/bin/mypy`, `.venv/bin/python -m pytest -q` pass.
- `.venv/bin/python scripts/build_static_site.py` builds the site.
- Per 100 clients (identified / false alarms / missed / left alone): 20/48/2/30,
  13/13/9/65 and 8/4/14/74, derived from the cached sweep.
- Browser: 1280 px and 390 px, EN and ES, keyboard, reduced motion, no console
  errors, Home Credit unchanged.

## Registro de progreso

- 2026-12-26 — Wave 1, page structure: completado.
- 2026-12-26 — Wave 2, decision component: completado.
- 2026-12-26 — Wave 3, story and motion: completado.
- 2026-12-26 — Wave 4, checks and delivery: completado, after the independent
  review and its fixes.

## Hallazgos inesperados

- The three scenarios nest (12, 26 and 68 flagged dots), so every dot can keep
  one fixed position.

## Registro de decisiones del plan

- 2026-12-26: "Be more selective" uses 0.50 instead of 0.90, which raises
  almost no alerts.
- 2026-12-26: the simple view uses LightGBM only; the comparison with Logistic
  Regression stays in the deep dive.
- 2026-12-26: the "1,000 reviews" panel becomes Home Credit only, because UCI
  now has its own top section.

## Resultados y retrospectiva

- `ruff check`, `ruff format --check`, `mypy` (117 files) and the full `pytest`
  suite (252 tests) pass. `export_static_evidence.py --check` reports the
  evidence as current; no evidence file changed.
- The built site was checked in headless Chromium at 1280, 390 and 320 px: no
  page errors, no horizontal overflow and no height change while the story
  plays. All six switches, quick repeated clicks, pause, replay, resize and
  reduced motion behave as specified.
- Home Credit renders pixel-identical to `main` in English at 1280 and 390 px.
  In Spanish its top label is now translated.
- An independent read-only review found two medium state bugs and smaller
  issues. All confirmed defects are fixed and were re-checked in the browser:
  `docs/reviews/0053-uci-plain-language-story-review.md`.

Remaining risks:

- The component logic has browser checks but no JavaScript unit tests, because
  the repository has no JavaScript test runner. Python tests prove that the
  evidence gives the published counts, not that the script draws them.
- The text inside the UCI deep dive is only partly translated to Spanish, as
  before.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/
- src/cop/api.py
- tests/
- docs/plans/0053-uci-plain-language-story.md
- docs/reviews/0053-uci-plain-language-story-review.md
- CHANGELOG.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- _site/**
- reports/**

Expected commit message:

- fix(uci): resolve the independent review findings
