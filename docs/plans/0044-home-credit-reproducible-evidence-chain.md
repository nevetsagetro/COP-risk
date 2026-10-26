# ExecPlan 0044: Home Credit reproducible evidence chain

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: eliminar la mezcla de ejecuciones v3 y reconstruir downstream reports desde un único benchmark con hashes verificables.
- Fuente normativa: `AGENTS.md`, `PLANS.md`, ExecPlan 0042 y ExecPlan 0043.

## Propósito y resultado observable

Cada reporte Home Credit debe derivar del mismo snapshot, parámetros y CSV de
predicciones. Los CSV deben contener `TARGET`; los informes deben registrar
SHA-256 de sus entradas; la API debe rechazar informes antiguos, incompletos o
alterados. `make all` debe ejecutar la cadena offline con un worker y conservar
el test cerrado.

## Base verificada

El 2026-10-25 se compararon los artefactos actuales. El benchmark usa el SHA
raw `118ab0…`, mientras uncertainty y anchor usan `logical_sha256` `51de98…`.
El benchmark reporta XGBoost AP 24.92%, mientras los informes downstream
antiguos reportan 25.70%. Los CSV de validation tienen probabilidades pero no
`TARGET`. Ensemble/stability consumen parámetros distintos del benchmark.

## Alcance

- `src/cop/evaluation/artifacts.py` y contratos de hashes.
- Benchmark, ensemble, uncertainty, anchor, stability, calibration, resampling
  y error reports.
- `scripts/reproduce_home_credit.py`, `Makefile` y control de threads.
- API refusal de artefactos stale.
- Predicción `TARGET`, paired bootstrap, tuning amplio y estabilidad repetida.
- Documentación de procedencia y model card.

## Fuera de alcance

- Abrir el test durante desarrollo.
- Publicar raw data o inferir licencia/terms de Kaggle.
- Fairness, SHAP, cost sensitivity y calibración segmentada dentro de esta
  reconstrucción; se planifican como la siguiente fase después de obtener una
  cadena coherente.

## Decisiones

### Aceptadas

- La fuente de verdad es el benchmark que genera OOF/validation predictions.
- El hash `dataset_fingerprint` usa el SHA-256 raw de `manifest.json` en todos
  los reports de esta cadena.
- `TARGET` es obligatorio en prediction CSVs y se comprueba contra el snapshot.
- `make all` usa el presupuesto acotado publicado (`COP_NUM_THREADS=2`);
  `THREADS=1` permite una reproducción nueva con menor presupuesto.

### Pendientes

- Evaluar en una fase posterior si un presupuesto superior aporta evidencia
  suficiente para justificar su coste local.
- Regla pre-registrada para seleccionar el candidato final antes de abrir test.

### Propuestas

- Un techo solicitado de 50 trials, con caps controlados de 3/8/5/5 para
  Logistic Regression, LightGBM, XGBoost y CatBoost; 3 folds para selección y
  dos seeds para la estabilidad publicada. Ampliar solo tras medir tiempo y
  memoria.
- Usar diferencias bootstrap pareadas y no solapamiento de intervalos marginales.

## Seguridad y restricciones

Los trabajos son offline, locales y de un worker. La API no ejecuta tuning.
Los reportes stale se sirven como `unavailable`, nunca se mezclan silenciosamente
con un run distinto. El test sigue `unopened`.

## Plan de ejecución

1. Añadir hashes source y `TARGET` a la cadena.
2. Rechazar hashes ausentes o incompatibles desde la API.
3. Ejecutar `make all` con presupuesto controlado y capturar tiempos.
4. Auditar que todos los downstream reports usan el benchmark recién creado.
5. Añadir paired delta/CI y reescribir conclusión desde esos reports.
6. Validar API, tests, lint, tipos y estado de test.

## Validación y criterios de aceptación

```bash
THREADS=2 make all
.venv/bin/pytest -q
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests
git diff --check
```

Aceptación: todos los reports servidos tienen `source_hashes`, todos los CSV
de predicción incluyen `TARGET`, fingerprints son iguales, ningún report mezcla
parámetros o CSV de otra ejecución, y el API devuelve `unopened` para test.

## Registro de progreso

- [x] Reproducir la inconsistencia de hashes, parámetros y AP.
- [x] Añadir contrato de hashes y `TARGET` al benchmark/downstream.
- [x] Añadir API refusal para reports stale.
- [x] Añadir comando único `make all` con 50 trials por defecto.
- [x] Ejecutar la reconstrucción completa controlada desde el checkpoint.
- [x] Añadir paired deltas y reescribir la conclusión con nuevos números.
- [x] Cierre read-only y finisher.

## Hallazgos inesperados

El benchmark actual es una ejecución distinta a ensemble/stability y no puede
ser corregido leyendo más informes: hay que regenerar la cadena completa.

## Registro de decisiones del plan

- 2026-10-25 — Se prefiere servir `unavailable` temporalmente a presentar datos
  de runs incompatibles.
- 2026-10-25 — El benchmark de 50 trials se inició como proceso offline, no
  desde la app, con `THREADS=2`. Se detuvo manualmente a los 36 minutos porque
  el espacio de 400–2000 árboles sin early stopping no era un presupuesto
  razonable para este equipo. No se publicó ningún artefacto parcial.

## Diseño operativo aprobado antes de implementar

El benchmark no debe ser un único proceso opaco de una hora. `make all` seguirá
siendo el único comando público, pero el orquestador ejecutará unidades
reanudables y aisladas:

1. preparar o verificar el snapshot;
2. ejecutar Logistic Regression, LightGBM, XGBoost y CatBoost como procesos
   independientes, cada uno con su log, tiempo, batch y checkpoint;
3. publicar el benchmark agregado solo cuando los cuatro resultados y sus
   hashes estén completos;
4. ejecutar los downstream reports en orden, guardando estado después de cada
   etapa;
5. ejecutar una auditoría final de hashes, `TARGET`, test cerrado y contrato de
   la API.

El runner será idempotente: al repetir `make all`, saltará las etapas completas
con hashes válidos y reintentará solo las incompletas. Los outputs se escribirán
en staging y se moverán atómicamente al nombre público únicamente al completar
la etapa. La app seguirá consumiendo exclusivamente artefactos publicados, no
checkpoints parciales.

No se dividirán las filas de entrenamiento en batches, porque eso alteraría la
semántica de los árboles, early stopping y la comparación científica. Los
batches se aplicarán a trials y a familias de modelos. El límite de recursos se
propagará a BLAS/OpenMP, LightGBM, XGBoost y CatBoost por proceso.

Los checkpoints incluirán `stage`, `model`, `status`, `started_at`,
`completed_at`, `trials_completed`, `threads`, `source_hashes` y el último
error, sin contener credenciales ni datos row-level adicionales.

## Checkpoint de ejecución

Estado: reconstrucción publicada y auditada; el pipeline es reanudable.

La ejecución controlada completó los cuatro benchmarks, el merge, ensemble,
decision quality, estabilidad, error analysis, incertidumbre, anchor y
ablaciones v3/v4. La estabilidad pesada quedó además regenerada de forma
aislada para que el reporte público incluya las tres familias no lineales.

Cambios operativos:

- early stopping fold-local para LightGBM, XGBoost y CatBoost;
- matrices preprocesadas reutilizadas dentro de cada búsqueda;
- techo de 50 trials distribuido entre familias, limitado por caps locales:
  Logistic 3, LightGBM 8, XGBoost 5 y CatBoost 5;
- batches Optuna de 5 trials y límite local explícito de 2 hilos;
- hashes de fuentes y `TARGET` en las predicciones.

El comando reproducible sigue siendo:

```bash
make all THREADS=2 TRIALS=50 BATCH_SIZE=5
```

Al relanzarlo, comprobar que no haya otro benchmark activo. El orquestador
saltará etapas completas con hashes válidos, registrará cada familia en su
propio log/checkpoint y dejará el test cerrado.
- 2026-10-26 — Se implementó early stopping por fold para LightGBM, XGBoost y
  CatBoost. El smoke test confirmó que evita entrenar todos los árboles, pero
  también mostró que cuatro familias secuenciales siguen siendo costosas; la
  reconstrucción completa queda pendiente de un presupuesto explícito y
  controlado.
- 2026-10-26 — Se añadió ejecución por batches de trials. No se trocean filas
  de entrenamiento: hacerlo cambiaría la semántica de los modelos clásicos.
  Los batches limitan cada llamada de Optuna y hacen visible el progreso sin
  alterar los folds ni la métrica de selección.
- 2026-10-26 — La evidencia de ejecución mostró que 21 trials de LightGBM
  superan 30 minutos en este snapshot. Se fija un perfil controlado con caps
  por familia (3/8/5/5), timeout de 15 minutos por modelo, early stopping de
  30 rondas y métricas de ranking explícitas (`average_precision`, `aucpr`,
  `PRAUC`). El argumento `TRIALS=50` queda como techo del experimento, no como
  obligación de agotar trials cuando el perfil seguro alcanza sus caps.
- 2026-10-26 — La estabilidad se ejecuta por familia pesada en procesos
  independientes. LightGBM, XGBoost y CatBoost completaron dos seeds cada uno;
  `stability-merge` conserva sus resultados y hashes sin rehacer el benchmark.
- 2026-10-26 — La comparación de resampling superó varios minutos sin output
  útil. Se convierte en una etapa opcional (`--include-resampling`); `make all`
  registra `skipped_optional` y continúa con la evidencia principal.
- 2026-10-26 — El experimento opcional recibe un timeout independiente de 30
  minutos y el target `make resampling-report`; puede reanudarse desde el
  checkpoint sin alterar la cadena rápida ni presentar resultados ficticios.
- 2026-10-26 — Feature ablation v3 se detuvo tras 10 minutos porque sus 9
  familias ejecutaban LightGBM con un solo hilo. Se conserva la etapa y sus
  familias, pero el protocolo fijo pasa a 250 árboles y respeta el límite de
  hilos del proceso aislado.
- 2026-10-26 — Se añadió bootstrap pareado para comparaciones de AP y para la
  ablación v3→v4. La ejecución v4 publicada muestra un delta de +0.283 puntos
  porcentuales, intervalo 95% de -0.094 a +0.660 puntos y veredicto
  `not_conclusive`; la mejora no se presenta como una victoria estable.
- 2026-10-26 — La revisión read-only del finisher pasó formato, Ruff, mypy,
  pytest, diff check y la protección de artefactos generados. No se hizo
  staging ni commit.
- 2026-10-26 — Se añadió reutilización segura del run publicado: antes de
  crear un staging o lanzar un modelo, el orquestador valida todos los hashes,
  checkpoints, presupuesto de hilos y `test_status`. Una cadena válida se
  reutiliza sin entrenamiento; una cadena incompatible se copia a staging y
  reanuda únicamente etapas incompatibles.

## Resultados y retrospectiva

La reconstrucción controlada se ejecutó y publicó v3/v4. El benchmark contiene
las cuatro familias: Logistic Regression, LightGBM, XGBoost y CatBoost. La
validación AP resultó 24.03%, 25.83%, 26.05% y 25.66%, respectivamente; estos
valores son evidencia de esta ejecución y no una autorización para decisiones
crediticias. La estabilidad pesada quedó separada: LightGBM 25.42% ± 0.01%,
XGBoost 25.31% ± 0.10% y CatBoost 25.02% ± 0.00% en dos seeds.

Los reportes publicados fueron auditados: todos conservan `test_status:
unopened`, hashes de sus entradas y predicciones con `TARGET`. La app solo
consume estos artefactos congelados; no entrena, tunea ni regenera modelos.

## Version-control allowlist

Tracked files or directories allowed:

- Makefile
- README.md
- app/web/index.html
- app/web/core/presentation.js
- app/web/home/academic.js
- app/web/language.js
- app/web/shared/model-lab.js
- scripts/finish_milestone.py
- docs/plans/0042-home-credit-validation-uncertainty.md
- docs/plans/0043-home-credit-data-breadth-and-evidence.md
- scripts/materialize_home_credit_v4.py
- scripts/run_home_credit_anchor.py
- scripts/run_home_credit_decision_quality.py
- scripts/run_home_credit_ensemble_v3.py
- scripts/run_home_credit_error_analysis.py
- scripts/run_home_credit_model_benchmark_v3.py
- scripts/run_home_credit_uncertainty.py
- src/cop/data/home_credit.py
- src/cop/evaluation/home_credit.py
- src/cop/evaluation/uncertainty.py
- tests/unit/data/test_home_credit.py
- tests/unit/test_uncertainty.py
- scripts/reproduce_home_credit.py
- scripts/run_home_credit_stability.py
- scripts/run_home_credit_resampling_comparison.py
- scripts/run_home_credit_feature_ablation_v3.py
- scripts/run_home_credit_feature_ablation_v4.py
- scripts/merge_home_credit_benchmark.py
- scripts/merge_home_credit_stability.py
- src/cop/evaluation/artifacts.py
- src/cop/evaluation/model_benchmark_v3.py
- src/cop/evaluation/feature_ablation.py
- src/cop/evaluation/resampling_v3.py
- src/cop/serving/home_credit.py
- tests/integration/test_api.py
- tests/unit/test_model_benchmark_v3.py
- tests/unit/evaluation/test_artifacts.py
- tests/unit/evaluation/test_home_credit_benchmark_merge.py
- tests/unit/evaluation/test_home_credit_stability_merge.py
- docs/plans/0044-home-credit-reproducible-evidence-chain.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- reports/**
- .venv/**

Expected commit message:

- fix(home-credit): rebuild reports from one hashed evidence chain
