# ExecPlan 0042: Home Credit validation uncertainty

## Estado del documento

- Estado: superseded by ExecPlan 0044.
- Fecha inicial: 2026-10-25.
- Última actualización: 2026-10-26.
- Responsable: `coordinator`.
- Alcance: añadir incertidumbre bootstrap, anchors y una feature family reciente
  al vertical Home Credit usando únicamente evidencia offline y predicciones de
  validation ya cacheadas.
- Fuente normativa: `AGENTS.md`, `PLANS.md` y ExecPlan 0036.

## Propósito y resultado observable

El portfolio debe distinguir una mejora aparente de una diferencia respaldada
por evidencia. La aplicación mostrará intervalos bootstrap de Average Precision
para los candidatos Home Credit, con el split, semilla, número de resamples y
la advertencia de que no representan robustez temporal o productiva. También
mostrará un anchor de tres variables para medir la señal añadida por features.

## Base verificada

El repositorio ya contiene predicciones de validation de v3, estabilidad con
dos seeds, capacity analysis y una UI Home Credit cache-backed. No se ejecuta
entrenamiento desde la API o el navegador.

## Alcance

- `src/cop/evaluation/uncertainty.py` para el cálculo reproducible.
- `src/cop/evaluation/anchor.py` para el anchor `EXT_SOURCE_1/2/3`.
- `src/cop/data/home_credit.py` para ventanas relativas de installments.
- `scripts/materialize_home_credit_v4.py` y su ablación controlada.
- `scripts/run_home_credit_uncertainty.py` para materializar el reporte.
- `scripts/run_home_credit_anchor.py` para materializar el anchor.
- `src/cop/serving/home_credit.py` para exponer el artefacto opcional.
- `app/web/home/academic.js` y `app/web/index.html` para el beat visual.
- tests unitarios e integración.

## Fuera de alcance

- Abrir el test final.
- Reentrenar modelos o aumentar el presupuesto de Optuna.
- Declarar un champion o una decisión crediticia automática.
- Cambiar el vertical UCI.
- Añadir MLflow, DVC, una API de entrenamiento o despliegue.

## Decisiones

### Aceptadas y aplicables

- AP es la métrica primaria de ranking para este target desbalanceado.
- Validation se evalúa sobre predicciones congeladas; el test permanece cerrado.
- El bootstrap usa un presupuesto fijo de 250 resamples y un único worker.

### Pendientes

- Aceptación de un umbral estadístico para declarar una mejora.
- Número definitivo de seeds y método de bootstrap para un informe posterior.

### Propuestas

- Presentar intervalos solapados como “no concluyente” y no como una victoria.
- Usar capacity, calibration y error cost como dimensiones separadas de AP.

## Seguridad y restricciones

El reporte no contiene filas individuales ni predicciones. Sólo se materializan
agregados de validation. Los artefactos de `runs/` permanecen fuera del commit.

## Plan de ejecución

1. Implementar el bootstrap estratificado sobre predicciones cacheadas.
2. Materializar el JSON con `COP_NUM_THREADS=1` por defecto.
3. Exponer estado disponible/no disponible desde Home Credit.
4. Añadir un chart de incertidumbre al capítulo v3 sin mezclar UCI.
5. Ejecutar tests, lint, tipos y una comprobación del contrato API.

## Validación y criterios de aceptación

```bash
.venv/bin/python scripts/run_home_credit_uncertainty.py --resamples 250
.venv/bin/pytest -q tests/unit/test_uncertainty.py tests/integration/test_api.py
.venv/bin/ruff check src tests scripts
.venv/bin/mypy src tests
git diff --check
```

El resultado debe contener `test_status: unopened`, intervalos para los
modelos cacheados y un estado explícito en la API cuando el artefacto falta.

## Registro de progreso

- [x] Implementar cálculo bootstrap reproducible y acotado.
- [x] Materializar uncertainty-v3 desde validation cacheada.
- [x] Integrar API y scrollytelling Home Credit.
- [x] Añadir tests unitarios y de contrato.
- [x] Materializar y evaluar v4 con ventanas de installments recientes.
- [x] Integrar v4 en el API y scrollytelling Home Credit.
- [x] Hacer explícitos los intervalos, el anchor, la advertencia de reutilización de validation y la tabla de versiones en la UI.
- [x] Sustituir la conclusión heredada de “strongest candidate” por una lectura coherente con los intervalos solapados.
- [x] Cierre heredado por ExecPlan 0044, que supersede este plan y ejecutó la
  revisión read-only y el finisher de la cadena reproducible.

## Hallazgos inesperados

El modelo blend y los candidatos clásicos tienen intervalos de AP ampliamente
solapados en validation; por tanto la UI debe evitar presentar décimas de AP
como una mejora concluyente.

## Registro de decisiones del plan

- 2026-10-25 — Se eligió bootstrap estratificado sobre predicciones existentes
  para mejorar evidencia sin reentrenar ni consumir recursos de una búsqueda
  adicional.
- 2026-10-26 — El trabajo operativo y su cierre reproducible quedan recogidos
  en ExecPlan 0044, que supersede este plan sin abrir el test.

## Resultados y retrospectiva

El reporte local de 250 resamples produjo intervalos solapados para blend,
LightGBM, XGBoost y CatBoost. En particular, blend obtuvo AP 25.89% y LightGBM
25.83%, pero la diferencia no se presenta como una victoria concluyente. Esto
mejora la honestidad científica sin aumentar el presupuesto de entrenamiento.
El anchor `EXT_SOURCE_1/2/3` alcanza AP 20.64% y precision@10% 23.87% en la
misma validation, dejando una referencia concreta para interpretar el valor
añadido del blend y de las features agregadas.
La feature family reciente v4 pasa de 24.893% a 25.100% en train-CV AP y de
25.817% a 26.163% en validation AP. La mejora se conserva como evidencia de
esta partición, no como garantía temporal.
La UI ahora muestra los intervalos numéricos del bootstrap, el AP/ROC-AUC del
anchor, el delta v3→v4 y una tabla de historial de versiones. También declara
que validation guió el ciclo v0→v4 y renombra el experimento de tres trials como
una búsqueda acotada; no se presenta como un Optuna search definitivo.
La respuesta del proceso Uvicorn reiniciado expone `uncertainty`, `anchor` y
`v4_feature_improvement` como `available`. El delta v3→v4 se conserva como
evidencia de esta partición y ahora incluye un intervalo bootstrap paired; en
la ejecución publicada el intervalo cruza cero, por lo que el texto lo marca
como `not conclusive`.
El reporte usa bootstrap estratificado compartiendo los índices de remuestreo
entre candidatos y ahora materializa la distribución explícita de la diferencia
AP pareada, su intervalo del 95% y la probabilidad empírica de que el candidato
izquierdo sea mejor. El artefacto generado no se versiona.

## Version-control allowlist

Tracked files or directories allowed:

- src/cop/evaluation/uncertainty.py
- src/cop/data/home_credit.py
- scripts/materialize_home_credit_v4.py
- scripts/run_home_credit_feature_ablation_v4.py
- src/cop/evaluation/feature_ablation.py
- scripts/run_home_credit_uncertainty.py
- src/cop/serving/home_credit.py
- app/web/home/academic.js
- app/web/index.html
- tests/unit/test_uncertainty.py
- tests/unit/data/test_home_credit.py
- tests/unit/test_feature_ablation.py
- tests/unit/test_anchor.py
- tests/integration/test_api.py
- docs/plans/0042-home-credit-validation-uncertainty.md

Generated artifacts forbidden:

- runs/
- data/
- models/
- reports/
- .venv/

Expected commit message:

- feat(home-credit): add bounded feature evidence and uncertainty
