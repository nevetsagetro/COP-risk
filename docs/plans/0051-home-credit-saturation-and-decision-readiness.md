# ExecPlan 0051: Home Credit saturation y decision readiness

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-11-01.
- Última actualización: 2026-11-01.
- Responsable: `coordinator`.
- Alcance: llevar el vertical Home Credit hasta el límite defendible de su evidencia sin perseguir mejoras marginales de AP.
- Fuente normativa: `AGENTS.md` y `PLANS.md`.

Este plan no autoriza abrir el test final, introducir datos privados, entrenar
desde el frontend ni declarar un modelo apto para decisiones crediticias.

## Propósito y resultado observable

Cerrar la etapa de mejora del dataset Home Credit con una respuesta rigurosa a
tres preguntas:

1. ¿Qué señal adicional queda realmente disponible en los datos actuales?
2. ¿Las mejoras son estables y cambian una decisión, o sólo ruido estadístico?
3. ¿Cuál es la mejor política académica de priorización bajo supuestos
   explícitos?

El resultado será un informe congelado y una demo que muestren el modelo
seleccionado, sus límites, la política de revisión y un criterio explícito de
parada. No se declarará que el modelo es un aprobador/rechazador real.

## Base verificada

Inspección realizada el 2026-11-01 mediante `pwd`, `git status --short`,
`find`, lectura de `README.md`, `AGENTS.md`, `PLANS.md` y los planes activos
0049 y propuesto 0050.

Estado comprobado:

- Home Credit se presenta como evidencia cacheada mediante FastAPI y frontend
  estático; el navegador no entrena.
- El benchmark actual contiene LightGBM, XGBoost y CatBoost, repeated train-CV,
  calibración OOF, incertidumbre, política de capacidad y análisis de errores.
- La validation AP actual ronda 27.5% para los mejores candidatos y la
  prevalencia observada ronda 8.1%; estas cifras requieren contexto de split,
  versión de features y reporte de origen.
- La política actual materializada usa una capacidad del 30% bajo supuestos de
  coste relativos; no es un threshold universal ni una decisión de crédito.
- El test final permanece cerrado.
- El repositorio contiene cambios locales v6/v7 no committeados. Este plan no
  permite restaurarlos, descartarlos ni mezclar cambios de UCI.

## Alcance

### Wave 0 — Definir saturación y contrato de evidencia

- Crear un registro único de experimentos con dataset fingerprint, feature
  version, split, seeds, parámetros, input hashes y estado del test.
- Separar métricas de ranking, calibración y decisión.
- Definir antes de ejecutar qué se considera una mejora material: estabilidad
  en repeated CV, intervalo pareado, mejor calibración o reducción de coste,
  no una décima aislada de AP.
- Registrar una hipótesis por experimento y una decisión posterior: conservar,
  descartar o dejar inconcluso.

### Wave 1 — Auditoría de señal y cobertura de datos

- Inventariar todas las familias disponibles y su cobertura real por fila.
- Confirmar qué tablas, columnas, ventanas, agregaciones y ratios están
  efectivamente presentes en la versión final.
- Auditar missingness, cardinalidad, duplicados, columnas constantes y
  posibles fugas temporales o de target.
- Comparar tres referencias: prevalencia, `EXT_SOURCE_1/2/3` y pipeline completo.
- Medir cuánto valor aporta cada familia con ablación controlada, no por
  importancia individual de una feature.
- Si una tabla o familia no aporta mejora estable, conservar el hallazgo
  negativo y no seguir optimizándola indefinidamente.

### Wave 2 — Benchmark final con presupuesto controlado

- Ejecutar sólo las familias y modelos justificables por Wave 1.
- Usar early stopping, checkpoints, límite de CPU y ejecución reanudable.
- Mantener LightGBM como candidato primario y XGBoost/CatBoost como challengers.
- Usar repeated CV con fold seeds y predicciones OOF alineadas.
- Realizar tuning suficiente para comparar protocolos, pero detener una familia
  si los trials se estabilizan sin mejora práctica.
- No añadir modelos neuronales como respuesta automática a una mejora pequeña;
  conservar MLP como challenger documentado si ya existe evidencia.

### Wave 3 — Incertidumbre y selección final

- Comparar candidatos mediante bootstrap pareado sobre las mismas filas.
- Reportar AP, ROC-AUC, Brier, ECE y deltas con intervalos.
- Marcar explícitamente `conclusive`, `not_conclusive` o `worse`.
- Seleccionar por regla predeclarada de train-CV/OOF y usar validation como
  comprobación externa.
- Pre-registrar el candidato final antes de cualquier apertura one-shot del
  test.
- Si las diferencias no son concluyentes, escoger por simplicidad,
  calibración, estabilidad o coste de operación, no por la cifra máxima.

### Wave 4 — Política útil, no sólo score alto

- Calibrar las probabilidades con OOF y evaluar en validation.
- Comparar capacidades de revisión soportadas por la evidencia.
- Reportar para cada capacidad: casos revisados, precision, recall, lift,
  positivos capturados, falsos positivos, coste esperado y revisiones por
  positivo capturado.
- Simular bandas `approve recommendation / manual review / decline
  recommendation` únicamente como política académica.
- Ejecutar sensibilidad sobre coste de falso negativo, falso positivo y
  revisión manual.
- Definir una puerta de viabilidad: si la política no mejora el orden aleatorio
  o exige una capacidad incompatible con el escenario, marcarla como no viable.

### Wave 5 — Robustez, errores y explicabilidad

- Analizar falsos positivos y falsos negativos por capacidad y por segmentos
  observables permitidos.
- Evaluar estabilidad por fold, seed, feature version y segmento.
- Añadir explicaciones globales y locales sin usar atributos protegidos como
  inputs.
- Documentar la selección sesgada del target: los rechazados históricos no
  tienen resultado observado.
- Separar evidencia descriptiva de cualquier afirmación causal o de fairness.

### Wave 6 — Cierre de la etapa y demostración posterior

- Crear una tabla de historia `baseline → feature families → candidate → policy`.
- Redactar una conclusión basada en la evidencia, incluyendo hallazgos
  negativos y el criterio de parada.
- Dejar preparado el contrato final para que la landing HR y el drilldown
  técnico del plan 0050 se implementen después de congelar los resultados.
- Mostrar la utilidad como priorización de revisión, no como aprobación o
  rechazo automático.
- Congelar reportes, hashes, configuración y model card.

## Fuera de alcance

- No convertir Home Credit en un sistema de lending real.
- No inferir el comportamiento de solicitantes rechazados sin datos adicionales.
- No abrir el test durante selección, tuning, calibración, política o análisis
  de errores.
- No perseguir una cifra concreta de AP/AUC sin evidencia de mejora material.
- No introducir modelos complejos, TensorFlow, nuevas dependencias o datasets
  privados sólo para aumentar la métrica.
- No modificar el vertical UCI.
- No ejecutar entrenamiento desde FastAPI, Plotly o el navegador.

## Decisiones

### Aceptadas

- La utilidad defendible actual es priorizar revisiones bajo capacidad limitada.
- La selección se realiza con train-CV/OOF; validation informa y el test sigue
  reservado.
- La política se evalúa con calibración y costes explícitos, no con threshold
  arbitrario `0.5`.
- La evidencia se materializa offline y la aplicación sólo la presenta.

### Pendientes

- Tamaño mínimo de una mejora práctica para declarar un experimento superior.
- Número final de fold seeds, trials y presupuesto máximo por familia.
- Escenarios de costes que se mostrarán por defecto en la demo.
- Si el test se abrirá una única vez al cierre de este milestone.
- Si la siguiente etapa usará otro dataset con aceptados y rechazados.

### Propuestas

- Considerar una mejora material sólo si se mantiene en repeated CV, el delta
  pareado no cruza cero o mejora de forma clara la calibración/coste.
- Parar tuning cuando los mejores trials converjan y ningún resultado cambie
  la selección o la política.
- Declarar el dataset “saturado para este objetivo” cuando nuevas familias no
  produzcan mejoras estables ni cambios útiles en la política.

## Seguridad y restricciones

- Utilizar únicamente datos públicos anonimizados o sintéticos.
- No usar atributos protegidos como variables de decisión.
- Mantener hashes, seeds, configuración y estado del test en cada reporte.
- Mantener los límites de CPU y memoria; cada familia debe poder reanudarse.
- No presentar probabilidades calibradas sin evidencia de calibración.
- Todas las recomendaciones de aprobación/rechazo deben incluir la etiqueta
  `academic recommendation` y la necesidad de revisión humana.

## Plan de ejecución

1. Revisar y congelar el contrato de evidencia actual.
2. Materializar el inventario de cobertura y la comparación de anchors.
3. Ejecutar ablaciones sólo de familias con hipótesis explícita.
4. Ejecutar el benchmark final con checkpoints, early stopping y recursos
   limitados.
5. Generar OOF, bootstrap pareado, calibración y sensibilidad de política desde
   el mismo run.
6. Aplicar el criterio de saturación y registrar también resultados negativos.
7. Generar la conclusión, model card y datos cacheados que consumirá la futura
   landing/demo.
8. Cerrar el benchmark y pre-registrar el candidato antes de abrir el test.
9. Abrir el test una sola vez y generar el informe final.
10. Implementar posteriormente la demo del plan 0050 con la evidencia
    congelada.
11. Validar backend, frontend, Chromium, responsive y separación Home/UCI.
12. Ejecutar la revisión read-only y mantener el plan activo hasta completar
   las validaciones obligatorias.

## Validación y criterios de aceptación

Comandos mínimos:

```bash
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/mypy src tests
.venv/bin/pytest -q
git diff --check
git status --short
```

El milestone se acepta sólo si:

- cada resultado tiene dataset, feature version, split, seeds y hashes;
- las comparaciones usan filas alineadas y deltas pareados;
- el test continúa cerrado hasta la decisión pre-registrada;
- existe una conclusión que distingue mejora estadística, mejora práctica y
  resultado inconcluso;
- la política muestra capacidad, precision, recall, costes y límites;
- los resultados negativos quedan documentados;
- la futura landing HR y el drilldown técnico no mezclan Home Credit con UCI;
- no hay entrenamiento ni llamadas pesadas al abrir la aplicación;
- Chromium no muestra errores de consola, 404 de assets ni gráficos rotos;
- la demo no presenta el modelo como apto para aprobar/rechazar crédito real.

## Registro de progreso

- 2026-11-01 — completado: inspección del repositorio y del plan v7.
- 2026-11-01 — completado: identificación del objetivo de saturación sin
  perseguir décimas.
- 2026-11-01 — completado: cadena reproducible controlada reutilizó benchmarks
  válidos por hash y materializó la comparación de amplitud histórica.
- 2026-11-01 — completado: candidato LightGBM pre-registrado y test Home Credit
  evaluado una sola vez con claim, hashes y predicciones con TARGET.
- 2026-11-01 — completado: resultado final integrado en API, landing y
  drilldown técnico.
- 2026-11-01 — completado: validación final de frontend, revisión read-only y
  cierre del milestone.

## Hallazgos inesperados

- Las mejoras de modelo deben interpretarse junto con incertidumbre y coste;
  una AP superior no garantiza una política mejor.
- El target observado no cubre solicitudes rechazadas, por lo que el límite
  metodológico puede alcanzarse antes que el límite computacional.
- El working tree contiene cambios locales v6/v7 no committeados y debe
  preservarse durante la implementación.

## Registro de decisiones del plan

- 2026-11-01 — propuesta: usar saturación de señal, estabilidad y utilidad
  como criterio de cierre, en lugar de la métrica máxima aislada.
- 2026-11-01 — propuesta: tratar el siguiente salto de calidad como mejora de
  evidencia y política, no como adición automática de modelos complejos.
- 2026-11-01 — aceptada: la demo queda fuera de la implementación inmediata y
  se ejecutará sólo después de congelar la evidencia final.

## Resultados y retrospectiva

La evidencia final está materializada en `runs/home-credit-static-v6`. El
milestone queda validado por el check read-only del finisher: Ruff, mypy,
pytest, diff y ausencia de datos versionados pasaron correctamente.

## Version-control allowlist

Tracked files or directories allowed:

- Makefile
- src/cop/evaluation/
- src/cop/data/
- configs/home-credit-final-v7.json
- src/cop/serving/home_credit.py
- src/cop/api.py
- scripts/
- app/web/home/
- app/web/core/
- app/web/shared/
- app/web/index.html
- app/web/styles.css
- tests/
- docs/plans/0051-home-credit-saturation-and-decision-readiness.md
- docs/plans/0047-home-credit-rich-history-v6.md
- docs/plans/0048-decision-tradeoff-evidence.md
- docs/plans/0049-home-credit-model-quality-v7.md
- docs/plans/0050-home-credit-hr-landing-and-model-utility.md
- README.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- reports/**
- .pytest_cache/**
- .mypy_cache/**
- __pycache__/**

Expected commit message:

- feat(home-credit): close model saturation and decision-readiness milestone
