# ExecPlan 0050: Home Credit HR landing y utilidad del modelo

## Estado del documento

- Estado: completado.
- Fecha inicial: 2026-11-01.
- Última actualización: 2026-11-01.
- Responsable: `coordinator`.
- Alcance: landing de presentación del vertical Home Credit y explicación no técnica de la utilidad del modelo.
- Fuente normativa: `AGENTS.md` y `PLANS.md`.

Este plan requiere autorización antes de implementar cambios de frontend. No
autoriza entrenamiento, apertura del test final, nuevos datos, dependencias ni
decisiones reales de crédito. La demo se implementará sólo después de cerrar
el milestone de modelado y congelar su evidencia.

## Propósito y resultado observable

La aplicación debe poder mostrarse a dos audiencias sin mezclar sus objetivos:

1. Una persona de HR debe entender en menos de dos minutos qué problema aborda
   el modelo, qué resultado produce, cómo se usaría en una revisión humana y
   qué límites tiene.
2. Una persona técnica debe poder abrir el drilldown y verificar dataset,
   features, selección por train-CV, calibración, política de capacidad,
   análisis de errores, incertidumbre y estado del test.

El resultado visible será una landing de Home Credit que explique que el
modelo ordena casos para priorizar una cola de revisión limitada. No se
presentará como aprobación, rechazo, predicción causal, garantía de impago ni
probabilidad calibrada salvo cuando la evidencia correspondiente lo indique.

## Base verificada

Inspección realizada el 2026-11-01 mediante `pwd`, `git status --short`,
`find`, lectura de `README.md`, `AGENTS.md`, `PLANS.md` y del plan activo
`docs/plans/0049-home-credit-model-quality-v7.md`.

Estado comprobado:

- Home Credit y UCI son dos verticales separadas dentro de la interfaz.
- Home Credit ya tiene frontend estático servido por FastAPI y alimentado por
  artefactos cacheados; el navegador no entrena modelos.
- La evidencia actual incluye candidatos LightGBM, XGBoost y CatBoost,
  repeated train-CV, calibración OOF, política basada en capacidad/coste,
  incertidumbre y análisis de errores.
- La selección actual declara LightGBM como candidato seleccionado por la
  media de train-CV AP; validation permanece como evidencia externa y el test
  sigue cerrado.
- La política actual materializada selecciona una capacidad del 30% bajo
  supuestos de coste relativos declarados. Es una política académica de
  priorización, no un umbral universal ni una autorización de crédito.
- El working tree contiene cambios locales y planes no committeados de la
  ejecución v6/v7. Este plan no debe sobrescribirlos.

## Alcance

### Wave 0 — Contrato de producto y evidencia

- Auditar cada número que aparezca en la landing: métrica, modelo, dataset,
  split, capacidad, calibración y procedencia del reporte.
- Definir un contrato de contenido derivado del endpoint Home Credit existente;
  no duplicar métricas manualmente en JavaScript.
- Redactar una nota única de límites: benchmark estático, TARGET observado en
  solicitudes históricas aprobadas/desembolsadas, ausencia de garantía sobre
  solicitantes rechazados y necesidad de revisión humana.
- Mantener Home Credit y UCI fuera de la misma narrativa, estado y selectores.

### Wave 1 — Landing orientada a HR (última fase del milestone)

Crear una entrada visual compacta dentro del panel Home Credit, sin retirar el
contenido técnico existente:

- **What problem does it help with?** Ordena aplicaciones por señal estimada
  para que un equipo con capacidad limitada revise primero los casos más
  prioritarios.
- **What does the output mean?** Es un ranking/señal académica evaluada sobre
  evidencia histórica; no es una decisión final ni una certeza individual.
- **How would a team use it?** Cargar la cola, elegir una capacidad de
  revisión, revisar los casos priorizados y combinar la señal con políticas y
  criterio humano.
- **What did this experiment show?** Mostrar dinámicamente el candidato,
  validation AP, lift/capacidad disponible y estado de calibración, siempre con
  su contexto metodológico.
- **What it does not do.** No aprueba, rechaza, fija condiciones, predice
  causalidad ni sustituye la revisión de cumplimiento y negocio.

La landing tendrá una acción principal para abrir el análisis técnico y una
acción secundaria para consultar límites/metodología. No se añadirá una ruta
de entrenamiento en vivo.

### Wave 2 — Evidencia visual para una audiencia no técnica

Añadir componentes reutilizables y breves, usando el sistema visual existente:

- `home-hr-hero`: propósito, resultado y advertencia de alcance.
- `home-hr-flow`: `Applications → model signal → ranked review queue → human review`.
- `home-hr-evidence`: tres números contextualizados, no tarjetas aisladas:
  prevalencia de referencia, rendimiento del ranking y capacidad seleccionada.
- `home-hr-utility-note`: explicación de utilidad en lenguaje natural.
- `home-hr-boundary`: límites y selección sesgada del target.
- `home-technical-drilldown-link`: entrada clara al scrollytelling actual.

Cada porcentaje deberá incluir una frase que indique qué representa su
denominador. Por ejemplo, una capacidad del 30% significa revisar el 30% de
los casos ordenados; no significa 30% de probabilidad ni 30% de precisión.

### Wave 3 — Drilldown técnico conservado y mejor conectado

- Mantener intactos los capítulos académicos existentes y sus resultados.
- Añadir una transición desde la landing hacia el punto técnico apropiado,
  conservando URL/hash y estado del dataset.
- Hacer visible la cadena: hipótesis → features → CV/tuning → validation →
  calibración → política → limitaciones.
- Mostrar en la conclusión qué se sabe, qué no se sabe y qué modelo se lleva
  adelante bajo la regla predeclarada.
- Mantener MLP, incertidumbre y análisis avanzados como drilldown/apéndice,
  sin hacer que la landing de HR dependa de ellos.

### Wave 4 — Validación de experiencia y regresión

- Verificar Home Credit y UCI en URLs independientes.
- Verificar que un refresh no rompe charts, layout ni navegación.
- Revisar desktop, viewport reducido y reduced motion.
- Comprobar que no quedan mensajes técnicos sin contexto en la landing.
- Confirmar que una API sin artefactos opcionales produce un estado explícito
  de evidencia no disponible, nunca números inventados.

## Fuera de alcance

- No cambiar modelos, fórmulas, features, splits, seeds, métricas ni resultados.
- No reentrenar desde el frontend ni recalcular evidencia al abrir la página.
- No abrir el test final ni presentar un champion de producción.
- No mezclar Home Credit con UCI ni reutilizar sus métricas o casos.
- No convertir el ranking en una aprobación/rechazo automático.
- No añadir una dependencia visual nueva si SVG/Plotly y los componentes
  existentes cubren la interacción.
- No eliminar el scrollytelling ni simplificar el drilldown técnico hasta
  perder reproducibilidad o limitaciones.

## Decisiones

### Aceptadas

- El producto es un portfolio académico local y la interfaz sólo presenta
  evidencia cacheada.
- La utilidad principal que se puede defender es priorizar una cola de
  revisión bajo una capacidad declarada.
- La experiencia HR y el drilldown técnico serán dos niveles de lectura del
  mismo vertical Home Credit, no dos pipelines.
- Las métricas se consumirán desde el contrato API/reportes existentes.

### Pendientes

- Si la landing será la vista inicial de Home Credit o un bloque introductorio
  antes del capítulo actual.
- Qué capacidad se mostrará como ejemplo por defecto si el escenario de coste
  cambia; debe salir del reporte, no fijarse en la UI.
- Si se necesita una vista explícita `HR view / Technical view` o basta con un
  CTA contextual al drilldown.
- Texto final de la nota de utilidad y audiencia objetivo del portfolio.

### Propuestas

- Mantener una landing inicial breve y un botón `Explore technical evidence`.
- Mostrar la capacidad seleccionada como “review capacity under declared
  academic cost assumptions” y conservar 10% sólo como referencia si el
  reporte la expone.
- Usar una única visualización simple del flujo para HR y reservar Plotly,
  intervalos y tablas para el drilldown.

## Seguridad y restricciones

- Sólo usar datos públicos anonimizados y reportes locales ya materializados.
- No mostrar PII ni inferir atributos protegidos.
- La nota debe declarar que TARGET no describe solicitantes rechazados y que el
  benchmark no demuestra rendimiento futuro ni fairness en producción.
- No presentar una probabilidad como calibrada si no se acompaña del reporte de
  calibración y su contexto.
- Todos los cambios frontend deben conservar accesibilidad, keyboard focus,
  reduced motion y separación de módulos Home/UCI.

## Plan de ejecución

1. Inspeccionar el contrato exacto de `/api/home-credit/academic` y mapear sus
   campos a copy y componentes, marcando cualquier evidencia ausente.
2. Añadir tests de contrato para que la landing no construya métricas a mano y
   para que Home no consuma payload UCI.
3. Implementar la estructura de landing en el módulo Home, reutilizando tokens,
   navegación y estilos existentes.
4. Añadir el flujo visual y la nota de utilidad con lenguaje no técnico,
   manteniendo términos técnicos en etiquetas secundarias.
5. Conectar los resultados cacheados y estados `loading`, `unavailable` y
   `error` sin ejecutar entrenamiento.
6. Enlazar la landing con el drilldown técnico y conservar hashes/URLs.
7. Verificar en Chromium la carga inicial, navegación, refresh, responsive y
   separación UCI/Home.
8. Ejecutar tests, lint, tipos y `git diff --check`; solicitar revisión
   read-only antes de cualquier commit.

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

Aceptación funcional:

- Una persona no técnica puede explicar qué prioriza el modelo, qué significa
  la capacidad de revisión y por qué no es una decisión automática.
- La landing muestra sólo evidencia Home Credit y cada número tiene modelo,
  split, métrica y denominador identificables.
- La landing no afirma que el modelo sea apto para aprobar o rechazar crédito.
- El drilldown técnico conserva todos los capítulos, charts y explicaciones
  actuales.
- Home y UCI siguen siendo navegaciones, estados, payloads y componentes
  independientes.
- No hay entrenamiento, tuning ni llamadas pesadas al abrir la página.
- Los estados de evidencia ausente son explícitos y no se sustituyen por
  valores inventados.
- Chromium no muestra errores de consola, 404 de assets ni charts colapsados en
  refresh o viewport reducido.

## Registro de progreso

- 2026-11-01 — completado: inspección obligatoria del repositorio y del plan
  activo 0049.
- 2026-11-01 — completado: definición de utilidad defendible y límites para
  audiencia HR.
- 2026-11-01 — completado: contrato de contenido y landing HR implementados
  sobre el reporte final cacheado.
- 2026-11-01 — completado: validación visual y regresión en Home Credit y UCI;
  queda pendiente únicamente el cierre formal del milestone.

## Hallazgos inesperados

- La validación reciente selecciona una capacidad del 30% bajo supuestos de
  coste relativos; no debe resumirse como una mejora universal ni como un
  threshold de probabilidad.
- Los resultados actuales son evidencia cacheada y la aplicación se comporta
  como un informe interactivo, no como un entorno de entrenamiento.
- El working tree contiene cambios v7 no committeados; la implementación debe
  trabajar sobre ellos sin restaurar ni descartar cambios ajenos.

## Registro de decisiones del plan

- 2026-11-01 — propuesta: separar explícitamente una lectura HR de un
  drilldown técnico sin duplicar el pipeline. Justificación: reduce carga
  cognitiva sin perder rigor ni información.
- 2026-11-01 — propuesta: explicar la utilidad como priorización de revisión,
  no como decisión crediticia. Justificación: es la capacidad respaldada por la
  evidencia actual y compatible con las restricciones de `AGENTS.md`.
- 2026-11-01 — aceptada: posponer la implementación de la demo hasta congelar
  modelo, features, política y métricas. Justificación: evita duplicar código
  sobre resultados que todavía pueden cambiar.

## Resultados y retrospectiva

La landing HR, el flujo de utilidad y la conexión al drilldown técnico están
implementados sobre evidencia cacheada. La validación se ejecutó con Chromium
en desktop y mobile, incluyendo refresh, charts, errores de consola, UCI
separado y estado de evidencia final.

## Version-control allowlist

Tracked files or directories allowed:

- app/web/index.html
- app/web/styles.css
- app/web/app.js
- app/web/home/
- app/web/core/
- app/web/shared/
- src/cop/serving/home_credit.py
- src/cop/api.py
- tests/integration/test_api.py
- tests/unit/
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

- feat(home-credit): add hr-facing model utility landing
