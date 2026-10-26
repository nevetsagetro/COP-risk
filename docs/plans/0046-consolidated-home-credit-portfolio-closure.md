# ExecPlan 0046: Consolidated Home Credit portfolio closure

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-10-26.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: revisar como una unidad la evolución acumulada de ejecución local,
  evidencia Home Credit, frontend modular, mechanics y protección UCI.
- Fuente normativa: `AGENTS.md`, `PLANS.md` y ExecPlans 0031–0045.

## Propósito y resultado observable

El repositorio queda listo para una revisión humana como portfolio académico:
la ejecución pesada es local, bounded y reanudable; la aplicación sólo sirve
artefactos cacheados; Home Credit y UCI permanecen independientes; los charts,
EDA, tuning, incertidumbre, breadth, mechanics y límites metodológicos se
presentan sin entrenar en el navegador; y el conjunto completo puede pasar por
un único finisher sin ocultar cambios acumulados.

## Base verificada

La evolución actual atraviesa varios milestones y dejó cambios legítimos en
frontend, API, evaluación, scripts, tests y documentación. Los finishers de
planes individuales 0039 y 0045 rechazan el worktree únicamente porque esos
planes no podían autorizar los cambios de los otros milestones. No se detectó
un fallo funcional equivalente: la suite completa y Chromium pasan.

## Alcance

- Consolidar la revisión de los cambios ya presentes en el working tree.
- Verificar contratos de hashes, test cerrado, logs, checkpoints y reports.
- Verificar Home/UCI, responsive, hard refresh, idioma y mechanics en Chromium.
- Mantener las cuatro familias clásicas y el flujo cache-only de la app.
- Alinear README, planes, reviews y allowlists con el estado real.

## Fuera de alcance

- Abrir el test final o publicar datos raw.
- Añadir infraestructura cloud, Prefect, MLflow persistente, Grafana o Docker
  operativo no verificado.
- Cambiar fórmulas, modelos, métricas o resultados científicos existentes.
- Eliminar familias pesadas para reducir tiempos.
- Crear un champion o autorizar decisiones crediticias reales.

## Decisiones

### Aceptadas

- La app es read-only y consume artefactos locales publicados.
- El test final permanece `unopened`.
- La evidencia de ejecución y los modelos permanecen bajo `runs/` y no se
  versionan.
- El finisher revisa el conjunto acumulado mediante esta allowlist.

### Pendientes

- Commit y push requieren autorización humana explícita en el turno de cierre.
- La eventual ampliación del presupuesto de tuning requiere una nueva decisión
  y medición de recursos.

### Propuestas

- Usar el estado de este plan como cierre del milestone de portfolio y dejar
  futuras mejoras de fairness, SHAP y coste como planes separados si no están
  materializadas con evidencia cacheada.

## Seguridad y restricciones

- Sólo snapshots públicos/anónimos locales.
- No se incluyen secretos, credenciales, raw data, predicciones ni bases de
  Optuna en el control de versiones.
- Protected/audit-only attributes no son entradas de los modelos.
- El navegador no inicia jobs ni accede al test.

## Plan de ejecución

1. Auditar el árbol y separar artefactos generados de código/documentación.
2. Ejecutar la cadena cache-backed sin entrenamiento cuando los hashes sean
   válidos.
3. Ejecutar tests completos, formato, lint, tipos y diff check.
4. Ejecutar Chromium desktop/mobile sobre Home y UCI, incluyendo reload,
   fragments, idioma y mechanics.
5. Corregir regresiones encontradas y actualizar sus contratos.
6. Ejecutar el finisher en modo `--check`; sólo preparar staging/commit tras
   autorización humana explícita.

## Validación y criterios de aceptación

```bash
make breadth-report THREADS=2 BREADTH_TRIALS=3
.venv/bin/pytest -q
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests scripts
git diff --check
.venv/bin/python scripts/finish_milestone.py \
  --plan docs/plans/0046-consolidated-home-credit-portfolio-closure.md --check
```

La revisión se acepta cuando todos los comandos aplicables pasan, el finisher
no detecta paths fuera de allowlist, los reports conservan el test cerrado y
Chromium no muestra errores, 404 u overflow en las vistas auditadas.

## Registro de progreso

- [x] 2026-10-26 — Inventariar cambios acumulados y artefactos prohibidos.
- [x] 2026-10-26 — Auditar backend/API y estados cache-only.
- [x] 2026-10-26 — Auditar Home/UCI en Chromium desktop y móvil.
- [x] 2026-10-26 — Corregir fallback de feature comparison.
- [x] 2026-10-26 — Integrar mechanics con guía scroll/click/teclado.
- [x] 2026-10-26 — Ejecutar suite completa: 169 tests pasan, incluida la regresión del presupuesto por defecto.
- [x] 2026-10-26 — Alinear `make all` con el presupuesto publicado: `THREADS=2` reutiliza la cadena; `THREADS=1` queda explícito para una nueva ejecución.
- [x] 2026-10-26 — Registrar la revisión read-only consolidada en `docs/reviews/0046-consolidated-home-credit-portfolio-closure-review.md`.
- [x] 2026-10-26 — Ejecutar finisher sobre la allowlist consolidada; `ok: true`, sin paths fuera de allowlist y sin staging.
- [ ] 2026-10-26 — Commit/push, sólo con autorización humana.

## Hallazgos inesperados

- El finisher individual fallaba por paths legítimos de otros milestones, no
  por una validación de código fallida.
- La ausencia opcional de un artefacto de ablación podía romper charts no
  relacionados; se corrigió con un estado degradado explícito.
- La representación de XGBoost y CatBoost sigue siendo conceptual porque no
  existe un artefacto interno materializado; la UI lo declara.

## Registro de decisiones del plan

- 2026-10-26 — Se elige consolidar la revisión en vez de mover o descartar
  cambios legítimos para satisfacer un allowlist aislado.
- 2026-10-26 — Se mantiene el alcance académico/local y se excluyen claims de
  producción, champion y crédito real.
- 2026-10-26 — Se exige browser review real porque anteriormente el entorno no
  disponía de Chromium y esa evidencia era indirecta.

## Resultados y retrospectiva

La suite Python completa pasa con 169 tests. Ruff, mypy y diff check pasan. La
cadena breadth reutiliza los cuatro benchmarks y no reentrena cuando los
artefactos publicados son válidos. Chromium ha confirmado charts Home/UCI,
reload, scroll, móvil, idioma y mechanics sin consola/404. El finisher
consolidado terminó con `ok: true`, validaciones completas y `staged: []`.
La ejecución real de `make all` también confirmó la ruta cache-backed: la
cadena principal devolvió `reuse`, las cuatro familias breadth devolvieron
`skip` y sólo se regeneró la comparación v3→v5.
El commit queda deliberadamente pendiente de autorización humana explícita.

## Version-control allowlist

Tracked files or directories allowed:

- .gitignore
- Makefile
- README.md
- app/web/
- docs/plans/
- docs/reviews/
- scripts/
- src/cop/
- tests/

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- artifacts/**
- reports/**
- mlruns/**
- .venv/**
- .mypy_cache/**
- .pytest_cache/**
- .ruff_cache/**
- __pycache__/**
- *.db

Expected commit message:

- chore(portfolio): consolidate Home Credit academic evidence closure
