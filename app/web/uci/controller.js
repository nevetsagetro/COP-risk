/* UCI reference controller: independent from Home Credit. */
(() => {
  const {labels, paymentStatuses, defaults, categorical, state, api} = CopRuntime;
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
    await setupExamples();
    const [overview,metrics,roc,probabilities,calibration]=await Promise.all([api("/api/overview"),api("/api/metrics"),api("/api/roc"),api("/api/probabilities"),api("/api/calibration")]);
    document.querySelector("#run-id").textContent=`Run ${overview.run_id}`;
    renderMetrics(metrics); renderRoc(roc); renderProbabilities(probabilities); renderCalibration(calibration);
    setupThreshold(); setupCapacity(); setupModelLab(); buildForm();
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
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  function activateDataset(button, persist = true) {
    const tabs = document.querySelectorAll(".dataset-tab");
    const target = button.dataset.tab || button.getAttribute("aria-controls");
    tabs.forEach(item => { const active = item === button; item.classList.toggle("is-active", active); item.setAttribute("aria-selected", String(active)); });
    document.querySelectorAll(".dataset-tab-panel").forEach(panel => { panel.hidden = panel.id !== target; });
    if (persist) persistDataset(target);
    if (target === "tab-uci") { loadUciReference(); resizeUciCharts(); }
    if (target === "tab-home") { CopHomeCharts.observe(); CopHomeCharts.resize(); }
  }
  function setupDatasetTabs() {
    const tabs = document.querySelectorAll(".dataset-tab");
    tabs.forEach(button => button.addEventListener("click", () => activateDataset(button)));
    const requestedDataset = new URLSearchParams(window.location.search).get("dataset");
    const initialTarget = requestedDataset === "uci" || window.location.hash === "#tab-uci" ? "tab-uci" : "tab-home";
    const initialButton = document.querySelector(`[aria-controls="${initialTarget}"]`);
    if (initialButton) activateDataset(initialButton, false);
  }
  function sceneFor(row) { const threshold=Number(row.threshold); if(threshold<=.3) return ["Capture more cases","We lower the line: we find more risk cases, but accept more false alarms."]; if(threshold>=.7) return ["Be more selective","We raise the line: alerts become more precise, but we may leave risk cases out."]; return ["Seek balance","We choose a middle point. F1 summarizes the trade-off between coverage and alert accuracy."]; }
function selectedRow(model) { const value=Number(document.querySelector("#threshold-slider").value); return state.sweeps[model].points.reduce((best,row)=>Math.abs(Number(row.threshold)-value)<Math.abs(Number(best.threshold)-value)?row:best); }
function renderThresholdChart(model,row) { const selected=state.sweeps[model].points; const lines=["precision","recall","f1"].map(metric=>({x:selected.map(r=>r.threshold),y:selected.map(r=>r[metric]),mode:"lines+markers",name:metric==="precision"?"Precision · alert accuracy":metric==="recall"?"Recall · coverage":"F1 · balance",line:{color:chartColors[metric]},marker:{color:chartColors[metric],size:6},hovertemplate:"Threshold: %{x:.2f}<br>Value: %{y:.1%}<extra></extra>"})); Plotly.react(`threshold-chart-${model}`,lines,{height:330,margin:{l:65,r:18,t:12,b:98},legend:{orientation:"h",x:.5,y:-.3,xanchor:"center",yanchor:"top"},xaxis:{title:"Threshold",range:[.1,.9]},yaxis:{title:"Proportion",range:[0,1],tickformat:".0%"},shapes:[{type:"line",x0:row.threshold,x1:row.threshold,y0:0,y1:1,yref:"paper",line:{dash:"dash",color:chartColors.warning}}],annotations:[{x:row.threshold,y:1.05,xref:"x",yref:"paper",text:`Now ${Number(row.threshold).toFixed(2)}`,showarrow:false}]},plotConfig); }
function updateThreshold() { if(!state.sweeps.lightgbm || !state.sweeps.logistic_regression) return; const reference=selectedRow("lightgbm"); const [title,copy]=sceneFor(reference); const threshold=Number(reference.threshold); document.querySelector("#threshold-value").value=threshold.toFixed(2); document.querySelector("#threshold-value").textContent=threshold.toFixed(2); document.querySelector("#threshold-meaning").textContent=`A threshold of ${threshold.toFixed(2)} means: estimated probability ≥ ${(threshold*100).toFixed(0)}% → academic alert. It is not a certainty.`; document.querySelector("#scene-title").textContent=title; document.querySelector("#scene-copy").textContent=copy; document.querySelectorAll(".stop-buttons button").forEach(button=>button.classList.remove("active")); const stop=threshold<=.3?"low":threshold>=.7?"high":"balanced"; document.querySelector(`[data-stop="${stop}"]`).classList.add("active"); document.querySelector("#threshold-model-cards").innerHTML=Object.entries(state.sweeps).map(([model])=>{const row=selectedRow(model);const label=model==="lightgbm"?"LightGBM":"Logistic Regression";return `<article class="model-card"><h3>${label}</h3><div><span>Recall · coverage</span><b>${fmt(row.recall)}</b></div><div><span>Precision · alert accuracy</span><b>${fmt(row.precision)}</b></div><div><span>F1 · balance</span><b>${fmt(row.f1)}</b></div></article>`;}).join(""); Object.entries(state.sweeps).forEach(([model])=>renderThresholdChart(model,selectedRow(model))); }
async function loadSweeps() { const [logistic,lightgbm]=await Promise.all([api("/api/threshold-sweep?model=logistic_regression"),api("/api/threshold-sweep?model=lightgbm")]); state.sweeps={logistic_regression:logistic,lightgbm}; updateThreshold(); }
function setupThreshold() { document.querySelector("#threshold-slider").addEventListener("input",updateThreshold); document.querySelectorAll("[data-stop]").forEach(button=>button.addEventListener("click",()=>{const target=button.dataset.stop==="low"?0.1:button.dataset.stop==="high"?0.9:Number(state.sweeps.lightgbm.best_f1.threshold); document.querySelector("#threshold-slider").value=target; updateThreshold();})); document.querySelector("#play-sweep").addEventListener("click",()=>{if(state.timer) clearInterval(state.timer); let index=0; const points=state.sweeps.lightgbm.points; state.timer=setInterval(()=>{document.querySelector("#threshold-slider").value=points[index].threshold; updateThreshold(); index+=1; if(index>=points.length){clearInterval(state.timer);state.timer=null;}},350);}); loadSweeps(); }
function renderCapacity(data) { document.querySelector("#capacity-value").textContent=`${Math.round(Number(data.capacity)*100)}%`; document.querySelector("#capacity-summary").innerHTML=data.models.map(row=>`<article class="model-card"><h3>${modelLabel(row.model)}</h3><div><span>Cases reviewed</span><b>${row.reviewed_rows}</b></div><div><span>Precision@capacity · alert accuracy</span><b>${fmt(row.precision_at_capacity)}</b></div><div><span>Recall@capacity · coverage</span><b>${fmt(row.recall_at_capacity)}</b></div><div><span>Lift vs prevalence</span><b>${Number(row.lift).toFixed(2)}×</b></div></article>`).join(""); document.querySelector("#capacity-status").textContent=`Validation ranking at ${Math.round(Number(data.capacity)*100)}% review capacity · the final test is not used here.`; }
async function updateCapacity() { const capacity=Number(document.querySelector("#capacity-slider").value); try { renderCapacity(await api(`/api/policy-capacity?capacity=${capacity.toFixed(2)}`)); } catch(error) { document.querySelector("#capacity-status").textContent=`Could not update policy: ${error.message}`; } }
function setupCapacity() { document.querySelector("#capacity-slider").addEventListener("input",updateCapacity); updateCapacity(); }
function syncFocusValue() { const feature=document.querySelector("#focus-feature"); const value=document.querySelector("#focus-value"); if(feature && value) value.value=state.features[feature.value]??0; }
function applyOverride(key, numeric) {
  state.overrides = {...state.overrides, [key]: numeric};
  state.features = {...state.baseFeatures, ...state.overrides};
  const field = document.querySelector(`#feature-${key}`);
  if (field) field.value = String(numeric);
  document.querySelectorAll(".preset-button").forEach(button => button.classList.remove("active"));
}
function setupQuickEdit() { const feature=document.querySelector("#focus-feature"); const value=document.querySelector("#focus-value"); Object.entries(labels).forEach(([key,label])=>{const option=document.createElement("option"); option.value=key; option.textContent=label; feature.appendChild(option);}); feature.value="PAY_AMT1"; feature.addEventListener("change",syncFocusValue); document.querySelector("#apply-focus").addEventListener("click",()=>{const key=feature.value; const numeric=Number(value.value); if(!Number.isFinite(numeric)) return; if(state.activeExample){applyOverride(key,numeric);}else{state.features[key]=numeric; state.overrides[key]=numeric;} document.querySelector("#preset-status").textContent=`${labels[key]} changed to ${numeric}. You can apply more changes before calculating.`;}); syncFocusValue(); }
function syncFeatureFields() { Object.entries(state.features).forEach(([key,value])=>{const field=document.querySelector(`#feature-${key}`); if(field) field.value=String(value);}); syncFocusValue(); }
function caseOutcome(example) { return example.observed_default_next_month===1 ? "Default recorded next month" : "No default recorded next month"; }
function renderCaseSummary(example) { const summary=document.querySelector("#case-summary"); if(summary) summary.innerHTML=`<b>${example.case_id}</b> · ${example.summary} <span>Recorded result: ${caseOutcome(example)}.</span>`; }
async function setupExamples() { const select=document.querySelector("#example-select"); const summary=document.querySelector("#case-summary"); try { const data=await api("/api/examples"); state.examples=data.cases; select.innerHTML=""; state.examples.forEach(example=>{const option=document.createElement("option"); option.value=example.case_id; option.textContent=`${example.case_id} · ${caseOutcome(example)}`; select.appendChild(option);}); select.addEventListener("change",()=>{const example=state.examples.find(item=>item.case_id===select.value); if(example) renderCaseSummary(example);}); if(state.examples[0]) renderCaseSummary(state.examples[0]); } catch(error) { select.innerHTML=`<option>Cases unavailable</option>`; if(summary) summary.textContent=`Could not load public validation cases: ${error.message}`; return; } document.querySelector("#load-example").addEventListener("click",()=>{const example=state.examples.find(item=>item.case_id===select.value); if(!example) return; state.baseFeatures={...example.features}; state.features={...example.features}; state.overrides={}; state.activeExample=example; renderCaseSummary(example); syncFeatureFields(); document.querySelector("#focus-feature").value="PAY_AMT1"; syncFocusValue(); document.querySelector("#preset-status").textContent=`${example.case_id} loaded. Change any number of variables, then calculate the resulting scenario.`; document.querySelector("#prediction-form button[type=submit]").textContent="Calculate scenario"; document.querySelectorAll(".preset-button").forEach(button=>button.classList.remove("active"));}); }
function setPreset(name) { const values={...defaults}; Object.keys(labels).forEach(key=>{if(categorical.has(key)) values[key]=name==="on-time"?-1:name==="late"?2:0; else values[key]=defaults[key]??2000;}); if(name==="on-time") Object.keys(labels).filter(key=>key.startsWith("PAY_AMT")).forEach(key=>values[key]=5000); if(name==="late") Object.keys(labels).filter(key=>key.startsWith("PAY_AMT")).forEach(key=>values[key]=500); state.baseFeatures={...values}; state.features={...values}; state.overrides={}; state.activeExample=null; syncFeatureFields(); const text=name==="on-time"?"On-time payments: stable history applied.":name==="late"?"Recent delays: higher academic risk signal applied.":"Typical profile: moderate values applied."; document.querySelector("#preset-status").textContent=text; document.querySelectorAll(".preset-button").forEach(button=>button.classList.toggle("active",button.dataset.preset===name)); }
function renderPredictionResult(result) { const observed=state.activeExample?`<p class="observed-result">Recorded result: <b>${caseOutcome(state.activeExample)}</b>.</p>`:""; const changes=result.probability_changes||result.predictions.map(row=>({model:row.model,baseline_probability:row.probability,scenario_probability:row.probability,absolute_change:0,relative_change_pct:0})); const overrides=Object.entries(result.overrides||{}); const changeLabel=overrides.length?`<b>${overrides.length} variable${overrides.length===1?"":"s"}</b> changed: ${overrides.map(([key,value])=>`${labels[key]} = ${value}`).join(" · ")}`:"No overrides; current scenario"; document.querySelector("#prediction-result").hidden=false; document.querySelector("#prediction-result").innerHTML=`<div class="result-intro"><b>What it means:</b> this is the estimated probability that a default will be recorded next month. It is not a certainty or a decision.${observed}<p><b>Scenario:</b> ${changeLabel}. Any value not listed here was preserved from the selected case.</p></div>${changes.map(row=>{const delta=Number(row.absolute_change); const sign=delta>=0?"+":""; const relative=row.relative_change_pct===null?"—":`${row.relative_change_pct>=0?"+":""}${Number(row.relative_change_pct).toFixed(1)}%`; return `<article><h3>${modelLabel(row.model)}</h3><div class="prediction-comparison"><div><span>Baseline</span><strong>${fmt(row.baseline_probability)}</strong></div><div><span>After changes</span><strong>${fmt(row.scenario_probability)}</strong></div><div><span>Change</span><strong class="${delta>0?"change-up":delta<0?"change-down":"change-flat"}">${sign}${(delta*100).toFixed(1)} pp</strong><small>${relative} relative</small></div></div><p>Estimated probability of a default recorded next month.</p></article>`;}).join("")}`; }
function buildForm() { const grid=document.querySelector("#feature-grid"); Object.entries(labels).forEach(([key,label])=>{const wrapper=document.createElement("label"); wrapper.textContent=label; let field; if(categorical.has(key)){field=document.createElement("select"); paymentStatuses.forEach(([value,text])=>{const option=document.createElement("option");option.value=value;option.textContent=`${value}: ${text}`;field.appendChild(option);}); field.value="0";}else{field=document.createElement("input");field.type="number";field.step="any";field.value=defaults[key]??2000;} field.name=key; field.id=`feature-${key}`; field.addEventListener("input",()=>{const numeric=Number(field.value); if(state.activeExample){applyOverride(key,numeric);}else{state.features[key]=numeric; state.overrides[key]=numeric;} if(document.querySelector("#focus-feature").value===key) syncFocusValue(); document.querySelector("#preset-status").textContent=`${label} changed. You can edit more fields before calculating.`;}); wrapper.appendChild(field); grid.appendChild(wrapper);}); document.querySelectorAll(".preset-button").forEach(button=>button.addEventListener("click",()=>setPreset(button.dataset.preset))); setPreset("typical"); setupQuickEdit(); document.querySelector("#prediction-form").addEventListener("submit",async event=>{event.preventDefault(); const payload=state.activeExample?{case_id:state.activeExample.case_id,overrides:state.overrides}:{features:state.features}; const result=await api("/api/predict",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}); renderPredictionResult(result);}); }
  window.CopUci = Object.freeze({setupDatasetTabs, loadUciReference});
})();
