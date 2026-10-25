/* Model Lab controller: cached academic experiment only. */
(() => {
const {fmt, modelLabel, trialLabel, parameterText} = CopPresentation;
const {api, modelLabSessionKey} = CopRuntime;
const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
const resizeCharts = scope => CopChartLifecycle.resize(scope);
const MODEL_LAB_SESSION_KEY = modelLabSessionKey;
function renderModelLab(data) {
  const summary = document.querySelector("#model-lab-summary");
  document.querySelector("#model-lab-results").hidden = false;
  const rows = [];
  summary.innerHTML = Object.entries(data.models).map(([name, payload]) => {
    const selected = payload.selected;
    const tuned = selected.validation_at_selected_threshold;
    const fixed = selected.validation_at_0_5;
    payload.candidates.forEach((candidate, index) => rows.push({name, index: index + 1, candidate}));
    return `<article class="model-card model-lab-selected"><h3>${modelLabel(name)}</h3><div><span>Selected threshold</span><b>${Number(tuned.threshold).toFixed(2)}</b></div><div><span>Validation F1 · tuned</span><b>${fmt(tuned.f1)}</b></div><div><span>Validation F1 · 0.50</span><b>${fmt(fixed.f1)}</b></div><small>${parameterText(selected.parameters)}</small></article>`;
  }).join("");
  document.querySelector("#model-lab-table tbody").innerHTML = rows.map(({name, index, candidate}) => {
    const cv = candidate.cross_validation;
    const selected = Object.entries(data.models[name].selected.parameters).every(([key, value]) => candidate.parameters[key] === value);
    return `<tr${selected ? ' class="selected-row"' : ""}><td>${candidate.rank}</td><td><b>${modelLabel(name)}</b><small>${candidate.trial_id}</small></td><td>${parameterText(candidate.parameters)}</td><td>${fmt(cv.average_precision)}</td><td>${fmt(candidate.cross_validation_std.average_precision)} std</td><td>${Number(cv.roc_auc).toFixed(3)}</td><td>${selected ? Number(candidate.selected_threshold).toFixed(2) : "—"}</td></tr>`;
  }).join("");
  const selectedModels = Object.entries(data.models).map(([name, payload]) => ({name, candidate: payload.candidates.find(candidate => candidate.selected)}));
  const best = selectedModels.reduce((winner, item) => item.candidate.cross_validation.average_precision > winner.candidate.cross_validation.average_precision ? item : winner);
  document.querySelector("#model-lab-conclusion").innerHTML = `<b>Current academic comparison:</b> ${modelLabel(best.name)} is the strongest selected candidate by train-CV Average Precision (${fmt(best.candidate.cross_validation.average_precision)}). This is a model-selection result for the defined metric, not an automatic production winner.`;
  document.querySelector("#journey-decision").textContent = `${modelLabel(best.name)} is currently strongest under train-CV Average Precision (${fmt(best.candidate.cross_validation.average_precision)}). The threshold is then reviewed on validation; this is an academic conclusion, not a production approval.`;
  const chartContainer = document.querySelector("#model-lab-chart");
  chartContainer.innerHTML = "";
  renderTrialComparisonChart(data.models);
  resizeCharts("#model-lab-chart");
}
function renderTrialComparisonChart(models) {
  const chartRows = Object.entries(models).flatMap(([name, payload]) => payload.candidates.map(candidate => ({name, candidate})));
  const apValues = chartRows.map(({candidate}) => candidate.cross_validation.average_precision);
  const bestAp = Math.max(...apValues);
  const minimumAp = Math.min(...apValues);
  const spread = Math.max(bestAp - minimumAp, 0.01);
  const modelColors = {logistic_regression: "#2563eb", lightgbm: "#0f766e", knn: "#94a3b8"};
  const labels = chartRows.map(({name, candidate}) => trialLabel(name, candidate));
  const annotations = chartRows.map(({name, candidate}, index) => ({
    x: candidate.cross_validation.average_precision,
    y: labels[index],
    xref: "x",
    yref: "y",
    text: candidate.selected ? `Selected · #${candidate.rank}` : `#${candidate.rank}`,
    showarrow: false,
    xanchor: "left",
    yanchor: "middle",
    xshift: 12,
    yshift: candidate.selected ? 12 : 8,
    font: {size: candidate.selected ? 11 : 10, color: candidate.selected ? "#172033" : "#607089", family: "Inter, ui-sans-serif, system-ui, sans-serif"}
  }));
  Plotly.newPlot("model-lab-chart", [{
    type: "scatter",
    mode: "markers",
    y: labels,
    x: apValues,
    error_x: {type: "data", array: chartRows.map(({candidate}) => candidate.cross_validation_std.average_precision), visible: true, color: "#94a3b8", thickness: 1, width: 4},
    marker: {size: chartRows.map(({candidate}) => candidate.selected ? 13 : 9), color: chartRows.map(({name, candidate}) => candidate.selected ? "#2563eb" : modelColors[name]), line: {width: 1, color: "#ffffff"}},
    customdata: chartRows.map(({name, candidate}) => [modelLabel(name), parameterText(candidate.parameters), candidate.cross_validation_std.average_precision, candidate.rank]),
    hovertemplate: "%{customdata[0]} · %{y}<br>CV AP: %{x:.2%} ± %{customdata[2]:.2%}<br>Rank: %{customdata[3]}<br>%{customdata[1]}<extra></extra>"
  }], {height: Math.max(520, chartRows.length * 38 + 100), margin:{l:205,r:150,t:24,b:66}, xaxis:{title:"Average Precision · train CV",tickformat:".1%",range:[Math.max(0, minimumAp - spread * 0.35), Math.min(1, bestAp + spread * 0.55)]}, yaxis:{autorange:"reversed",automargin:false}, annotations, showlegend:false}, plotConfig);
}
function readModelLabSession() {
  try {
    const value = sessionStorage.getItem(MODEL_LAB_SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch (_) { return null; }
}
function writeModelLabSession(data) {
  try { sessionStorage.setItem(MODEL_LAB_SESSION_KEY, JSON.stringify(data)); } catch (_) { /* session storage is optional */ }
}
async function loadModelLab() {
  const button = document.querySelector("#run-model-lab");
  const status = document.querySelector("#model-lab-status");
  button.disabled = true;
  button.hidden = true;
  status.className = "lab-status is-loading";
  status.textContent = "Loading the cached academic experiment…";
  try {
    const data = await api("/api/model-lab");
    writeModelLabSession(data);
    renderModelLab(data);
    status.className = "lab-status";
    status.textContent = `Loaded · ${data.folds} folds · materialized offline · test status: ${data.test_status}.`;
  } catch (error) {
    status.className = "lab-status is-error";
    status.textContent = `Could not load the academic experiment: ${error.message}`;
    button.hidden = false;
    button.disabled = false;
  }
}
function setupModelLab() {
  document.querySelector("#run-model-lab").addEventListener("click", loadModelLab);
  const cached = readModelLabSession();
  if (cached && cached.test_status === "unopened") {
    renderModelLab(cached);
    document.querySelector("#model-lab-status").className = "lab-status";
    document.querySelector("#model-lab-status").textContent = `Loaded from this browser session · ${cached.folds} folds · test status: ${cached.test_status}.`;
    return;
  }
  loadModelLab();
}
window.CopModelLab = Object.freeze({setupModelLab});
})();
