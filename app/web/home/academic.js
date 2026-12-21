/* Home Credit academic evidence renderer. */
(() => {
  const {state} = CopRuntime;
  const {chartColors, fmt, modelLabel, parameterText} = CopPresentation;
  const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
  const observeHomeCharts = () => CopHomeCharts.observe();
  function homeAcademicCopy() {
  if (document.documentElement.lang === "es") return {loaded:"Evidencia académica cargada · se conservan los límites de validation y test.",reproTitle:"Contrato de reproducibilidad",splitSeed:"Seed del split",experimentSeed:"Seed del experimento",folds:"Folds de cross-validation",featureVersion:"Versión de features",fingerprint:"Fingerprint del dataset",reproExplanation:"El seed hace repetible el experimento; no hace más preciso al modelo. La confianza se obtiene comprobando la estabilidad entre folds y futuros seeds.",featureComparisonTitle:"¿Las nuevas features mejoraron el modelo?",featureComparisonUnavailable:"La comparación v2 todavía no está disponible.",ablationTitle:"¿Qué familia aporta más?",ablationUnavailable:"La ablación de familias todavía no está disponible.",benchmarkTitle:"¿Cómo se eligió el candidato clásico?",benchmarkUnavailable:"El benchmark clásico todavía no está disponible.",benchmarkExplanation:"Optuna busca parámetros dentro de train-CV; validation sólo comprueba la selección. CatBoost y XGBoost son challengers fijos. Ningún modelo se promociona automáticamente.",neuralTitle:"¿Añade evidencia una red neuronal?",neuralUnavailable:"El benchmark neural todavía no está disponible. Ejecuta el CLI offline para materializarlo.",neuralExplanation:"La red aprende una relación no lineal, pero su complejidad no demuestra superioridad. El holdout interno decide cuándo parar; validation sólo se consulta al final.",featureCount:"features",baseline:"Baseline",challenger:"Challenger",featureExplanation:"La comparación mantiene el split y la métrica; sólo cambia la versión de features.",ablationExplanation:"Cada punto añade una familia al baseline; no es una prueba causal.",iterationImproved:"mejoró el AP de train-CV desde",iterationTo:"hasta",iterationSelected:"fue seleccionado con AP de train-CV",splitLabels:["Train","Validation","Test"],overall:"prevalencia total del target",validation:"prevalencia en validation",test:"estado del test",contextChartLabel:"Prevalencia del target en el snapshot y validation",contextChartAxis:"Tasa observada del target",testUnopened:"reservado para la evaluación final",testExplanation:"El test permanece sin abrir: no se usa para elegir parámetros, umbrales ni modelos.",featureLabels:{application:"Datos de solicitud",bureau:"Agregados de bureau",previous_application:"Agregados de solicitudes previas",installments:"Agregados de pagos de cuotas"},featureExplanations:{application:"Valores de la tabla de solicitudes en el snapshot estático.",bureau:"Conteos y saldos agregados desde la tabla bureau.",previous_application:"Conteos e importes históricos agregados por entidad.",installments:"Conteos de pagos, retrasos, faltantes e importes agregados."},audit:"Campos audit-only excluidos de las entradas del modelo",selected:"Trial seleccionado",validationAp:"AP en validation",validationRoc:"ROC-AUC en validation",calibration:"Evidencia de calibración",futureTitle:"Futuras iteraciones del modelo",futureCopy:"Los nuevos candidatos deben añadir parámetros, split de ajuste, métrica primaria, resultado de validation y decisión.",currentTest:"Estado del test"};
  return {loaded:"Academic evidence loaded · validation and test boundaries preserved.",reproTitle:"Reproducibility contract",splitSeed:"Split seed",experimentSeed:"Experiment seed",folds:"Cross-validation folds",featureVersion:"Feature version",fingerprint:"Dataset fingerprint",reproExplanation:"The seed makes the experiment repeatable; it does not make the model more accurate. Confidence comes from checking stability across folds and future seeds.",featureComparisonTitle:"Did the new features improve the model?",featureComparisonUnavailable:"The v2 feature comparison is not available yet.",ablationTitle:"Which feature family contributes most?",ablationUnavailable:"The feature-family ablation is not available yet.",benchmarkTitle:"How was the classical candidate selected?",benchmarkUnavailable:"The classical benchmark is not available yet.",benchmarkExplanation:"Optuna searches parameters inside train-CV; validation only checks the selected candidate. CatBoost and XGBoost are fixed challengers. No model is promoted automatically.",neuralTitle:"Does a neural network add evidence?",neuralUnavailable:"The neural benchmark is not available yet. Run the offline CLI to materialize it.",neuralExplanation:"The network learns a nonlinear relationship, but complexity is not evidence of superiority. The internal holdout decides when to stop; validation is checked only at the end.",featureCount:"features",baseline:"Baseline",challenger:"Challenger",featureExplanation:"The comparison keeps the split and metric unchanged; only the feature version changes.",ablationExplanation:"Each point adds one family to the baseline; it is not a causal test.",iterationImproved:"improved train-CV AP from",iterationTo:"to",iterationSelected:"was selected with train-CV AP",splitLabels:["Train","Validation","Test"],overall:"overall target prevalence",validation:"validation prevalence",test:"final test status",contextChartLabel:"Target prevalence in the snapshot and validation split",contextChartAxis:"Observed target rate",testUnopened:"reserved for final evaluation",testExplanation:"The test remains unopened: it is not used to choose parameters, thresholds, or models.",featureLabels:{},featureExplanations:{},audit:"Audit-only fields excluded from model inputs",selected:"Selected trial",validationAp:"Validation AP",validationRoc:"Validation ROC-AUC",calibration:"Calibration evidence",futureTitle:"Future model iterations",futureCopy:"New candidates should be appended with parameters, fit split, primary metric, validation result, and a decision.",currentTest:"Test status"};
}
function renderHomeV3DiagnosticCharts(v3, homePlot) {
  const stability = Object.entries(v3.stability.models || {});
  homePlot("home-v3-stability-chart", [{
    type: "scatter", mode: "markers+text",
    x: stability.map(([, row]) => row.mean_average_precision),
    y: stability.map(([name]) => modelLabel(name)),
    text: stability.map(([, row]) => fmt(row.mean_average_precision)),
    textposition: "middle right", cliponaxis: false,
    error_x: {type: "data", array: stability.map(([, row]) => row.std_average_precision), visible: true, color: "#94a3b8", thickness: 1, width: 5},
    marker: {size: 12, color: stability.map(([name]) => chartColors[name] || "#64748b"), line: {width: 1, color: "#fff"}},
    customdata: stability.map(([, row]) => [row.std_average_precision, row.seeds.length]),
    hovertemplate: "%{y}<br>Mean CV AP: %{x:.2%}<br>Seed spread: ±%{customdata[0]:.3%}<br>Seeds: %{customdata[1]}<extra></extra>"
  }], {height: 310, margin: {l: 155, r: 75, t: 52, b: 70}, xaxis: {title: "Mean train-CV Average Precision", range: [.24, .26], tickformat: ".2%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Stability check · whiskers show variation across experiment seeds", showlegend: false}, plotConfig);

  const stabilityChart = document.querySelector("#home-v3-stability-chart");
  let uncertaintyChart = document.querySelector("#home-v3-uncertainty-chart");
  if (!uncertaintyChart && stabilityChart) {
    const block = document.createElement("div");
    block.className = "home-v3-chart-block";
    block.innerHTML = '<div class="home-v3-chart-heading"><span class="eyebrow">UNCERTAINTY</span><h3>Is the validation difference large enough to trust?</h3><p>Bootstrap intervals show how much each validation estimate changes when the observed cases are resampled. A small gap with overlapping intervals is not strong evidence of a winner.</p></div><div id="home-v3-uncertainty-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit v3 validation Average Precision uncertainty"></div>';
    stabilityChart.closest(".home-v3-chart-block")?.after(block);
    uncertaintyChart = block.querySelector("#home-v3-uncertainty-chart");
  }
  const uncertainty = v3.uncertainty || {};
  if (uncertainty.status === "available" && uncertaintyChart) {
    const rows = Object.entries(uncertainty.models || {});
    const intervalText = rows.map(([name, row]) => `${modelLabel(name)} ${fmt(row.average_precision)} [${fmt(row.average_precision_ci_95[0])}–${fmt(row.average_precision_ci_95[1])}]`).join(" · ");
    uncertaintyChart.closest(".home-v3-chart-block")?.querySelector(".home-v3-chart-heading p")?.replaceChildren(document.createTextNode(`95% bootstrap intervals on frozen validation predictions: ${intervalText}. Overlap means the small AP gaps are not conclusive evidence of a winner.`));
    homePlot("home-v3-uncertainty-chart", [{
      type: "scatter", mode: "markers+text", x: rows.map(([, row]) => row.average_precision),
      y: rows.map(([name]) => modelLabel(name)), text: rows.map(([, row]) => fmt(row.average_precision)),
      textposition: "middle right", cliponaxis: false,
      error_x: {type: "data", symmetric: false, array: rows.map(([, row]) => row.average_precision_ci_95[1] - row.average_precision), arrayminus: rows.map(([, row]) => row.average_precision - row.average_precision_ci_95[0]), visible: true, color: "#64748b", thickness: 1, width: 6},
      marker: {size: 12, color: rows.map(([name]) => chartColors[name] || "#64748b"), line: {width: 1, color: "#fff"}},
      customdata: rows.map(([, row]) => row.average_precision_ci_95),
      hovertemplate: "%{y}<br>Validation AP: %{x:.2%}<br>95% bootstrap interval: %{customdata[0]:.2%}–%{customdata[1]:.2%}<extra></extra>"
    }], {height: 310, margin: {l: 155, r: 90, t: 52, b: 70}, xaxis: {title: "Validation Average Precision", range: [.20, .30], tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Validation uncertainty · intervals are not deployment guarantees", showlegend: false}, plotConfig);
  } else if (uncertaintyChart) uncertaintyChart.textContent = "Validation uncertainty unavailable.";

  const anchor = v3.anchor || {};
  let anchorChart = document.querySelector("#home-v3-anchor-chart");
  if (!anchorChart && uncertaintyChart) {
    const block = document.createElement("div");
    block.className = "home-v3-chart-block";
    block.innerHTML = '<div class="home-v3-chart-heading"><span class="eyebrow">ANCHOR BASELINE</span><h3>Does the full feature set add signal?</h3><p>The prevalence is the random-order reference. The external-score anchor is a strong three-variable baseline. The wider model is useful only if it adds stable ranking or decision value beyond these references.</p></div><div id="home-v3-anchor-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit v3 feature anchor comparison"></div>';
    uncertaintyChart.closest(".home-v3-chart-block")?.after(block);
    anchorChart = block.querySelector("#home-v3-anchor-chart");
  }
  if (anchor.status === "available" && anchorChart) {
    const blendAp = v3.ensemble?.models?.blend?.validation?.metrics?.average_precision;
    const rows = [
      ["Population prevalence", anchor.validation_prevalence],
      ["EXT_SOURCE anchor", anchor.metrics.average_precision],
      ["OOF blend", blendAp]
    ].filter(([, value]) => Number.isFinite(Number(value)));
    anchorChart.closest(".home-v3-chart-block")?.querySelector(".home-v3-chart-heading p")?.replaceChildren(document.createTextNode(`The random-order reference is ${fmt(anchor.validation_prevalence)} prevalence. The three-variable EXT_SOURCE anchor reaches ${fmt(anchor.metrics.average_precision)} AP and ${Number(anchor.metrics.roc_auc).toFixed(3)} ROC-AUC on validation; the wider model is useful only if it adds stable signal beyond this floor.`));
    homePlot("home-v3-anchor-chart", [{
      type: "bar", orientation: "h", y: rows.map(([name]) => name), x: rows.map(([, value]) => value),
      text: rows.map(([, value]) => fmt(Number(value))), textposition: "outside", cliponaxis: false,
      marker: {color: ["#94a3b8", "#64748b", chartColors.lightgbm]},
      hovertemplate: "%{y}<br>Average Precision / prevalence: %{x:.2%}<extra></extra>"
    }], {height: 260, margin: {l: 170, r: 75, t: 52, b: 65}, xaxis: {title: "Validation ranking signal", range: [0, .30], tickformat: ".0%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Reference ladder · more context than a model score alone", showlegend: false}, plotConfig);
  } else if (anchorChart) anchorChart.textContent = "Feature anchor unavailable.";

  const resampling = v3.resampling || {};
  if (resampling.status === "available") {
    const variants = Object.entries(resampling.variants);
    const names = variants.map(([name]) => name === "smote_tomek" ? "SMOTE-Tomek" : "No resampling");
    homePlot("home-v3-resampling-chart", [
      {type: "scatter", mode: "markers+text", name: "Train-CV AP", x: variants.map(([, row]) => row.cross_validation.average_precision), y: names, text: variants.map(([, row]) => fmt(row.cross_validation.average_precision)), textposition: "middle right", cliponaxis: false, marker: {size: 11, color: "#2563eb", line: {width: 1, color: "#fff"}}, hovertemplate: "%{y}<br>Train-CV AP: %{x:.2%}<extra></extra>"},
      {type: "scatter", mode: "markers+text", name: "Validation AP", x: variants.map(([, row]) => row.validation.average_precision), y: names, text: variants.map(([, row]) => fmt(row.validation.average_precision)), textposition: "middle left", cliponaxis: false, marker: {size: 11, color: "#b45309", symbol: "diamond", line: {width: 1, color: "#fff"}}, hovertemplate: "%{y}<br>Validation AP: %{x:.2%}<extra></extra>"}
    ], {height: 310, margin: {l: 155, r: 100, t: 52, b: 92}, xaxis: {title: "Average Precision · higher is better", range: [.23, .27], tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Resampling check · same model, different training treatment", legend: {orientation: "h", x: .5, y: -.28, xanchor: "center", yanchor: "top"}}, plotConfig);
  } else {
    const emptyState = document.querySelector("#home-v3-resampling-chart");
    if (emptyState) {
      emptyState.textContent = document.documentElement.lang === "es"
        ? "Comparación opcional no materializada en la ejecución offline por defecto. No se declara un resultado: debe ejecutarse el trabajo controlado de resampling para producir evidencia compatible con este benchmark."
        : "Optional comparison not materialized in the default offline run. No result is claimed: run the controlled resampling job to produce evidence compatible with this benchmark.";
    }
  }

  const segments = Object.entries(v3.error_analysis.evidence.segments || {}).flatMap(([group, values]) => Object.entries(values).map(([name, row]) => ({label: `${group.replace("_", " ")} · ${name.replace("_", " ")}`, row})));
  const errorMax = Math.max(...segments.flatMap(({row}) => [(row.false_positives || 0) / row.cases, (row.false_negatives || 0) / row.cases]), .01);
  homePlot("home-v3-errors-chart", [
    {type: "bar", orientation: "h", name: "False-positive rate", y: segments.map(item => item.label), x: segments.map(item => (item.row.false_positives || 0) / item.row.cases), marker: {color: "#b45309"}, customdata: segments.map(item => [item.row.false_positives, item.row.cases, item.row.positive_rate]), hovertemplate: "%{y}<br>False positives: %{x:.1%}<br>Cases: %{customdata[0]} / %{customdata[1]}<br>Observed target rate: %{customdata[2]:.1%}<extra></extra>"},
    {type: "bar", orientation: "h", name: "False-negative rate", y: segments.map(item => item.label), x: segments.map(item => (item.row.false_negatives || 0) / item.row.cases), marker: {color: "#2563eb"}, customdata: segments.map(item => [item.row.false_negatives, item.row.cases, item.row.positive_rate]), hovertemplate: "%{y}<br>False negatives: %{x:.1%}<br>Cases: %{customdata[0]} / %{customdata[1]}<br>Observed target rate: %{customdata[2]:.1%}<extra></extra>"}
  ], {height: Math.max(390, segments.length * 34), margin: {l: 190, r: 45, t: 52, b: 100}, barmode: "group", xaxis: {title: "Error rate within segment", range: [0, errorMax * 1.25], tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Error review · concentration by permitted analysis segment", legend: {orientation: "h", x: .5, y: -.28, xanchor: "center", yanchor: "top"}}, plotConfig);
}
function renderHomeAcademic(data) {
  state.homeAcademic = data;
  if (window.CopHomeMechanics) CopHomeMechanics.render(data.model_representation);
  const copy = homeAcademicCopy();
  const homePlot = (target, ...args) => {
    const element = document.getElementById(target);
    if (!element) return;
    CopChartLifecycle.purge(element);
    Plotly.newPlot(element, ...args);
  };
  document.querySelector("#home-academic-status").textContent=copy.loaded;
  document.querySelector("#home-academic-status").className="lab-status";
  const featureCount = data.model_representation?.models?.logistic_regression?.feature_count || data.reproducibility?.feature_count || data.feature_groups?.reduce((total, group) => total + group.features.length, 0) || "—";
  const mapFeatureComparison = data.feature_comparison;
  const baselineCount = mapFeatureComparison?.baseline_feature_count || "—";
  const trialCount = (data.iterations || []).filter(item => item.cross_validation).length;
  const mapNeural = data.deep_learning;
  document.querySelector("#home-map-features-meta").textContent=`${baselineCount} raw-contract → ${featureCount} encoded inputs · ablation cached`;
  document.querySelector("#home-map-tuning-meta").textContent=`${trialCount} cached trials · train-CV AP selects`;
  document.querySelector("#home-map-neural-meta").textContent=mapNeural?.status === "available" ? `MLP · ${mapNeural.best_epoch} best epoch · validation checked once` : "MLP evidence unavailable";
  const splitLabels = copy.splitLabels;
  const splitValues = [data.evidence_boundary.split_rows.train, data.evidence_boundary.split_rows.validation, data.evidence_boundary.split_rows.test];
  homePlot("home-split-chart", [{type:"bar", x:splitLabels, y:splitValues, marker:{color:[chartColors.logistic_regression,chartColors.lightgbm,chartColors.reference]}, text:splitValues.map(value=>value.toLocaleString(document.documentElement.lang)), textposition:"auto", hovertemplate:"%{x}<br>%{y:,} rows<extra></extra>"}], {height:300,margin:{l:70,r:20,t:20,b:58},xaxis:{title:"Evidence split",showgrid:false},yaxis:{title:"Rows",tickformat:",",rangemode:"tozero",gridcolor:"#e7edf5",zerolinecolor:"#b7c4d6"},showlegend:false}, plotConfig);
  document.querySelector("#home-data-summary").innerHTML=`<span><b>${(data.dataset.overall_prevalence*100).toFixed(1)}%</b> ${copy.overall}</span><span><b>${(data.dataset.validation_prevalence*100).toFixed(1)}%</b> ${copy.validation}</span><span><b>${data.evidence_boundary.test_status}</b> ${copy.test}</span>`;
  const reproducibility = data.reproducibility;
  document.querySelector("#home-reproducibility").innerHTML=`<h3>${copy.reproTitle}</h3><div class="reproducibility-grid"><div class="metadata-cell"><span class="metadata-label">${copy.splitSeed}</span><b class="metadata-value mono">${reproducibility.split_seed}</b></div><div class="metadata-cell"><span class="metadata-label">${copy.experimentSeed}</span><b class="metadata-value mono">${reproducibility.experiment_seed}</b></div><div class="metadata-cell"><span class="metadata-label">${copy.folds}</span><b class="metadata-value">${reproducibility.cross_validation_folds}</b></div><div class="metadata-cell"><span class="metadata-label">${copy.featureVersion}</span><b class="metadata-value mono">${reproducibility.feature_version}</b></div><div class="metadata-cell"><span class="metadata-label">${copy.fingerprint}</span><b class="metadata-value mono">${String(reproducibility.dataset_fingerprint).slice(0,12)}…</b></div></div><span>${copy.reproExplanation}</span>`;
  document.querySelector("#home-feature-groups").innerHTML=data.feature_groups.map(group=>`<article class="feature-story-card"><span>${group.source_tables.join(" · ")}</span><h3>${copy.featureLabels[group.id]||group.label}</h3><b>${group.features.length} features</b><p>${copy.featureExplanations[group.id]||group.explanation}</p><small class="feature-identifiers">${group.features.join(" · ")}</small></article>`).join("");
  const featureComparison = data.feature_comparison;
  document.querySelector("#home-feature-comparison").innerHTML=featureComparison.status!=="available"?`<h3>${copy.featureComparisonTitle}</h3><span>${copy.featureComparisonUnavailable}</span>`:`<h3>${copy.featureComparisonTitle}</h3><div class="reproducibility-grid"><div class="metadata-cell"><span class="metadata-label">${copy.baseline}</span><b class="metadata-value mono">${featureComparison.baseline_feature_version} · ${featureComparison.baseline_feature_count} ${copy.featureCount}</b></div><div class="metadata-cell"><span class="metadata-label">${copy.challenger}</span><b class="metadata-value mono">${featureComparison.challenger_feature_version} · ${featureComparison.challenger_feature_count} ${copy.featureCount}</b></div>${featureComparison.models.map(model=>`<div class="metadata-cell"><span class="metadata-label">${modelLabel(model.model)} · validation AP</span><b class="metadata-value"><span class="comparison-old">${fmt(model.baseline_validation_average_precision)}</span><span aria-hidden="true"> → </span><span class="comparison-new">${fmt(model.challenger_validation_average_precision)}</span></b></div>`).join("")}</div><span>${copy.featureExplanation} ${featureComparison.human_explanation}</span>`;
  const ablation = featureComparison?.ablation || {status: "unavailable"};
  if (ablation.status === "available") { const rows=Object.entries(ablation.results).map(([name,result])=>({name,result})); const values=rows.map(row=>row.result.validation.average_precision); const minimum=Math.min(...values); const maximum=Math.max(...values); const padding=Math.max((maximum-minimum)*.35,.0025); const range=[Math.max(0,minimum-padding),Math.min(1,maximum+padding)]; homePlot("home-feature-ablation-chart",[{type:"scatter",mode:"markers+text",orientation:"h",y:rows.map(row=>row.name),x:values,text:values.map(value=>fmt(value)),textposition:"middle right",cliponaxis:false,marker:{size:11,color:rows.map(row=>row.name==="all_v2"?"#2563eb":"#94a3b8"),line:{width:1,color:"#fff"}},customdata:rows.map(row=>[row.result.feature_count,row.result.cross_validation.average_precision,row.result.cross_validation_std.average_precision]),hovertemplate:"%{y}<br>Validation AP: %{x:.2%}<br>Features: %{customdata[0]}<br>Train-CV AP: %{customdata[1]:.2%} ± %{customdata[2]:.2%}<extra></extra>"}],{height:Math.max(300,rows.length*45),margin:{l:170,r:75,t:58,b:70},xaxis:{title:"Validation Average Precision · zoomed comparison",range, tickformat:".2%",gridcolor:"#e7edf5",zeroline:false},yaxis:{autorange:"reversed",automargin:true,showgrid:false},title:copy.ablationTitle,showlegend:false,annotations:[{text:"Zoomed scale · exact values shown",xref:"paper",yref:"paper",x:.5,y:1.12,showarrow:false,font:{size:11,color:"#64748b"}}]},plotConfig); } else document.querySelector("#home-feature-ablation-chart").innerHTML=copy.ablationUnavailable;
  document.querySelector("#home-audit-only").textContent=`${copy.audit}: ${data.audit_only.columns.join(" · ")}. ${data.audit_only.explanation}`;
  const iterations = data.iterations;
  const modelColors = chartColors;
  homePlot("home-trial-chart", [{type:"scatter",mode:"markers+text",x:iterations.map(item=>item.cross_validation.average_precision),y:iterations.map(item=>`${modelLabel(item.model)} · ${item.iteration_id.split("-trial-")[1]}`),text:iterations.map(item=>item.selected?"Selected":""),textposition:"middle right",error_x:{type:"data",array:iterations.map(item=>item.cross_validation_std.average_precision),visible:true},marker:{size:iterations.map(item=>item.selected?15:9),color:iterations.map(item=>item.selected?"#111827":modelColors[item.model]),opacity:iterations.map(item=>item.selected?1:.68),line:{width:1,color:"#fff"}},customdata:iterations.map(item=>[item.cross_validation_std.average_precision,parameterText(item.parameters),item.rank,item.model,item.selected]),hovertemplate:"%{y}<br>CV Average Precision: %{x:.2%} ± %{customdata[0]:.2%}<br>Parameters: %{customdata[1]}<br>Rank: %{customdata[2]}<br>Model: %{customdata[3]}<extra></extra>"}], {height:Math.max(310,iterations.length*42),margin:{l:150,r:45,t:20,b:70},xaxis:{title:"Train-CV Average Precision",tickformat:".1%"},yaxis:{autorange:"reversed",automargin:true},showlegend:false}, plotConfig);
  const benchmark = data.classical_benchmark;
  const benchmarkElement = document.querySelector("#home-classical-benchmark");
  if (benchmark.status !== "available") benchmarkElement.innerHTML=`<h3>${copy.benchmarkTitle}</h3><span>${copy.benchmarkUnavailable}</span>`;
  else {
    const benchmarkRows = benchmark.models.filter(row => row.status === "available");
    benchmarkElement.innerHTML=`<h3>${copy.benchmarkTitle}</h3><div class="benchmark-meta"><div><span>Selection</span><b>${benchmark.selection_split}</b></div><div><span>Metric</span><b>${benchmark.primary_metric}</b></div><div><span>Seed · folds</span><b>${benchmark.experiment_seed} · ${benchmark.cross_validation_folds}</b></div></div><div class="benchmark-results">${benchmarkRows.map(row=>`<div class="benchmark-result"><span>${modelLabel(row.model)} · ${row.search}</span><b>${row.validation_average_precision === null ? "—" : fmt(row.validation_average_precision)} validation AP</b></div>`).join("")}</div><span>${copy.benchmarkExplanation} ${benchmark.human_explanation}</span>`;
    const chartRows = benchmarkRows.filter(row => row.validation_average_precision !== null);
    if (chartRows.length) homePlot("home-classical-benchmark-chart", [{type:"scatter",mode:"markers+text",x:chartRows.map(row=>row.validation_average_precision),y:chartRows.map(row=>modelLabel(row.model)),text:chartRows.map(row=>fmt(row.validation_average_precision)),textposition:"middle right",marker:{size:12,color:"#2563eb",line:{width:1,color:"#fff"}},customdata:chartRows.map(row=>[row.cross_validation_average_precision,row.cross_validation_std?.average_precision ?? null,row.search]),hovertemplate:"%{y}<br>Validation AP: %{x:.2%}<br>Train-CV AP: %{customdata[0]:.2%}<br>Search: %{customdata[2]}<extra></extra>"}],{height:300,margin:{l:150,r:35,t:20,b:65},xaxis:{title:"Validation Average Precision · 20–30% view",range:[.20,.30],tickformat:".1%",gridcolor:"#e7edf5"},yaxis:{title:"Classical candidate",autorange:"reversed",automargin:true,showgrid:false},showlegend:false},plotConfig);
  }
  const neural = data.deep_learning;
  const neuralElement = document.querySelector("#home-deep-learning");
  if (neural.status !== "available") {
    neuralElement.innerHTML=`<h3>${copy.neuralTitle}</h3><span>${copy.neuralUnavailable}</span>`;
  } else {
    neuralElement.innerHTML=`<h3>${copy.neuralTitle}</h3><div class="reproducibility-grid"><div class="metadata-cell"><span class="metadata-label">Architecture</span><b class="metadata-value mono">${neural.architecture.join(" → ")}</b></div><div class="metadata-cell"><span class="metadata-label">Parameters</span><b class="metadata-value">${Number(neural.parameter_count).toLocaleString()}</b></div><div class="metadata-cell"><span class="metadata-label">Features</span><b class="metadata-value">${neural.raw_feature_count} raw · ${neural.encoded_feature_count} encoded</b></div><div class="metadata-cell"><span class="metadata-label">Best epoch</span><b class="metadata-value">${neural.best_epoch} / ${neural.hyperparameters.epochs_completed}</b></div><div class="metadata-cell"><span class="metadata-label">Stopping</span><b class="metadata-value">${neural.early_stopping_split}</b></div><div class="metadata-cell"><span class="metadata-label">Validation AP</span><b class="metadata-value">${fmt(neural.validation.average_precision)}</b></div></div><span>${copy.neuralExplanation} ${neural.human_explanation}</span>`;
    const history = neural.learning_curve;
  homePlot("home-deep-learning-chart", [{type:"scatter",mode:"lines+markers",name:"Train loss",x:history.map(row=>row.epoch),y:history.map(row=>row.train_loss),line:{color:"#2563eb"},hovertemplate:"Epoch %{x}<br>Train loss: %{y:.4f}<extra></extra>"},{type:"scatter",mode:"lines+markers",name:"Early-stop AP",x:history.map(row=>row.epoch),y:history.map(row=>row.early_stopping_average_precision),yaxis:"y2",line:{color:"#f59e0b"},hovertemplate:"Epoch %{x}<br>Train-holdout AP: %{y:.2%}<extra></extra>"}],{height:320,margin:{l:65,r:65,t:24,b:75},xaxis:{title:"Epoch"},yaxis:{title:"Weighted loss"},yaxis2:{title:"Train-holdout AP",overlaying:"y",side:"right",range:[0,1],tickformat:".0%"},legend:{orientation:"h",x:.5,y:-.25,xanchor:"center",yanchor:"top"}},plotConfig);
    const comparison = (neural.classical_comparison.models || []).map(row=>({model:modelLabel(row.model),ap:row.validation_average_precision}));
    comparison.push({model:"MLP",ap:neural.validation.average_precision});
    homePlot("home-deep-learning-comparison",[{type:"scatter",mode:"markers+text",x:comparison.map(row=>row.ap),y:comparison.map(row=>row.model),text:comparison.map(row=>fmt(row.ap)),textposition:"middle right",marker:{size:12,color:comparison.map(row=>row.model==="MLP"?chartColors.mlp:chartColors.reference),line:{width:1,color:"#fff"}},hovertemplate:"%{y}<br>Validation AP: %{x:.2%}<extra></extra>"}],{height:300,margin:{l:150,r:35,t:24,b:65},xaxis:{title:"Validation Average Precision · 20–30% view",range:[.20,.30],tickformat:".1%",gridcolor:"#e7edf5"},yaxis:{title:"Candidate",autorange:"reversed",automargin:true,showgrid:false},showlegend:false},plotConfig);
  }
  const v3 = data.v3_model_improvement || {status:"unavailable"};
  const tuning = data.v6_tuning_improvement || {};
  const v3Element = document.querySelector("#home-v3-development");
  if (v3.status !== "available") {
    v3Element.innerHTML=`<h3>How was the model improved?</h3><span>${v3.reason || "Cached v3 evidence is unavailable."}</span>`;
    ["#home-v3-ablation-chart","#home-v3-benchmark-chart","#home-v3-stability-chart","#home-v3-resampling-chart","#home-v3-errors-chart","#home-v3-capacity-chart"].forEach(selector=>{const element=document.querySelector(selector); if(element) element.innerHTML="Cached v3 evidence unavailable.";});
  } else {
    const ablationRows=Object.entries(v3.feature_ablation.results).map(([name,result])=>({name,result}));
    const resampling=v3.resampling||{}; const resamplingText=resampling.status==="available"?(()=>{const base=resampling.variants.none.validation.average_precision; const smote=resampling.variants.smote_tomek.validation.average_precision; return `No SMOTE-Tomek improvement · ${fmt(base)} → ${fmt(smote)}`;})():"Resampling comparison unavailable";
    const uncertaintyVerdict = v3.uncertainty?.comparisons?.some(item => item.verdict === "not_conclusive") ? "Small AP gaps are not conclusive when validation intervals overlap." : "The cached intervals separate the compared candidates.";
    const trialCount = Object.values(v3.benchmark.models || {}).reduce((total, row) => total + Number(row.trials_completed || 0), 0);
    v3Element.innerHTML=`<h3>How was the model improved?</h3><div class="reproducibility-grid"><div class="metadata-cell"><span class="metadata-label">Feature version</span><b class="metadata-value mono">${v3.feature_version} · ${v3.feature_count} features</b></div><div class="metadata-cell"><span class="metadata-label">Selection metric</span><b class="metadata-value">Train-CV Average Precision</b></div><div class="metadata-cell"><span class="metadata-label">Tuning</span><b class="metadata-value">Bounded candidate search · ${trialCount} completed trials · ${v3.benchmark.reproducibility.cross_validation_folds} folds</b></div><div class="metadata-cell"><span class="metadata-label">Test</span><b class="metadata-value">${data.test_status}</b></div></div><p>Feature families are compared before model tuning. Validation has guided the historical v0→v4 development, so it is not a pristine final holdout. The final test result is reported below after the pre-registered one-shot check. ${v3.human_explanation} ${uncertaintyVerdict}</p><div class="benchmark-results"><div class="benchmark-result"><span>OOF blend weight</span><b>LightGBM ${Number(v3.ensemble.models.blend.selection.selected.lightgbm_weight).toFixed(2)} · XGBoost ${Number(v3.ensemble.models.blend.selection.selected.xgboost_weight).toFixed(2)}</b></div><div class="benchmark-result"><span>Blend validation AP · features-v3</span><b>${fmt(v3.ensemble.models.blend.validation.metrics.average_precision)}</b></div><div class="benchmark-result"><span>Error review · validation</span><b>${v3.error_analysis.evidence.errors.false_positives.toLocaleString()} false positives · ${v3.error_analysis.evidence.errors.false_negatives.toLocaleString()} false negatives</b></div><div class="benchmark-result"><span>Seed stability · XGBoost</span><b>Mean CV AP ${fmt(v3.stability.models.xgboost.mean_average_precision)} ± ${fmt(v3.stability.models.xgboost.std_average_precision)}</b></div><div class="benchmark-result"><span>Resampling check · features-v3</span><b>${resamplingText}</b></div></div>`;
    const versionHistory = [
      {version: "features-v0", features: data.feature_comparison?.baseline_feature_count || 44, ap: data.feature_comparison?.models?.[0]?.baseline_validation_average_precision},
      {version: "features-v2", features: data.feature_comparison?.ablation?.results?.baseline_v2?.feature_count || data.feature_comparison?.baseline_feature_count || 62, ap: data.feature_comparison?.ablation?.results?.baseline_v2?.validation?.average_precision},
      {version: "features-v3", features: v3.feature_count, ap: v3.feature_ablation.results.all_v3?.validation?.average_precision},
      {version: "features-v4", features: data.v4_feature_improvement?.feature_count || 105, ap: data.v4_feature_improvement?.report?.results?.all_v4?.validation?.average_precision}
    ].filter(row => Number.isFinite(Number(row.ap)));
    const versionTable = `<div class="table-wrap"><table class="evidence-table" aria-label="Home Credit feature version history"><thead><tr><th>Feature version</th><th>Model inputs</th><th>Validation AP</th><th>Interpretation</th></tr></thead><tbody>${versionHistory.map(row => `<tr><td class="mono">${row.version}</td><td>${row.features}</td><td>${fmt(row.ap)}</td><td>${row.version === "features-v4" ? "Recent-window challenger" : row.version === "features-v0" ? "Original baseline" : "Controlled development snapshot"}</td></tr>`).join("")}</tbody></table></div>`;
    v3Element.insertAdjacentHTML("beforeend", versionTable);
    const ablationValues=ablationRows.map(row=>row.result.validation.average_precision); const ablationMin=Math.min(...ablationValues); const ablationMax=Math.max(...ablationValues); const ablationPad=Math.max((ablationMax-ablationMin)*.35,.0025);
    homePlot("home-v3-ablation-chart",[{type:"scatter",mode:"markers+text",x:ablationValues,y:ablationRows.map(row=>row.name),text:ablationValues.map(value=>fmt(value)),textposition:"middle right",cliponaxis:false,marker:{size:11,color:ablationRows.map(row=>row.name==="all_v3"?"#2563eb":"#94a3b8"),line:{width:1,color:"#fff"}},customdata:ablationRows.map(row=>[row.result.feature_count,row.result.cross_validation.average_precision,row.result.cross_validation_std.average_precision]),hovertemplate:"%{y}<br>Validation AP: %{x:.2%}<br>Features: %{customdata[0]}<br>Train-CV AP: %{customdata[1]:.2%} ± %{customdata[2]:.2%}<extra></extra>"}],{height:Math.max(320,ablationRows.length*42),margin:{l:190,r:75,t:52,b:70},xaxis:{title:"Validation Average Precision · v2 baseline vs v3 families",range:[Math.max(0,ablationMin-ablationPad),Math.min(1,ablationMax+ablationPad)],tickformat:".2%",gridcolor:"#e7edf5"},yaxis:{autorange:"reversed",automargin:true,showgrid:false},title:"Feature-family ablation · every row is a controlled comparison",showlegend:false},plotConfig);
    const benchmarkRows=Object.entries(v3.benchmark.models).filter(([,row])=>row.status==="available").map(([name,row])=>({name,row}));
    homePlot("home-v3-benchmark-chart",[{type:"scatter",mode:"markers+text",x:benchmarkRows.map(item=>item.row.validation.average_precision),y:benchmarkRows.map(item=>modelLabel(item.name)),text:benchmarkRows.map(item=>fmt(item.row.validation.average_precision)),textposition:"middle right",cliponaxis:false,marker:{size:13,color:benchmarkRows.map(item=>item.name==="lightgbm"?chartColors.lightgbm:item.name==="xgboost"?"#7c3aed":item.name==="catboost"?"#0f766e":chartColors.logistic_regression),line:{width:1,color:"#fff"}},customdata:benchmarkRows.map(item=>[item.row.cross_validation.average_precision,item.row.cross_validation_std.average_precision,item.row.trials_completed]),hovertemplate:"%{y}<br>Validation AP: %{x:.2%}<br>Train-CV AP: %{customdata[0]:.2%} ± %{customdata[1]:.2%}<br>Trials: %{customdata[2]}<extra></extra>"}],{height:330,margin:{l:155,r:75,t:52,b:70},xaxis:{title:"Validation Average Precision · exact labels shown",range:[.20,.30],tickformat:".1%",gridcolor:"#e7edf5"},yaxis:{autorange:"reversed",automargin:true,showgrid:false},title:"Tuned candidates · validation is checked after train-CV selection",showlegend:false},plotConfig);
    renderHomeV3DiagnosticCharts(v3, homePlot);
    const v4 = data.v4_feature_improvement || {};
    if (v4.status === "available") {
      let v4Chart = document.querySelector("#home-v4-feature-chart");
      const anchorChart = document.querySelector("#home-v3-anchor-chart");
      if (!v4Chart && anchorChart) {
        const block = document.createElement("div");
        block.className = "home-v3-chart-block";
        block.innerHTML = '<div class="home-v3-chart-heading"><span class="eyebrow">FEATURE ENGINEERING V4</span><h3>Did recent repayment behaviour add signal?</h3><p>We add 90-, 180- and 365-day repayment windows and compare them with the unchanged v3 protocol. A positive result is kept only when the same controlled evaluation improves.</p></div><div id="home-v4-feature-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit v4 recent repayment feature ablation"></div>';
        anchorChart.closest(".home-v3-chart-block")?.after(block);
        v4Chart = block.querySelector("#home-v4-feature-chart");
      }
      const rows = Object.entries(v4.report.results || {}).map(([name, row]) => ({name, row}));
      const decision = v4.report.decision || {};
      const v4Delta = Number(decision.validation_average_precision_delta);
      const baselineV4 = rows.find(item => item.name === "baseline_v3")?.row.validation.average_precision;
      const recentV4 = rows.find(item => item.name === "recent_installment_behaviour")?.row.validation.average_precision;
      const pairedV4 = v4.report.decision?.validation_paired_delta;
      const pairedV4Text = pairedV4?.paired_delta_ci_95 ? ` Paired 95% interval: ${(Number(pairedV4.paired_delta_ci_95[0]) * 100).toFixed(2)} to ${(Number(pairedV4.paired_delta_ci_95[1]) * 100).toFixed(2)} percentage points · ${pairedV4.verdict.replaceAll("_", " ")}.` : " The paired validation interval is unavailable.";
      const v4Text = Number.isFinite(v4Delta) ? `Validation AP changed by ${v4Delta >= 0 ? "+" : ""}${(v4Delta * 100).toFixed(2)} percentage points (${fmt(baselineV4)} → ${fmt(recentV4)}).${pairedV4Text}` : "The v4 validation delta is unavailable.";
      v4Chart?.closest(".home-v3-chart-block")?.querySelector(".home-v3-chart-heading p")?.replaceChildren(document.createTextNode(`${v4Text} It is retained only under the pre-declared train-CV and validation improvement rule.`));
      if (v4Chart && rows.length) homePlot("home-v4-feature-chart", [{
        type: "scatter", mode: "markers+text", x: rows.map(item => item.row.validation.average_precision),
        y: rows.map(item => item.name === "baseline_v3" ? "v3 baseline" : item.name === "recent_installment_behaviour" ? "recent windows" : "all v4 features"),
        text: rows.map(item => fmt(item.row.validation.average_precision)), textposition: "middle right", cliponaxis: false,
        marker: {size: 12, color: rows.map(item => item.name === "baseline_v3" ? "#94a3b8" : chartColors.lightgbm), line: {width: 1, color: "#fff"}},
        customdata: rows.map(item => [item.row.cross_validation.average_precision, item.row.cross_validation_std.average_precision, item.row.feature_count]),
        hovertemplate: "%{y}<br>Validation AP: %{x:.2%}<br>Train-CV AP: %{customdata[0]:.2%} ± %{customdata[1]:.2%}<br>Features: %{customdata[2]}<extra></extra>"
      }], {height: 280, margin: {l: 175, r: 80, t: 52, b: 70}, xaxis: {title: "Validation Average Precision", range: [.20, .30], tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Controlled feature ablation · recent repayment windows", showlegend: false}, plotConfig);
    }
    const v5 = data.v5_breadth_improvement || {};
    if (v5.status === "available") {
      let v5Chart = document.querySelector("#home-v5-breadth-chart");
      const v4Chart = document.querySelector("#home-v4-feature-chart");
      const anchorChart = document.querySelector("#home-v3-anchor-chart");
      const insertionPoint = v4Chart || anchorChart;
      if (!v5Chart && insertionPoint) {
        const block = document.createElement("div");
        block.className = "home-v3-chart-block";
        block.innerHTML = '<div class="home-v3-chart-heading"><span class="eyebrow">FEATURE BREADTH V5</span><h3>Did broader history add stable signal?</h3><p>We add leakage-safe aggregates from bureau balance, POS cash and credit-card history. The same validation applications are reused for a paired comparison.</p></div><div id="home-v5-breadth-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit v5 historical feature breadth comparison"></div><div id="home-v5-breadth-evidence" class="technical-note"></div>';
        insertionPoint.closest(".home-v3-chart-block")?.after(block);
        v5Chart = block.querySelector("#home-v5-breadth-chart");
      }
      const models = Object.entries(v5.comparison?.models || {}).map(([name, row]) => ({name, row}));
      const baselineValues = models.map(item => Number(item.row.baseline.average_precision));
      const breadthValues = models.map(item => Number(item.row.breadth.average_precision));
      const allValues = baselineValues.concat(breadthValues).filter(Number.isFinite);
      const minValue = Math.min(...allValues, .2);
      const maxValue = Math.max(...allValues, .3);
      const padding = Math.max((maxValue - minValue) * .35, .0025);
      const range = [Math.max(0, minValue - padding), Math.min(1, maxValue + padding)];
      const labels = models.map(item => modelLabel(item.name));
      if (v5Chart && models.length) {
        homePlot("home-v5-breadth-chart", [
          {type: "scatter", mode: "markers+text", name: "features-v3 · existing history", x: baselineValues, y: labels, text: baselineValues.map(value => fmt(value)), textposition: "middle left", cliponaxis: false, marker: {size: 11, color: "#94a3b8", line: {width: 1, color: "#fff"}}, hovertemplate: "%{y}<br>features-v3 validation AP: %{x:.2%}<extra></extra>"},
          {type: "scatter", mode: "markers+text", name: "features-v5 · broader history", x: breadthValues, y: labels, text: breadthValues.map(value => fmt(value)), textposition: "middle right", cliponaxis: false, marker: {size: 13, color: models.map(item => chartColors[item.name] || "#2563eb"), line: {width: 1, color: "#fff"}}, customdata: models.map(item => [item.row.paired_delta.point, item.row.paired_delta.ci_95[0], item.row.paired_delta.ci_95[1], item.row.paired_delta.verdict]), hovertemplate: "%{y}<br>features-v5 validation AP: %{x:.2%}<br>Paired delta: %{customdata[0]:+.2%}<br>95% paired interval: %{customdata[1]:+.2%} to %{customdata[2]:+.2%}<br>Verdict: %{customdata[3]}<extra></extra>"},
          {type: "scatter", mode: "lines", name: "Change", x: models.flatMap(item => [Number(item.row.baseline.average_precision), Number(item.row.breadth.average_precision), null]), y: models.flatMap(item => [modelLabel(item.name), modelLabel(item.name), null]), line: {color: "#cbd5e1", width: 2}, hoverinfo: "skip", showlegend: false}
        ], {height: Math.max(330, models.length * 54), margin: {l: 165, r: 110, t: 60, b: 95}, xaxis: {title: "Validation Average Precision · same rows, paired comparison", range, tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", automargin: true, showgrid: false}, title: "Historical breadth · v5 versus the v3 feature contract", legend: {orientation: "h", x: .5, y: -0.28, xanchor: "center", yanchor: "top"}}, plotConfig);
      }
      const checkpoints = Object.entries(v5.execution?.checkpoints || {});
      const evidence = document.querySelector("#home-v5-breadth-evidence");
      if (evidence) {
        const isSpanish = document.documentElement.lang === "es";
        const summary = models.map(item => `${modelLabel(item.name)} ${fmt(item.row.baseline.average_precision)} → ${fmt(item.row.breadth.average_precision)} (${item.row.paired_delta.point >= 0 ? "+" : ""}${(item.row.paired_delta.point * 100).toFixed(2)} pp; ${item.row.paired_delta.verdict.replaceAll("_", " ")})`).join(" · ");
        const resources = checkpoints.map(([name, row]) => `${modelLabel(name)} ${Math.round(Number(row.elapsed_seconds || 0))}s · ${row.threads || "—"} threads`).join(" · ");
        const benchmarkModels = v5.benchmark?.models || {};
        const evidenceRows = models.map(item => {
          const benchmark = benchmarkModels[item.name] || {};
          const checkpoint = v5.execution?.checkpoints?.[item.name] || {};
          const iterations = benchmark.early_stopping?.best_iterations || [];
          const stopping = iterations.length ? `${Math.round(Math.max(...iterations))} max rounds` : "Not applicable";
          return `<tr><td>${modelLabel(item.name)}</td><td>${benchmark.trials_completed || "—"}</td><td>${fmt(benchmark.cross_validation?.average_precision)}</td><td>${fmt(item.row.breadth.average_precision)}</td><td>${stopping}</td><td>${Math.round(Number(checkpoint.elapsed_seconds || 0))}s · ${checkpoint.threads || "—"}</td></tr>`;
        }).join("");
        const tableTitle = isSpanish ? "Registro de ejecución cacheado" : "Cached execution record";
        const tableHeaders = isSpanish ? "Modelo,Trials,CV AP,Validation AP,Early stopping,Tiempo · hilos" : "Model,Trials,CV AP,Validation AP,Early stopping,Time · threads";
        evidence.innerHTML = `<p>${isSpanish ? `AP en validation: ${summary}. La app no entrena modelos.` : `Validation AP: ${summary}. The app never trains models.`}</p><div class="table-wrap"><table class="evidence-table" aria-label="${tableTitle}"><caption>${tableTitle} · ${isSpanish ? "las familias pesadas permanecen visibles" : "heavy model families remain visible"}</caption><thead><tr>${tableHeaders.split(",").map(header => `<th>${header}</th>`).join("")}</tr></thead><tbody>${evidenceRows}</tbody></table></div><p class="technical-note">${isSpanish ? `Logs y checkpoints almacenados localmente: ${resources}.` : `Logs and checkpoints are stored locally: ${resources}.`}</p>`;
      }
    }
    if (tuning.status === "available") {
      let tuningChart = document.querySelector("#home-v6-tuning-chart");
      const insertionPoint = document.querySelector("#home-v5-breadth-chart") || document.querySelector("#home-v4-feature-chart");
      const spanish = document.documentElement.lang === "es";
      if (!tuningChart && insertionPoint) {
        const block = document.createElement("div");
        block.className = "home-v3-chart-block";
        block.innerHTML = `<div class="home-v3-chart-heading"><span class="eyebrow">MODEL TUNING V3</span><h3>${spanish ? "¿El tuning mejoró el candidato?" : "Did the wider tuning improve the candidate?"}</h3><p>${spanish ? "Se amplía el espacio de LightGBM y early stopping decide cuándo dejar de añadir árboles. La comparación usa exactamente las mismas filas de validation." : "The LightGBM search space is wider and early stopping decides when additional trees stop helping. The comparison uses exactly the same validation rows."}</p></div><div id="home-v6-tuning-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit tuned LightGBM validation comparison"></div><div id="home-v6-repeated-cv-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit repeated train cross-validation stability"></div><div id="home-v7-calibration-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit current candidate raw and calibrated Brier score comparison"></div><div id="home-v7-errors-chart" class="home-chart chart-wide" role="img" aria-label="Home Credit current LightGBM error rates by review segment"></div><div id="home-v6-tuning-evidence" class="technical-note"></div><div id="home-v7-calibration-evidence" class="technical-note"></div><div id="home-v7-errors-evidence" class="technical-note"></div>`;
        insertionPoint.closest(".home-v3-chart-block")?.after(block);
        tuningChart = block.querySelector("#home-v6-tuning-chart");
      }
      const comparison = tuning.comparison || {};
      const baseline = Number(comparison.baseline?.average_precision);
      const challenger = Number(comparison.challenger?.average_precision);
      if (tuningChart && Number.isFinite(baseline) && Number.isFinite(challenger)) {
        const values = [baseline, challenger];
        const padding = Math.max((Math.max(...values) - Math.min(...values)) * .45, .0025);
        homePlot("home-v6-tuning-chart", [{type: "scatter", mode: "markers+text", name: "Average Precision", x: values, y: ["v5 baseline", "v6 tuned"], text: values.map(value => fmt(value)), textposition: ["middle left", "middle right"], cliponaxis: false, marker: {size: [11, 14], color: ["#94a3b8", chartColors.lightgbm], line: {width: 1, color: "#fff"}}, hovertemplate: "%{y}<br>Validation AP: %{x:.2%}<extra></extra>"}], {height: 250, margin: {l: 135, r: 85, t: 45, b: 70}, xaxis: {title: "Validation Average Precision · same rows", range: [Math.max(0, Math.min(...values) - padding), Math.min(1, Math.max(...values) + padding)], tickformat: ".1%", gridcolor: "#e7edf5"}, yaxis: {autorange: "reversed", showgrid: false}, title: "Tuning comparison · cached evidence", showlegend: false}, plotConfig);
      }
      const repeatedModels = Object.entries(tuning.repeated_cv?.models || {}).filter(([, item]) => item.repeated?.length);
      if (repeatedModels.length) {
        const repeatPoints = repeatedModels.flatMap(([name, item]) => item.repeated.map(row => ({name, row})));
        const meanPoints = repeatedModels.map(([name, item]) => ({name, label:modelLabel(name), mean:Number(item.summary.metrics.average_precision.mean), spread:Number(item.summary.metrics.average_precision.std)}));
        const repeatTrace = {type:"scatter",mode:"markers",name:"Fold-seed repeats",x:repeatPoints.map(item=>Number(item.row.cross_validation.average_precision)),y:repeatPoints.map(item=>`${modelLabel(item.name)} · seed ${item.row.seed}`),marker:{size:10,color:repeatPoints.map(item=>chartColors[item.name]||"#64748b"),line:{width:1,color:"#fff"}},customdata:repeatPoints.map(item=>[item.name,item.row.seed]),hovertemplate:"%{y}<br>Train-CV AP: %{x:.2%}<extra></extra>"};
        const meanTrace = {type:"scatter",mode:"markers+text",name:"Mean ± spread",x:meanPoints.map(item=>item.mean),y:meanPoints.map(item=>item.label),text:meanPoints.map(item=>fmt(item.mean)),textposition:"middle right",cliponaxis:false,error_x:{type:"data",array:meanPoints.map(item=>item.spread),symmetric:true,visible:true,color:"#334155",thickness:1.5,width:7},marker:{size:14,color:meanPoints.map(item=>chartColors[item.name]||"#111827"),symbol:"diamond",line:{width:1,color:"#fff"}},customdata:meanPoints.map(item=>[item.spread,item.name]),hovertemplate:"%{y}<br>Mean CV AP: %{x:.2%}<br>Spread: ±%{customdata[0]:.2%}<extra></extra>"};
        const allValues = repeatPoints.map(item=>Number(item.row.cross_validation.average_precision));
        const meanValue = meanPoints.map(item=>item.mean);
        const minValue = Math.min(...allValues, ...meanValue); const maxValue = Math.max(...allValues, ...meanValue); const padding = Math.max((maxValue-minValue)*.55,.003);
        homePlot("home-v6-repeated-cv-chart",[repeatTrace,meanTrace],{height:Math.max(330,repeatPoints.length*30),margin:{l:175,r:85,t:50,b:78},xaxis:{title:"Train-CV Average Precision · repeated fold seeds",range:[Math.max(0,minValue-padding),Math.min(1,maxValue+padding)],tickformat:".2%",gridcolor:"#e7edf5"},yaxis:{autorange:"reversed",showgrid:false},title:"Repeated CV stability · train only",legend:{orientation:"h",x:.5,y:-.25,xanchor:"center",yanchor:"top"}},plotConfig);
      }
      const currentQuality = Object.entries(tuning.decision_quality?.models || {}).filter(([, item]) => item.raw_validation && item.calibrated_validation);
      if (currentQuality.length) {
        const labels = currentQuality.map(([name]) => modelLabel(name));
        const rawBrier = currentQuality.map(([, item]) => Number(item.raw_validation.brier_score));
        const calibratedBrier = currentQuality.map(([, item]) => Number(item.calibrated_validation.brier_score));
        homePlot("home-v7-calibration-chart", [
          {type:"bar", name:"Raw Brier · lower is better", x:labels, y:rawBrier, marker:{color:"#94a3b8"}, customdata:currentQuality.map(([, item]) => [Number(item.raw_validation.average_precision), Number(item.calibrated_validation.average_precision)]), hovertemplate:"%{x}<br>Raw Brier: %{y:.4f}<br>Raw AP: %{customdata[0]:.2%}<extra></extra>"},
          {type:"bar", name:"Calibrated Brier · lower is better", x:labels, y:calibratedBrier, marker:{color:chartColors.lightgbm}, customdata:currentQuality.map(([, item]) => [Number(item.raw_validation.average_precision), Number(item.calibrated_validation.average_precision)]), hovertemplate:"%{x}<br>Calibrated Brier: %{y:.4f}<br>Calibrated AP: %{customdata[1]:.2%}<extra></extra>"}
        ], {height:300, margin:{l:70,r:25,t:52,b:95}, barmode:"group", xaxis:{title:"Current v6 candidate"}, yaxis:{title:"Brier score · lower is better",rangemode:"tozero"}, title:"Current calibration check · fitted on train OOF only", legend:{orientation:"h",x:.5,y:-.28,xanchor:"center",yanchor:"top"}}, plotConfig);
        const calibrationEvidence = document.querySelector("#home-v7-calibration-evidence");
        if (calibrationEvidence) {
          const calibrationSummary = currentQuality.map(([name, item]) => `${modelLabel(name)} Brier ${Number(item.raw_validation.brier_score).toFixed(4)} → ${Number(item.calibrated_validation.brier_score).toFixed(4)} · AP ${fmt(item.raw_validation.average_precision)} → ${fmt(item.calibrated_validation.average_precision)}`).join(" · ");
          const policySummary = currentQuality.map(([name, item]) => {
            const policy = item.oof_selected_policy;
            return policy ? `${modelLabel(name)} OOF-selected capacity ${(Number(policy.selected_capacity) * 100).toFixed(0)}% · validation precision ${fmt(policy.validation_capacity_metrics.precision_at_capacity)} · recall ${fmt(policy.validation_capacity_metrics.recall_at_capacity)}` : `${modelLabel(name)} policy unavailable`;
          }).join(" · ");
          calibrationEvidence.textContent = `Current v6 calibration: ${calibrationSummary}. ${policySummary}. The operating point is selected on calibrated train OOF evidence under declared relative costs; it is not a universal probability threshold or an approval rule. Test remains unopened.`;
        }
      }
      const currentErrors = tuning.error_analysis?.models?.lightgbm;
      const errorSegments = currentErrors ? Object.entries(currentErrors.evidence?.segments || {}).flatMap(([group, values]) => Object.entries(values).map(([name, row]) => ({label:`${group.replaceAll("_", " ")} · ${name.replaceAll("_", " ")}`, row}))) : [];
      if (errorSegments.length) {
        const labels = errorSegments.map(item => item.label);
        const fpRates = errorSegments.map(item => Number(item.row.false_positives || 0) / Math.max(1, Number(item.row.cases || 0)));
        const fnRates = errorSegments.map(item => Number(item.row.false_negatives || 0) / Math.max(1, Number(item.row.cases || 0)));
        homePlot("home-v7-errors-chart", [
          {type:"bar", orientation:"h", name:"False-positive rate", y:labels, x:fpRates, marker:{color:"#b45309"}, customdata:errorSegments.map(item => [item.row.false_positives || 0, item.row.cases || 0]), hovertemplate:"%{y}<br>False-positive rate: %{x:.1%}<br>Cases: %{customdata[0]} / %{customdata[1]}<extra></extra>"},
          {type:"bar", orientation:"h", name:"False-negative rate", y:labels, x:fnRates, marker:{color:"#2563eb"}, customdata:errorSegments.map(item => [item.row.false_negatives || 0, item.row.cases || 0]), hovertemplate:"%{y}<br>False-negative rate: %{x:.1%}<br>Cases: %{customdata[0]} / %{customdata[1]}<extra></extra>"}
        ], {height:Math.max(360, labels.length * 34), margin:{l:205,r:35,t:52,b:105}, barmode:"group", xaxis:{title:"Error rate within segment",tickformat:".1%",rangemode:"tozero",gridcolor:"#e7edf5"}, yaxis:{autorange:"reversed",automargin:true,showgrid:false}, title:"Current LightGBM errors · 10% review capacity", legend:{orientation:"h",x:.5,y:-.28,xanchor:"center",yanchor:"top"}}, plotConfig);
        const errorEvidence = document.querySelector("#home-v7-errors-evidence");
        if (errorEvidence) {
          const errorSummary = Object.entries(tuning.error_analysis.models || {}).map(([name, report]) => `${modelLabel(name)} ${Number(report.evidence.errors.false_positives).toLocaleString()} FP · ${Number(report.evidence.errors.false_negatives).toLocaleString()} FN`).join(" · ");
          errorEvidence.textContent = `Current candidates use the 10% review-capacity operating point, not an arbitrary 0.5 threshold. ${errorSummary} are shown across permitted observable segments only; this is a hypothesis source for features, not a fairness claim.`;
        }
      }
      const delta = comparison.paired_challenger_minus_baseline || {};
      const evidence = document.querySelector("#home-v6-tuning-evidence");
      if (evidence) {
        const modelEvidence = Object.entries(tuning.model_comparisons || {}).map(([name, item]) => {
          const row = item.paired_challenger_minus_baseline || {};
          return `${name}: ${(Number(item.challenger?.average_precision) * 100).toFixed(2)}% AP · ${(Number(row.point) * 100).toFixed(2)} pp paired delta · ${String(row.verdict || "not_conclusive").replaceAll("_", " ")}`;
        }).join(" · ");
        const repeatedText = tuning.repeated_cv?.models ? ` Repeated train-CV: ${Object.entries(tuning.repeated_cv.models).map(([name, item]) => `${modelLabel(name)} ${fmt(item.summary.metrics.average_precision.mean)} ± ${fmt(item.summary.metrics.average_precision.std)}`).join(" · ")} across ${tuning.repeated_cv.fold_seeds.length} fold seeds.` : " Repeated train-CV evidence unavailable.";
        const selectionText = tuning.selection?.status === "available" ? ` Train-CV selection rule: ${modelLabel(tuning.selection.selected_model)} leads at ${fmt(tuning.selection.mean_average_precision)} mean AP; this is a train-only carry-forward signal, not validation proof.` : " Train-CV selection rule unavailable.";
        evidence.textContent = `${spanish ? "Validation AP" : "Validation AP"}: ${fmt(baseline)} → ${fmt(challenger)} · paired delta ${(Number(delta.point) * 100).toFixed(2)} pp · 95% CI ${(Number(delta.ci_95?.[0]) * 100).toFixed(2)} to ${(Number(delta.ci_95?.[1]) * 100).toFixed(2)} pp · verdict: ${String(delta.verdict || "not_conclusive").replaceAll("_", " ")}.${selectionText}${repeatedText} ${modelEvidence}`;
      }
    }
    const qualityRows=Object.entries(v3.decision_quality.models); const capacityValues=(qualityRows[0]?.[1].raw_capacity||[]).map(row=>Number(row.capacity)); const qualityTraces=qualityRows.flatMap(([name,row])=>[{type:"scatter",mode:"lines+markers",name:`${modelLabel(name)} · precision`,x:row.raw_capacity.map(item=>Number(item.capacity)),y:row.raw_capacity.map(item=>item.precision_at_capacity),line:{color:chartColors[name]||"#64748b"},hovertemplate:`${modelLabel(name)} precision<br>Capacity: %{x:.0%}<br>Value: %{y:.1%}<extra></extra>`},{type:"scatter",mode:"lines+markers",name:`${modelLabel(name)} · recall`,x:row.raw_capacity.map(item=>Number(item.capacity)),y:row.raw_capacity.map(item=>item.recall_at_capacity),line:{color:chartColors[name]||"#64748b",dash:"dot"},hovertemplate:`${modelLabel(name)} recall<br>Capacity: %{x:.0%}<br>Value: %{y:.1%}<extra></extra>`}]);
    homePlot("home-v3-capacity-chart",qualityTraces,{height:370,margin:{l:70,r:20,t:52,b:105},xaxis:{title:"Available review capacity",tickformat:".0%",tickvals:capacityValues},yaxis:{title:"Proportion",range:[0,1],tickformat:".0%"},title:"Decision quality · precision and recall are different operating questions",legend:{orientation:"h",x:.5,y:-.28,xanchor:"center",yanchor:"top"}},plotConfig);
  }
  document.querySelector("#home-iteration-result").innerHTML=data.models.map(model=>{const comparison=model.iteration_comparison; const firstAp=Number(comparison.baseline_average_precision); const selectedAp=Number(comparison.selected_average_precision); const copyText=Number(comparison.average_precision_delta)>0?`${modelLabel(model.model)} · ${comparison.selected_trial} ${copy.iterationImproved} ${fmt(firstAp)} ${copy.iterationTo} ${fmt(selectedAp)}.`:`${modelLabel(model.model)} · ${comparison.selected_trial} ${copy.iterationSelected} ${fmt(selectedAp)}.`; return `<span class="iteration-result-line">${copyText}</span>`;}).join("");
  document.querySelector("#home-iteration-table tbody").innerHTML=iterations.map(item=>`<tr${item.selected?` class="selected-row"`:``}><td>${modelLabel(item.model)}</td><td>${item.iteration_id}</td><td>${parameterText(item.parameters)}</td><td>${fmt(item.cross_validation.average_precision)}</td><td>${fmt(item.cross_validation_std.average_precision)}</td><td>${item.rank}</td><td>${item.validation?fmt(item.validation.average_precision):"—"}</td></tr>`).join("");
  document.querySelector("#home-iteration-summary").innerHTML=data.models.map(model=>`<article class="model-card"><h3>${modelLabel(model.model)}</h3><div><span>${copy.selected}</span><b>${model.selected_trial}</b></div><div><span>${copy.validationAp}</span><b>${fmt(model.selected_validation.average_precision)}</b></div><div><span>${copy.validationRoc}</span><b>${Number(model.selected_validation.roc_auc).toFixed(3)}</b></div></article>`).join("");
  const selectedValidation = data.models.map(model=>({model:modelLabel(model.model),metrics:model.selected_validation}));
  homePlot("home-validation-chart", [{type:"bar",name:"Average Precision",x:selectedValidation.map(row=>row.model),y:selectedValidation.map(row=>row.metrics.average_precision),marker:{color:chartColors.precision},hovertemplate:"%{x}<br>Average Precision: %{y:.2%}<extra></extra>"},{type:"bar",name:"ROC-AUC",x:selectedValidation.map(row=>row.model),y:selectedValidation.map(row=>row.metrics.roc_auc),marker:{color:chartColors.f1},hovertemplate:"%{x}<br>ROC-AUC: %{y:.3f}<extra></extra>"},{type:"bar",name:"Brier score · lower is better",x:selectedValidation.map(row=>row.model),y:selectedValidation.map(row=>row.metrics.brier_score),yaxis:"y2",marker:{color:chartColors.warning},hovertemplate:"%{x}<br>Brier score: %{y:.3f}<extra></extra>"},{type:"bar",name:"Log loss · lower is better",x:selectedValidation.map(row=>row.model),y:selectedValidation.map(row=>row.metrics.log_loss),yaxis:"y2",marker:{color:"#b42318"},hovertemplate:"%{x}<br>Log loss: %{y:.3f}<extra></extra>"}], {height:350,margin:{l:60,r:70,t:24,b:88},barmode:"group",xaxis:{title:"Selected candidate"},yaxis:{title:"Ranking metrics",range:[0,1]},yaxis2:{title:"Probability error",overlaying:"y",side:"right",range:[0,.35]},legend:{orientation:"h",x:.5,y:-.25,xanchor:"center",yanchor:"top"}}, plotConfig);
  const calibrationColors = chartColors;
  const calibrationTraces = data.calibration.models.map(model=>({type:"scatter",mode:"lines+markers",name:modelLabel(model.model),x:model.points.map(point=>point.mean_predicted_probability),y:model.points.map(point=>point.observed_default_rate),customdata:model.points.map(point=>[point.cases,point.bin_lower,point.bin_upper]),line:{color:calibrationColors[model.model]},hovertemplate:`${modelLabel(model.model)}<br>Mean predicted: %{x:.1%}<br>Observed rate: %{y:.1%}<br>Cases: %{customdata[0]}<extra></extra>`}));
  homePlot("home-calibration-chart",calibrationTraces.concat([{type:"scatter",mode:"lines",name:"Perfect calibration",x:[0,1],y:[0,1],line:{color:"#94a3b8",dash:"dot"},hoverinfo:"skip"}]),{height:330,margin:{l:65,r:18,t:20,b:88},xaxis:{title:"Mean predicted probability",range:[0,1],tickformat:".0%"},yaxis:{title:"Observed target rate",range:[0,1],tickformat:".0%"},legend:{orientation:"h",x:.5,y:-.25,xanchor:"center",yanchor:"top"}},plotConfig);
  document.querySelector("#home-calibration-note").textContent=`${copy.calibration}: ${data.calibration.status}. ${data.calibration.reason}`;
  const policyRows = Object.entries(data.policy.models).flatMap(([name,rows])=>rows.map(row=>({...row,model:name})));
  const capacities = [...new Set(policyRows.map(row=>Number(row.capacity)))].sort((a,b)=>a-b);
  const policyTraces = Object.entries(data.policy.models).flatMap(([name,rows])=>[{type:"scatter",mode:"lines+markers",name:`${modelLabel(name)} · precision`,x:rows.map(row=>Number(row.capacity)),y:rows.map(row=>row.precision_at_capacity),line:{color:modelColors[name]},marker:{symbol:"circle"},hovertemplate:`${modelLabel(name)} precision<br>Capacity: %{x:.0%}<br>Value: %{y:.1%}<extra></extra>`},{type:"scatter",mode:"lines+markers",name:`${modelLabel(name)} · recall`,x:rows.map(row=>Number(row.capacity)),y:rows.map(row=>row.recall_at_capacity),line:{color:modelColors[name],dash:"dot"},marker:{symbol:"diamond"},hovertemplate:`${modelLabel(name)} recall<br>Capacity: %{x:.0%}<br>Value: %{y:.1%}<extra></extra>`}]);
  homePlot("home-policy-chart",policyTraces,{height:360,margin:{l:65,r:18,t:20,b:95},xaxis:{title:"Available review capacity",tickformat:".0%",tickvals:capacities},yaxis:{title:"Proportion",range:[0,1],tickformat:".0%"},legend:{orientation:"h",x:.5,y:-.28,xanchor:"center",yanchor:"top"},shapes:[{type:"line",x0:.1,x1:.1,y0:0,y1:1,yref:"paper",line:{dash:"dash",color:"#111827",width:1.2},opacity:.65}],annotations:[{x:.1,y:1.03,xref:"x",yref:"paper",text:"Current 10% reference",showarrow:false,font:{size:11}}]},plotConfig);
  const liftTraces = Object.entries(data.policy.models).map(([name,rows])=>({type:"scatter",mode:"lines+markers",name:modelLabel(name),x:rows.map(row=>Number(row.capacity)),y:rows.map(row=>row.lift),line:{color:modelColors[name]},hovertemplate:`${modelLabel(name)}<br>Capacity: %{x:.0%}<br>Lift: %{y:.2f}×<extra></extra>`}));
  homePlot("home-policy-lift-chart",liftTraces,{height:290,margin:{l:65,r:18,t:20,b:70},xaxis:{title:"Available review capacity",tickformat:".0%",tickvals:capacities},yaxis:{title:"Lift vs prevalence",rangemode:"tozero"},showlegend:false},plotConfig);
  const costPolicy = data.v3_model_improvement?.decision_quality?.models || {};
  const lightgbmCostPolicy = costPolicy.lightgbm?.cost_policy;
  const costScenario = lightgbmCostPolicy?.primary_scenario || "review_priority";
  const costScenarios = Object.entries(lightgbmCostPolicy?.scenarios || {}).filter(([, row]) => row.curve?.length);
  if (costScenarios.length) {
    const scenarioColors = {review_priority: chartColors.lightgbm, balanced: "#7c3aed", strict: "#b45309"};
    const costTraces = costScenarios.map(([name, row]) => ({type:"scatter",mode:"lines+markers",name:row.label || name.replaceAll("_", " "),x:row.curve.map(item=>Number(item.capacity)),y:row.curve.map(item=>Number(item.cost_per_validation_case)),line:{color:scenarioColors[name]||"#64748b"},customdata:row.curve.map(item=>[item.false_positive,item.false_negative,item.reviewed_rows]),hovertemplate:`${row.label || name}<br>Capacity: %{x:.0%}<br>Relative cost / case: %{y:.3f}<br>Unnecessary reviews: %{customdata[0]}<br>Missed positives: %{customdata[1]}<br>Reviewed cases: %{customdata[2]}<extra></extra>`}));
    homePlot("home-policy-cost-chart",costTraces,{height:330,margin:{l:70,r:18,t:52,b:95},xaxis:{title:"Available review capacity",tickformat:".0%",tickvals:costScenarios[0][1].curve.map(item=>Number(item.capacity))},yaxis:{title:"Relative expected cost per case",rangemode:"tozero"},title:"Cost sensitivity · one model, three assumptions",legend:{orientation:"h",x:.5,y:-.28,xanchor:"center",yanchor:"top"}},plotConfig);
    const scenario = lightgbmCostPolicy?.scenarios?.[costScenario];
    const assumptions = scenario?.assumptions || {};
    const note = document.querySelector("#home-policy-cost-note");
    if (note) note.textContent = `Trade-off evidence for LightGBM: the primary review-priority scenario assigns ${Number(assumptions.false_negative_cost).toFixed(2)} cost units to a missed positive, ${Number(assumptions.false_positive_cost).toFixed(2)} to an unnecessary review, and ${Number(assumptions.review_cost).toFixed(2)} to each reviewed case. The other lines change only these assumptions; lower is better. This does not represent real lending losses; change the assumptions offline before drawing an economic conclusion.`;
  }
  const feasibility = document.querySelector("#home-policy-feasibility");
  const lightgbmPolicyRows = data.policy.models?.lightgbm || [];
  const validationPrevalence = Number(data.dataset?.validation_prevalence || 0);
  if (feasibility && lightgbmPolicyRows.length && validationPrevalence > 0) {
    const rows = lightgbmPolicyRows.map(row => {
      const precision = Number(row.precision_at_capacity);
      const positiveCount = Number(row.defaults_found);
      return {...row, precision, positiveCount, reviewsPerPositive: positiveCount ? Number(row.reviewed_rows) / positiveCount : null, beatsPrevalence: precision > validationPrevalence};
    });
    feasibility.innerHTML = `<h3>Review-burden check · LightGBM</h3><p>This screen does not choose a business threshold. It checks whether the ranked queue adds signal above the ${fmt(validationPrevalence)} validation prevalence and makes the review burden explicit.</p><div class="table-wrap"><table class="evidence-table" aria-label="LightGBM review burden by capacity"><thead><tr><th>Capacity</th><th>Cases reviewed</th><th>Observed positives</th><th>Precision</th><th>Reviews per positive</th><th>Base-rate check</th></tr></thead><tbody>${rows.map(row => `<tr><td>${(Number(row.capacity) * 100).toFixed(0)}%</td><td>${Number(row.reviewed_rows).toLocaleString()}</td><td>${Number(row.positiveCount).toLocaleString()}</td><td>${fmt(row.precision)}</td><td>${row.reviewsPerPositive?.toFixed(1) || "—"}</td><td class="${row.beatsPrevalence ? "" : "is-not-viable"}">${row.beatsPrevalence ? "Above prevalence" : "Not viable: below prevalence"}</td></tr>`).join("")}</tbody></table></div>`;
  }
  const uncertaintyModels = data.v3_model_improvement?.uncertainty?.models || {};
  const boosted = ["lightgbm", "xgboost", "catboost", "blend"].map(name => uncertaintyModels[name]).filter(Boolean);
  const boostedValues = boosted.map(row => Number(row.average_precision));
  const prevalence = Number(data.dataset?.validation_prevalence || 0);
  const boostedMin = boostedValues.length ? Math.min(...boostedValues) : 0;
  const boostedMax = boostedValues.length ? Math.max(...boostedValues) : 0;
  const blendAp = Number(uncertaintyModels.blend?.average_precision || 0);
  const breadth = data.v5_breadth_improvement || {};
  const breadthRows = Object.entries(breadth.comparison?.models || {}).map(([name, row]) => ({name, row}));
  const breadthValues = breadthRows.map(item => Number(item.row.breadth.average_precision)).filter(Number.isFinite);
  const breadthBaselineValues = breadthRows.map(item => Number(item.row.baseline.average_precision)).filter(Number.isFinite);
  const breadthMin = breadthValues.length ? Math.min(...breadthValues) : 0;
  const breadthMax = breadthValues.length ? Math.max(...breadthValues) : 0;
  const breadthBaselineMin = breadthBaselineValues.length ? Math.min(...breadthBaselineValues) : 0;
  const breadthBaselineMax = breadthBaselineValues.length ? Math.max(...breadthBaselineValues) : 0;
  const breadthDeltaMin = breadthRows.length ? Math.min(...breadthRows.map(item => Number(item.row.paired_delta.point))) : 0;
  const breadthDeltaMax = breadthRows.length ? Math.max(...breadthRows.map(item => Number(item.row.paired_delta.point))) : 0;
  const breadthSummary = breadth.status === "available" ? `The v5 historical-breadth candidate adds bureau balance, POS cash and credit-card aggregates. Across the four families, validation AP moves from ${fmt(breadthBaselineMin)}–${fmt(breadthBaselineMax)} to ${fmt(breadthMin)}–${fmt(breadthMax)}; paired deltas range from ${(breadthDeltaMin * 100).toFixed(2)} to ${(breadthDeltaMax * 100).toFixed(2)} percentage points. This is evidence for broader history in this frozen validation sample, not an automatic promotion.` : "The v5 historical-breadth comparison is unavailable.";
  const currentTuningModels = Object.entries(tuning.model_comparisons || {})
    .map(([name, item]) => ({name, ap: Number(item.challenger?.average_precision), delta: item.paired_challenger_minus_baseline || {}}))
    .filter(item => Number.isFinite(item.ap));
  const currentModels = currentTuningModels.length ? currentTuningModels : Object.entries(tuning.model_benchmarks || {})
    .map(([name, item]) => ({name, ap: Number(item.validation?.average_precision), delta: {}}))
    .filter(item => Number.isFinite(item.ap));
  const currentApMin = currentModels.length ? Math.min(...currentModels.map(item => item.ap)) : boostedMin;
  const currentApMax = currentModels.length ? Math.max(...currentModels.map(item => item.ap)) : boostedMax;
  const currentModelSummary = currentModels.map(item => `${modelLabel(item.name)} ${fmt(item.ap)}`).join(", ");
  const currentDelta = currentTuningModels.find(item => item.name === "lightgbm")?.delta || {};
  const currentDeltaText = Number.isFinite(Number(currentDelta.point)) ? ` LightGBM's paired change is ${(Number(currentDelta.point) * 100).toFixed(2)} pp with a 95% interval from ${(Number(currentDelta.ci_95?.[0] || 0) * 100).toFixed(2)} to ${(Number(currentDelta.ci_95?.[1] || 0) * 100).toFixed(2)} pp; the current verdict is ${String(currentDelta.verdict || "not_conclusive").replaceAll("_", " ")}.` : " The current paired interval is unavailable.";
  const tenPercentPolicy = (data.policy?.models?.lightgbm || []).find(row => Number(row.capacity) === .1);
  const finalTest = data.final_test || {};
  const finalTestText = finalTest.test_status === "consumed" && finalTest.metrics
    ? ` The pre-registered final test was opened once: ${modelLabel(finalTest.candidate_model || "lightgbm")} reached ${fmt(finalTest.metrics.average_precision)} AP and ${Number(finalTest.metrics.roc_auc || 0).toFixed(3)} ROC-AUC. This is a static academic check, not evidence of future or production performance.`
    : " The final test remains unopened.";
  const finalTestTextEs = finalTest.test_status === "consumed" && finalTest.metrics
    ? ` El test final pre-registrado se abrió una sola vez: ${modelLabel(finalTest.candidate_model || "lightgbm")} alcanzó ${fmt(finalTest.metrics.average_precision)} AP y ${Number(finalTest.metrics.roc_auc || 0).toFixed(3)} ROC-AUC. Es una comprobación académica estática, no evidencia de rendimiento futuro o productivo.`
    : " El test final permanece sin abrir.";
  const policyText = tenPercentPolicy ? ` At 10% review capacity, LightGBM prioritizes ${Number(tenPercentPolicy.reviewed_rows).toLocaleString()} cases, finds ${Number(tenPercentPolicy.defaults_found).toLocaleString()} observed positives, and reaches ${fmt(tenPercentPolicy.precision_at_capacity)} precision; this is a review queue, not an automatic approval or rejection rule.` : " The cached capacity evidence is unavailable.";
  const conclusion = `The current cached v6/v7 comparison reports ${currentModelSummary || `${fmt(currentApMin)}–${fmt(currentApMax)} AP`} on the same validation population. This is a ranking result, not a calibrated decision probability, and the spread alone does not establish a winner.${currentDeltaText} The repeated train-CV evidence is ${tuning.repeated_cv?.models?.lightgbm ? `${fmt(tuning.repeated_cv.models.lightgbm.summary.metrics.average_precision.mean)} AP for LightGBM, ${fmt(tuning.repeated_cv.models.xgboost?.summary.metrics.average_precision.mean || 0)} for XGBoost, and ${fmt(tuning.repeated_cv.models.catboost?.summary.metrics.average_precision.mean || 0)} for CatBoost` : "not available"}; it is used to discuss stability, not to open the test. ${policyText} ${breadthSummary}${finalTestText}`;
  const conclusionEs = `La comparación cacheada v6/v7 actual informa ${currentModelSummary || `${fmt(currentApMin)}–${fmt(currentApMax)} AP`} sobre la misma población de validation. Es un resultado de ordenación, no una probabilidad calibrada de decisión, y la diferencia por sí sola no establece un ganador.${Number.isFinite(Number(currentDelta.point)) ? ` El cambio pareado de LightGBM es de ${(Number(currentDelta.point) * 100).toFixed(2)} pp, con un intervalo del 95% de ${(Number(currentDelta.ci_95?.[0] || 0) * 100).toFixed(2)} a ${(Number(currentDelta.ci_95?.[1] || 0) * 100).toFixed(2)} pp; el veredicto actual es ${String(currentDelta.verdict || "not_conclusive").replaceAll("_", " ")}.` : " El intervalo pareado actual no está disponible."} La evidencia repeated train-CV es ${tuning.repeated_cv?.models?.lightgbm ? `${fmt(tuning.repeated_cv.models.lightgbm.summary.metrics.average_precision.mean)} AP para LightGBM, ${fmt(tuning.repeated_cv.models.xgboost?.summary.metrics.average_precision.mean || 0)} para XGBoost y ${fmt(tuning.repeated_cv.models.catboost?.summary.metrics.average_precision.mean || 0)} para CatBoost` : "no está disponible"}; sirve para hablar de estabilidad, no para abrir el test. ${tenPercentPolicy ? `Con una capacidad de revisión del 10%, LightGBM prioriza ${Number(tenPercentPolicy.reviewed_rows).toLocaleString()} casos, encuentra ${Number(tenPercentPolicy.defaults_found).toLocaleString()} positivos observados y alcanza ${fmt(tenPercentPolicy.precision_at_capacity)} de precision; es una cola de revisión, no una regla automática de aprobación o rechazo.` : "La evidencia cacheada de capacidad no está disponible."} ${breadth.status === "available" ? `La amplitud histórica v5 añade agregados de bureau balance, POS cash y tarjetas. En esta validación congelada, los deltas pareados van de ${(breadthDeltaMin * 100).toFixed(2)} a ${(breadthDeltaMax * 100).toFixed(2)} puntos porcentuales; es evidencia de señal adicional, no una promoción automática.` : "La comparación v5 de amplitud histórica no está disponible."}${finalTestTextEs}`;
  document.querySelector("#home-academic-conclusion").textContent=document.documentElement.lang === "es" ? conclusionEs : conclusion;
  const journeyDecision = document.querySelector("#journey-decision");
  // The journey card keeps a two-sentence summary; the full reasoning stays in
  // chapter 09 (#home-academic-conclusion).
  const decisionSummary = finalTest.test_status === "consumed" && finalTest.metrics
    ? `${modelLabel(finalTest.candidate_model || "lightgbm")} was selected by train-CV Average Precision and scored once on the final test: AP ${fmt(finalTest.metrics.average_precision)} · ROC-AUC ${Number(finalTest.metrics.roc_auc || 0).toFixed(3)}. Not authorized for production use.`
    : "The candidates are compared on validation; the final test has not been opened. Not authorized for production use.";
  const decisionSummaryEs = finalTest.test_status === "consumed" && finalTest.metrics
    ? `${modelLabel(finalTest.candidate_model || "lightgbm")} se eligió por Average Precision en train-CV y se evaluó una vez en el test final: AP ${fmt(finalTest.metrics.average_precision)} · ROC-AUC ${Number(finalTest.metrics.roc_auc || 0).toFixed(3)}. No autoriza uso productivo.`
    : "Los candidatos se comparan en validation; el test final no se ha abierto. No autoriza uso productivo.";
  if (journeyDecision) journeyDecision.textContent = document.documentElement.lang === "es" ? decisionSummaryEs : decisionSummary;
  const testStatus = data.test_status === "unopened" ? copy.testUnopened : data.test_status;
  document.querySelector("#home-iteration-contract").innerHTML=`<h3>${copy.futureTitle}</h3><p>${copy.futureCopy} ${document.documentElement.lang === "es"?"El contrato actual exige":"The current contract requires"}: ${data.future_iteration_contract.required_fields.join(" · ")}.</p><span class="pill">${copy.currentTest}: ${testStatus}</span><p class="technical-note">${copy.testExplanation}</p>`;
  observeHomeCharts();
}
  window.CopHomeAcademic = Object.freeze({renderHomeAcademic});
})();
