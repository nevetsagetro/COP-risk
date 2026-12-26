/* UCI reference controller: independent from Home Credit. */
(() => {
  const {state, api} = CopRuntime;
  const {chartColors, fmt, modelLabel} = CopPresentation;
  const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
  const resizeUciCharts = () => CopUciCharts.resize();
  const {setupModelLab} = CopModelLab;
  function renderMetrics(data) {
  const body = document.querySelector("#metrics-table tbody");
  body.innerHTML = data.validation.map(row => `<tr><td><b>${row.model}</b></td><td>${Number(row.roc_auc).toFixed(3)}</td><td>${fmt(row.average_precision)}</td><td>${fmt(row.recall)}</td><td>${fmt(row.f1)}</td><td>${Number(row.brier_score).toFixed(3)}</td></tr>`).join("");
}
  function renderRoc(data) {
  const traces = data.curves.map(curve => ({x:curve.points.map(p=>p.fpr), y:curve.points.map(p=>p.tpr), customdata:curve.points.map(p=>p.threshold), mode:"lines+markers", marker:{size:4}, name:curve.model==="lightgbm"?"LightGBM":"Logistic Regression", hovertemplate:"Threshold: %{customdata:.2f}<br>False alarms: %{x:.1%}<br>Cases found: %{y:.1%}<extra></extra>"}));
  const annotations = [{x:.78,y:.76,text:"Random: 50/50",showarrow:false,font:{color:"#64748b"}}];
  data.curves.forEach((curve,index) => annotations.push({x:curve.knee.fpr,y:curve.knee.tpr,text:index===0?"A":"B",showarrow:true,arrowhead:2,ax:index===0?55:-55,ay:index===0?-70:70,bgcolor:"#ffffff",bordercolor:"#2563eb",borderwidth:1,font:{color:"#2563eb",size:14}}));
  Plotly.newPlot("roc-chart", traces, {height:390,margin:{l:70,r:25,t:18,b:96},hovermode:"closest",legend:{orientation:"h",x:.5,y:-.24,xanchor:"center",yanchor:"top"},xaxis:{title:"Allowed false alarms",range:[0,1],tickformat:".0%"},yaxis:{title:"Risk cases found",range:[0,1],tickformat:".0%"},shapes:[{type:"line",x0:0,y0:0,x1:1,y1:1,line:{color:"#94a3b8",dash:"dot"}}],annotations}, plotConfig);
  document.querySelector("#roc-annotations").innerHTML=data.curves.map((curve,index)=>`<article><b>${index===0?"A":"B"} · ${curve.model==="lightgbm"?"LightGBM":"Logistic Regression"}</b><span>Approximate knee: beyond this point, each extra default found costs more false alarms. Threshold ${curve.knee.threshold?.toFixed(2) ?? "—"}.</span></article>`).join("");
}

function renderProbabilities(data) {
  const colors = chartColors;
  const labels = {logistic_regression:"Logistic Regression", lightgbm:"LightGBM"};
  const traces = data.distributions.map(distribution => ({type:"bar", x:distribution.bins.map(bin=>Number(bin)+.025), y:distribution.counts, width:.047, name:labels[distribution.model]||distribution.model, opacity:.58, marker:{color:colors[distribution.model]||"#64748b"}, hovertemplate:`${labels[distribution.model]||distribution.model}<br>Probability range: %{x:.0%}<br>Cases: %{y}<extra></extra>`}));
  const annotations = [{x:.5,y:.98,xref:"x",yref:"paper",text:"Academic line · 0.50",showarrow:false,xanchor:"center",yanchor:"top",bgcolor:"rgba(255,255,255,.86)",bordercolor:"rgba(100,116,139,.45)",borderwidth:1,font:{size:11,color:"#475569"}}];
  Plotly.newPlot("probability-chart-comparison", traces, {height:360,margin:{l:65,r:18,t:32,b:92},barmode:"overlay",hovermode:"x unified",xaxis:{title:"Estimated probability",range:[0,1],tickformat:".0%"},yaxis:{title:"Number of cases"},legend:{orientation:"h",x:.5,y:-.25,xanchor:"center",yanchor:"top"},shapes:[{type:"line",x0:.5,x1:.5,y0:0,y1:1,yref:"paper",line:{dash:"dash",color:"#64748b",width:1.5},opacity:.72},{type:"rect",x0:0,x1:.3,y0:0,y1:1,yref:"paper",fillcolor:"#dbeafe",opacity:.16,line:{width:0}},{type:"rect",x0:.7,x1:1,y0:0,y1:1,yref:"paper",fillcolor:"#fee2e2",opacity:.16,line:{width:0}}],annotations}, plotConfig);
}

function renderCalibration(data) {
  const traces = data.models.map(row => ({
    x: row.points.map(point => point.mean_predicted_probability),
    y: row.points.map(point => point.observed_default_rate),
    mode: "lines+markers",
    name: modelLabel(row.model),
    customdata: row.points.map(point => point.cases),
    hovertemplate: "Predicted: %{x:.1%}<br>Observed: %{y:.1%}<br>Cases: %{customdata}<extra></extra>"
  }));
  traces.push({
    x: [0, 1], y: [0, 1], mode: "lines", name: "Perfect calibration",
    line: {dash: "dash", color: "#94a3b8"}, hoverinfo: "skip"
  });
  Plotly.newPlot("calibration-chart", traces, {
    height: 380,
    margin: {l:65, r:18, t:16, b:75},
    xaxis: {title: "Mean predicted probability", range: [0, 1], tickformat: ".0%"},
    yaxis: {title: "Observed default rate", range: [0, 1], tickformat: ".0%"},
    legend: {orientation: "h", x: 0, y: -.25, xanchor: "left", yanchor: "top"}
  }, plotConfig);
}
  let uciLoaded = false;
async function loadUciReference() {
  if (uciLoaded) return;
  const status = document.querySelector("#run-id");
  if (status) status.textContent = "Loading cached UCI evidence…";
  try {
    const [overview,metrics,roc,probabilities,calibration]=await Promise.all([api("/api/overview"),api("/api/metrics"),api("/api/roc"),api("/api/probabilities"),api("/api/calibration")]);
    document.querySelector("#run-id").textContent=`Run ${overview.run_id}`;
    renderMetrics(metrics); renderRoc(roc); renderProbabilities(probabilities); renderCalibration(calibration);
    setupThreshold(); setupCapacity(); setupModelLab();
    uciLoaded = true;
    resizeUciCharts();
  } catch(error) {
    if (status) {
      status.className = "pill is-error";
      status.textContent = `UCI evidence unavailable: ${error.message}`;
    }
    console.error("Could not load the UCI reference", error);
  }
  }
  function persistDataset(target) {
    const url = new URL(window.location.href);
    url.searchParams.set("dataset", target === "tab-uci" ? "uci" : "home");
    // A section of the other dataset would win over ?dataset= on reload.
    const section = url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
    if (section?.closest("[hidden]")) url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  /* Each dataset has its own top section and header links. */
  const headerLinks = {
    "tab-home": {overview: "#overview", performance: "#home-journey", demo: "#home-demo", methodology: "#home-deep-dive"},
    "tab-uci": {overview: "#uci-overview", performance: "#metrics-panel", demo: "#uci-decision", methodology: "#model-lab-panel"},
  };
  function showTopSection(target) {
    document.querySelector("#overview").hidden = target === "tab-uci";
    document.querySelector("#uci-overview").hidden = target !== "tab-uci";
    const links = headerLinks[target];
    document.querySelectorAll("[data-site-nav]").forEach(link => link.setAttribute("href", links[link.dataset.siteNav]));
    document.querySelector(".wordmark")?.setAttribute("href", links.overview);
  }
  function setupDeepDive() {
    const deepDive = document.querySelector("#uci-deep-dive");
    deepDive?.addEventListener("toggle", () => { if (deepDive.open) resizeUciCharts(); });
  }
  function activateDataset(button, persist = true) {
    const tabTop = button.getBoundingClientRect().top;
    const tabs = document.querySelectorAll(".dataset-tab");
    const target = button.dataset.tab || button.getAttribute("aria-controls");
    tabs.forEach(item => { const active = item === button; item.classList.toggle("is-active", active); item.setAttribute("aria-selected", String(active)); });
    document.querySelectorAll(".dataset-tab-panel").forEach(panel => { panel.hidden = panel.id !== target; });
    showTopSection(target);
    // The top sections differ in height: keep the tabs where the reader clicked.
    if (persist) window.scrollBy({top: button.getBoundingClientRect().top - tabTop, behavior: "instant"});
    if (persist) persistDataset(target);
    document.dispatchEvent(new CustomEvent("cop-dataset-change", {detail: target}));
    if (target === "tab-uci") { loadUciReference(); resizeUciCharts(); }
    if (target === "tab-home") { CopHomeCharts.observe(); CopHomeCharts.resize(); }
  }
  function setupDatasetTabs() {
    setupDeepDive();
    const tabs = document.querySelectorAll(".dataset-tab");
    tabs.forEach(button => button.addEventListener("click", () => activateDataset(button)));
    const requestedDataset = new URLSearchParams(window.location.search).get("dataset");
    const initialTarget = requestedDataset === "uci" || window.location.hash === "#tab-uci" ? "tab-uci" : "tab-home";
    const initialButton = document.querySelector(`[aria-controls="${initialTarget}"]`);
    if (initialButton) activateDataset(initialButton, false);
  }
  /* The three named positions of the alert line. Any other slider value belongs
     to the nearest one, so the highlighted button always matches the scene. */
  const thresholdStops = () => ({low: 0.1, balanced: Number(state.sweeps.lightgbm.best_f1.threshold), high: 0.5});
  function stopFor(threshold) { return Object.entries(thresholdStops()).reduce((best, stop) => Math.abs(stop[1] - threshold) < Math.abs(best[1] - threshold) ? stop : best)[0]; }
  function sceneFor(row) { const stop=stopFor(Number(row.threshold)); if(stop==="low") return ["Capture more cases","We lower the line: we find more risk cases, but accept more false alarms."]; if(stop==="high") return ["Be more selective","We raise the line: alerts become more precise, but we may leave risk cases out."]; return ["Seek balance","We choose a middle point. F1 summarizes the trade-off between coverage and alert accuracy."]; }
function selectedRow(model) { const value=Number(document.querySelector("#threshold-slider").value); return state.sweeps[model].points.reduce((best,row)=>Math.abs(Number(row.threshold)-value)<Math.abs(Number(best.threshold)-value)?row:best); }
function renderThresholdChart(model,row) { const selected=state.sweeps[model].points; const lines=["precision","recall","f1"].map(metric=>({x:selected.map(r=>r.threshold),y:selected.map(r=>r[metric]),mode:"lines+markers",name:metric==="precision"?"Precision · alert accuracy":metric==="recall"?"Recall · coverage":"F1 · balance",line:{color:chartColors[metric]},marker:{color:chartColors[metric],size:6},hovertemplate:"Threshold: %{x:.2f}<br>Value: %{y:.1%}<extra></extra>"})); Plotly.react(`threshold-chart-${model}`,lines,{height:330,margin:{l:65,r:18,t:12,b:98},legend:{orientation:"h",x:.5,y:-.3,xanchor:"center",yanchor:"top"},xaxis:{title:"Threshold",range:[.1,.9]},yaxis:{title:"Proportion",range:[0,1],tickformat:".0%"},shapes:[{type:"line",x0:row.threshold,x1:row.threshold,y0:0,y1:1,yref:"paper",line:{dash:"dash",color:chartColors.warning}}],annotations:[{x:row.threshold,y:1.05,xref:"x",yref:"paper",text:`Now ${Number(row.threshold).toFixed(2)}`,showarrow:false}]},plotConfig); }
function updateThreshold() { if(!state.sweeps.lightgbm || !state.sweeps.logistic_regression) return; const reference=selectedRow("lightgbm"); const [title,copy]=sceneFor(reference); const threshold=Number(reference.threshold); document.querySelector("#threshold-value").value=threshold.toFixed(2); document.querySelector("#threshold-value").textContent=threshold.toFixed(2); document.querySelector("#threshold-meaning").textContent=`A threshold of ${threshold.toFixed(2)} means: estimated probability ≥ ${(threshold*100).toFixed(0)}% → academic alert. It is not a certainty.`; document.querySelector("#scene-title").textContent=title; document.querySelector("#scene-copy").textContent=copy; document.querySelectorAll(".stop-buttons button").forEach(button=>button.classList.remove("active")); const stop=stopFor(threshold); document.querySelector(`[data-stop="${stop}"]`).classList.add("active"); document.querySelector("#threshold-model-cards").innerHTML=Object.entries(state.sweeps).map(([model])=>{const row=selectedRow(model);const label=model==="lightgbm"?"LightGBM":"Logistic Regression";return `<article class="model-card"><h3>${label}</h3><div><span>Recall · coverage</span><b>${fmt(row.recall)}</b></div><div><span>Precision · alert accuracy</span><b>${fmt(row.precision)}</b></div><div><span>F1 · balance</span><b>${fmt(row.f1)}</b></div></article>`;}).join(""); Object.entries(state.sweeps).forEach(([model])=>renderThresholdChart(model,selectedRow(model))); }
async function loadSweeps() { const [logistic,lightgbm]=await Promise.all([api("/api/threshold-sweep?model=logistic_regression"),api("/api/threshold-sweep?model=lightgbm")]); state.sweeps={logistic_regression:logistic,lightgbm}; document.querySelector("#threshold-slider").value=thresholdStops().balanced; updateThreshold(); }
function setupThreshold() { document.querySelector("#threshold-slider").addEventListener("input",updateThreshold); document.querySelectorAll("[data-stop]").forEach(button=>button.addEventListener("click",()=>{if(!state.sweeps.lightgbm) return; document.querySelector("#threshold-slider").value=thresholdStops()[button.dataset.stop]; updateThreshold();})); document.querySelector("#play-sweep").addEventListener("click",()=>{if(state.timer) clearInterval(state.timer); let index=0; const points=state.sweeps.lightgbm.points; state.timer=setInterval(()=>{document.querySelector("#threshold-slider").value=points[index].threshold; updateThreshold(); index+=1; if(index>=points.length){clearInterval(state.timer);state.timer=null;}},350);}); loadSweeps(); }
function renderCapacity(data) { document.querySelector("#capacity-value").textContent=`${Math.round(Number(data.capacity)*100)}%`; document.querySelector("#capacity-summary").innerHTML=data.models.map(row=>`<article class="model-card"><h3>${modelLabel(row.model)}</h3><div><span>Cases reviewed</span><b>${row.reviewed_rows}</b></div><div><span>Precision@capacity · alert accuracy</span><b>${fmt(row.precision_at_capacity)}</b></div><div><span>Recall@capacity · coverage</span><b>${fmt(row.recall_at_capacity)}</b></div><div><span>Lift vs prevalence</span><b>${Number(row.lift).toFixed(2)}×</b></div></article>`).join(""); document.querySelector("#capacity-status").textContent=`Validation ranking at ${Math.round(Number(data.capacity)*100)}% review capacity · the final test is not used here.`; }
async function updateCapacity() { const capacity=Number(document.querySelector("#capacity-slider").value); try { renderCapacity(await api(`/api/policy-capacity?capacity=${capacity.toFixed(2)}`)); } catch(error) { document.querySelector("#capacity-status").textContent=`Could not update policy: ${error.message}`; } }
function setupCapacity() { document.querySelector("#capacity-slider").addEventListener("input",updateCapacity); updateCapacity(); }
  window.CopUci = Object.freeze({setupDatasetTabs, loadUciReference});
})();
