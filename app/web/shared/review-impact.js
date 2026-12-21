/* Hero panel: "What changes in 1,000 reviews?"
   It restates one cached validation row (precision at a review capacity and
   the observed prevalence) as defaults found per 1,000 reviewed applications,
   for the model queue and for random selection. It follows the active
   dataset tab. Every figure comes from evidence rows; nothing is hardcoded. */
(() => {
  const {compareBars, escapeHtml} = CopComponents;
  const copy = {
    en: {
      title: "What changes in 1,000 reviews?",
      loading: "Loading cached evidence…",
      unavailable: "Cached evidence is not available for this dataset.",
      datasets: {home: "Home Credit", uci: "UCI credit card"},
      context: (dataset, model, capacity) => `${dataset} · ${model} · top ${capacity}% of applications reviewed · validation set`,
      modelRow: model => `${model} ranking`,
      randomRow: "Random selection",
      defaults: value => `${value} defaults`,
      extraLabel: "additional defaults identified",
      lift: value => `${value}× the random rate`,
      note: (prevalence) => `Per 1,000 reviewed applications. Random selection finds defaults at the observed rate (${prevalence}). Validation evidence, not a forecast.`,
      source: {final: "Final model generation (v6 features)", baseline: "Baseline model (v0 features)", uci: "UCI reference baseline run"},
      sourceLabel: "Evidence",
    },
    es: {
      title: "¿Qué cambia en 1.000 revisiones?",
      loading: "Cargando evidencia cacheada…",
      unavailable: "No hay evidencia cacheada para este dataset.",
      datasets: {home: "Home Credit", uci: "Tarjetas UCI"},
      context: (dataset, model, capacity) => `${dataset} · ${model} · se revisa el ${capacity}% superior de solicitudes · conjunto de validación`,
      modelRow: model => `Ranking ${model}`,
      randomRow: "Selección aleatoria",
      defaults: value => `${value} impagos`,
      extraLabel: "impagos adicionales identificados",
      lift: value => `${value}× la tasa aleatoria`,
      note: (prevalence) => `Por cada 1.000 solicitudes revisadas. La selección aleatoria encuentra impagos a la tasa observada (${prevalence}). Evidencia de validación, no una previsión.`,
      source: {final: "Generación final del modelo (features v6)", baseline: "Modelo base (features v0)", uci: "Ejecución baseline de referencia UCI"},
      sourceLabel: "Evidencia",
    },
  };
  const evidence = {home: null, uci: null};
  let dataset = "home";
  let uciRequest = null;

  const language = () => document.documentElement.lang === "es" ? "es" : "en";
  const number = (value, digits = 0) => Number(value).toLocaleString(language() === "es" ? "es-ES" : "en-US", {minimumFractionDigits: digits, maximumFractionDigits: digits});
  const percent = value => `${number(Number(value) * 100, 1)}%`;

  /* Accepts a capacity row as served by /api/home-credit, the academic v6
     decision-quality report, or /api/policy-capacity. */
  function update(name, {row, model, source}) {
    if (!row || !Number.isFinite(Number(row.precision_at_capacity)) || !(Number(row.prevalence) > 0)) return;
    evidence[name] = {row, model, source};
    if (name === dataset) render();
  }

  function loadUci() {
    if (evidence.uci || uciRequest) return;
    uciRequest = CopRuntime.api("/api/policy-capacity?capacity=0.10")
      .then(data => {
        const row = (data.models || []).find(item => item.model === "lightgbm");
        update("uci", {row, model: "lightgbm", source: "uci"});
      })
      .catch(() => {})
      .finally(() => {
        // false = tried and failed: show "unavailable" instead of "loading".
        uciRequest = evidence.uci ? null : false;
        render();
      });
  }

  function render() {
    const body = document.querySelector("#impact-body");
    const title = document.querySelector("#impact-title");
    const context = document.querySelector("#impact-context");
    if (!body) return;
    const text = copy[language()];
    if (title) title.textContent = text.title;
    const current = evidence[dataset];
    if (!current) {
      if (context) context.textContent = text.datasets[dataset];
      body.innerHTML = `<p class="impact-loading">${escapeHtml(uciRequest === false && dataset === "uci" ? text.unavailable : text.loading)}</p>`;
      return;
    }
    const {row, model, source} = current;
    // The hero animation scales the same row to its 100 illustrative dots.
    window.copRiskOutcomes = {precision: Number(row.precision_at_capacity), prevalence: Number(row.prevalence)};
    window.copRiskDistribution?.setOutcomes(window.copRiskOutcomes);
    const label = CopPresentation.modelLabel(model);
    const capacity = Math.round(Number(row.capacity) * 100);
    const found = Math.round(Number(row.precision_at_capacity) * 1000);
    const random = Math.round(Number(row.prevalence) * 1000);
    const extra = found - random;
    const lift = Number(row.lift) > 0 ? Number(row.lift) : Number(row.precision_at_capacity) / Number(row.prevalence);
    if (context) context.textContent = text.context(text.datasets[dataset], label, capacity);
    body.innerHTML = `
      <div class="impact-highlight">
        <b class="impact-extra">${extra >= 0 ? "+" : "−"}${number(Math.abs(extra))}</b>
        <span>${escapeHtml(text.extraLabel)}<small>${escapeHtml(text.lift(number(lift, 1)))}</small></span>
      </div>
      ${compareBars({
        rows: [
          {label: text.modelRow(label), value: found, display: text.defaults(number(found)), tone: "model"},
          {label: text.randomRow, value: random, display: text.defaults(number(random)), tone: "baseline"},
        ],
        max: Math.max(found, random),
      })}
      <p class="impact-note">${escapeHtml(text.note(percent(row.prevalence)))}</p>
      <p class="impact-source"><span>${escapeHtml(text.sourceLabel)}</span> ${escapeHtml(text.source[source] || "")}</p>`;
  }

  function setDataset(target) {
    dataset = target === "tab-uci" || target === "uci" ? "uci" : "home";
    if (dataset === "uci") loadUci();
    render();
  }

  function setup() {
    const active = document.querySelector(".dataset-tab.is-active");
    setDataset(active?.getAttribute("aria-controls") || "tab-home");
    document.addEventListener("cop-dataset-change", event => setDataset(event.detail));
    document.addEventListener("cop-language-change", render);
  }

  window.CopReviewImpact = Object.freeze({setup, update});
})();
