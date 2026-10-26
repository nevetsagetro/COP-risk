# ExecPlan 0045: Controlled heavy-family execution

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-10-26.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: hacer reanudable y observable la búsqueda offline de las cuatro
  familias clásicas del benchmark Home Credit.
- Fuente normativa: `AGENTS.md`, `PLANS.md` y ExecPlan 0044.

## Propósito y resultado observable

LightGBM, XGBoost, CatBoost y Logistic Regression permanecen en el benchmark.
Cada familia se ejecuta en su propio proceso con límite explícito de CPU,
timeout, log y checkpoint. Si una ejecución se interrumpe dentro de Optuna,
los trials completados se conservan en un estudio local aislado y el siguiente
intento continúa desde ese estado. La aplicación sólo sirve artefactos
publicados y nunca inicia entrenamiento.

## Base verificada

El runner existente ya aislaba familias y registraba logs/checkpoints, pero el
estado de Optuna vivía únicamente en memoria. Por tanto, un corte durante una
familia pesada obligaba a repetir sus trials. Se verificaron los siguientes
componentes antes del cambio:

- `scripts/run_home_credit_breadth_benchmark.py` ejecuta una familia por
  proceso y valida sus hashes.
- `scripts/reproduce_home_credit.py` reanuda etapas publicadas por checkpoint.
- `src/cop/evaluation/model_benchmark_v3.py` ejecuta Optuna en batches.
- `make breadth-report THREADS=2 BREADTH_TRIALS=3` reutiliza los cuatro
  resultados publicados sin lanzar entrenamiento.

## Alcance

- Persistencia aislada del estudio Optuna por familia y versión del espacio.
- Metadatos de estudio y storage en el progreso de cada familia.
- Test unitario del identificador estable de reanudación.
- Documentación del comportamiento reproducible.

## Fuera de alcance

- Cambiar las familias, sus fórmulas, métricas o datos.
- Entrenar durante el arranque de la aplicación.
- Abrir el test final.
- Introducir Prefect, MLflow, Docker, cloud o un servicio externo.
- Paralelizar familias y aumentar el presupuesto de CPU de forma implícita.

## Decisiones

### Aceptadas

- Cada familia tiene un SQLite local de Optuna independiente.
- La identidad del estudio incluye modelo, versión del espacio, folds, seed y
  si se usa SMOTE-Tomek.
- Sólo los trials en estado `COMPLETE` cuentan para el presupuesto solicitado.
- Los artefactos de ejecución permanecen bajo `runs/` y no se versionan.

### Pendientes

- Una futura ampliación del presupuesto debe medirse primero con el mismo
  límite de recursos y una nueva versión explícita del espacio de búsqueda.
- El cierre de milestone requiere la revisión read-only y el finisher.

### Propuestas

- Mantener el perfil actual 3/8/5/5 hasta que exista evidencia de que un
  presupuesto mayor aporta una mejora reproducible.

## Seguridad y restricciones

- Sólo se usan datos públicos/anónimos ya presentes en el snapshot local.
- El test continúa `unopened`.
- No se almacenan credenciales, secretos ni filas adicionales en checkpoints.
- La aplicación consume JSON/CSV cacheados y no ejecuta Optuna.
- El número de threads se limita a los valores aceptados por los runners.

## Plan de ejecución

1. Definir una identidad estable para cada estudio y su base SQLite local.
2. Crear/cargar el estudio con `load_if_exists` cuando exista un progreso.
3. Contar trials completos y ejecutar sólo el restante en batches.
4. Registrar el storage y el número de trials en el progreso JSON.
5. Documentar la reanudación y validar el benchmark cacheado sin reentrenar.
6. Ejecutar tests, lint, tipos, diff check y revisión read-only.

## Validación y criterios de aceptación

```bash
make breadth-report THREADS=2 BREADTH_TRIALS=3
.venv/bin/pytest -q
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests
git diff --check
```

Se acepta cuando las cuatro familias siguen presentes, el comando reutiliza
los resultados válidos, el estado de Optuna es aislado por familia, no se
entrena desde la app y todas las validaciones pasan.

## Registro de progreso

- [x] 2026-10-26 — Inspeccionar runner, checkpoints y presupuesto de CPU.
- [x] 2026-10-26 — Persistir el estudio Optuna por familia.
- [x] 2026-10-26 — Añadir test del contrato de identidad y reanudación.
- [x] 2026-10-26 — Actualizar README con el comportamiento operativo.
- [x] 2026-10-26 — Reutilizar el benchmark v5 y comprobar los cuatro modelos.
- [x] 2026-10-26 — Ejecutar `pytest`: 168 tests pasan.
- [x] 2026-10-26 — Ejecutar Ruff, mypy y diff check.
- [ ] 2026-10-26 — Revisión read-only y cierre mediante finisher.

## Hallazgos inesperados

- El mecanismo anterior reanudaba etapas completas, pero no trials individuales
  dentro de Optuna.
- `TRIALS=50` sigue siendo un techo de experimento; los caps locales 3/8/5/5
  limitan el perfil seguro a 21 trials.
- El benchmark cacheado ya era válido, por lo que la validación no necesitó
  repetir entrenamiento pesado.

## Registro de decisiones del plan

- 2026-10-26 — Se eligió SQLite local de Optuna porque permite reanudar trials
  sin añadir una dependencia de servicio ni cambiar el contrato de la app.
- 2026-10-26 — Se mantuvieron las cuatro familias para preservar la evidencia
  comparativa; el control se aplica al proceso y al presupuesto, no eliminando
  modelos.
- 2026-10-26 — Se dejó el test cerrado y se evitó cualquier modificación de
  métricas o fórmulas.

## Resultados y retrospectiva

La persistencia de estado quedó implementada en
`src/cop/evaluation/model_benchmark_v3.py`. La cadena breadth reutilizó el
snapshot y los cuatro reports existentes; no lanzó entrenamiento y confirmó
que los hashes seguían siendo válidos. La suite completa pasó con 168 tests en
112.48 segundos; Ruff, mypy y `git diff --check` también pasaron.

El comando único de reproducción usa por defecto el presupuesto publicado de
dos threads acotados para reutilizar esa evidencia; `THREADS=1` queda como
opción explícita para generar una nueva ejecución con menor presupuesto.

La prueba ejecutada valida el contrato de identidad y la cadena publicada,
pero no fuerza una interrupción real de un trial pesado. Esa prueba de larga
duración queda como riesgo residual antes del cierre final del milestone.

## Version-control allowlist

Tracked files or directories allowed:

- README.md
- .gitignore
- src/cop/evaluation/model_benchmark_v3.py
- tests/unit/test_optuna_resume.py
- docs/plans/0045-controlled-heavy-family-resume.md

Generated artifacts forbidden:

- data/**
- runs/**
- *.db
- .venv/**

Expected commit message:

- feat(execution): resume heavy model families from persisted trials
