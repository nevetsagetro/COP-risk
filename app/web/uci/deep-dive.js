/* UCI technical deep dive: findings, metrics, methods, charts and controls.
   Every figure comes from the cached evidence. */
(() => {
  const {state, api} = CopRuntime;
  const {chartColors} = CopPresentation;
  const {apply, text, model, decimal, share, separators} = CopUciDeepDiveCopy;
  const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
  const MODELS = ["lightgbm", "logistic_regression"];
  const REVIEW = 0.1;
  const find = selector => document.querySelector(selector);
  const byModel = (rows, name = "lightgbm") => rows.find(row => row.model === name);
  const percent = value => decimal(Number(value) * 100, 1);
  const signed = value => `${Number(value) > 0 ? "+" : Number(value) < 0 ? "−" : ""}${percent(Math.abs(value))}`;
  const count = value => decimal(value, 0);
  const axis = (title, extra = {}) => ({title:{text:title, standoff:10}, automargin:true, ...extra});
  const shareAxis = title => axis(title, {range:[0, 1], tickformat:".0%"});
  const legend = {orientation:"h", x:.5, y:-.24, xanchor:"center", yanchor:"top"};
  let evidence = null;
  let request = null;
  let failure = "";

  /* Average distance between estimate and outcome, weighted by clients. */
  function calibrationGap(points) {
    const cases = points.reduce((sum, point) => sum + point.cases, 0);
    return points.reduce((sum, point) => sum + point.cases * Math.abs(point.mean_predicted_probability - point.observed_default_rate), 0) / cases;
  }

  function findingFigures({metrics, calibration, lab, policy}) {
    const {selected} = lab.models.lightgbm;
    const validation = byModel(metrics.validation);
    const test = byModel(metrics.final_test.models);
    return {
      gap: percent(metrics.model_gap.delta), gapLow: signed(metrics.model_gap.delta_ci_95[0]), gapHigh: signed(metrics.model_gap.delta_ci_95[1]),
      capacity: Math.round(policy.capacity * 100),
      lightgbmTop: percent(byModel(policy.models).precision_at_capacity), logisticTop: percent(byModel(policy.models, "logistic_regression").precision_at_capacity),
      validationAuc: decimal(validation.roc_auc, 3), testAuc: test && decimal(test.roc_auc, 3),
      baseF1: percent(validation.f1), baseAp: percent(validation.average_precision), tunedAp: percent(selected.validation_at_0_5.average_precision),
      tunedLine: decimal(selected.validation_at_selected_threshold.threshold, 2),
      tunedF1Default: percent(selected.validation_at_0_5.f1), tunedF1: percent(selected.validation_at_selected_threshold.f1),
      calibrationGap: percent(calibrationGap(byModel(calibration.models).points)),
      brier: decimal(validation.brier_score, 3), noSkillBrier: decimal(metrics.no_skill.brier_score, 3),
    };
  }

  function renderFindings() {
    const figures = findingFigures(evidence);
    find("#uci-findings").innerHTML = text().findings.filter(([, , needsTest]) => !needsTest || figures.testAuc).map(([title, body]) => `<div><h3>${title}</h3><p>${body(figures)}</p></div>`).join("");
  }

  function renderMetrics({metrics}) {
    const cells = row => [row.roc_auc && decimal(row.roc_auc, 3), row.average_precision && share(row.average_precision), row.precision && share(row.precision), row.recall && share(row.recall), row.f1 && share(row.f1), row.brier_score && decimal(row.brier_score, 3)];
    const line = (name, data, row) => `<tr><td><b>${name}</b></td><td>${data}</td>${cells(row).map(value => `<td>${value || "—"}</td>`).join("")}</tr>`;
    find("#metrics-table tbody").innerHTML = [
      ...MODELS.map(name => line(model(name), text().validation, byModel(metrics.validation, name))),
      ...MODELS.filter(name => byModel(metrics.final_test.models, name)).map(name => line(model(name), text().test, byModel(metrics.final_test.models, name))),
      line(text().noSkill, text().validation, metrics.no_skill),
    ].join("");
    find("#metrics-note").textContent = text().metricsNote({threshold: decimal(metrics.threshold, 2)});
  }

  function renderMethods({overview}) {
    const {dataset, splits} = overview.journey;
    const figures = {
      rows: count(dataset.rows), features: dataset.approved_features,
      train: count(splits.train), validation: count(splits.validation), test: count(splits.test),
      run: `<code>${overview.run_id}</code>`,
    };
    find("#uci-methods").innerHTML = text().methods.map(([title, body]) => `<div><dt>${title}</dt><dd>${body(figures)}</dd></div>`).join("");
  }

  function renderRoc({roc}) {
    const copy = text();
    const [line, alarms, found] = copy.rocHover;
    const hovertemplate = `${line}: %{customdata:.2f}<br>${alarms}: %{x:.1%}<br>${found}: %{y:.1%}<extra></extra>`;
    const curves = MODELS.map(name => byModel(roc.curves, name));
    const traces = curves.map(curve => ({x:curve.points.map(p => p.fpr), y:curve.points.map(p => p.tpr), customdata:curve.points.map(p => p.threshold), mode:"lines", line:{color:chartColors[curve.model], width:2}, name:model(curve.model), hovertemplate}));
    curves.forEach(({model: name, knee}) => traces.push({x:[knee.fpr], y:[knee.tpr], customdata:[knee.threshold], mode:"markers", marker:name === "lightgbm" ? {color:chartColors[name], size:8} : {color:chartColors[name], size:18, symbol:"circle-open", line:{width:2}}, showlegend:false, hovertemplate}));
    Plotly.react("roc-chart", traces, {separators:separators(), height:400, margin:{l:65,r:18,t:12,b:90}, hovermode:"closest", legend, xaxis:shareAxis(copy.falseAlarmRate), yaxis:shareAxis(copy.casesFound), shapes:[{type:"line",x0:0,y0:0,x1:1,y1:1,line:{color:"#94a3b8",dash:"dot"}}], annotations:[{x:.98,y:.3,text:copy.random,showarrow:false,xanchor:"right",font:{color:"#64748b"}}]}, plotConfig);
    find("#roc-note").textContent = copy.rocNote(Object.fromEntries(curves.map(({model: name, knee}) => [name, decimal(knee.threshold, 2)])));
  }

  function renderProbabilities({probabilities}) {
    const copy = text();
    const traces = MODELS.map(name => byModel(probabilities.distributions, name)).map(row => ({type:"bar", x:row.bins.map(bin => Number(bin) + .025), y:row.counts, width:.047, name:model(row.model), opacity:.58, marker:{color:chartColors[row.model]}, hovertemplate:`${model(row.model)}: %{y}<extra></extra>`}));
    Plotly.react("probability-chart-comparison", traces, {separators:separators(), height:380, margin:{l:60,r:12,t:12,b:90}, barmode:"overlay", hovermode:"x unified", legend, xaxis:shareAxis(copy.estimated), yaxis:axis(copy.clients)}, plotConfig);
  }

  function renderCalibration({calibration}) {
    const copy = text();
    const traces = MODELS.map(name => byModel(calibration.models, name)).map(row => ({
      x: row.points.map(point => point.mean_predicted_probability),
      y: row.points.map(point => point.observed_default_rate),
      customdata: row.points.map(point => point.cases),
      mode: "lines+markers", name: model(row.model), line: {color: chartColors[row.model]},
      hovertemplate: `${copy.estimated}: %{x:.1%}<br>${copy.observed}: %{y:.1%}<br>${copy.clients}: %{customdata}<extra></extra>`,
    }));
    traces.push({x:[0, 1], y:[0, 1], mode:"lines", name:copy.perfect, line:{dash:"dash", color:"#94a3b8"}, hoverinfo:"skip"});
    Plotly.react("calibration-chart", traces, {separators:separators(), height:380, margin:{l:60,r:12,t:12,b:90}, legend, xaxis:shareAxis(copy.estimated), yaxis:axis(copy.observed, {range:[0, 1.03], tickformat:".0%"})}, plotConfig);
  }

  /* The three named positions of the alert line. Any other slider value belongs
     to the nearest one, so the highlighted button always matches the slider. */
  const thresholdStops = () => ({low: 0.1, balanced: Number(state.sweeps.lightgbm.best_f1.threshold), high: 0.5});
  const nearest = (rows, value, read) => rows.reduce((best, row) => Math.abs(read(row) - value) < Math.abs(read(best) - value) ? row : best);
  const stopFor = threshold => nearest(Object.entries(thresholdStops()), threshold, stop => stop[1])[0];
  const selectedRow = name => nearest(state.sweeps[name].points, Number(find("#threshold-slider").value), row => Number(row.threshold));

  function renderThresholdChart(name, row) {
    const copy = text();
    const points = state.sweeps[name].points;
    const labels = {precision: copy.precision, recall: copy.recall, f1: "F1"};
    const lines = Object.keys(labels).map(metric => ({x:points.map(r => r.threshold), y:points.map(r => r[metric]), mode:"lines+markers", name:labels[metric], line:{color:chartColors[metric]}, marker:{size:6}, hovertemplate:`${copy.line} %{x:.2f}<br>${labels[metric]}: %{y:.1%}<extra></extra>`}));
    Plotly.react(`threshold-chart-${name}`, lines, {separators:separators(), height:340, margin:{l:60,r:12,t:28,b:90}, legend:{...legend, y:-.3}, xaxis:axis(copy.line, {range:[.08,.92]}), yaxis:axis(copy.share, {range:[0,1.03],tickformat:".0%"}), shapes:[{type:"line",x0:row.threshold,x1:row.threshold,y0:0,y1:1,yref:"paper",line:{dash:"dash",color:chartColors.warning}}], annotations:[{x:row.threshold,y:1.08,xref:"x",yref:"paper",text:`${copy.now} ${decimal(Number(row.threshold), 2)}`,showarrow:false,xanchor:row.threshold > .7 ? "right" : "center"}]}, plotConfig);
  }

  function updateThreshold() {
    if (!evidence) return;
    const copy = text();
    const threshold = Number(selectedRow("lightgbm").threshold);
    find("#threshold-value").textContent = decimal(threshold, 2);
    find("#threshold-meaning").textContent = copy.meaning({line: decimal(threshold, 2), percent: Math.round(threshold * 100)});
    document.querySelectorAll("[data-stop]").forEach(button => {
      const active = button.dataset.stop === stopFor(threshold);
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    find("#threshold-model-cards").innerHTML = MODELS.map(name => {
      const row = selectedRow(name);
      return `<article class="model-card"><h3>${model(name)}</h3><div><span>${copy.precision}</span><b>${row.precision === null ? copy.noAlerts : share(row.precision)}</b></div><div><span>${copy.recall}</span><b>${share(row.recall)}</b></div><div><span>F1</span><b>${share(row.f1)}</b></div></article>`;
    }).join("");
    MODELS.forEach(name => renderThresholdChart(name, selectedRow(name)));
  }

  function renderThresholdNote() {
    const {best_f1: best, points} = state.sweeps.lightgbm;
    find("#threshold-note").textContent = text().thresholdNote({best: decimal(Number(best.threshold), 2), f1: percent(best.f1), lines: points.length});
  }

  function renderCapacity(data) {
    const copy = text();
    const top = Math.round(Number(data.capacity) * 100);
    find("#capacity-value").textContent = `${top}%`;
    find("#capacity-summary").innerHTML = MODELS.map(name => {
      const row = byModel(data.models, name);
      return `<article class="model-card"><h3>${model(name)}</h3><div><span>${copy.reviewed}</span><b>${count(row.reviewed_rows)}</b></div><div><span>Precision@capacity</span><b>${share(row.precision_at_capacity)}</b></div><div><span>Recall@capacity</span><b>${share(row.recall_at_capacity)}</b></div><div><span>${copy.lift}</span><b>${decimal(Number(row.lift), 2)}×</b></div></article>`;
    }).join("");
    find("#capacity-status").textContent = copy.capacityStatus({percent: top});
  }

  async function updateCapacity() {
    const value = find("#capacity-slider").value;
    try {
      const data = await api(`/api/policy-capacity?capacity=${Number(value).toFixed(2)}`);
      // A slower answer for an earlier position must not replace a newer one.
      if (find("#capacity-slider").value === value) renderCapacity(data);
    } catch (error) { find("#capacity-status").textContent = text().capacityError(error.message); }
  }

  let controlsReady = false;
  function setupControls() {
    const slider = find("#threshold-slider");
    const stop = () => { clearInterval(state.timer); state.timer = null; };
    const moveTo = value => { slider.value = value; updateThreshold(); };
    slider.value = thresholdStops().balanced;
    if (controlsReady) return;
    controlsReady = true;
    slider.addEventListener("input", () => { stop(); updateThreshold(); });
    document.querySelectorAll("[data-stop]").forEach(button => button.addEventListener("click", () => { stop(); moveTo(thresholdStops()[button.dataset.stop]); }));
    find("#play-sweep").addEventListener("click", () => {
      stop();
      const {points} = state.sweeps.lightgbm;
      let index = 0;
      state.timer = setInterval(() => { moveTo(points[index].threshold); index += 1; if (index >= points.length) stop(); }, 350);
    });
    find("#capacity-slider").addEventListener("input", updateCapacity);
  }

  /* Shows either the panels or one message, never an empty section. */
  function showFailure() {
    const status = find("#uci-evidence-status");
    status.hidden = Boolean(evidence);
    status.classList.toggle("is-error", Boolean(failure));
    if (failure) status.textContent = text().unavailable(failure);
    document.querySelectorAll("#uci-deep-dive .panel").forEach(panel => { panel.hidden = Boolean(failure); });
  }

  function render() {
    apply();
    showFailure();
    if (!evidence) return;
    renderFindings();
    [renderMetrics, renderMethods, renderRoc, renderProbabilities, renderCalibration].forEach(draw => draw(evidence));
    CopModelLab.renderModelLab(evidence.lab);
    updateThreshold(); renderThresholdNote(); updateCapacity();
    CopUciCharts.resize();
  }

  /* A link straight to a panel scrolls before the panels above it are filled:
     go to it again, unless the reader has already moved. */
  let moved = false;
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach(type => window.addEventListener(type, () => { moved = true; }, {passive: true, once: true}));
  function returnToLink() {
    const target = window.location.hash.length > 1 ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
    if (!target?.closest("#uci-deep-dive")) return;
    const scroll = () => { if (!moved) target.scrollIntoView({block: "start", behavior: "instant"}); };
    requestAnimationFrame(scroll);
    window.setTimeout(scroll, 500); // The charts settle their size by then.
  }

  function load() {
    if (evidence || request) return request;
    const paths = {overview: "/api/overview", metrics: "/api/metrics", roc: "/api/roc", probabilities: "/api/probabilities", calibration: "/api/calibration", lab: "/api/model-lab", policy: `/api/policy-capacity?capacity=${REVIEW.toFixed(2)}`, lightgbm: "/api/threshold-sweep?model=lightgbm", logistic: "/api/threshold-sweep?model=logistic_regression"};
    request = Promise.all(Object.values(paths).map(path => api(path)))
      .then(values => {
        const loaded = Object.fromEntries(Object.keys(paths).map((name, index) => [name, values[index]]));
        state.sweeps = {logistic_regression: loaded.logistic, lightgbm: loaded.lightgbm};
        evidence = loaded;
        failure = "";
        setupControls();
        render();
        returnToLink();
      })
      .catch(error => {
        evidence = null;
        failure = error.message;
        showFailure();
        console.error("Could not load the UCI reference", error);
      })
      .finally(() => { request = null; });
    return request;
  }

  document.addEventListener("cop-language-change", render);
  window.CopUciDeepDive = Object.freeze({load});
})();
