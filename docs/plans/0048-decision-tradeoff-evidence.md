# ExecPlan 0048: explicit review-policy trade-off evidence

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-11-01.
- Última actualización: 2026-11-01.
- Responsable: `coordinator`.
- Alcance: materializar y presentar sensibilidad de coste para la cola de
  revisión Home Credit.
- Fuente normativa: `AGENTS.md` y `PLANS.md`.

## Propósito y resultado observable

La aplicación debe explicar por qué un falso positivo puede ser asumible
cuando representa una revisión adicional, mientras que un falso negativo puede
ser más costoso para el objetivo de detectar casos positivos. El informe debe
mostrar la relación capacidad → positivos encontrados → errores → coste
relativo bajo supuestos explícitos.

## Base verificada

La API ya sirve `decision-quality-v3.json` desde artefactos locales y la
interfaz ya muestra precision@capacity, recall@capacity y lift. La validación
se basa en predicciones cacheadas; el navegador no entrena modelos ni abre el
test. `src/cop/evaluation/decision_quality_v3.py` ya calibra con OOF de train
antes de calcular la calidad en validation.

## Alcance

- Añadir curvas de sensibilidad de coste a la evidencia de decision quality.
- Mostrar una curva cacheada en el panel Home Credit de política.
- Añadir pruebas unitarias e integración de la nueva evidencia.
- Mantener la interpretación como unidades relativas académicas, no como
  pérdidas monetarias ni autorización de crédito.

## Fuera de alcance

- No cambiar modelos, features, split, threshold selection ni test.
- No entrenar desde la aplicación.
- No afirmar que el coste de un error es conocido en un entorno real.
- No aplicar umbrales de aprobación o rechazo automáticamente.

## Decisiones

### Aceptadas

- La política se expresa primero como capacidad de revisión, no como un
  umbral universal de probabilidad.
- La curva primaria asigna 1.00 unidades a un positivo observado perdido,
  0.05 a una revisión innecesaria y 0.02 a cada caso revisado.
- Se muestran escenarios `review_priority`, `balanced` y `strict` para evitar
  esconder la sensibilidad del resultado.

### Pendientes

- Las unidades económicas reales, LGD, EAD, margen y coste operativo no están
  definidos para este dataset académico.

### Propuestas

- Si el proyecto incorpora un caso de negocio futuro, sustituir los valores
  relativos por supuestos aprobados y documentados, manteniendo la misma
  interfaz de sensibilidad.

## Seguridad y restricciones

- Sólo se usan targets y scores de validation ya materializados.
- El test permanece `unopened`.
- Las filas seleccionadas se interpretan como una cola de revisión; un falso
  positivo no se presenta como un rechazo de crédito.
- Se conservan los límites de uso académico de Home Credit.

## Plan de ejecución

1. Implementar el cálculo determinista de coste por capacidad y escenarios.
2. Regenerar el artefacto `decision-quality-v3.json` offline.
3. Integrar una visualización y una nota de supuestos en el panel de política.
4. Ejecutar tests, lint, tipos y comprobación de diff.
5. Revisar la respuesta API y el HTML servido.

## Validación y criterios de aceptación

```bash
.venv/bin/pytest -q tests/unit/test_decision_quality_v3.py tests/integration/test_api.py
.venv/bin/ruff check src/cop/evaluation/decision_quality_v3.py tests
.venv/bin/mypy src tests
git diff --check
```

Se acepta cuando cada modelo disponible contiene una curva con positivos,
falsos positivos, falsos negativos y coste relativo por capacidad; la API la
expone sin abrir el test; y el frontend explica que los supuestos no son
costes monetarios reales.

## Registro de progreso

- [x] 2026-11-01 — Auditar policy y decision-quality existentes.
- [x] 2026-11-01 — Implementar sensibilidad de coste en validation.
- [x] 2026-11-01 — Regenerar el artefacto cacheado.
- [x] 2026-11-01 — Integrar curva y explicación en Home Credit.
- [x] 2026-11-01 — Ejecutar validación completa del repositorio y revisión
  humana del panel Home Credit.

## Hallazgos inesperados

- `decision-quality-v3.json` es un informe por modelo; la política de coste
  debe leerse desde `models[model].cost_policy`, no desde una clave global.
- La política existente usa capacidades discretas y por eso la curva nueva no
  interpola métricas entre puntos no evaluados.

## Registro de decisiones del plan

- 2026-11-01 — Se elige una cola de revisión para representar el falso positivo
  como trabajo adicional y no como rechazo automático.
- 2026-11-01 — Se añade sensibilidad de escenarios para que el informe no
  presente un supuesto económico único como verdad.

## Resultados y retrospectiva

La implementación añade `cost_policy` a cada modelo del informe de decision
quality. El escenario primario usa 1.00 para un positivo observado perdido,
0.05 para una revisión innecesaria y 0.02 por caso revisado; también conserva
escenarios balanced y strict. El artefacto v3 fue regenerado desde las
predicciones cacheadas de validation y mantiene `test_status: unopened`.

La curva se comprobó en Chromium en `#home-policy-cost-chart`, con nota de
supuestos visible y sin errores de consola. Como las curvas por modelo eran
prácticamente coincidentes, la visualización final usa LightGBM como ejemplo
fijo y compara los tres escenarios de coste; la comparación entre modelos
permanece en los gráficos de precision/recall. Pasan los 2 tests unitarios de
decision quality, los 7 tests de integración API, Ruff y mypy; la suite
completa pasó con 173 tests antes del último ajuste visual y la validación
dirigida posterior también pasa.

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0048-decision-tradeoff-evidence.md
- src/cop/evaluation/decision_quality_v3.py
- app/web/home/academic.js
- app/web/index.html
- tests/unit/test_decision_quality_v3.py
- tests/integration/test_api.py

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- .venv/**

Expected commit message:

- feat(home-credit): expose review policy trade-off evidence
