# ExecPlan 0047: Home Credit rich-history challenger v6

## Estado del documento

- Estado: activo.
- Fecha inicial: 2026-11-01.
- Última actualización: 2026-11-01.
- Responsable: `coordinator`.
- Alcance: ampliar el candidato Home Credit v5 con agregados estadísticos
  leakage-safe de bureau, previous applications e installments.
- Fuente normativa: `AGENTS.md` y `PLANS.md`.

## Propósito y resultado observable

Crear un candidato `features-v6` que mida si la historia ya materializada en
v5 mejora cuando se conserva más información de distribución, dispersión y
recencia, sin entrenar desde la interfaz ni modificar v5.

## Base verificada

El repositorio contiene `features-v5`, que incorpora `bureau_balance`,
`POS_CASH_balance` y `credit_card_balance`, y un benchmark cacheado v3→v5.
Los agregados principales de bureau, previous applications e installments aún
conservan principalmente sumas y conteos. La ejecución local dispone de las
tablas públicas bajo `data/raw/home-credit`.

## Alcance

- Añadir agregados v6 en `src/cop/data/home_credit.py`.
- Añadir el materializador local `scripts/materialize_home_credit_v6.py`.
- Añadir pruebas unitarias de estadísticas, orden de entidades y exclusión de
  filas futuras.
- Documentar la reproducción y el estado de evidencia.

## Fuera de alcance

- No abrir el test final.
- No reemplazar v5 ni declarar un ganador sin benchmark v6 validado.
- No entrenar desde el navegador.
- No añadir nuevas dependencias ni modificar la lógica UCI.

## Decisiones

### Aceptadas

- v6 será un challenger separado y conservará el split y target de v5.
- Los cálculos se ejecutarán offline, con chunks y `COP_NUM_THREADS`.
- Las filas con fechas relativas positivas se excluyen antes de agregar.

### Pendientes

- La selección del candidato final requiere un benchmark v6 y deltas paired
  contra v5.

### Propuestas

- Si las mejoras no son estables, mantener v5 como evidencia principal y
  presentar v6 como resultado negativo reproducible.

## Plan de ejecución

1. Implementar agregados ricos deterministas y leakage-safe.
2. Materializar v6 desde el snapshot v5, leyendo historia por chunks.
3. Ejecutar pruebas y materialización local; dejar el benchmark como etapa
   separada y reanudable.
4. Si el snapshot es válido, ejecutar el benchmark bounded por modelo y
   comparar v5→v6 con bootstrap paired.

## Validación y criterios de aceptación

```bash
.venv/bin/pytest -q tests/unit/data/test_home_credit.py
.venv/bin/ruff check src/cop/data/home_credit.py scripts/materialize_home_credit_v6.py tests/unit/data/test_home_credit.py
.venv/bin/mypy src tests
git diff --check
```

La implementación no se considera evidencia de mejora hasta que exista un
benchmark v6 con `test_status: unopened`, hash del snapshot y comparación
paired contra v5.

## Registro de progreso

- [x] 2026-11-01 — Auditar v5 y localizar familias históricas todavía pobres.
- [x] 2026-11-01 — Añadir contrato del challenger v6.
- [x] 2026-11-01 — Implementar agregados y materializador por chunks.
- [x] 2026-11-01 — Ejecutar pruebas y materializar `features-v6` con hashes.
- [x] 2026-11-01 — Ejecutar benchmark controlado de LightGBM y comparación paired.
- [x] 2026-11-01 — Corregir la reanudación del sampler y versionar el espacio
  de tuning como v4.
- [x] 2026-11-01 — Ejecutar cinco trials v4 únicos con early stopping.
- [x] 2026-11-01 — Materializar comparación hashada v5→v6 tuned.
- [x] 2026-11-01 — Exponer la evidencia v6 en la API y el capítulo Home
  Credit sin ejecutar trabajos en el navegador.
- [x] 2026-11-01 — Comparar XGBoost v6 con su baseline y presentar el resultado
  negativo junto a LightGBM.
- [x] 2026-11-01 — Comparar CatBoost v6 con su baseline y presentar las tres
  familias en la evidencia Home Credit.

## Hallazgos inesperados

- v5 ya usa las tres tablas históricas que inicialmente faltaban; por ello v6
  se concentra en calidad de agregación, no en añadir otra tabla.

## Registro de decisiones del plan

- 2026-11-01 — Se elige una mejora incremental de estadísticas y no un nuevo
  modelo, porque el cuello de botella observado es la representación histórica.
- 2026-11-01 — Se detecta que reabrir TPESampler con el mismo seed repetía su
  secuencia; se corrige con un seed derivado del número de trials registrados y
  se invalida el estudio v3 duplicado a favor del estudio v4 limpio.

## Resultados y retrospectiva

La materialización v6 conserva 307.511 entidades, 46.206 filas de test y el
estado `unopened`. El benchmark LightGBM de tres folds mejora CV AP de 0.26158
(v5) a 0.26304 (v6), pero la validación congelada pasa de 0.271234 a
0.271151. La comparación paired sobre las mismas filas da delta v6-v5 de
0.000083, IC95% [-0.004090, 0.003387] y veredicto `not_conclusive`. No se
promueve v6 ni se presenta como una mejora de accuracy; el siguiente trabajo
debe buscar una señal distinta o una validación más estable antes de añadir
más complejidad.

El espacio v4 de LightGBM añade learning rates de 0.01–0.08, hasta 2.500
árboles, hasta 127 hojas y regularización ampliada. En cinco trials completos,
el mejor CV AP llegó a 0.264813 y la validación a 0.275173 (27.52%), frente a
0.271234 (27.12%) del benchmark v5. El reporte hashado
`runs/home-credit-static-v6/tuning-comparison-v5-v6.json` da delta paired
`+0.003939`, IC95% `[-0.000251, +0.008477]`, probabilidad bootstrap de mejora
96.4%, pero veredicto `not_conclusive`. Los tres parámetros registrados son
distintos y el estudio ya no reinicia la secuencia del sampler al reanudarse.
Los dos trials adicionales tampoco superaron el mejor CV; el resultado es
prometedor, no una promoción definitiva. El estudio queda reanudable para
ampliar trials.

El challenger XGBoost v6, con tres trials únicos, obtiene 0.270787 AP en
validation frente a 0.273084 de XGBoost v5. Su delta paired es -0.002296,
IC95% [-0.006050, +0.002123] y veredicto `not_conclusive`. La app muestra
ambas familias para que la selección no dependa de presentar sólo el resultado
favorable de LightGBM.

CatBoost v6 obtiene 0.271995 AP frente a 0.272269 en v5; su delta paired es
-0.000274, IC95% [-0.005326, +0.004509] y también es `not_conclusive`.
LightGBM es el mejor resultado nominal de esta tanda, pero ningún challenger
se promueve automáticamente.

La API devuelve el bloque como `unavailable` si falta un artefacto, cambia un
hash o el test deja de estar cerrado. Chromium confirmó el nuevo chart y la
nota paired en Home Credit con 21 gráficos Plotly y sin errores de consola.

Comandos ejecutados:

```bash
.venv/bin/pytest -q tests/unit/data/test_home_credit.py
COP_NUM_THREADS=2 .venv/bin/python scripts/materialize_home_credit_v6.py
COP_NUM_THREADS=2 .venv/bin/python scripts/run_home_credit_model_benchmark_v3.py \
  --snapshot data/processed/home-credit-static-v6 --model lightgbm \
  --trials 5 --folds 3 --batch-size 1 \
  --output runs/home-credit-static-v6/benchmarks/lightgbm/model-benchmark-v3.json
```

La primera materialización alcanzó a escribir el snapshot antes de ser
interrumpida durante el hash lógico; el materializador se reanudó desde ese
snapshot parcial y terminó con el manifiesto completo. El benchmark no abrió
el test.

## Version-control allowlist

Tracked files or directories allowed:

- docs/plans/0047-home-credit-rich-history-v6.md
- Makefile
- app/web/home/academic.js
- app/web/index.html
- src/cop/api.py
- src/cop/data/home_credit.py
- src/cop/evaluation/model_benchmark_v3.py
- src/cop/serving/home_credit.py
- scripts/materialize_home_credit_v6.py
- scripts/compare_home_credit_tuning.py
- tests/unit/data/test_home_credit.py
- tests/integration/test_api.py
- tests/unit/test_home_credit_tuning.py
- tests/unit/test_optuna_resume.py
- README.md

Generated artifacts forbidden:

- data/**
- runs/**
- models/**
- artifacts/**
- .venv/**

Expected commit message:

- feat(home-credit): add rich historical challenger features
