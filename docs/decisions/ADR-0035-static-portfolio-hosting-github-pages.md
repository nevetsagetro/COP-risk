# ADR-0035: Static portfolio hosting on GitHub Pages

- Status: Accepted
- Accepted: 2026-12-21, by the project owner's instruction to implement and
  push ExecPlan 0052. The publication preconditions below still gate the
  first public deploy.
- Date: 2026-12-21
- Scope: public, read-only presentation of cached academic evidence
- Supersedes: nothing. Narrows, for presentation only, the "cloud deployment
  remains out of scope" and "cloud provider" items in `AGENTS.md`.

## Context

COP is a portfolio project. Its main audience is HR and technical recruiters,
who need a link that opens instantly, explains the ML work in seconds, and
lets technical readers drill into the evidence and the code.

The current frontend is already a reader of cached artifacts: it never trains
or tunes. Every endpoint it uses except two can be served as a static JSON
file. Measured on 2026-12-21, all read-only payloads total about 1 MB, and
`/api/roc` accounts for about 70% of that. The two dynamic endpoints are
`/api/predict` (UCI what-if simulator) and `/api/policy-capacity` (UCI
capacity slider).

Free server hosts (Hugging Face Spaces, Streamlit Community Cloud, Render)
sleep when idle and take 30–60 s to wake up, which is a poor first impression
for a recruiter. Static hosts never sleep. The source repository is already on
GitHub, so GitHub Pages needs no new provider account.

## Decision

1. Publish a **static** build of the frontend on **GitHub Pages**, deployed by
   a GitHub Actions workflow from the `main` branch.
2. Publish **aggregate evidence only**: metrics, curves, grids, summaries and
   EDA aggregates. No dataset rows, no entity identifiers, no per-row
   predictions or probabilities, no protected or audit-only attributes, no
   model files, no raw or processed data.
3. Remove the live UCI predictor from the public page. Do not serve it from any
   cloud host. The interactive element is the existing cached Home Credit
   review-queue demo; the UCI capacity slider reads a precomputed grid.
4. Commit the exported aggregate evidence under `static-evidence/`, with a
   manifest of source run identifiers and SHA-256 hashes, so every deploy is
   reproducible and reviewable. Builds in CI never read `data/` or `runs/`.
5. Keep the local FastAPI application as the development and full-feature
   interface. The static site is a presentation of the same cached evidence,
   not a second backend.
6. Show the academic disclaimer on the public page: not approved for real
   credit decisions; no fairness or real-world performance claim.

## Preconditions before the first public deploy

- A human accepts this ADR (changes `Status` to `Accepted`).
- A human verifies the Home Credit Default Risk (Kaggle) competition rules
  allow publishing derived aggregate statistics, and records the result in
  `docs/datasets/home-credit-candidate.md`. UCI is CC BY 4.0 and requires
  attribution on the page.
- The repository is public, or the account plan allows Pages for private
  repositories.
- Displayed final-test status is derived from the recorded claim files, not
  from hardcoded values.

## Consequences

- Recruiters get an instant, always-on link with no runtime cost.
- The public site can only show what was materialized offline. Updating it
  means re-exporting `static-evidence/` locally and committing the reviewed
  diff.
- `static-evidence/` is a new tracked directory of generated JSON. A test
  enforces the aggregate-only contract and a size budget.
- No model serving, MLflow, Prefect, monitoring or other operational system is
  deployed. Those remain governed by the existing ADRs and pending decisions.

## Rejected alternatives

- **Vercel, Netlify or Cloudflare Pages:** equivalent static hosting, but one
  more provider account for no added capability.
- **Vercel Python function for the predictor:** the scientific stack
  (lightgbm, scikit-learn, numpy, pandas) is likely to exceed the function
  size limit, and the predictor is not needed for the portfolio.
- **Hugging Face Spaces or Streamlit Community Cloud for the whole app:**
  supports the live predictor, but sleeps when idle.
- **Building the site in CI from `runs/`:** `runs/` and `data/` are local and
  gitignored by design, so CI cannot and must not read them.
