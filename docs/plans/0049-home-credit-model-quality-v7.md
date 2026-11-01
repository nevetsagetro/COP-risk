# ExecPlan 0049: Home Credit model quality v7

## Estado del documento

- Estado: supersedido por `docs/plans/0051-home-credit-saturation-and-decision-readiness.md`.
- Fecha inicial: 2026-11-01.
- Última actualización: 2026-11-01.
- Responsable: `coordinator`.
- Alcance: robustez de evaluación, tuning, calibración, política y análisis de errores del vertical Home Credit.
- Fuente normativa: `AGENTS.md` y `PLANS.md`.

Este documento conserva el diseño histórico de v7. Sus tareas operativas
quedan supersedidas por el plan 0051, que ejecutó un protocolo local acotado,
congeló la selección y realizó la evaluación one-shot del test.

## Propósito y resultado observable

Crear una nueva evidencia offline que permita responder, con datos cacheados:

1. si el modelo mejora de forma estable cuando se amplía el tuning;
2. si LightGBM, XGBoost y CatBoost son realmente distinguibles mediante deltas
   pareados e intervalos;
3. si las probabilidades están calibradas además de ordenar casos;
4. qué capacidad y supuestos de coste producen una política de revisión
   razonable;
5. dónde se concentran falsos positivos y falsos negativos;
6. si la señal se mantiene por segmentos y seeds.

El frontend sólo presentará artefactos versionados mediante el API. Nunca
entrenará modelos ni calculará una nueva evidencia durante la navegación.

## Base verificada

Inspección realizada el 2026-11-01 mediante `pwd`, `git status --short`,
`find`, lectura de `README.md`, `AGENTS.md`, `PLANS.md` y los planes 0047 y
0048.

Estado comprobado:

- El repositorio contiene un challenger Home Credit `features-v6` con agregados
  históricos ricos y test cerrado.
- El benchmark actual tiene LightGBM v4 con cinco trials completos; XGBoost y
  CatBoost tienen comparaciones v6 cacheadas con tres trials cada uno.
- La evidencia actual incluye validation AP, CV, bootstrap, calibración,
  capacity, errores, segmentos, comparación pareada y sensibilidad de coste.
- El gráfico de train-CV y validation todavía presenta la selección de forma
  separada; esta fase debe hacer explícita la estabilidad entre folds y seeds.
- El servidor local y la interfaz estática ya leen JSON/CSV cacheados; los
  artefactos generados bajo `runs/` y `data/` no son candidatos a commit.

## Alcance

### Wave 0 — Contrato y reproducibilidad

- Congelar un nuevo identificador de evidencia `model-quality-v7`.
- Registrar snapshot, feature version, split seed, fold seeds, model seeds,
  sampler seed, parámetros, versión de búsqueda, hashes y `test_status`.
- Añadir checkpoints por modelo y por seed para reanudar sin repetir trials.
- Mantener `COP_NUM_THREADS` y límites de memoria configurables; no iniciar
  cuatro familias pesadas sin control de concurrencia.

### Wave 1 — Repeated CV y tuning controlado

- Ampliar la búsqueda Optuna de LightGBM, XGBoost y CatBoost a un rango
  suficientemente amplio, con objetivo train-CV Average Precision.
- Usar 50–100 trials como propuesta inicial, sujeto a un presupuesto de CPU
  documentado y a early stopping por fold.
- Repetir CV con varios fold seeds, no sólo cambiar la semilla del modelo.
- Registrar trials completos, fallidos, tiempo, early stopping y parámetros.
- Mantener un baseline fijo para distinguir tuning de cambios de features.

### Wave 2 — Comparación estadística y selección

- Crear predicciones OOF y validation alineadas por `SK_ID_CURR`.
- Comparar LightGBM, XGBoost y CatBoost con bootstrap pareado sobre las mismas
  filas.
- Reportar delta AP, delta ROC-AUC, intervalo 95%, probabilidad de mejora y
  veredicto (`supported`, `not_conclusive` o equivalente).
- Visualizar en un mismo gráfico CV medio con variabilidad y validation AP,
  incluyendo la prevalencia como referencia.
- No declarar un ganador cuando el intervalo del delta cruza cero.

### Wave 3 — Calibración y calidad de probabilidades

- Ajustar calibradores exclusivamente con probabilidades OOF de train.
- Comparar sigmoid/Platt e isotonic sólo si el tamaño efectivo de train y la
  estabilidad permiten hacerlo sin sobreajuste.
- Evaluar validation con Brier, log loss, ECE y reliability bins.
- Separar claramente ranking AP, score calibrado y threshold operativo.
- Calibrar antes de mezclar modelos; no promediar scores de escalas distintas.

### Wave 4 — Política de decisión y trade-off

- Mantener la política primaria como capacidad de revisión, no como threshold
  universal.
- Calcular precision@capacity, recall@capacity, lift, casos revisados,
  positivos capturados y positivos perdidos.
- Añadir una `feasibility gate` antes de presentar una política como útil:
  capacidad máxima permitida, precision mínima requerida, positivos esperados
  por cada 100 revisiones y revisiones necesarias por positivo capturado.
- Comparar siempre contra la prevalencia base. Si la precision de la cola queda
  por debajo de la prevalencia, la política no mejora el orden aleatorio y debe
  marcarse como no viable para ese uso.
- Separar tres preguntas que no deben mezclarse: “¿cuántos casos reviso?”,
  “¿cuántos positivos encuentro?” y “¿cuántas revisiones necesito por positivo
  encontrado?”.
- Extender la sensibilidad de coste con supuestos explícitos para falso
  negativo, revisión innecesaria y coste de revisión.
- Mostrar escenarios de sensibilidad y explicar que no son moneda real ni una
  regla automática de aprobación/rechazo.
- Seleccionar un operating point sólo con train-CV/OOF; validation se utiliza
  para informar la evidencia congelada.

### Wave 5 — Error analysis y feature hypotheses

- Analizar falsos positivos y falsos negativos en validation bajo capacidades
  predefinidas, evitando usar el análisis para abrir el test.
- Agrupar hipótesis por familias: recencia, ratios, dispersión, missingness,
  historial de solicitudes y pagos.
- Cada feature nueva debe tener una ablación controlada, hash de entrada y
  delta pareado; no se incorpora por una historia individual.
- Conservar sólo familias con evidencia estable o documentar el resultado
  negativo.

### Wave 6 — Segmentos, estabilidad y entrega

- Evaluar AP, ROC-AUC, Brier, FPR/FNR, selection rate y capacity por segmentos
  permitidos, sin usar atributos protegidos como inputs.
- Mantener los campos protegidos en `audit_only` y documentar cualquier
  interpretación limitada por tamaño de muestra.
- Comparar fold seeds, model seeds y feature versions en una tabla de historia.
- Exponer en el API sólo artefactos cuyos hashes coincidan.
- Añadir en el scrollytelling una narrativa: hipótesis → experimento →
  resultado → decisión → limitación.

## Fuera de alcance

- No abrir el final test durante tuning, calibración, selección, política o
  análisis de errores.
- No prometer alcanzar una AP, AUC o precision concreta antes de ejecutar la
  evidencia.
- No usar datos privados, PII ni atributos protegidos como variables del
  modelo.
- No introducir TensorFlow, PyTorch, Prefect, MLflow operativo, Docker Compose
  nuevo ni un feature store en este sprint.
- No realizar entrenamiento desde FastAPI, Plotly o el navegador.
- No convertir la política académica en una decisión de crédito automática.

## Decisiones

### Aceptadas

- LightGBM sigue siendo la familia primaria; XGBoost y CatBoost son
  challengers comparables.
- El test final continúa reservado para una evaluación one-shot posterior y
  pre-registrada.
- La selección se basa en train-CV/OOF y la validación se mantiene separada.
- La ejecución debe ser local, reproducible, reanudable y limitada en CPU.

### Pendientes

- Número final de trials según presupuesto de hardware y tiempo observado.
- Número exacto de fold seeds y repeticiones.
- Si isotonic aporta estabilidad suficiente frente a sigmoid.
- Criterio final de promoción académica entre modelo único y blend.
- Supuestos económicos que representarían un caso de negocio real.
- Capacidad máxima, precision mínima y rendimiento mínimo por positivo para un
  escenario operativo concreto; no deben inventarse desde este dataset.

### Propuestas

- Empezar con 5 fold seeds × 3 folds para el benchmark de estabilidad.
- Ejecutar inicialmente 50 trials por familia y ampliar a 100 sólo si los
  checkpoints muestran mejora no saturada.
- Reportar como resultado principal el delta pareado a una capacidad fija,
  acompañado de AP y calibración, en lugar de AP aislada.

## Seguridad y restricciones

- SMOTE-Tomek, si se compara, se ajusta dentro de cada fold de train y nunca
  sobre validation o test.
- Las transformaciones, calibradores y thresholds se ajustan sólo en train u
  OOF según corresponda.
- Toda predicción debe conservar `SK_ID_CURR` y `TARGET` para verificar
  alineación y permitir deltas pareados.
- Cada reporte debe incluir hashes de snapshot, benchmark y predicciones.
- Una anomalía de hash, target ausente o split no disjunto invalida el reporte.

## Plan de ejecución

1. Añadir el contrato v7 y tests de hash/alineación/checkpoint.
2. Implementar repeated CV y reanudar trials sin repetir parámetros.
3. Ejecutar primero un smoke run bounded por familia.
4. Ejecutar el benchmark completo con logs y checkpoints, sin abrir test.
5. Materializar comparaciones pareadas y calibración OOF.
6. Generar política, errores y segmentos desde el mismo conjunto de
   predicciones.
7. Actualizar API, gráficos y scrollytelling desde los JSON generados.
8. Ejecutar validación completa, revisión read-only y sólo después considerar
   autorización de commit.

## Validación y criterios de aceptación

Código y datos:

```bash
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests
.venv/bin/pytest -q
git diff --check
```

Evidencia esperada:

- Cada familia tiene trials completos/fallidos, parámetros, early stopping,
  fold seeds y checkpoints.
- LightGBM, XGBoost y CatBoost tienen predicciones alineadas y deltas pareados
  con intervalos.
- Los reportes contienen Brier/ECE/reliability y especifican el calibrador.
- La política incluye capacidad, precision, recall, errores y supuestos de
  coste.
- El análisis de segmentos y errores no usa el test ni crea inputs protegidos.
- El API rechaza artefactos con hashes incompatibles.
- Chromium muestra la evidencia cacheada sin entrenar y sin errores de consola.

## Registro de progreso

- [x] 2026-11-01 — Confirmar baseline v6, tuning, comparación pareada,
  calibración y política cacheada existentes.
- [~] Wave 0 — Contrato v7 y checkpoints; iniciada la puerta de viabilidad de política.
- [~] Wave 1 — Repeated CV implementado para LightGBM, XGBoost y CatBoost
  (3 seeds × 3 folds); LightGBM se amplió hasta 11 trials completos y un
  trial interrumpido de forma controlada, pero el tuning amplio por familia
  sigue pendiente.
- [~] Wave 2 — Comparación estadística y selección; deltas pareados v6 están
  materializados, pero la selección final pre-registrada sigue pendiente.
- [~] Wave 3 — Calibración comparativa materializada para los tres candidatos
  v6 con OOF train y validation cerrada; isotonic y comparación ampliada siguen
  pendientes.
- [~] Wave 4 — Política de decisión y puerta de viabilidad materializadas;
  los supuestos económicos finales siguen pendientes.
- [~] Wave 5 — Error analysis v7 materializado para LightGBM a capacidad 10%;
  nuevas features dirigidas por errores siguen pendientes.
- [~] Wave 6 — Repeated CV y frontend actualizados; auditoría completa por
  segmentos y estabilidad adicional sigue pendiente.
- [ ] Cierre — Revisión read-only y autorización humana de commit.

## Hallazgos inesperados

- La mejora nominal de LightGBM v6 tuned sobre v5 todavía tiene intervalo
  pareado que cruza cero; por tanto, ampliar tuning no debe presentarse como
  mejora garantizada.
- Las curvas de coste por modelo son muy próximas bajo el escenario primario;
  la presentación más útil compara escenarios de coste sobre un modelo fijo y
  conserva la comparación de modelos en precision/recall.
- La calibración puede cambiar la interpretación de la probabilidad sin
  mejorar el ranking AP; ambas dimensiones deben conservarse separadas.

## Registro de decisiones del plan

- 2026-11-01 — Se separan las seis waves para que cada mejora tenga una
  evidencia y un checkpoint independiente.
- 2026-11-01 — Se prioriza repeated CV y deltas pareados antes de añadir más
  complejidad de features, porque las diferencias actuales son pequeñas.
- 2026-11-01 — Se mantiene la política de revisión como capa de decisión; no
  se convierte el score en aprobación o rechazo automático.
- 2026-11-01 — Se añade una puerta de viabilidad porque capturar positivos no
  justifica por sí solo revisar miles de casos; la política debe demostrar
  rendimiento incremental frente a la prevalencia y respetar un presupuesto.

## Resultados y retrospectiva

El plan permanece activo y todavía no se han ejecutado sus waves completas v7. La base
verificada es la evidencia v6 y la política de coste v3 ya cacheadas. La primera
implementación de Wave 4 ya materializa una comprobación de carga de revisión en la
interfaz.
En la evidencia actual,
validation tiene 8,1% de prevalencia; LightGBM obtiene 48,6% de precision al
revisar el 1%, 34,4% al 5% y 28,0% al 10%. Estos valores son académicos y no
constituyen una promesa de operación; un escenario que revisara 23.000 casos
para capturar 600 positivos tendría aproximadamente 2,6% de precision y sería
rechazado por la nueva puerta de viabilidad.

La repetición v7 de train-CV se ejecutó para LightGBM, XGBoost y CatBoost con
seeds 42, 43 y 44, tres folds y `COP_NUM_THREADS=2`. Las medias AP actuales
son 26,44% (LightGBM), 26,34% (XGBoost) y 26,19% (CatBoost); sus desviaciones
son 0,065, 0,052 y aproximadamente 0,08 puntos porcentuales. El reporte
`runs/home-credit-static-v6/repeated-cv-v7.json` conserva hashes y el test
cerrado. No es una promoción ni una mejora de validation; es evidencia de
estabilidad de los candidatos seleccionados.

La extensión controlada de LightGBM terminó con 11 trials completos y un
trial cancelado durante la ejecución para mantener el límite de CPU. El mejor
CV AP siguió en 26,48% y la validación en 27,52%; frente al baseline, el delta
pareado fue +0,39 puntos porcentuales con IC95% de -0,03 a +0,85 y veredicto
`not_conclusive`. Por tanto, no se afirma que el tuning haya producido una
mejora estadísticamente demostrada.

XGBoost se amplió después con 10 trials completos, sin fallos, usando el mismo
snapshot v6 y el mismo límite de dos hilos. Su validation AP fue 27,35% frente
a 27,31% en v5; el delta pareado fue +0,04 puntos porcentuales con IC95% de
-0,35 a +0,47 y veredicto `not_conclusive`. Repeated CV actualizado dio una
media de 26,34% AP con desviación de 0,052 puntos porcentuales. La calibración
y el reporte de calidad se regeneraron después del cambio y sus hashes fueron
aceptados por el API.

CatBoost completó también 10 trials. Su validation AP fue 27,08% frente a
27,23% en v5; el delta pareado fue -0,14 puntos porcentuales con IC95% de
-0,66 a +0,41 y veredicto `not_conclusive`. Repeated CV dio 26,19% AP de media
con variación aproximada de 0,08 puntos porcentuales. La comparación no autoriza
a descartarlo por una sola validación, pero tampoco demuestra una mejora.

El API y el frontend ahora registran explícitamente la regla de selección
`highest mean train-CV Average Precision`: LightGBM lidera con 26,44% medio,
seguido de XGBoost con 26,34% y CatBoost con 26,19%. Esta regla sólo decide
qué candidato se lleva adelante para la comprobación externa; no convierte el
resultado en una promoción ni en una decisión automática.

La política operativa también dejó de depender de un threshold fijo `0,5`.
Cada candidato selecciona su capacidad en train OOF calibrado minimizando el
coste relativo primario declarado; en esta ejecución el punto seleccionado es
30% para las tres familias. Aplicado una vez a validation, produce precision y
recall de 18,69%/69,07% para LightGBM, 18,67%/68,99% para XGBoost y
18,43%/68,11% para CatBoost. El 10% continúa mostrado como referencia de
capacidad, no como threshold científico universal.

La conclusión de la interfaz se actualizó para consumir el benchmark v6/v7
actual en lugar de resumir únicamente la incertidumbre v3 histórica. Ahora
muestra los AP de LightGBM, XGBoost y CatBoost, el delta pareado de LightGBM y
la carga de la cola al 10% (4.629 casos revisados en la validación actual).
También se corrigió un error de alcance JavaScript que impedía cargar la
conclusión tras el primer render; Chromium vuelve a cargar la evidencia sin
errores de consola.

Se materializó también `decision-quality-v7.json` para los tres candidatos
actuales. El calibrador sigmoide se ajusta sólo con probabilidades OOF de train
y se evalúa una vez en validation. En esta ejecución, el Brier de XGBoost pasa
de 0,0672 a 0,0666; LightGBM pasa de 0,0665 a 0,0665 y CatBoost de 0,1808 a
0,0668. El AP permanece sin cambios, como debe ocurrir al separar calibración
de ranking. El frontend muestra esta diferencia en un gráfico independiente.

El error analysis v7 se generó para LightGBM en la capacidad de revisión del
10%, con umbral derivado de la cola ordenada y no fijado arbitrariamente en
0,5. En validation produce 3.245 falsos positivos y 2.373 falsos negativos;
los cortes por missingness, income y credit se exponen sólo como hipótesis de
feature engineering y no como afirmación de fairness. La página muestra ahora
este análisis junto al benchmark v6.

El mismo operating point se materializó también para XGBoost y CatBoost. Los
errores agregados en validation son LightGBM 3.245 FP / 2.373 FN, XGBoost
3.256 FP / 2.384 FN y CatBoost 3.293 FP / 2.421 FN. La interfaz conserva el
gráfico segmentado del candidato seleccionado y añade el resumen comparable
de las tres familias; no se interpreta como auditoría de fairness.

Validación ejecutada después de esta implementación parcial:

```text
ruff format --check: 158 files already formatted
ruff check: All checks passed
mypy: Success: no issues found in 109 source files
pytest: 175 passed
git diff --check: passed
Chromium: review-burden table and cost chart rendered with no console errors
```

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0049-home-credit-model-quality-v7.md
- src/cop/evaluation/model_benchmark_v3.py
- src/cop/evaluation/repeated_cv.py
- src/cop/evaluation/decision_quality_v3.py
- src/cop/evaluation/policy.py
- src/cop/evaluation/uncertainty.py
- src/cop/evaluation/error_analysis_v3.py
- src/cop/data/home_credit.py
- scripts/run_home_credit_model_benchmark_v3.py
- scripts/run_home_credit_repeated_cv.py
- scripts/compare_home_credit_tuning.py
- scripts/run_home_credit_decision_quality.py
- scripts/run_home_credit_error_analysis.py
- scripts/run_home_credit_stability.py
- src/cop/serving/home_credit.py
- app/web/home/academic.js
- app/web/index.html
- tests/unit/
- tests/integration/test_api.py
- README.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- artifacts/**
- .venv/**

Expected commit message:

- feat(home-credit): strengthen model quality evidence
