# Read-only review: Home Credit Scroll-Guided Explanation

## Status

Pending human browser review.

## Scope reviewed

- Home Credit-only guided walkthrough markup and renderer.
- Cached academic payload boundary.
- Scroll-progress, skip, and reduced-motion behavior in the implementation.
- Existing Plotly chart and UCI DOM isolation.
- Static/API regression contracts.

## Verified locally

- Workflow manifest validates: 6 waves, 21 tasks.
- Ruff format and lint pass.
- Mypy passes for `src`, `tests`, and `scripts`.
- Focused API/frontend tests pass: 9 tests.
- Full repository suite passes: 155 tests.
- `git diff --check` passes.
- Local API returns `v3_model_improvement.status=available` and
  `test_status=unopened`.
- Home Credit HTML includes the guided walkthrough and cache-busted assets.

## Human review required

Open the local Home Credit page and verify:

- small scroll movements advance one scene without autoplay;
- reverse scrolling restores previous visual states;
- `Skip walkthrough` and reduced-motion show stable final states;
- charts remain readable after opening and closing the walkthrough;
- hard refresh preserves Home Credit and UCI separation;
- no unavailable state is presented as fabricated evidence;
- the English/Spanish toggle updates the new walkthrough copy.

## Environment limitation

Chromium/Node browser automation is not available in the current environment.
The review therefore remains open until a human checks the running local app.

## Scientific boundary

The walkthrough uses cached evidence and labelled schematic model visuals. It
does not claim to expose literal learned tree, coefficient, or neural internals
and does not change model calculations or test status.
