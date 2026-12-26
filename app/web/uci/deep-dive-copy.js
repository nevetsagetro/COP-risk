/* Copy for the UCI technical deep dive.
   Fixed English text lives in index.html and is read from there; only its
   Spanish version is kept here. Sentences with figures exist in both languages
   and receive every result from the cached evidence. The fixed set-up (trees,
   folds, trials, times the test was opened) is written by hand. Findings
   marked with true need the final test results. */
(() => {
  const es = {
    loading: "Cargando la evidencia guardada…",
    findingsTitle: "Qué dice la evidencia",
    colModel: "Modelo", colData: "Datos", colAp: "Average precision", colPrecision: "Precisión", colRecall: "Recall", colBrier: "Brier score",
    methodsTitle: "Cómo se construyó",
    labTitle: "¿Qué cambió con el ajuste?",
    labLead: "Probé cuatro configuraciones de Regresión logística, LightGBM y KNN, con validación cruzada de tres particiones y solo con los datos de entrenamiento. Después, la mejor de cada modelo se evaluó en validación. Fuera de esta sección, solo la conclusión sobre el ajuste usa estas versiones.",
    colSettings: "Mejor configuración", colCvAp: "Average precision en validación cruzada", colF1Default: "F1 en validación con 0,50", colF1Selected: "F1 en validación con su propia línea",
    labNote: "Cada línea de alerta se eligió por el mejor F1 en las particiones de entrenamiento, así que la validación no intervino en la elección.",
    trialsSummary: "Ver las 12 pruebas",
    trialsNote: "Los puntos muestran el average precision medio de las tres particiones y las barras, una desviación estándar. Las pruebas aparecen por puesto dentro de cada modelo.",
    trialsChart: "Average precision de las 12 pruebas",
    colRank: "Puesto", colTrial: "Modelo y prueba", colParameters: "Configuración", colStd: "Desviación estándar", colLine: "Línea de alerta",
    rocTitle: "¿Distinguen los modelos a los dos grupos?",
    rocLead: "Cada punto de una curva es una línea de alerta distinta. Cuanto más cerca de la esquina superior izquierda, más impagos encontrados con menos falsas alarmas.",
    calibrationTitle: "¿Se puede confiar en las probabilidades?",
    calibrationLead: "Un modelo puede ordenar bien a los clientes y aun así dar probabilidades demasiado altas o bajas. En la diagonal, la estimación coincide con lo que ocurrió. Por encima, hubo más impagos de los que esperaba el modelo.",
    calibrationChart: "Estimado frente a observado",
    probabilityChart: "Clientes en cada probabilidad",
    calibrationNote: "Datos de validación, sin recalibrar. La banda más alta tiene muy pocos clientes, así que su punto es poco fiable.",
    thresholdTitle: "¿Qué cambia al mover la línea de alerta?",
    play: "Reproducir la historia",
    thresholdLead: "Una línea más baja encuentra más impagos y genera más falsas alarmas. Una más alta hace lo contrario. F1 combina precisión y recall en un solo número.",
    stopLow: "Detectar más", stopLowNote: "Línea baja, más encontrados",
    stopBalanced: "Equilibrado", stopBalancedNote: "Mayor F1 de LightGBM",
    stopHigh: "Ser selectivo", stopHighNote: "Línea alta, menos falsas alarmas",
    thresholdLabel: "Línea de alerta",
    logistic: "Regresión logística",
    capacityTitle: "¿Y si el equipo solo puede revisar a algunos clientes?",
    capacityLead: "En lugar de una línea de alerta, se ordena a los clientes de mayor a menor riesgo estimado y se revisa solo la parte superior.",
    capacityLabel: "Clientes que puede revisar el equipo",
    capacityNote: "Precision@capacity es la parte de los clientes revisados que no pagó. Recall@capacity es la parte de todos los impagos que se encontró. El lift compara la precisión con revisar clientes al azar. Solo datos de validación.",
  };

  const sentences = {
    en: {
      logistic: "Logistic Regression",
      validation: "Validation", test: "Test", noSkill: "No skill",
      unavailable: message => `UCI evidence unavailable: ${message}. Reload the page to try again.`,
      findings: [
        ["LightGBM is only slightly ahead", f => `It leads Logistic Regression by ${f.gap} points of average precision on validation, but the 95% range for that gap runs from ${f.gapLow} to ${f.gapHigh}. When only ${f.capacity}% of clients are reviewed, precision is ${f.lightgbmTop}% against ${f.logisticTop}%. With a gap this small, the simpler model would also be a fair choice.`],
        ["The result held on the test set", f => `ROC-AUC for LightGBM was ${f.validationAuc} on validation and ${f.testAuc} on test. I opened the test set more than once, for two baseline runs and one later challenger, so this is a consistency check and not an untouched holdout.`, true],
        ["The alert line mattered more than this small tuning", f => `At an alert line of 0.50, tuning LightGBM moved F1 on validation from ${f.baseF1}% to ${f.tunedF1Default}%. Moving the line of the tuned model to ${f.tunedLine} then raised it to ${f.tunedF1}%. The ranking barely changed: average precision went from ${f.baseAp}% to ${f.tunedAp}%.`],
        ["The probabilities are close to what happened", f => `Across ten probability bands, LightGBM's estimates differ from the observed rate by ${f.calibrationGap} points on average. Its Brier score is ${f.brier}, where lower is better. Giving every client the average rate would score ${f.noSkillBrier}.`],
      ],
      metricsNote: f => `Precision, recall and F1 use an alert line of ${f.threshold}. “No skill” is a model that cannot tell clients apart: its average precision is the share of clients who missed a payment.`,
      methods: [
        ["Data", f => `${f.rows} credit card clients from the public UCI dataset. The target is a missed payment in the following month.`],
        ["Split", f => `${f.train} clients for training, ${f.validation} for validation and ${f.test} for test. Each part keeps the same share of missed payments.`],
        ["Inputs", f => `${f.features} fields: credit limit, and six months of payment status, bills and payments. Sex, education, marital status and age are kept out.`],
        ["Model on this page", () => "LightGBM with 200 trees, a learning rate of 0.05 and 31 leaves. Logistic Regression (C=1) is the reference. Both were fixed before validation, without resampling or class weights."],
        ["What this cannot show", () => "The data has no usable dates, so results in later months are untested. Fairness across customer groups has not been evaluated."],
        ["Run", f => f.run],
      ],
      trial: "Trial", selected: "Selected",
      falseAlarmRate: "False alarms", casesFound: "Missed payments found", random: "No better than chance",
      rocHover: ["Alert line", "Flagged, but paid", "Missed payments found"],
      rocNote: f => `The dot (LightGBM) and the ring (Logistic Regression) mark the widest gap between missed payments found and false alarms, at alert lines of ${f.lightgbm} and ${f.logistic_regression}.`,
      estimated: "Estimated probability", observed: "Observed rate", clients: "Clients", perfect: "Perfect match",
      precision: "Precision", recall: "Recall", line: "Alert line", share: "Share", now: "Now",
      meaning: f => `At ${f.line}, every client with an estimated probability of ${f.percent}% or more is flagged.`,
      noAlerts: "No alerts",
      thresholdNote: f => `The story above uses ${f.best}, the line with the highest F1 for LightGBM among the ${f.lines} tested here. It was chosen on the same validation data, so its F1 of ${f.f1}% is slightly optimistic. Precision has no value where a model raises no alerts.`,
      capacityStatus: f => `Top ${f.percent}% of validation clients, ranked by each model.`,
      capacityError: message => `Could not update the review results: ${message}`,
      reviewed: "Clients reviewed", lift: "Lift",
    },
    es: {
      logistic: "Regresión logística",
      validation: "Validación", test: "Test", noSkill: "Sin capacidad",
      unavailable: message => `Evidencia UCI no disponible: ${message}. Recarga la página para intentarlo de nuevo.`,
      findings: [
        ["LightGBM solo va un poco por delante", f => `Supera a la Regresión logística por ${f.gap} puntos de average precision en validación, pero el rango del 95% de esa diferencia va de ${f.gapLow} a ${f.gapHigh}. Si solo se revisa al ${f.capacity}% de los clientes, la precisión es del ${f.lightgbmTop}% frente al ${f.logisticTop}%. Con una diferencia tan pequeña, el modelo más simple también sería una elección razonable.`],
        ["El resultado se mantuvo en el test", f => `El ROC-AUC de LightGBM fue ${f.validationAuc} en validación y ${f.testAuc} en test. Abrí el test más de una vez, para dos ejecuciones del modelo base y un modelo alternativo posterior, así que es una comprobación de coherencia y no un conjunto intacto.`, true],
        ["La línea de alerta importó más que este pequeño ajuste", f => `Con una línea de alerta de 0,50, ajustar LightGBM llevó el F1 en validación del ${f.baseF1}% al ${f.tunedF1Default}%. Mover la línea del modelo ajustado a ${f.tunedLine} lo subió después al ${f.tunedF1}%. El orden apenas cambió: el average precision pasó del ${f.baseAp}% al ${f.tunedAp}%.`],
        ["Las probabilidades se acercan a lo que ocurrió", f => `En diez bandas de probabilidad, las estimaciones de LightGBM se alejan de la tasa observada ${f.calibrationGap} puntos de media. Su Brier score es ${f.brier}, donde menos es mejor. Dar a todos los clientes la tasa media obtendría ${f.noSkillBrier}.`],
      ],
      metricsNote: f => `Precisión, recall y F1 usan una línea de alerta de ${f.threshold}. «Sin capacidad» es un modelo que no distingue a los clientes: su average precision es la parte de clientes que no pagó.`,
      methods: [
        ["Datos", f => `${f.rows} clientes de tarjeta de crédito del dataset público de UCI. El objetivo es un impago en el mes siguiente.`],
        ["Particiones", f => `${f.train} clientes para entrenamiento, ${f.validation} para validación y ${f.test} para test. Cada parte mantiene la misma proporción de impagos.`],
        ["Variables", f => `${f.features} campos: límite de crédito y seis meses de estado de pago, facturas y pagos. El sexo, la educación, el estado civil y la edad quedan fuera.`],
        ["Modelo de esta página", () => "LightGBM con 200 árboles, tasa de aprendizaje de 0,05 y 31 hojas. La Regresión logística (C=1) es la referencia. Ambos se fijaron antes de la validación, sin remuestreo ni pesos de clase."],
        ["Lo que no puede mostrar", () => "Los datos no tienen fechas utilizables, así que no se han probado los resultados en meses posteriores. Tampoco se ha evaluado la equidad entre grupos de clientes."],
        ["Ejecución", f => f.run],
      ],
      trial: "Prueba", selected: "Elegida",
      falseAlarmRate: "Falsas alarmas", casesFound: "Impagos encontrados", random: "Igual que el azar",
      rocHover: ["Línea de alerta", "Con alerta, pero pagaron", "Impagos encontrados"],
      rocNote: f => `El punto (LightGBM) y el anillo (Regresión logística) marcan la mayor distancia entre impagos encontrados y falsas alarmas, con líneas de alerta de ${f.lightgbm} y ${f.logistic_regression}.`,
      estimated: "Probabilidad estimada", observed: "Tasa observada", clients: "Clientes", perfect: "Coincidencia perfecta",
      precision: "Precisión", recall: "Recall", line: "Línea de alerta", share: "Proporción", now: "Ahora",
      meaning: f => `Con ${f.line}, se avisa de todos los clientes con una probabilidad estimada del ${f.percent}% o más.`,
      noAlerts: "Sin alertas",
      thresholdNote: f => `La historia de arriba usa ${f.best}, la línea con mayor F1 para LightGBM entre las ${f.lines} probadas aquí. Se eligió con los mismos datos de validación, así que su F1 del ${f.f1}% es algo optimista. La precisión no tiene valor si un modelo no genera alertas.`,
      capacityStatus: f => `El ${f.percent}% superior de los clientes de validación, según el orden de cada modelo.`,
      capacityError: message => `No se pudieron actualizar los resultados: ${message}`,
      reviewed: "Clientes revisados", lift: "Lift",
    },
  };

  const english = new Map();
  const isSpanish = () => document.documentElement.lang === "es";
  const elements = () => document.querySelectorAll("#uci-deep-dive [data-dd], #uci-deep-dive [data-dd-label]");
  /* Puts the fixed text in the current language. */
  function apply() {
    elements().forEach(element => {
      const label = element.dataset.ddLabel;
      const current = label ? element.getAttribute("aria-label") : element.textContent;
      if (!english.has(element)) english.set(element, current);
      const value = isSpanish() ? es[label || element.dataset.dd] : english.get(element);
      if (label) element.setAttribute("aria-label", value); else element.textContent = value;
    });
  }
  const text = () => sentences[isSpanish() ? "es" : "en"];
  const model = name => name === "logistic_regression" ? text().logistic : CopPresentation.modelLabel(name);
  /* Numbers in the current language. */
  const decimal = (value, digits) => Number(value).toLocaleString(isSpanish() ? "es-ES" : "en-US", {minimumFractionDigits: digits, maximumFractionDigits: digits});
  const share = value => `${decimal(Number(value) * 100, 1)}%`;
  /* Plotly: decimal and thousands separators. */
  const separators = () => isSpanish() ? ",." : ".,";
  window.CopUciDeepDiveCopy = Object.freeze({apply, text, model, decimal, share, separators});
})();
