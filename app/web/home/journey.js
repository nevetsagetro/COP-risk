/* Recruiter-facing hero figures and the Home Credit improvement journey.
   Every number is read from the cached academic evidence; nothing is computed
   from rows and nothing is trained in the browser. */
(() => {
  const copy = {
    en: {
      lift: "more defaults in the review shortlist than random picks (top 10% reviewed, validation)",
      auc: "ROC AUC on the one-shot, pre-registered final test",
      rows: "real anonymized loan applications (public Home Credit data)",
      stepLabels: ["Simple baseline<br>3 external scores", "v3 · engineered<br>features", "v5 · more history<br>tables", "v6 · richer history<br>+ tuning"],
      stepNames: ["Simple baseline: 3 external scores", "v3 · engineered features", "v5 · more history tables", "v6 · richer history + tuning"],
      yTitle: "Defaults found per 1,000 reviews",
      random: "Random picks",
      perThousand: "defaults per 1,000 reviews",
      ap: "Average Precision",
      gain: value => `${value >= 0 ? "+" : ""}${value} vs previous step`,
      lead: "If a team can review only 10% of applications, how many of the reviewed cases turn out to default? Each bar is one round of work, measured on the same validation applications.",
      verdict: (gains, conclusive, auc, ap) => `Each round added less: ${gains.map(gain => `+${gain}`).join(", ")} defaults per 1,000 reviews. The last gain was ${conclusive ? "statistically conclusive" : "not statistically conclusive"}, so feature work stopped there and the selected model was scored once on the untouched final test: ROC AUC ${auc}, Average Precision ${ap}.`,
      aria: "Bar chart of defaults found per 1,000 reviews for each model version",
      heroEyebrow: "MACHINE LEARNING PORTFOLIO · CREDIT RISK",
      heroTitle: "Credit-risk scoring, built and tested end to end",
      ctaStory: "See how the model improved",
      ctaDemo: "Try the interactive demo",
      ctaCode: "View on GitHub",
      journeyEyebrow: "THE IMPROVEMENT JOURNEY",
      journeyTitle: "How much did each round of work improve the model?"
    },
    es: {
      lift: "más impagos en la lista de revisión que eligiendo al azar (se revisa el 10%, validation)",
      auc: "ROC AUC en el test final pre-registrado, evaluado una sola vez",
      rows: "solicitudes de préstamo reales y anonimizadas (datos públicos de Home Credit)",
      stepLabels: ["Base simple<br>3 scores externos", "v3 · features<br>construidas", "v5 · más tablas<br>de historial", "v6 · historial rico<br>+ tuning"],
      stepNames: ["Base simple: 3 scores externos", "v3 · features construidas", "v5 · más tablas de historial", "v6 · historial rico + tuning"],
      yTitle: "Impagos por cada 1.000 revisiones",
      random: "Elección al azar",
      perThousand: "impagos por cada 1.000 revisiones",
      ap: "Average Precision",
      gain: value => `${value >= 0 ? "+" : ""}${value} frente al paso anterior`,
      lead: "Si un equipo solo puede revisar el 10% de las solicitudes, ¿cuántos de los casos revisados acaban en impago? Cada barra es una ronda de trabajo, medida sobre las mismas solicitudes de validation.",
      verdict: (gains, conclusive, auc, ap) => `Cada ronda aportó menos: ${gains.map(gain => `+${gain}`).join(", ")} impagos por cada 1.000 revisiones. La última mejora ${conclusive ? "fue estadísticamente concluyente" : "no fue estadísticamente concluyente"}, así que el trabajo de features se detuvo ahí y el modelo elegido se evaluó una sola vez sobre el test final intacto: ROC AUC ${auc}, Average Precision ${ap}.`,
      aria: "Gráfico de barras de impagos encontrados por cada 1.000 revisiones para cada versión del modelo",
      heroEyebrow: "PORTFOLIO DE MACHINE LEARNING · RIESGO DE CRÉDITO",
      heroTitle: "Scoring de riesgo de crédito, construido y evaluado de principio a fin",
      ctaStory: "Ver cómo mejoró el modelo",
      ctaDemo: "Probar la demo interactiva",
      ctaCode: "Ver en GitHub",
      journeyEyebrow: "EL RECORRIDO DE MEJORA",
      journeyTitle: "¿Cuánto mejoró el modelo cada ronda de trabajo?"
    }
  };
  let lastData = null;
  const language = () => document.documentElement.lang === "es" ? "es" : "en";
  const number = (value, digits) => Number(value).toLocaleString(language() === "es" ? "es-ES" : "en-US", {minimumFractionDigits: digits, maximumFractionDigits: digits});

  function extract(data) {
    const v3 = data.v3_model_improvement || {};
    const anchor = v3.anchor || {};
    const breadth = data.v5_breadth_improvement?.comparison?.models?.lightgbm || {};
    const tuning = data.v6_tuning_improvement?.comparison || {};
    const steps = [
      {ap: anchor.metrics?.average_precision, precision: anchor.capacity_10_percent?.precision_at_capacity},
      {ap: breadth.baseline?.average_precision, precision: breadth.baseline?.capacity?.["0.10"]?.precision_at_capacity},
      {ap: breadth.breadth?.average_precision, precision: breadth.breadth?.capacity?.["0.10"]?.precision_at_capacity},
      {ap: tuning.challenger?.average_precision, precision: tuning.challenger?.capacity?.["0.10"]?.precision_at_capacity}
    ];
    const prevalence = anchor.capacity_10_percent?.prevalence;
    const final = data.final_test || {};
    const complete = steps.every(step => Number.isFinite(Number(step.ap)) && Number.isFinite(Number(step.precision))) && Number(prevalence) > 0;
    if (!complete) return null;
    return {
      steps: steps.map(step => ({ap: Number(step.ap), perThousand: Math.round(Number(step.precision) * 1000)})),
      prevalence: Number(prevalence),
      lift: Number(steps[3].precision) / Number(prevalence),
      conclusive: tuning.paired_challenger_minus_baseline?.verdict === "challenger_supported",
      finalTest: final.test_status === "consumed" && final.metrics ? final.metrics : null,
      rows: Number(data.dataset?.rows)
    };
  }

  function renderHero(summary) {
    const text = copy[language()];
    const set = (key, value, label) => {
      const figure = document.querySelector(`[data-kpi="${key}"]`);
      const caption = document.querySelector(`[data-kpi-label="${key}"]`);
      if (figure && value) figure.textContent = value;
      if (caption) caption.textContent = label;
    };
    const setText = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value; };
    setText("#overview .eyebrow", text.heroEyebrow);
    setText("#overview-title", text.heroTitle);
    // Only the text spans change, so the CTA icons stay in place.
    setText('.hero-actions [data-cta-text="story"]', text.ctaStory);
    setText('.hero-actions [data-cta-text="demo"]', text.ctaDemo);
    setText('.hero-actions [data-cta-text="code"]', text.ctaCode);
    setText("#home-journey > .eyebrow", text.journeyEyebrow);
    setText("#home-journey-title", text.journeyTitle);
    set("lift", `${number(summary.lift, 1)}×`, text.lift);
    set("auc", summary.finalTest ? number(summary.finalTest.roc_auc, 3) : "", text.auc);
    set("rows", Number.isFinite(summary.rows) ? number(summary.rows, 0) : "", text.rows);
  }

  function renderJourney(summary) {
    const section = document.querySelector("#home-journey");
    const chart = document.querySelector("#home-journey-chart");
    if (!section || !chart) return;
    const text = copy[language()];
    const values = summary.steps.map(step => step.perThousand);
    const gains = values.slice(1).map((value, index) => value - values[index]);
    const random = Math.round(summary.prevalence * 1000);
    document.querySelector("#home-journey-lead").textContent = text.lead;
    chart.setAttribute("aria-label", text.aria);
    const steps = document.querySelector("#home-journey-steps");
    steps.replaceChildren(...summary.steps.map((step, index) => {
      const item = document.createElement("li");
      const name = document.createElement("b");
      name.textContent = text.stepNames[index];
      const detail = document.createElement("span");
      detail.textContent = `${step.perThousand} ${text.perThousand} · ${text.ap} ${number(step.ap, 3)}${index ? ` · ${text.gain(gains[index - 1])}` : ""}`;
      item.append(name, detail);
      return item;
    }));
    const finalTest = summary.finalTest;
    document.querySelector("#home-journey-verdict").textContent = finalTest
      ? text.verdict(gains, summary.conclusive, number(finalTest.roc_auc, 3), number(finalTest.average_precision, 3))
      : "";
    if (!window.Plotly) return;
    const colors = ["#94a3b8", "#93c5fd", "#60a5fa", "#2563eb"];
    Plotly.react(chart, [
      {type: "bar", x: text.stepLabels, y: values, marker: {color: colors}, text: values.map((value, index) => index ? `${value}<br><span style="font-size:12px">+${gains[index - 1]}</span>` : `${value}`), textposition: "outside", cliponaxis: false, hovertemplate: `%{y} ${text.perThousand}<extra></extra>`, name: ""},
    ], {
      height: 380, margin: {l: 64, r: 24, t: 28, b: 86}, showlegend: false,
      shapes: [{type: "line", xref: "paper", x0: 0, x1: 1, y0: random, y1: random, line: {color: "#f59e0b", dash: "dot", width: 2}}],
      annotations: [{xref: "paper", x: 0.01, y: random, yanchor: "bottom", xanchor: "left", showarrow: false, text: `${text.random}: ${random}`, font: {color: "#92400e", size: 12}, bgcolor: "rgba(255,255,255,.9)", borderpad: 2}],
      yaxis: {title: {text: text.yTitle}, range: [0, Math.max(...values) * 1.22], rangemode: "tozero", gridcolor: "#e2e8f0"},
      xaxis: {tickfont: {size: 12}, automargin: true},
      paper_bgcolor: "transparent", plot_bgcolor: "transparent"
    }, {displayModeBar: false, scrollZoom: false, responsive: true, staticPlot: window.matchMedia?.("(pointer: coarse)")?.matches || false});
    section.hidden = false;
  }

  function render(data) {
    if (data) lastData = data;
    if (!lastData) return;
    const summary = extract(lastData);
    if (!summary) return;
    renderHero(summary);
    renderJourney(summary);
  }

  document.addEventListener("cop-language-change", () => render());
  window.CopHomeJourney = Object.freeze({render});
})();
