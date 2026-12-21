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
      step2Title: "See the shortlist",
      step2Lead: "The highest-ranked applications, up to the review capacity, form the shortlist.",
      shortlistCount: value => `${value} applications`,
      shortlistDetail: (capacity, model) => `selected for review: the top ${capacity}% of the ${model} ranking`,
      higherRisk: "Higher estimated risk",
      lowerRisk: "Lower estimated risk",
      selected: "Selected for review",
      notSelected: "Not selected",
      queueLabel: capacity => `${capacity} of 100 positions selected`,
      queueAria: capacity => `Schematic queue of 100 positions; the first ${capacity} are selected for review.`,
      schematic: "The squares are schematic: each one is 1% of the queue, not an individual applicant. The measured results are in step 03.",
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
      step4Lead: "Supporting details, with links to the full methodology.",
      limit: "Static academic benchmark on public data. It does not approve or reject credit, and these results are not a forecast or a claim of financial savings.",
      finalTitle: "Final model candidate",
      finalBody: (model, ap, auc) => `${model} was selected on train cross-validation and validation, then scored once on the untouched final test: Average Precision ${ap}, ROC-AUC ${auc}. This one-shot test is separate from the validation results above.`,
      finalPending: "Academic validation only. No final-test result is shown because none was recorded.",
      sourceTitle: "Evidence used",
      sourceBody: source => `${source}. Validation applications only; the final test is not used to choose the queue.`,
      sources: {final: "Final model generation (v6 features)", baseline: "Baseline model (v0 features)"},
      validationTitle: "Model validation",
      validationBody: "Candidates are selected by train cross-validation Average Precision and checked on a separate validation set. The final test is opened once, after every choice is frozen, by a pre-registered command.",
      tradeoffTitle: "Review trade-offs",
      tradeoffBody: (reviews, lift, capacity) => `In this scenario the team reviews ${reviews} applications per default found, and the shortlist is ${lift}× richer in defaults than random selection. A larger capacity finds more defaults but lowers precision; ${capacity}% is a declared budget, not an optimized threshold.`,
      humanTitle: "Human responsibility",
      humanBody: "The model prioritizes attention; it does not approve or reject credit. People review the shortlisted cases and make the decision.",
      limitsTitle: "Limitations and disclaimers",
      limitsBody: "This is a static academic benchmark. It does not approve or reject credit, prove performance for rejected applicants, establish future stability, or replace policy and human review. Ranking more defaults into the review queue is review focus, not a claim of financial savings.",
      linksTitle: "Technical methodology",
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
      step2Title: "Mira la lista corta",
      step2Lead: "Las solicitudes mejor clasificadas, hasta la capacidad de revisión, forman la lista corta.",
      shortlistCount: value => `${value} solicitudes`,
      shortlistDetail: (capacity, model) => `seleccionadas para revisión: el ${capacity}% superior del ranking de ${model}`,
      higherRisk: "Mayor riesgo estimado",
      lowerRisk: "Menor riesgo estimado",
      selected: "Seleccionada para revisión",
      notSelected: "No seleccionada",
      queueLabel: capacity => `${capacity} de 100 posiciones seleccionadas`,
      queueAria: capacity => `Cola esquemática de 100 posiciones; las primeras ${capacity} se seleccionan para revisión.`,
      schematic: "Los cuadrados son esquemáticos: cada uno es el 1% de la cola, no un solicitante individual. Los resultados medidos están en el paso 03.",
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
      step4Lead: "Detalles de apoyo, con enlaces a la metodología completa.",
      limit: "Benchmark académico estático con datos públicos. No aprueba ni rechaza crédito, y estos resultados no son una previsión ni una afirmación de ahorro económico.",
      finalTitle: "Candidato final del modelo",
      finalBody: (model, ap, auc) => `${model} se seleccionó con validación cruzada en train y validación, y luego se evaluó una sola vez en el test final intacto: Average Precision ${ap}, ROC-AUC ${auc}. Este test único es independiente de los resultados de validación anteriores.`,
      finalPending: "Solo validación académica. No se muestra resultado de test final porque no se registró ninguno.",
      sourceTitle: "Evidencia usada",
      sourceBody: source => `${source}. Solo solicitudes de validación; el test final no se usa para elegir la cola.`,
      sources: {final: "Generación final del modelo (features v6)", baseline: "Modelo base (features v0)"},
      validationTitle: "Validación del modelo",
      validationBody: "Los candidatos se seleccionan por Average Precision en validación cruzada de train y se comprueban en un conjunto de validación separado. El test final se abre una vez, con todas las decisiones congeladas, mediante un comando preregistrado.",
      tradeoffTitle: "Compromisos de revisión",
      tradeoffBody: (reviews, lift, capacity) => `En este escenario el equipo revisa ${reviews} solicitudes por cada impago encontrado, y la lista corta tiene ${lift}× más impagos que la selección aleatoria. Una capacidad mayor encuentra más impagos pero reduce la precisión; el ${capacity}% es un presupuesto declarado, no un umbral optimizado.`,
      humanTitle: "Responsabilidad humana",
      humanBody: "El modelo prioriza la atención; no aprueba ni rechaza crédito. Las personas revisan los casos de la lista corta y toman la decisión.",
      limitsTitle: "Limitaciones y avisos",
      limitsBody: "Es un benchmark académico estático. No aprueba ni rechaza crédito, no demuestra rendimiento en solicitantes rechazados, no establece estabilidad futura ni sustituye la política y la revisión humana. Llevar más impagos a la cola de revisión es foco de revisión, no una afirmación de ahorro económico.",
      linksTitle: "Metodología técnica",
      links: ["Explorar la evidencia técnica", "Ver el compromiso de revisión", "Abrir la metodología completa"],
    },
  };

  const state = {finalTest: null, models: {}, source: "baseline"};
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

  function fillControls() {
    const modelSelect = document.querySelector("#home-demo-model");
    const capacitySelect = document.querySelector("#home-demo-capacity");
    if (!modelSelect || !capacitySelect) return null;
    const previousModel = modelSelect.value;
    const previousCapacity = capacitySelect.value;
    const names = Object.keys(state.models);
    const capacities = [...new Set(Object.values(state.models).flat().map(row => Number(row.capacity)))].sort((a, b) => a - b);
    modelSelect.innerHTML = names.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(modelLabel(name))}</option>`).join("");
    capacitySelect.innerHTML = capacities.map(value => `<option value="${value}">${escapeHtml(text().capacityOption(number(value * 100)))}</option>`).join("");
    // Keep the reader's choice when newer evidence or another language arrives.
    const candidate = state.finalTest?.candidate_model;
    modelSelect.value = names.includes(previousModel) ? previousModel : names.includes(candidate) ? candidate : names[0] || "";
    capacitySelect.value = capacities.map(String).includes(previousCapacity) ? previousCapacity : capacities.includes(.1) ? "0.1" : String(capacities[0] ?? "");
    return {modelSelect, capacitySelect};
  }

  function renderQueue(capacityPercent) {
    const cells = document.querySelector("#home-demo-queue-cells");
    if (!cells) return;
    const selected = Math.max(0, Math.min(100, Math.round(capacityPercent)));
    cells.innerHTML = Array.from({length: 100}, (_, index) => `<span class="home-demo-queue-cell${index < selected ? " is-selected" : ""}"></span>`).join("");
    cells.setAttribute("aria-label", text().queueAria(selected));
    setText("#home-demo-queue-label", text().queueLabel(selected));
  }

  function renderEvidence(row, model, capacityPercent) {
    const current = text();
    const final = state.finalTest || {};
    const metrics = final.metrics || {};
    const finalAvailable = final.status === "available" && final.test_status === "consumed";
    setText("#home-demo-final", finalAvailable
      ? current.finalBody(modelLabel(final.candidate_model || "lightgbm"), percent(metrics.average_precision), number(metrics.roc_auc, 3))
      : current.finalPending);
    setText("#home-demo-source", current.sourceBody(current.sources[state.source] || ""));
    setText("#home-demo-tradeoff", row
      ? current.tradeoffBody(number(row.reviews_per_positive || 1 / Number(row.precision_at_capacity), 1), number(row.lift, 1), number(capacityPercent))
      : current.unavailable);
  }

  function renderScenario() {
    const current = text();
    const modelSelect = document.querySelector("#home-demo-model");
    const capacitySelect = document.querySelector("#home-demo-capacity");
    if (!modelSelect || !capacitySelect) return;
    const model = modelSelect.value;
    const capacity = Number(capacitySelect.value);
    const capacityPercent = capacity * 100;
    const label = modelLabel(model);
    const row = (state.models[model] || []).find(item => Number(item.capacity) === capacity);
    const count = document.querySelector("#home-demo-shortlist-count");
    const detail = document.querySelector("#home-demo-shortlist-detail");
    const impact = document.querySelector("#home-demo-impact");
    const insight = document.querySelector("#home-demo-insight");
    renderQueue(capacityPercent);
    renderEvidence(row, model, capacityPercent);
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
    const controls = fillControls();
    if (!controls) return;
    controls.modelSelect.onchange = renderScenario;
    controls.capacitySelect.onchange = renderScenario;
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
