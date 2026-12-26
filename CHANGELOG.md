# Changelog

## Unreleased

- Fixed the public site for returning visitors just after an update: the
  browser could combine new code with saved evidence from the previous version,
  which made the UCI deep dive unavailable for up to ten minutes.

- Reworked the UCI technical deep dive (EN/ES). It now opens with four
  findings: LightGBM is only slightly ahead, the result held on the test set,
  the alert line mattered more than this small tuning, and the probabilities are close to
  what happened. It adds test metrics, no-skill references, a 95% range for
  the gap between models, and a short methods summary. The page says that the
  test set was opened more than once, and the shared footer no longer says
  that both final tests were used once. It is about a third shorter on desktop.
- Fixed in the UCI deep dive: the model search reported the final test as
  unopened, precision was 0% where a model raises no alerts, the tuned
  LightGBM was not told apart from the one used on the page, chart axis titles
  were missing, and most of the text was not translated into Spanish.

- Turned the UCI page into a short case study (EN/ES). The top section now
  compares ten clients picked at random (about 2 missed payments) with ten
  picked by the model (about 7). The animation has a business context and a
  live total of clients flagged. "What I learned from building this model"
  closes the story before the deep dive: two findings (how precision falls as
  the review widens, and what the extra alerts are worth), how to choose a
  setting, and what to test next. All figures are read from cached validation
  evidence. The dots are about 15%
  smaller on desktop and the gaps around the tabs and footer are tighter.

- Replaced the UCI alert line with "What happens when we flag more clients?":
  two permanent groups of dots, 22 clients who missed a payment and 78 who
  paid on time. Green marks missed payments identified and amber marks
  unnecessary alerts. One sentence explains each scenario. The section is
  about 40% shorter on desktop, plays once without interaction, and keeps
  pause, replay, keyboard, reduced motion and EN/ES.

- Fixed the UCI alert line: resuming from a pause, or two very quick clicks,
  could leave the counters on the wrong scenario. Also fixed a page jump on
  very small phones, the dataset opened after a reload, the header highlight
  for "Methodology", and the picture's accessible name during the intro.

- Rebuilt the UCI view for non-technical readers. It has its own top section
  with figures read from the cached evidence, and header links that stay
  inside the active dataset. The seven technical panels are now in a
  collapsed "Technical deep dive".
- Added "How cautious would you be?" to the UCI view: 100 fixed dots, a moving
  alert line and three scenarios (catch more, balanced, be selective). It shows
  how many missed payments are identified, the false alarms and the misses,
  and what each switch costs. Counts are the cached LightGBM validation sweep
  scaled to 100 clients. It plays once, can be paused and replayed, and
  supports reduced motion, keyboard and EN/ES.
- Fixed the UCI threshold buttons: the highlighted button now matches the
  selected value, and "Be more selective" uses 0.50 instead of 0.90, which
  found 5 of 995 defaults.
- The "1,000 reviews" panel is now Home Credit only, and the Home Credit top
  label is translated in Spanish.

- Added a footer credit, "Built with 💕 by NevetsAgetro", linking to the
  author's GitHub profile (EN/ES).

- Fixed the "All saved combinations" table layout. It now spans the full
  content width, flush with the text above. The model column is fixed and the
  capacity columns are equal, with headers centred exactly over their cells
  and "Model" aligned with the model names. The stray global table borders are
  gone, and it fits without scrolling from 340px.

- Made the target explicit. Step 02 explains what the model looks for:
  Home Credit `TARGET = 1`, a payment more than X days late on one of the
  first Y instalments (X and Y unpublished), called "defaults" on the page.
  The validation counts are computed from the saved rows.
- The step 02 queue is now shaded by the measured share with payment
  difficulties in each band of the ranking. Band rates are derived from the
  saved cumulative capacity rows. A finding updates with the model and
  capacity, for example "the top 10% holds 36.8% … 29.9% inside vs 5.7%
  outside".
- The hero animation gains a sixth phase that reveals outcomes: red dots mark
  applications that later had payment difficulties. Counts are scaled from the
  active dataset's validation row: 3 of the 10 reviewed and 5 of the other 90
  for Home Credit; 7 and 15 for UCI. The caption compares with a random 10.
  Reduced motion shows this final frame. Three caption lines are reserved: no
  layout shift during the cycle.

- Replaced the demo's two dropdowns with button groups (native radios styled
  as pills): every model and capacity is visible and one click changes the
  scenario. Added an "All saved combinations" grid of defaults found for every
  cached model × capacity. A dot marks the best model at each capacity
  (XGBoost at 5%, LightGBM at 10–30%), and clicking a cell loads that
  scenario. Keyboard, EN/ES and mobile (from 360px without scrolling) are
  supported.

- Fixed the demo's model selector feeling inert. The application count
  depends only on capacity, and the three finalists differ by about one
  point. The scenario panel now shows the saved defaults found by the selected
  model and its gap to the best model at the same capacity. A note under the
  selector gives the measured precision spread between models. Updated values
  briefly highlight on change (not under reduced motion).

- Recorded the owner's confirmation (2026-12-21) that the Home Credit
  competition terms allow publishing derived aggregates, closing GP52-002.
  Linked the Kaggle source in the dataset doc and README. The site footer now
  links both data sources (Home Credit on Kaggle, UCI under CC BY 4.0) in
  English and Spanish.

- Added a "Current scenario" panel beside the demo introduction (52/48 grid,
  40px gap; stacked above the process diagram under 900px). It shows the
  selected model and the number of applications for review, with a capacity
  bar and selected/remaining shares. Every value comes from the cached
  validation row of the active selection. The bar transitions over 400ms, the
  count tweens, and reduced motion jumps. English and Spanish.
- Trimmed the README badges to the essentials (live site, deploy status,
  Python, LightGBM, scikit-learn, PyTorch, FastAPI). The full stack stays in
  the Tech stack table.

- Refined the top-10% markers in the risk animation. Each selected dot is a
  6-unit dot inside an 8.75-unit white-filled ring (1.5 stroke), with the ring
  drawn beneath. Spacing is 26 × 26 units, so neighbouring rings keep a gap of
  7 units: at least 5px at every layout from 1024px up, scaled down on phones.
  Rings fade in over 300ms, the emphasis pulse is smaller, and the selection
  region pads every ring by 8 units. The hero reserves the animation's height
  before it mounts: no layout shift over a full cycle.
- Step 04, "Inspect the evidence", is now permanently visible: three columns
  (model selection, validation evidence, human responsibility) and a
  limitations panel replace the six accordions. All previous content is kept.
  The column links open the matching deep-dive chapter.
- Added one local icon system (`shared/icons.js`): 18 Lucide interface icons
  (ISC) and 7 Simple Icons brand logos (CC0), vendored as SVG paths with no
  runtime requests. Decorative icons are `aria-hidden`.
  - Applied to the hero CTAs (including a GitHub button with the Invertocat
    logo), the disclaimer, the demo flow, the step titles and the animation
    controls (36px).
  - "Built with" shows brand logos where Simple Icons has one; LightGBM,
    XGBoost, CatBoost and Optuna stay as text. The methods are on their own
    row.
- Updated the colour tokens: primary #2563EB, text #101828 / #475467 /
  #667085. Charts and the favicon follow.

- Added a favicon: an SVG mark of three slate bars and one blue top-risk bar,
  with a PNG touch icon. The page also gets a meta description and theme
  colour. The asset route and static builder now serve `.svg` and `.png`.
- Restyled the README with a centred logo header, status badges, technology
  badges grouped by role, a Mermaid pipeline diagram, and a tech-stack table.
  Every badge matches a declared dependency or the CI workflow.
- Rebuilt the hero as two columns:
  - left: title, description, CTAs, disclaimer and stack;
  - right: `RiskDistributionAnimation`, an illustrative SVG animation of 100
    deterministic synthetic dots. It shows arrival, scoring, the ranked
    distribution, a threshold that selects exactly 10, and human review. It
    pauses offscreen or in a hidden tab, has pause and replay controls, and
    shows a static final state for reduced motion.
  The KPIs and a new "What changes in 1,000 reviews?" panel sit full width
  below. The panel is computed from cached validation rows and follows the
  active dataset (Home Credit or UCI).
- Rebuilt the Home Credit demo as four guided steps: scenario, shortlist,
  impact and evidence. It adds a line-icon process diagram, 48px controls, a
  100-position queue, separate precision and recall comparisons with an
  automatic insight sentence, and expandable evidence with the limitation
  always visible. The demo is now translated into Spanish. Shared components
  live in `shared/components.js`.
- Updated tokens: primary #155EEF, 12px radius, at least 14px for supporting
  text, 150–250ms transitions, 1280px container. Charts use the new blue and
  13px text.
- Added a frontend design system. A single set of tokens in `styles.css`
  covers colours, typography, spacing, radii, shadow and container width.
  Every hardcoded colour and radius now points to a token, font weights are
  limited to 400–700, text is at least 12px, numbers use tabular figures, and
  the frosted-glass blur is gone. Charts use the page font through the shared
  Plotly layout defaults. Nested panels inside the deep dive are flattened.
- Added a compact sticky site header: wordmark; Overview, Model performance,
  Interactive demo and Methodology links; GitHub; and the language toggle. The
  section links switch back to the Home Credit view and open the deep dive
  when needed, and the current section is highlighted. Also added a skip link
  and EN/ES copy for the new labels. No data, metrics or model logic changed.
- Shortened the README into a recruiter and technical summary (447 → 106
  lines); the full command reference moved to `docs/reproducibility.md`.
- The Home page now leads with the improvement journey and the interactive
  demo. Earlier the demo showed baseline (v0) policy numbers; it now reads the
  final v6 validation evidence (29.9% precision, 36.8% recall at 10%). The
  methodology chapters, model mechanics and benchmark tables sit in a collapsed
  "Technical deep dive" that opens automatically for in-page links and URL
  hashes. The page goes from about 24,000 px to 3,600 px when the deep dive is
  collapsed.
- Removed the redundant "two minutes" and "idea" cards. The sticky chapter nav
  now stops at the end of the story, and the journey's decision card shows a
  two-sentence summary instead of the full conclusion. Replaced the stale
  "Final test: closed by default" label.
- Added a static portfolio build for GitHub Pages: aggregate-only evidence
  exported to `static-evidence/` from runs pinned in
  `configs/static-site.yaml`, a standard-library site builder, contract and
  sub-path smoke tests, `make static-evidence` / `make site`, and a Pages
  workflow (ADR-0035, ExecPlan 0052).
- Added a recruiter-facing hero and an "improvement journey" chapter that read
  their figures from cached Home Credit evidence.
- Removed the UCI what-if predictor from the web page; `/api/predict` remains
  available in the local API.
- Fixed final-test status reporting: it now comes from claim files, so UCI and
  Home Credit payloads report `consumed` after the one-shot evaluations.
  `/health` returns the per-dataset state.
- Fixed run selection that depended on sorting hash-named directories.
- Fixed the API quick start: the `api` extra now installs Plotly, which the
  API needs to serve its local chart bundle.

- Añadido estudio académico reproducible con cross-validation, calibración,
  threshold sweep, predicciones OOF y dos notebooks narrativos con Plotly.
- Añadida interfaz opcional Streamlit con resultados académicos, tablas,
  gráficas, predicción ilustrativa sobre las 19 features UCI y threshold lab
  narrativo con paradas, tarjetas, tooltips, anotaciones en los puntos clave y
  animación Plotly.
- Añadidos servicio FastAPI local y frontend HTML/Plotly con contrato de
  overview, métricas, ROC, probabilidades, threshold sweep y predicción
  académica; Streamlit permanece como fallback.
- Añadida CLI de demo MVP local que ejecuta o reutiliza el baseline UCI y
  muestra métricas de validation sin abrir el test.
- Añadidos baselines académicos UCI con Logistic Regression y LightGBM,
  configuración fija, preprocessing train-only y finalización consumible del
  test sin resampling, tuning o MLflow.
- Añadido cierre seguro de milestones mediante allowlist, agente dedicado y
  staging literal sin commit automático.

Todos los cambios relevantes de este proyecto se documentarán en este archivo.

- Añadido un framework machine-readable de evaluación independiente por
  capacidad y aplicado a UCI Default of Credit Card Clients.
- Añadida adquisición oficial UCI reproducible, snapshot académico y splits
  estratificados, sin autorizar temporalidad, monitoring o producción.

- Aprobado el contrato metodológico de `synthetic-v1` para demostración local,
  con configuración congelada, snapshot reproducible y cinco splits temporales
  disjuntos por borrower.
- Eliminado el ajuste del mecanismo de riesgo sobre el snapshot completo y el
  gate de prevalencia; añadidos purga, fingerprints y manifests verificables.
- ADR 0007 Accepted y evidencia de aceptación de `synthetic-v1`, limitada a
  ingeniería y entrenamiento sintético local.

### Added

- Estructura inicial del repositorio para documentación, código fuente, tests y
  futuros componentes.
- Documentación de visión, estado verificable, decisiones y límites de
  seguridad del proyecto.
- Convención normativa para mantener ExecPlans y roadmap inicial.
- Paquete Python mínimo `cop` y smoke test de importación.
- Configuración de packaging y herramientas de desarrollo para Python 3.12.
- Plantilla ficticia de entorno y exclusiones de Git para secretos, datos y
  artefactos locales.
- Perfiles de agentes para coordinación, datos/ML, MLOps, monitoring y revisión
  de solo lectura.
- ADR aceptados para Prefect diferido, ejecución local-first, persistencia
  inicial de MLflow con SQLite y filesystem, estrategia `uv.lock` diferida y
  lifecycle challenger/champion con promoción y rollback humanos.
- ADR aceptado y especificación documental para usar datos sintéticos
  deterministas como fuente principal inicial, sin aceptar todavía target,
  horizonte, población, tamaño, prevalencia, ventanas ni gates cuantitativos.
- Generador sintético mínimo determinista con configuración YAML, applications,
  ledger, target derivado, estados de madurez/censura, `audit_only`, Parquet,
  manifest verificable, hashes físicos/lógicos, CLI segura y tests.

No se han versionado datos ni artefactos de modelos. El baseline académico se
materializa solo localmente; serving, monitoring, orquestación, MLflow, uv,
lock, Docker Compose e infraestructura funcional siguen sin implementarse.
