# ExecPlan 0043: Home Credit data breadth and evidence

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: ampliar el benchmark Home Credit con tablas históricas no usadas y cerrar brechas de evidencia antes de abrir el test.
- Fuente normativa: `AGENTS.md`, `PLANS.md` y ExecPlan 0042.

## Propósito y resultado observable

El proyecto debe poder demostrar si la limitación actual procede de la
ingeniería sobre las mismas tablas o de la falta de amplitud histórica. El
resultado será una comparación cacheada por familias de datos, con splits y
predicciones reproducibles, deltas AP/AUC con bootstrap pareado y un registro
explícito de recursos consumidos. La aplicación seguirá leyendo artefactos y
no entrenará en vivo.

## Base verificada

Inspección realizada el 2026-10-25 con `find`, `rg`, `git status`, lectura de
`README.md`, `AGENTS.md` y ExecPlan 0042. `evaluate_home_credit_candidate.py`
requiere `bureau_balance.csv`, `POS_CASH_balance.csv` y
`credit_card_balance.csv`, pero `build_static_feature_frame` actualmente solo
agrega bureau, previous applications e installments. El split v4 contiene 105
features y el test está marcado `unopened`.

## Alcance

- Agregaciones leakage-safe por `SK_ID_PREV` y posteriormente por `SK_ID_CURR`.
- Estadísticos count, sum, mean, min, max, std, recencia y tendencia cuando la
  semántica temporal sea verificable.
- Variables de aplicación restantes y tratamiento documentado de
  `DAYS_EMPLOYED == 365243`.
- Ablación por familia con presupuesto de CPU configurable y un worker por
  defecto.
- Bootstrap de diferencias pareadas para comparaciones sobre las mismas filas.
- Contratos frontend/API generados desde reportes, incluyendo etiquetas de
  modelos y una tabla de historial de versiones.
- Tests de leakage, disjointness, target-derived columns y recursos locales.

## Fuera de alcance

- Abrir o publicar el test final.
- Descargar datos o asumir licencia/reglas de redistribución.
- Kaggle o cualquier evaluación externa sin una comprobación separada de reglas.
- Fairness, SHAP, coste, calibración por segmento y restricciones monótonas en
  el mismo cambio; se mantienen como fases posteriores.
- MLflow, Prefect, Docker o despliegue productivo.

## Decisiones

### Aceptadas y aplicables

- El test permanece fuera de selección, tuning, calibración y thresholds.
- `COP_NUM_THREADS=1` es el valor por defecto; los trabajos deben aceptar un
  presupuesto explícito y no ejecutarse desde la API.
- Los atributos protegidos/audit-only permanecen fuera de los inputs.
- Los resultados se materializan localmente y la UI solo los presenta.

### Pendientes

- Definir el número de trials de una búsqueda Optuna real.
- Definir el umbral cuantitativo para declarar una mejora pareada.
- Definir si el benchmark final usará LightGBM con categóricas o CatBoost nativo.
- Definir reglas y autorización para cualquier comprobación externa.

### Propuestas

- Comparar primero familias nuevas, sin combinarlas todas de entrada.
- Guardar AP, ROC-AUC, prevalencia, lift@10%, coste de CPU, memoria y estado del
  test en cada artefacto.
- Declarar diferencias como no concluyentes si el intervalo pareado contiene 0.

## Seguridad y restricciones

Solo se usarán archivos públicos/anónimos adquiridos localmente. Los CSV
crudos, predicciones y runs no se versionan. Las tablas históricas deben
filtrarse usando fechas relativas no positivas y los tests deben fallar ante
filas positivas introducidas por error.

## Plan de ejecución

1. Cerrar contratos de presentación, cache-busting y tests de leakage.
2. Auditar columnas y claves de las tres tablas nuevas sin materializar aún el
   dataset completo.
3. Implementar agregación por préstamo previo y por solicitante en una familia
   aislada.
4. Materializar un snapshot experimental pequeño y verificar memoria, tiempo,
   fingerprints, disjointness y ausencia de TARGET en features.
5. Ejecutar una ablación controlada de una familia por vez con un worker.
6. Materializar predicciones OOF/validation y deltas pareados.
7. Exponer el reporte en Home Credit con una sola fuente JSON.
8. Añadir model card, `make reproduce` y cerrar el plan solo tras revisión
   read-only y finisher.

## Validación y criterios de aceptación

```bash
.venv/bin/pytest -q
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests
git diff --check
```

Además, el pipeline nuevo debe demostrar: split disjointness, cero filas con
fechas relativas positivas en agregaciones históricas, cero columnas derivadas
de `TARGET`, `test_status: unopened`, ejecución con `COP_NUM_THREADS=1` y un
artefacto reproducible sin entrenamiento desde la aplicación.

## Registro de progreso

- [x] Auditar que las tablas nuevas están disponibles pero no conectadas al
  feature frame actual.
- [x] Añadir contrato de etiqueta para `blend` y prueba frontend básica.
- [x] Añadir una aserción explícita contra fechas relativas positivas.
- [x] Auditar y documentar las columnas de las tres tablas nuevas.
- [x] Implementar agregaciones por familia.
- [x] Ejecutar benchmark de amplitud y bootstrap pareado.
- [x] Exponer el nuevo reporte de amplitud en la UI cacheada.
- [x] Registrar fairness/SHAP/cost/calibration como plan posterior fuera de este
  cambio.
- [x] Ejecutar reviewer read-only y finisher.

## Hallazgos inesperados

El bug de presentación confirmado era que `modelLabel` trataba `blend` como
Logistic Regression. Se corrigió en el contrato compartido y se añadió un test
de presencia del mapping en el frontend servido.

## Registro de decisiones del plan

- 2026-10-25 — Se prioriza amplitud de datos sobre más rondas de features en
  installments porque v0→v4 solo movió validation AP de 25.3% a 26.2%.
- 2026-10-25 — Se mantiene explícita la ausencia de paired-difference CI v3→v4;
  no se interpolará desde intervalos marginales.

## Resultados y retrospectiva

El snapshot experimental `features-v5` se materializó desde los archivos
locales de Home Credit y conserva 307.511 filas, 105 variables, splits 70/15/15
y `test_status: unopened`. Las familias `bureau_balance`, `POS_CASH_balance` y
`credit_card_balance` se agregan por préstamo previo y luego por solicitante,
filtrando meses relativos positivos.

El benchmark se ejecutó en procesos aislados con dos hilos, tres folds y tres
trials por familia. Los checkpoints registran: Logistic Regression 280 s,
LightGBM 223 s, XGBoost 438 s y CatBoost 440 s. La salida incluye logs, OOF,
validation predictions con `TARGET` y hashes de cada fuente.

La comparación pareada v3→v5 sobre las mismas filas de validation produjo una
mejora AP de 1,179 pp para Logistic Regression [0,718; 1,647], 1,294 pp para
LightGBM [0,602; 1,870], 1,261 pp para XGBoost [0,822; 1,722] y 1,569 pp para
CatBoost [0,762; 2,124]. En este benchmark controlado, los cuatro intervalos
quedan por encima de cero (`breadth_supported`). Esto no abre el test ni
convierte el benchmark estático en un modelo de producción.

La ejecución reproducible queda separada en `make breadth` y
`make breadth-report`; la aplicación no ejecuta estos comandos ni entrena en
vivo, y solo consume el reporte v5 ya materializado.

`make all` materializa o reutiliza de forma idempotente el snapshot v5 antes
del benchmark; una repetición no sobrescribe artefactos válidos y reintenta
solo las etapas incompletas.

Actualización 2026-10-26: el API ahora expone `v5_breadth_improvement` solo
cuando el snapshot, el benchmark y la comparación pareada pasan sus hashes.
El frontend Home Credit presenta el gráfico v3→v5, los deltas pareados, el
veredicto por familia y los tiempos/checkpoints cacheados. La suite completa
queda validada con 165 tests, Ruff, mypy y `git diff --check`.

La conclusión del scrollytelling también incorpora v5: diferencia la evidencia
de amplitud histórica del resultado anterior v3/v4 y no declara un campeón a
partir de una única validación.

El bloque v5 muestra además un registro por familia con trials, AP de CV, AP de
validation, rondas de early stopping, tiempo e hilos. Así la ejecución pesada
queda explicada como evidencia de ingeniería y no como una espera opaca.

Los paths de log se reducen a nombres relativos al servirlos; no se filtra la
ruta absoluta de la máquina local. El endpoint real respondió 200 con los
cuatro modelos, `features-v5`, `test_status: unopened` y checkpoints completados.

La revisión visual interactiva en Chromium no se ejecutó porque el entorno
actual no contiene un runtime de navegador; el contrato estático de assets, el
endpoint real y la suite Python sí fueron verificados. No se presenta esa
revisión como aprobada.

La revisión read-only final no encontró secretos, datos trackeados, artefactos
generados en el índice ni whitespace inválido. El finisher ejecutado con
`--check` terminó con `ok: true`, allowlist completa y todas las validaciones
fijas en código 0. No se hizo staging ni commit.

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0043-home-credit-data-breadth-and-evidence.md
- README.md
- Makefile
- src/cop/data/home_credit.py
- src/cop/evaluation/uncertainty.py
- src/cop/evaluation/feature_ablation.py
- src/cop/evaluation/artifacts.py
- src/cop/evaluation/home_credit.py
- src/cop/evaluation/model_benchmark_v3.py
- src/cop/evaluation/resampling_v3.py
- src/cop/serving/home_credit.py
- src/cop/api.py
- app/web/core/presentation.js
- app/web/home/academic.js
- app/web/home/controller.js
- app/web/language.js
- app/web/shared/model-lab.js
- app/web/index.html
- docs/plans/0042-home-credit-validation-uncertainty.md
- docs/plans/0044-home-credit-reproducible-evidence-chain.md
- tests/unit/data/test_home_credit.py
- tests/unit/test_breadth_comparison.py
- tests/unit/test_home_credit_v5_materializer.py
- tests/unit/test_uncertainty.py
- tests/unit/evaluation/
- tests/integration/test_api.py
- scripts/

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- reports/**
- .venv/**

Expected commit message:

- feat(home-credit): widen historical evidence with paired evaluation
