/* Tuning results of the UCI models: cached academic experiment only. */
(() => {
const {parameterText} = CopPresentation;
const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
const {text, model, decimal, share, separators} = CopUciDeepDiveCopy;
const trialLabel = (name, candidate) => `${model(name)} · ${text().trial} ${Number(candidate.trial_id.split("-trial-")[1])}`;
const settings = parameters => parameterText(parameters).replaceAll("=null", "=none");
function renderModelLab(data) {
  document.querySelector("#model-lab-results").hidden = false;
  const candidates = Object.entries(data.models).flatMap(([name, payload]) => payload.candidates.map(candidate => ({name, candidate})));
  document.querySelector("#model-lab-selected tbody").innerHTML = candidates.filter(({candidate}) => candidate.selected).map(({name, candidate}) => {
    const {validation_at_0_5: fixed, validation_at_selected_threshold: chosen} = data.models[name].selected;
    return `<tr><td><b>${model(name)}</b></td><td>${settings(candidate.parameters)}</td><td>${share(candidate.cross_validation.average_precision)}</td><td>${share(fixed.f1)}</td><td>${share(chosen.f1)} (${decimal(chosen.threshold, 2)})</td></tr>`;
  }).join("");
  document.querySelector("#model-lab-table tbody").innerHTML = candidates.map(({name, candidate}) => {
    const cv = candidate.cross_validation;
    return `<tr${candidate.selected ? ' class="selected-row"' : ""}><td>${candidate.rank}</td><td><b>${trialLabel(name, candidate)}</b></td><td>${settings(candidate.parameters)}</td><td>${share(cv.average_precision)}</td><td>${share(candidate.cross_validation_std.average_precision)}</td><td>${decimal(cv.roc_auc, 3)}</td><td>${decimal(candidate.selected_threshold, 2)}</td></tr>`;
  }).join("");
  renderTrialComparisonChart(data.models);
}
function renderTrialComparisonChart(models) {
  const chartRows = Object.entries(models).flatMap(([name, payload]) => payload.candidates.map(candidate => ({name, candidate})));
  const apValues = chartRows.map(({candidate}) => candidate.cross_validation.average_precision);
  const bestAp = Math.max(...apValues);
  const minimumAp = Math.min(...apValues);
  const spread = Math.max(bestAp - minimumAp, 0.01);
  const modelColors = CopPresentation.chartColors;
  const labels = chartRows.map(({name, candidate}) => trialLabel(name, candidate));
  const annotations = chartRows.map(({name, candidate}, index) => ({
    x: candidate.cross_validation.average_precision,
    y: labels[index],
    xref: "x",
    yref: "y",
    text: candidate.selected ? `${text().selected} · ${candidate.rank}` : `${candidate.rank}`,
    showarrow: false,
    xanchor: "left",
    yanchor: "middle",
    xshift: 12,
    yshift: candidate.selected ? 12 : 8,
    font: {size: candidate.selected ? 11 : 10, color: candidate.selected ? "#172033" : "#607089", family: "Inter, ui-sans-serif, system-ui, sans-serif"}
  }));
  Plotly.react("model-lab-chart", [{
    type: "scatter",
    mode: "markers",
    y: labels,
    x: apValues,
    error_x: {type: "data", array: chartRows.map(({candidate}) => candidate.cross_validation_std.average_precision), visible: true, color: "#94a3b8", thickness: 1, width: 4},
    marker: {size: chartRows.map(({candidate}) => candidate.selected ? 13 : 9), color: chartRows.map(({name}) => modelColors[name]), line: {width: 1, color: "#ffffff"}},
    customdata: chartRows.map(({candidate}) => [settings(candidate.parameters), candidate.cross_validation_std.average_precision]),
    hovertemplate: "%{y}<br>%{x:.1%} ± %{customdata[1]:.1%}<br>%{customdata[0]}<extra></extra>"
  }], {separators: separators(), height: Math.max(520, chartRows.length * 38 + 100), margin:{l:205,r:150,t:24,b:66}, xaxis:{title:{text:document.querySelector("#model-lab-table th[data-dd=colAp]").textContent},tickformat:".1%",range:[Math.max(0, minimumAp - spread * 0.35), Math.min(1, bestAp + spread * 0.55)]}, yaxis:{autorange:"reversed",automargin:false}, annotations, showlegend:false}, plotConfig);
}
window.CopModelLab = Object.freeze({renderModelLab});
})();
