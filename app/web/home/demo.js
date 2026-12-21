/* Home Credit interactive demo: a guided, four-step reading of cached
   validation evidence. Controls only select an existing capacity row; every
   figure comes from that row or from the recorded final test. */
(() => {
  const {compareBars, escapeHtml} = CopComponents;
  const {modelLabel} = CopPresentation;

  const copy = {
    en: {
      eyebrow: "Interactive model demo · Cached evidence",
      title: "Where should a review team look first?",
      lead: "Imagine a team cannot review every application today. The model puts the cases that look more associated with the observed target near the top of the queue. It does not predict a person’s future with certainty and it does not make the final credit decision.",
      cached: "Cached evidence: every number below was computed earlier on validation applications and saved. Changing the controls looks up those saved results; nothing is trained or scored in your browser.",
      processLabel: "How the signal becomes a review queue",
      process: [["Application", "Observed inputs and public history"], ["Risk score", "A ranking, not a certainty"], ["Ranked queue", "Highest scores first, up to the capacity"], ["Human review", "People make the final decision"]],
      step1Title: "Choose a scenario",
      step1Lead: "Pick a model and how many applications the team can review.",
      modelLabel: "Which model ranks the queue?",
      modelHelp: "Technical name: model family. Each option is a model that was trained and saved earlier.",
      capacityLabel: "How many applications can the team review?",
      capacityHelp: "Technical name: review capacity. The share of the ranked queue that gets a human review.",
      capacityOption: value => `${value}% of applications`,
      capacityChip: value => `${value}%`,
      gridTitle: "All saved combinations",
      gridCaption: "Defaults found in the shortlist (validation). Select a cell to load that scenario; the dot marks the most defaults found at each capacity.",
      gridModel: "Model",
      gridCell: (model, capacity, found, best) => `${model}, ${capacity}% capacity: ${found} defaults found${best ? ", most at this capacity" : ""}`,
      step2Title: "See the shortlist",
      step2Lead: "The highest-ranked applications, up to the review capacity, form the shortlist.",
      shortlistCount: value => `${value} applications`,
      scenarioTitle: "Current scenario",
      scenarioFound: value => `${value} defaults found`,
      scenarioFoundDetail: share => `· ${share} of all observed defaults`,
      scenarioBest: "Most defaults found at this capacity.",
      scenarioBehind: (gap, best) => `${gap} fewer than ${best} at this capacity.`,
      modelSpread: (spread, capacity) => `At ${capacity}% capacity the models differ by up to ${spread} percentage points in precision: the review capacity changes the result much more than the model.`,
      scenarioCountLabel: "Applications for review",
      scenarioSelected: value => `${value}% selected for review`,
      scenarioRemaining: value => `${value}% not reviewed`,
      scenarioFoot: "Change the model or capacity below to update this preview.",
      scenarioBarAria: (selected, remaining) => `Review capacity: ${selected}% of applications selected, ${remaining}% not reviewed.`,
      scenarioSummary: (model, count, selected) => `Current scenario: ${model}, ${count} applications for review (${selected}% capacity).`,
      shortlistDetail: (capacity, model) => `selected for review: the top ${capacity}% of the ${model} ranking`,
      higherRisk: "Higher estimated risk",
      lowerRisk: "Lower estimated risk",
      selected: "Selected for review",
      queueLabel: capacity => `${capacity} of 100 positions selected`,
      queueAria: capacity => `Schematic queue of 100 positions; the first ${capacity} are selected for review. Darker squares hold a larger share of applications with payment difficulties.`,
      targetTitle: "What the model looks for",
      targetBody: "Applications that later had payment difficulties. In the source data, TARGET = 1 means the client paid more than X days late on at least one of the first Y instalments; Home Credit does not publish X and Y. This page calls these cases “defaults”.",
      targetShare: (count, total, share) => `In the validation set, ${count} of ${total} applications (${share}) have TARGET = 1. The model gives each application a score, and the queue is sorted by it.`,
      densityLow: "Fewer payment difficulties",
      densityHigh: "More",
      schematic: "Each square is 1% of the ranked queue, not an individual applicant. Its shade is the measured share with payment difficulties in that part of the queue (validation), from the saved capacity results.",
      queueFinding: (capacity, share, inside, outside) => `The shortlist (top ${capacity}%) holds ${share} of all applications with payment difficulties. Inside it, ${inside} have TARGET = 1; in the rest of the queue, ${outside}.`,
      step3Title: "Understand the impact",
      step3Lead: "The same review budget, ordered by the model or at random.",
      precisionTitle: "Of the reviewed applications, how many defaulted?",
      precisionCaption: "Technical name: precision at capacity. Random selection matches the observed default rate.",
      recallTitle: "Of all defaults, how many does the shortlist find?",
      recallCaption: "Technical name: recall at capacity. Random selection finds defaults in proportion to the share reviewed.",
      modelQueue: model => `${model} queue`,
      random: "Random selection",
      insight: (capacity, model, recall, lift, precision, prevalence) => `Reviewing the top ${capacity}% ranked by ${model} finds ${recall} of all observed defaults, ${lift}× what random selection would find, and ${precision} of the reviewed applications are defaults (random: ${prevalence}).`,
      splitNote: "Validation results. The final test is reported separately in step 04.",
      unavailable: "No cached result exists for this model and capacity.",
      step4Title: "Inspect the evidence",
      step4Lead: "Understand how these results were obtained and what they mean.",
      modelHeading: "Model selection",
      validationHeading: "Validation evidence",
      humanHeading: "Human responsibility",
      selectedModelLabel: "Selected model",
      familyLabel: "Model family",
      generationLabel: "Model generation",
      performanceLabel: "Performance in this scenario",
      modelLink: "Model methodology",
      datasetLabel: "Dataset",
      splitLabel: "Validation vs final test",
      capacityEvidenceLabel: "Review capacity",
      validationLink: "Validation methodology",
      purposeLabel: "Purpose of the ranking",
      modelLimitsLabel: "Model limitations",
      restrictionsLabel: "Research restrictions",
      limitsLink: "Detailed limitations",
      families: {lightgbm: "Gradient-boosted decision trees", xgboost: "Gradient-boosted decision trees", catboost: "Gradient-boosted decision trees", logistic_regression: "Linear model (logistic regression)", mlp: "Neural network (MLP)"},
      finalShort: (model, ap, auc) => `${model}, scored once on the untouched final test: Average Precision ${ap}, ROC-AUC ${auc}.`,
      performanceValue: (capacity, precision, recall) => `At ${capacity}% capacity: precision ${precision}, recall ${recall} (validation).`,
      datasetValue: "Home Credit validation applications (public, anonymized). The final test is not used to choose the queue.",
      methodValue: "Selected by train cross-validation Average Precision, then checked on a separate validation set.",
      splitValue: "Steps 02 and 03 show validation results. The final test was opened once, after every choice was frozen, by a pre-registered command.",
      capacityValue: (capacity, count) => `${capacity}% of the ranked queue: ${count} applications.`,
      purposeValue: "Orders applications so reviewers look at the highest estimated risk first.",
      modelLimitsValue: "Estimates association with the observed target. It is not certain about any person’s future, and there is no evidence of temporal stability.",
      restrictionsValue: "Academic benchmark on public data. Not approved for real credit decisions.",
      finalTitle: "Final candidate",
      finalPending: "Academic validation only. No final-test result is shown because none was recorded.",
      sources: {final: "Final model generation (v6 features)", baseline: "Baseline model (v0 features)"},
      validationTitle: "Evaluation method",
      tradeoffTitle: "Review trade-off",
      tradeoffBody: (reviews, lift, capacity) => `In this scenario the team reviews ${reviews} applications per default found, and the shortlist is ${lift}× richer in defaults than random selection. A larger capacity finds more defaults but lowers precision; ${capacity}% is a declared budget, not an optimized threshold.`,
      humanTitle: "Who decides",
      humanBody: "The model prioritizes attention; it does not approve or reject credit. People review the shortlisted cases and make the decision.",
      limitsTitle: "Important limitations",
      limitsBody: "This is a static academic benchmark. It does not approve or reject credit, prove performance for rejected applicants, establish future stability, or replace policy and human review. Ranking more defaults into the review queue is review focus, not a claim of financial savings.",
      links: ["Explore technical evidence", "See the review trade-off", "Open the full methodology"],
    },
    es: {
      eyebrow: "Demo interactiva del modelo · Evidencia cacheada",
      title: "¿Dónde debería mirar primero un equipo de revisión?",
      lead: "Imagina que un equipo no puede revisar hoy todas las solicitudes. El modelo coloca arriba de la cola los casos más asociados al target observado. No predice con certeza el futuro de una persona ni toma la decisión final de crédito.",
      cached: "Evidencia cacheada: cada número de abajo se calculó antes sobre solicitudes de validación y se guardó. Cambiar los controles consulta esos resultados guardados; en tu navegador no se entrena ni se puntúa nada.",
      processLabel: "Cómo la señal se convierte en una cola de revisión",
      process: [["Solicitud", "Datos observados e historial público"], ["Puntuación de riesgo", "Un ranking, no una certeza"], ["Cola ordenada", "Primero las puntuaciones más altas, hasta la capacidad"], ["Revisión humana", "Las personas toman la decisión final"]],
      step1Title: "Elige un escenario",
      step1Lead: "Elige un modelo y cuántas solicitudes puede revisar el equipo.",
      modelLabel: "¿Qué modelo ordena la cola?",
      modelHelp: "Nombre técnico: familia de modelo. Cada opción es un modelo entrenado y guardado previamente.",
      capacityLabel: "¿Cuántas solicitudes puede revisar el equipo?",
      capacityHelp: "Nombre técnico: capacidad de revisión. La parte de la cola ordenada que recibe revisión humana.",
      capacityOption: value => `${value}% de las solicitudes`,
      capacityChip: value => `${value}%`,
      gridTitle: "Todas las combinaciones guardadas",
      gridCaption: "Impagos encontrados en la lista corta (validación). Selecciona una celda para cargar ese escenario; el punto marca el máximo de impagos con cada capacidad.",
      gridModel: "Modelo",
      gridCell: (model, capacity, found, best) => `${model}, capacidad del ${capacity}%: ${found} impagos encontrados${best ? ", el máximo con esta capacidad" : ""}`,
      step2Title: "Mira la lista corta",
      step2Lead: "Las solicitudes mejor clasificadas, hasta la capacidad de revisión, forman la lista corta.",
      shortlistCount: value => `${value} solicitudes`,
      scenarioTitle: "Escenario actual",
      scenarioFound: value => `${value} impagos encontrados`,
      scenarioFoundDetail: share => `· ${share} de todos los impagos observados`,
      scenarioBest: "El que más impagos encuentra con esta capacidad.",
      scenarioBehind: (gap, best) => `${gap} menos que ${best} con esta capacidad.`,
      modelSpread: (spread, capacity) => `Con capacidad del ${capacity}% los modelos difieren hasta ${spread} puntos porcentuales en precisión: la capacidad de revisión cambia el resultado mucho más que el modelo.`,
      scenarioCountLabel: "Solicitudes para revisar",
      scenarioSelected: value => `${value}% seleccionado para revisión`,
      scenarioRemaining: value => `${value}% sin revisar`,
      scenarioFoot: "Cambia el modelo o la capacidad abajo para actualizar esta vista previa.",
      scenarioBarAria: (selected, remaining) => `Capacidad de revisión: ${selected}% de las solicitudes seleccionadas, ${remaining}% sin revisar.`,
      scenarioSummary: (model, count, selected) => `Escenario actual: ${model}, ${count} solicitudes para revisar (capacidad del ${selected}%).`,
      shortlistDetail: (capacity, model) => `seleccionadas para revisión: el ${capacity}% superior del ranking de ${model}`,
      higherRisk: "Mayor riesgo estimado",
      lowerRisk: "Menor riesgo estimado",
      selected: "Seleccionada para revisión",
      queueLabel: capacity => `${capacity} de 100 posiciones seleccionadas`,
      queueAria: capacity => `Cola esquemática de 100 posiciones; las primeras ${capacity} se seleccionan para revisión. Los cuadros más oscuros contienen una mayor proporción de solicitudes con dificultades de pago.`,
      targetTitle: "Qué busca el modelo",
      targetBody: "Solicitudes que después tuvieron dificultades de pago. En los datos de origen, TARGET = 1 significa que el cliente pagó con más de X días de retraso al menos una de las primeras Y cuotas; Home Credit no publica X ni Y. Esta página llama «impagos» a estos casos.",
      targetShare: (count, total, share) => `En el conjunto de validación, ${count} de ${total} solicitudes (${share}) tienen TARGET = 1. El modelo da una puntuación a cada solicitud y la cola se ordena por ella.`,
      densityLow: "Menos dificultades de pago",
      densityHigh: "Más",
      schematic: "Cada cuadro es el 1% de la cola ordenada, no un solicitante individual. Su tono es la proporción medida con dificultades de pago en esa parte de la cola (validación), a partir de los resultados de capacidad guardados.",
      queueFinding: (capacity, share, inside, outside) => `La lista corta (el ${capacity}% superior) reúne el ${share} de todas las solicitudes con dificultades de pago. Dentro de ella, el ${inside} tiene TARGET = 1; en el resto de la cola, el ${outside}.`,
      step3Title: "Entiende el impacto",
      step3Lead: "El mismo presupuesto de revisión, ordenado por el modelo o al azar.",
      precisionTitle: "De las solicitudes revisadas, ¿cuántas impagaron?",
      precisionCaption: "Nombre técnico: precisión a capacidad. La selección aleatoria iguala la tasa de impago observada.",
      recallTitle: "De todos los impagos, ¿cuántos encuentra la lista corta?",
      recallCaption: "Nombre técnico: recall a capacidad. La selección aleatoria encuentra impagos en proporción a la parte revisada.",
      modelQueue: model => `Cola ${model}`,
      random: "Selección aleatoria",
      insight: (capacity, model, recall, lift, precision, prevalence) => `Revisar el ${capacity}% superior ordenado por ${model} encuentra el ${recall} de todos los impagos observados, ${lift}× lo que encontraría la selección aleatoria, y el ${precision} de las solicitudes revisadas son impagos (aleatorio: ${prevalence}).`,
      splitNote: "Resultados de validación. El test final se informa por separado en el paso 04.",
      unavailable: "No existe un resultado cacheado para este modelo y capacidad.",
      step4Title: "Inspecciona la evidencia",
      step4Lead: "Entiende cómo se obtuvieron estos resultados y qué significan.",
      modelHeading: "Selección del modelo",
      validationHeading: "Evidencia de validación",
      humanHeading: "Responsabilidad humana",
      selectedModelLabel: "Modelo seleccionado",
      familyLabel: "Familia de modelo",
      generationLabel: "Generación del modelo",
      performanceLabel: "Rendimiento en este escenario",
      modelLink: "Metodología del modelo",
      datasetLabel: "Dataset",
      splitLabel: "Validación frente a test final",
      capacityEvidenceLabel: "Capacidad de revisión",
      validationLink: "Metodología de validación",
      purposeLabel: "Propósito del ranking",
      modelLimitsLabel: "Limitaciones del modelo",
      restrictionsLabel: "Restricciones de investigación",
      limitsLink: "Limitaciones detalladas",
      families: {lightgbm: "Árboles de decisión con gradient boosting", xgboost: "Árboles de decisión con gradient boosting", catboost: "Árboles de decisión con gradient boosting", logistic_regression: "Modelo lineal (regresión logística)", mlp: "Red neuronal (MLP)"},
      finalShort: (model, ap, auc) => `${model}, evaluado una sola vez en el test final intacto: Average Precision ${ap}, ROC-AUC ${auc}.`,
      performanceValue: (capacity, precision, recall) => `Con capacidad del ${capacity}%: precisión ${precision}, recall ${recall} (validación).`,
      datasetValue: "Solicitudes de validación de Home Credit (públicas, anonimizadas). El test final no se usa para elegir la cola.",
      methodValue: "Seleccionado por Average Precision en validación cruzada de train y comprobado en un conjunto de validación separado.",
      splitValue: "Los pasos 02 y 03 muestran resultados de validación. El test final se abrió una vez, con todas las decisiones congeladas, mediante un comando preregistrado.",
      capacityValue: (capacity, count) => `${capacity}% de la cola ordenada: ${count} solicitudes.`,
      purposeValue: "Ordena las solicitudes para que los revisores vean primero el mayor riesgo estimado.",
      modelLimitsValue: "Estima asociación con el target observado. No tiene certeza sobre el futuro de ninguna persona y no hay evidencia de estabilidad temporal.",
      restrictionsValue: "Benchmark académico con datos públicos. No autorizado para decisiones crediticias reales.",
      finalTitle: "Candidato final",
      finalPending: "Solo validación académica. No se muestra resultado de test final porque no se registró ninguno.",
      sources: {final: "Generación final del modelo (features v6)", baseline: "Modelo base (features v0)"},
      validationTitle: "Método de evaluación",
      tradeoffTitle: "Compromiso de revisión",
      tradeoffBody: (reviews, lift, capacity) => `En este escenario el equipo revisa ${reviews} solicitudes por cada impago encontrado, y la lista corta tiene ${lift}× más impagos que la selección aleatoria. Una capacidad mayor encuentra más impagos pero reduce la precisión; el ${capacity}% es un presupuesto declarado, no un umbral optimizado.`,
      humanTitle: "Quién decide",
      humanBody: "El modelo prioriza la atención; no aprueba ni rechaza crédito. Las personas revisan los casos de la lista corta y toman la decisión.",
      limitsTitle: "Limitaciones importantes",
      limitsBody: "Es un benchmark académico estático. No aprueba ni rechaza crédito, no demuestra rendimiento en solicitantes rechazados, no establece estabilidad futura ni sustituye la política y la revisión humana. Llevar más impagos a la cola de revisión es foco de revisión, no una afirmación de ahorro económico.",
      links: ["Explorar la evidencia técnica", "Ver el compromiso de revisión", "Abrir la metodología completa"],
    },
  };

  const state = {finalTest: null, models: {}, source: "baseline", model: "", capacity: NaN};
  const language = () => document.documentElement.lang === "es" ? "es" : "en";
  const text = () => copy[language()];
  const locale = () => language() === "es" ? "es-ES" : "en-US";
  const number = (value, digits = 0) => Number(value).toLocaleString(locale(), {minimumFractionDigits: digits, maximumFractionDigits: digits});
  const percent = value => `${number(Number(value) * 100, 1)}%`;
  const setText = (selector, value) => document.querySelectorAll(selector).forEach(element => { element.textContent = value; });

  /* Static copy lives in the markup (English) and is swapped by key here. */
  function applyStaticCopy() {
    const current = text();
    document.querySelectorAll("[data-demo-text]").forEach(element => {
      const value = current[element.dataset.demoText];
      if (typeof value === "string") element.textContent = value;
    });
    document.querySelectorAll("[data-demo-process]").forEach(element => {
      const [title, detail] = current.process[Number(element.dataset.demoProcess)] || [];
      element.querySelector("b").textContent = title;
      element.querySelector("small").textContent = detail;
    });
    document.querySelector(".demo-process")?.setAttribute("aria-label", current.processLabel);
    document.querySelectorAll("[data-demo-link]").forEach(link => { link.textContent = current.links[Number(link.dataset.demoLink)]; });
  }

  /* Controls: two radio groups styled as buttons (every option visible, one
     click, native arrow-key navigation) plus a grid of every saved
     combination. All options come from the cached rows. */
  const modelNames = () => Object.keys(state.models);
  const capacityValues = () => [...new Set(Object.values(state.models).flat().map(row => Number(row.capacity)))].sort((a, b) => a - b);
  const rowFor = (model, capacity) => (state.models[model] || []).find(item => Number(item.capacity) === capacity);

  function chooseDefaults() {
    const names = modelNames();
    const capacities = capacityValues();
    // Keep the reader's choice when newer evidence or another language arrives.
    const candidate = state.finalTest?.candidate_model;
    if (!names.includes(state.model)) state.model = names.includes(candidate) ? candidate : names[0] || "";
    if (!capacities.includes(state.capacity)) state.capacity = capacities.includes(.1) ? .1 : capacities[0] ?? NaN;
  }

  function radioGroup(container, name, options) {
    container.innerHTML = options.map(option => `<label class="choice-chip"><input type="radio" name="${name}" value="${escapeHtml(option.value)}"${option.checked ? " checked" : ""}><span>${escapeHtml(option.label)}</span></label>`).join("");
  }

  function renderControls() {
    const modelGroup = document.querySelector("#home-demo-model");
    const capacityGroup = document.querySelector("#home-demo-capacity");
    if (!modelGroup || !capacityGroup) return false;
    chooseDefaults();
    radioGroup(modelGroup, "home-demo-model", modelNames().map(name => ({value: name, label: modelLabel(name), checked: name === state.model})));
    radioGroup(capacityGroup, "home-demo-capacity", capacityValues().map(value => ({value: String(value), label: text().capacityChip(number(value * 100)), checked: value === state.capacity})));
    renderGrid();
    return true;
  }

  function renderGrid() {
    const grid = document.querySelector("#home-demo-grid");
    if (!grid) return;
    const current = text();
    const names = modelNames();
    const capacities = capacityValues();
    const best = Object.fromEntries(capacities.map(capacity => [capacity, Math.max(...names.map(name => Number(rowFor(name, capacity)?.defaults_found)).filter(Number.isFinite))]));
    const head = `<tr><th scope="col">${escapeHtml(current.gridModel)}</th>${capacities.map(capacity => `<th scope="col">${escapeHtml(current.capacityChip(number(capacity * 100)))}</th>`).join("")}</tr>`;
    const body = names.map(name => `<tr><th scope="row">${escapeHtml(modelLabel(name))}</th>${capacities.map(capacity => {
      const found = Number(rowFor(name, capacity)?.defaults_found);
      if (!Number.isFinite(found)) return "<td>—</td>";
      const isBest = found === best[capacity];
      const selected = name === state.model && capacity === state.capacity;
      return `<td><button type="button" class="grid-cell${isBest ? " is-best" : ""}${selected ? " is-selected" : ""}" data-model="${escapeHtml(name)}" data-capacity="${capacity}" aria-pressed="${selected}" aria-label="${escapeHtml(current.gridCell(modelLabel(name), number(capacity * 100), number(found), isBest))}">${escapeHtml(number(found))}</button></td>`;
    }).join("")}</tr>`).join("");
    grid.innerHTML = `<table class="scenario-grid"><thead>${head}</thead><tbody>${body}</tbody></table>`;
  }

  function select(model, capacity) {
    if (model !== undefined) state.model = model;
    if (capacity !== undefined) state.capacity = capacity;
    document.querySelectorAll('input[name="home-demo-model"]').forEach(input => { input.checked = input.value === state.model; });
    document.querySelectorAll('input[name="home-demo-capacity"]').forEach(input => { input.checked = Number(input.value) === state.capacity; });
    document.querySelectorAll("#home-demo-grid .grid-cell").forEach(cell => {
      const selected = cell.dataset.model === state.model && Number(cell.dataset.capacity) === state.capacity;
      cell.classList.toggle("is-selected", selected);
      cell.setAttribute("aria-pressed", String(selected));
    });
    renderScenario();
    flashUpdated();
  }

  let controlsBound = false;
  function bindControls() {
    if (controlsBound) return;
    controlsBound = true;
    document.querySelector("#home-demo-model")?.addEventListener("change", event => { if (event.target.name === "home-demo-model") select(event.target.value); });
    document.querySelector("#home-demo-capacity")?.addEventListener("change", event => { if (event.target.name === "home-demo-capacity") select(undefined, Number(event.target.value)); });
    document.querySelector("#home-demo-grid")?.addEventListener("click", event => {
      const cell = event.target.closest(".grid-cell");
      if (cell) select(cell.dataset.model, Number(cell.dataset.capacity));
    });
  }

  /* Default concentration along the ranked queue, from the saved cumulative
     capacity rows: band k holds (found_k - found_k-1) / (rows_k - rows_k-1).
     The last band runs to the full validation set. Returns null when the rows
     lack the counts, and the queue falls back to selection only. */
  function concentration(model) {
    const rows = [...(state.models[model] || [])].sort((a, b) => Number(a.capacity) - Number(b.capacity));
    const last = rows[rows.length - 1];
    const total = Number(last?.total_defaults);
    const population = Number(last?.reviewed_rows) / Number(last?.review_rate);
    if (!rows.length || !Number.isFinite(total) || !Number.isFinite(population) || rows.some(row => !Number.isFinite(Number(row.defaults_found)))) return null;
    const bands = [];
    let previous = {capacity: 0, found: 0, rows: 0};
    [...rows.map(row => ({capacity: Number(row.capacity), found: Number(row.defaults_found), rows: Number(row.reviewed_rows)})), {capacity: 1, found: total, rows: population}]
      .forEach(point => {
        const rate = point.rows > previous.rows ? (point.found - previous.found) / (point.rows - previous.rows) : 0;
        bands.push({from: previous.capacity, to: point.capacity, rate});
        previous = point;
      });
    return {bands, total, population, max: Math.max(...bands.map(band => band.rate))};
  }

  function renderQueue(capacityPercent, model, row) {
    const cells = document.querySelector("#home-demo-queue-cells");
    if (!cells) return;
    const selected = Math.max(0, Math.min(100, Math.round(capacityPercent)));
    const density = concentration(model);
    cells.innerHTML = Array.from({length: 100}, (_, index) => {
      const middle = (index + 0.5) / 100;
      const band = density?.bands.find(item => middle >= item.from && middle < item.to);
      const shade = band && density.max > 0 ? (band.rate / density.max).toFixed(3) : "";
      return `<span class="home-demo-queue-cell${index < selected ? " is-selected" : ""}${shade ? " has-density" : ""}"${shade ? ` style="--density:${shade}"` : ""}></span>`;
    }).join("");
    cells.setAttribute("aria-label", text().queueAria(selected));
    setText("#home-demo-queue-label", text().queueLabel(selected));
    const finding = document.querySelector("#home-demo-queue-finding");
    const targetShare = document.querySelector("#home-demo-target-share");
    if (!density || !row) {
      if (finding) finding.textContent = "";
      if (targetShare) targetShare.textContent = "";
      return;
    }
    const found = Number(row.defaults_found);
    const reviewed = Number(row.reviewed_rows);
    const outside = (density.total - found) / (density.population - reviewed);
    if (finding) finding.textContent = text().queueFinding(number(capacityPercent), percent(found / density.total), percent(found / reviewed), percent(outside));
    if (targetShare) targetShare.textContent = text().targetShare(number(density.total), number(Math.round(density.population)), percent(density.total / density.population));
  }

  /* Step 04: permanently visible evidence, three columns. Values come from
     the selected capacity row and the recorded final test only. */
  function renderEvidence(row, model, capacityPercent) {
    const current = text();
    const final = state.finalTest || {};
    const metrics = final.metrics || {};
    const finalAvailable = final.status === "available" && final.test_status === "consumed";
    setText("#home-demo-ev-model", modelLabel(model));
    setText("#home-demo-ev-family", current.families[model] || modelLabel(model));
    setText("#home-demo-final", finalAvailable
      ? current.finalShort(modelLabel(final.candidate_model || "lightgbm"), percent(metrics.average_precision), number(metrics.roc_auc, 3))
      : current.finalPending);
    setText("#home-demo-source", current.sources[state.source] || "");
    setText("#home-demo-ev-performance", row ? current.performanceValue(number(capacityPercent), percent(row.precision_at_capacity), percent(row.recall_at_capacity)) : current.unavailable);
    setText("#home-demo-ev-dataset", current.datasetValue);
    setText("#home-demo-ev-method", current.methodValue);
    setText("#home-demo-ev-split", current.splitValue);
    setText("#home-demo-ev-capacity", row ? current.capacityValue(number(capacityPercent), number(row.reviewed_rows)) : current.unavailable);
    setText("#home-demo-tradeoff", row
      ? current.tradeoffBody(number(row.reviews_per_positive || 1 / Number(row.precision_at_capacity), 1), number(row.lift, 1), number(capacityPercent))
      : current.unavailable);
    setText("#home-demo-ev-purpose", current.purposeValue);
    setText("#home-demo-ev-human", current.humanBody);
    setText("#home-demo-ev-limits", current.modelLimitsValue);
    setText("#home-demo-ev-restrictions", current.restrictionsValue);
  }

  /* Current-scenario panel: a preview of the selected cached validation row.
     The count tweens and the bar transitions over 400ms; reduced motion jumps. */
  const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let countFrame = 0;
  let shownCount = null;
  function animateCount(element, target) {
    cancelAnimationFrame(countFrame);
    const start = shownCount;
    if (start === null || reducedMotion() || start === target) {
      shownCount = target;
      element.textContent = number(target);
      return;
    }
    const began = performance.now();
    const step = now => {
      const progress = Math.min(1, (now - began) / 400);
      const eased = 1 - Math.pow(1 - progress, 3);
      shownCount = Math.round(start + (target - start) * eased);
      element.textContent = number(shownCount);
      if (progress < 1) countFrame = requestAnimationFrame(step);
    };
    countFrame = requestAnimationFrame(step);
  }

  function renderScenarioPanel(row, model, capacityPercent) {
    const current = text();
    const count = document.querySelector("#home-demo-scenario-count");
    const bar = document.querySelector("#home-demo-scenario-bar");
    setText("#home-demo-scenario-model", modelLabel(model));
    if (!row || !count || !bar) {
      if (count) { cancelAnimationFrame(countFrame); shownCount = null; count.textContent = "—"; }
      setText("#home-demo-scenario-selected", "");
      setText("#home-demo-scenario-remaining", "");
      return;
    }
    // Capacity is the share of the queue reviewed; the count is the saved row size.
    const selectedShare = Math.max(0, Math.min(1, Number(row.review_rate) > 0 ? Number(row.review_rate) : capacityPercent / 100));
    const selected = number(selectedShare * 100);
    const remaining = number((1 - selectedShare) * 100);
    animateCount(count, Number(row.reviewed_rows));
    bar.style.setProperty("--scenario-share", selectedShare.toFixed(4));
    bar.setAttribute("aria-label", current.scenarioBarAria(selected, remaining));
    setText("#home-demo-scenario-selected", current.scenarioSelected(selected));
    setText("#home-demo-scenario-remaining", current.scenarioRemaining(remaining));
    setText("#home-demo-scenario-summary", current.scenarioSummary(modelLabel(model), number(row.reviewed_rows), selected));
    renderModelComparison(row, model);
  }

  /* The count above depends only on capacity, so the panel also shows the
     model-dependent outcome: saved defaults found, and the gap to the best
     model at the same capacity. Rows without defaults_found hide the line. */
  function rowsAtCapacity(capacity) {
    return Object.entries(state.models)
      .map(([name, rows]) => [name, rows.find(item => Number(item.capacity) === capacity)])
      .filter(([, item]) => item);
  }

  function renderModelComparison(row, model) {
    const current = text();
    const container = document.querySelector("#home-demo-scenario-defaults");
    const found = Number(row.defaults_found);
    const peers = rowsAtCapacity(Number(row.capacity));
    const spreadElement = document.querySelector("#home-demo-model-spread");
    if (spreadElement) {
      const precisions = peers.map(([, item]) => Number(item.precision_at_capacity)).filter(Number.isFinite);
      spreadElement.textContent = precisions.length > 1
        ? current.modelSpread(number((Math.max(...precisions) - Math.min(...precisions)) * 100, 1), number(Number(row.capacity) * 100))
        : "";
    }
    if (!container) return;
    if (!Number.isFinite(found)) { container.hidden = true; return; }
    container.hidden = false;
    setText("#home-demo-scenario-found", current.scenarioFound(number(found)));
    setText("#home-demo-scenario-found-detail", current.scenarioFoundDetail(percent(row.recall_at_capacity)));
    const ranked = peers.filter(([, item]) => Number.isFinite(Number(item.defaults_found)))
      .sort((left, right) => Number(right[1].defaults_found) - Number(left[1].defaults_found));
    const [bestName, bestRow] = ranked[0] || [];
    const gap = bestRow ? Number(bestRow.defaults_found) - found : 0;
    setText("#home-demo-scenario-rank", !bestRow || ranked.length < 2 ? "" : gap <= 0 || bestName === model ? current.scenarioBest : current.scenarioBehind(number(gap), modelLabel(bestName)));
  }

  /* A brief highlight shows which values a control change updated. */
  function flashUpdated() {
    if (reducedMotion()) return;
    document.querySelectorAll(".scenario-model, #home-demo-scenario-defaults, #home-demo-impact, #home-demo-insight, #home-demo-grid .grid-cell.is-selected").forEach(element => {
      element.classList.remove("is-updated");
      void element.offsetWidth; // restart the animation
      element.classList.add("is-updated");
    });
  }

  function renderScenario() {
    const current = text();
    const model = state.model;
    const capacity = state.capacity;
    if (!model || !Number.isFinite(capacity)) return;
    const capacityPercent = capacity * 100;
    const label = modelLabel(model);
    const row = rowFor(model, capacity);
    const count = document.querySelector("#home-demo-shortlist-count");
    const detail = document.querySelector("#home-demo-shortlist-detail");
    const impact = document.querySelector("#home-demo-impact");
    const insight = document.querySelector("#home-demo-insight");
    renderQueue(capacityPercent, model, row);
    renderEvidence(row, model, capacityPercent);
    renderScenarioPanel(row, model, capacityPercent);
    if (!row) {
      if (count) count.textContent = "—";
      if (detail) detail.textContent = current.unavailable;
      if (impact) impact.innerHTML = `<p class="impact-loading">${escapeHtml(current.unavailable)}</p>`;
      if (insight) insight.textContent = "";
      return;
    }
    if (count) count.textContent = current.shortlistCount(number(row.reviewed_rows));
    if (detail) detail.textContent = current.shortlistDetail(number(capacityPercent), label);
    const precision = Number(row.precision_at_capacity);
    const prevalence = Number(row.prevalence);
    const recall = Number(row.recall_at_capacity);
    // Random selection: precision equals prevalence; recall equals the share reviewed.
    const randomRecall = Number(row.review_rate) > 0 ? Number(row.review_rate) : capacity;
    if (impact) {
      impact.innerHTML = [
        compareBars({
          title: current.precisionTitle,
          rows: [
            {label: current.modelQueue(label), value: precision, display: percent(precision), tone: "model"},
            {label: current.random, value: prevalence, display: percent(prevalence), tone: "baseline"},
          ],
          max: 1,
          caption: current.precisionCaption,
        }),
        compareBars({
          title: current.recallTitle,
          rows: [
            {label: current.modelQueue(label), value: recall, display: percent(recall), tone: "model"},
            {label: current.random, value: randomRecall, display: percent(randomRecall), tone: "baseline"},
          ],
          max: 1,
          caption: current.recallCaption,
        }),
      ].join("");
    }
    if (insight) insight.textContent = current.insight(number(capacityPercent), label, percent(recall), number(row.lift, 1), percent(precision), percent(prevalence));
  }

  function render() {
    applyStaticCopy();
    if (!renderControls()) return;
    bindControls();
    renderScenario();
  }

  /* source: "baseline" for /api/home-credit (v0), "final" for the v6 report. */
  function setup(finalTest, models, source) {
    if (!models || !Object.keys(models).length) return;
    state.finalTest = finalTest || null;
    state.models = models;
    state.source = source;
    render();
    const candidate = finalTest?.candidate_model || "lightgbm";
    const tenPercent = (models[candidate] || []).find(row => Number(row.capacity) === .1);
    if (tenPercent) CopReviewImpact.update("home", {row: tenPercent, model: candidate, source});
  }

  /* The final v6 validation evidence replaces the v0 baseline once the
     academic payload arrives, so the demo matches the hero and the journey. */
  function useCurrentPolicy(academic) {
    const reports = academic?.v6_tuning_improvement?.decision_quality?.models || {};
    const current = Object.fromEntries(Object.entries(reports).map(([name, report]) => [name, report.raw_capacity || []]).filter(([, rows]) => rows.length));
    if (Object.keys(current).length) setup(academic.final_test, current, "final");
  }

  document.addEventListener("cop-language-change", () => { if (Object.keys(state.models).length) render(); else applyStaticCopy(); });
  window.CopHomeDemo = Object.freeze({setup, useCurrentPolicy});
})();
