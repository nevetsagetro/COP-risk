# ExecPlan 0041: Frontend total modularization

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: split the static frontend into explicit core, Home Credit, UCI,
  and shared controllers without moving the monolith into another monolithic file.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, and the user's request for total
  modularization.

## Propósito y resultado observable

`app/web/app.js` becomes a small bootstrap entrypoint. Home Credit and UCI
rendering, controls, and API workflows live in separate focused, scoped
classic browser modules. Shared chart lifecycle, presentation, API access, and
runtime state remain in `core/` or `shared/`. The browser continues to use
cached artifacts only; model calculations and dataset boundaries do not
change.

## Base verificada

Inspected with `pwd`, `git status --short`, `find`, `PLANS.md`, `README.md`,
and the current `app/web/app.js` on 2026-10-25. The frontend previously had
939 lines in one classic script. Existing shared primitives were
`core/chart-lifecycle.js` and `core/presentation.js`, but all dataset-specific
controllers remained in `app.js`.

## Alcance

- `app/web/app.js` as bootstrap only.
- `app/web/core/` for shared runtime, API, presentation, chart lifecycle, and
  Plotly frame normalization.
- `app/web/home/` for Home Credit controller, academic evidence, EDA, and
  Home-specific story behavior.
- `app/web/home/chart-lifecycle.js` for Home-only responsive observation.
- `app/web/uci/` for UCI reference, threshold, capacity, and simulator flows.
- `app/web/uci/chart-lifecycle.js` for UCI-only chart resizing.
- `app/web/shared/` for dataset tabs, language hooks, and model-lab wiring.
- `app/web/index.html`, `src/cop/api.py`, `tests/integration/test_api.py`,
  `README.md`, and this plan.

## Fuera de alcance

- Changing model calculations, metrics, cached artifacts, seeds, datasets, or
  API response schemas.
- Introducing a bundler or frontend dependency.
- Rewriting the visual design or mixing Home and UCI responsibilities.
- Moving all existing code into one replacement mega-file.
- Adding runtime training or network/CDN assets.

## Decisiones

### Aceptadas y aplicables

- Use scoped browser modules with explicit global namespaces and no build step;
  this matches the existing classic-script server and keeps each responsibility
  isolated without introducing a bundler.
- Keep Home and UCI as separate controllers with dependency injection for
  shared runtime services.
- Keep Plotly lifecycle and presentation primitives in `core/`.
- Use the existing static API asset map with explicit allowlisted paths.

### Decisiones pendientes

- None for this local frontend refactor.

### Propuestas de este plan

- Use one `createRuntime()` object for API, DOM, Plotly, formatting, and state
  services instead of implicit globals.
- Keep each module below roughly 250 lines where practical; split by behavior,
  not by arbitrary file size.

## Seguridad y restricciones

- Only public anonymized or synthetic data remains in scope.
- No secrets, credentials, or external assets may be introduced.
- The final test remains unopened and the browser remains read-only.
- Preserve accessibility, reduced-motion behavior, and responsive chart sizing.

## Plan de ejecución

1. Create the runtime and shared tab/API modules.
2. Extract Home Credit EDA, academic evidence, and story setup into focused
   modules.
3. Extract UCI reference loading, threshold/capacity controls, and simulator
   behavior into focused modules.
4. Reduce `app.js` to module imports and application bootstrap.
5. Update asset serving, cache versions, tests, and documentation.
6. Validate static assets, Python checks, full tests, and Chromium rendering
   for both dataset tabs.

## Validación y criterios de aceptación

- `app.js` contains no Home/UCI rendering implementation and is only bootstrap.
- No new frontend module exceeds the agreed responsibility boundary or becomes
  a replacement monolith.
- `/api/home-credit`, `/api/home-credit/academic`, UCI endpoints, and the
  simulator continue to work unchanged.
- Chromium renders Home and UCI charts after load and tab switching.
- `ruff`, `mypy`, `pytest`, and `git diff --check` pass.

## Registro de progreso

- [x] Repository and monolith boundaries inspected.
- [x] Existing chart and presentation primitives extracted.
- [x] Runtime and shared controllers extracted.
- [x] Home modules extracted.
- [x] UCI modules extracted.
- [x] Bootstrap reduced and documentation updated.
- [x] Repository validation completed.
- [x] Chromium validation completed for Home and UCI after load, scroll,
  reload, and dataset switching.
- [x] Mobile overflow regression fixed by constraining Plotly flex items and
  Home evidence blocks to their parent width.

## Hallazgos inesperados

- The frontend is served through an explicit FastAPI asset map, so every new
  nested module must be added explicitly; wildcard filesystem serving is not
  appropriate.
- Legacy optional explainer functions were not part of the active rendered
  experience and were removed from the bootstrap during extraction; active
  cached Home Credit academic evidence remains in `home/academic.js`.

## Registro de decisiones del plan

- 2026-10-25: Scoped classic browser modules were selected because the app is
  local-first, served by a fixed FastAPI asset allowlist, and has no bundler.
  Each module exposes one namespace and is loaded in dependency order; this is
  modular without moving the monolith into another file.

## Resultados y retrospectiva

Implementation completed without changing API schemas, cached model evidence,
dataset boundaries, or model calculations. `app.js` is now a 15-line bootstrap;
Home, UCI, shared model-lab, runtime, presentation, and chart lifecycle logic
are explicit modules. The API asset allowlist serves every nested module.

The follow-up chart regression was traced to a `ResizeObserver` feedback loop:
Plotly height changes were being treated as responsive width changes. The
observer now resizes only when a chart container's width changes, and chart
containers clip internal Plotly overflow without forcing Plotly's height.

Home and UCI chart lifecycles are now separate namespaces. The shared core
module only owns Plotly configuration, generic resize, and purge primitives;
dataset-specific observation and activation remain outside it.

`core/plotly-layout.js` owns the low-level DOM invariant that Plotly's root
element, `.plot-container`, `.svg-container`, and rendered SVG share the same
height. This prevents dataset-specific components from reimplementing fragile
inline sizing rules.

Validation completed on 2026-10-26:

- `ruff check src tests`: passed.
- `mypy src`: passed with no issues in 53 source files.
- `git diff --check`: passed.
- `pytest -q tests/integration/test_api.py`: 7 passed.
- `pytest -q --ignore=tests/integration/test_model_lab_integration.py`: 154
  passed in 37.01s.
- The full suite reaches the existing
  `test_model_lab_tunes_both_families_without_opening_test`, which is a
  resource-intensive tuning integration test and did not finish within the
  controlled timeout. It was not altered by this frontend refactor.
- Chromium audit passed against the running local API on port 8013. Home
  charts rendered after initial load, scrolling, hard reload, and UCI tab
  switching; UCI charts rendered after switching datasets. The audit found no
  console errors, failed requests, or 404 responses. A 390px mobile viewport
  initially exposed a 706px intrinsic Plotly flex item; the responsive CSS
  now applies `min-width: 0` and a zero-basis flex rule to Plotly containers,
  and constrains Home evidence blocks. The same viewport now reports
  `scrollWidth === innerWidth` and the v5 chart remains rendered.

## Version-control allowlist

Tracked files or directories allowed:

- README.md
- app/web/app.js
- app/web/core/
- app/web/home/
- app/web/uci/
- app/web/shared/
- app/web/index.html
- app/web/styles.css
- src/cop/api.py
- tests/integration/test_api.py
- docs/plans/0041-frontend-total-modularization.md

Generated artifacts forbidden:

- data/
- runs/
- models/
- reports/
- .venv/

Expected commit message:

- refactor(frontend): split Home and UCI into explicit modules
