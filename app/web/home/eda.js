/* Home Credit cached EDA controller. */
(() => {
  const {state, api} = CopRuntime;
  const {chartColors, fmt} = CopPresentation;
  const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
  let homeEdaLoaded = false;
function renderHomeEda(data) {
  const status = document.querySelector("#home-eda-status");
  status.textContent = "Cached EDA loaded · train analysis · test unopened";
  status.className = "pill";
  const snapshot = data.prevalence.snapshot;
  const validation = data.prevalence.validation;
  document.querySelector("#home-eda-summary").innerHTML=`<span><b>${fmt(snapshot.rate)}</b> snapshot target rate</span><span><b>${fmt(validation.rate)}</b> validation target rate</span><span><b>${Number(data.population.train_rows).toLocaleString()}</b> train rows analyzed</span><span><b>${data.correlations.features.length}</b> correlation features</span>`;
  document.querySelector("#home-eda-limitation").textContent=`${data.limitations.join(" ")} Audit-only columns: ${data.audit_only.columns.join(" · ")}.`;
  Plotly.newPlot("home-eda-prevalence-chart", [{type:"bar",x:["Snapshot","Validation"],y:[snapshot.rate,validation.rate],text:[fmt(snapshot.rate),fmt(validation.rate)],textposition:"outside",marker:{color:[chartColors.reference,chartColors.logistic_regression]},hovertemplate:"%{x}<br>Observed target rate: %{y:.2%}<extra></extra>"}],{height:285,margin:{l:65,r:20,t:30,b:60},xaxis:{title:"Population"},yaxis:{title:"Observed target rate",range:[0,Math.min(1,Math.max(snapshot.rate,validation.rate)*1.45)],tickformat:".1%",gridcolor:"#e7edf5"},showlegend:false},plotConfig);
  const missing = data.missingness.features.slice(0,12).reverse();
  Plotly.newPlot("home-eda-missingness-chart", [{type:"bar",orientation:"h",y:missing.map(row=>row.feature),x:missing.map(row=>row.missing_rate),text:missing.map(row=>fmt(row.missing_rate)),textposition:"outside",marker:{color:"#94a3b8"},hovertemplate:"%{y}<br>Missing: %{x:.2%}<br>Cases: %{customdata:,}<extra></extra>",customdata:missing.map(row=>row.missing_cases)}],{height:Math.max(330,missing.length*28),margin:{l:165,r:65,t:25,b:58},xaxis:{title:"Missing rate",range:[0,Math.max(.01,missing[missing.length-1]?.missing_rate*1.2||.01)],tickformat:".0%",gridcolor:"#e7edf5"},yaxis:{autorange:"reversed",automargin:true,showgrid:false},showlegend:false},plotConfig);
  const contrasts=data.distributions.features.filter(row=>row.contrast.iqr_scaled_difference!==null); const contrastColors=contrasts.map(row=>row.contrast.iqr_scaled_difference>=0?chartColors.logistic_regression:"#b42318");
  Plotly.newPlot("home-eda-distribution-chart", [{type:"scatter",mode:"markers+text",x:contrasts.map(row=>row.contrast.iqr_scaled_difference),y:contrasts.map(row=>row.feature),text:contrasts.map(row=>`${row.contrast.iqr_scaled_difference>=0?"+":""}${Number(row.contrast.iqr_scaled_difference).toFixed(2)}×`),textposition:"middle right",cliponaxis:false,marker:{size:10,color:contrastColors,line:{width:1,color:"#fff"}},customdata:contrasts.map(row=>[row.by_target["0"].median,row.by_target["1"].median,row.contrast.iqr]),hovertemplate:"%{y}<br>Median TARGET 0: %{customdata[0]:.3g}<br>Median TARGET 1: %{customdata[1]:.3g}<br>Median difference / IQR: %{x:.2f}×<extra></extra>"}],{height:Math.max(330,contrasts.length*28),margin:{l:175,r:65,t:25,b:70},xaxis:{title:"Median difference · TARGET 1 minus TARGET 0, scaled by feature IQR",zeroline:true,zerolinecolor:"#64748b",gridcolor:"#e7edf5"},yaxis:{autorange:"reversed",automargin:true,showgrid:false},showlegend:false},plotConfig);
  const correlation=data.correlations; Plotly.newPlot("home-eda-correlation-chart", [{type:"heatmap",z:correlation.matrix,x:correlation.features,y:correlation.features,zmin:-1,zmax:1,colorscale:[[0,"#b42318"],[.5,"#f8fafc"],[1,"#2563eb"]],text:correlation.matrix.map(row=>row.map(value=>Number(value).toFixed(2))),texttemplate:"%{text}",hovertemplate:"%{y} × %{x}<br>Pearson correlation: %{z:.2f}<extra></extra>",colorbar:{title:"r",tickformat:".1f"}}],{height:Math.max(480,correlation.features.length*31),margin:{l:180,r:30,t:20,b:175},xaxis:{tickangle:-45,automargin:true},yaxis:{autorange:"reversed",automargin:true},showlegend:false},plotConfig);
  document.querySelector("#home-eda-contract").innerHTML=`<div><span>Dataset fingerprint</span><b class="mono">${String(data.reproducibility.dataset_fingerprint).slice(0,12)}…</b></div><div><span>Feature version</span><b class="mono">${data.feature_version}</b></div><div><span>Analysis population</span><b>${data.population.analysis_split}</b></div><div><span>Final test</span><b>${data.test_status}</b></div><div><span>Correlation method</span><b>${data.reproducibility.correlation_method}</b></div><div><span>Audit-only fields</span><b>${data.audit_only.columns.length} excluded</b></div>`;
}
async function loadHomeEda() { if(homeEdaLoaded) return; try { renderHomeEda(await api("/api/home-credit/eda")); homeEdaLoaded=true; } catch(error) { const status=document.querySelector("#home-eda-status"); status.className="pill is-error"; status.textContent=`EDA unavailable: ${error.message}`; document.querySelector("#home-eda-limitation").textContent="The cached EDA report is unavailable. Run the offline materialization job before opening this tab."; ["#home-eda-summary","#home-eda-prevalence-chart","#home-eda-missingness-chart","#home-eda-distribution-chart","#home-eda-correlation-chart","#home-eda-contract"].forEach(selector=>{const element=document.querySelector(selector); if(element) element.innerHTML="Cached EDA evidence unavailable.";}); } }
function setupHomeViewTabs() {
  const activate = target => {
    document.querySelectorAll(".home-view-tab").forEach(item=>{const active=item.getAttribute("aria-controls")===target; item.classList.toggle("is-active",active); item.setAttribute("aria-selected",String(active));});
    document.querySelectorAll("#home-story-view,#home-eda-view").forEach(panel=>{panel.hidden=panel.id!==target;});
    if(target==="home-eda-view") loadHomeEda();
  };
  document.querySelectorAll(".home-view-tab").forEach(button=>button.addEventListener("click",()=>activate(button.getAttribute("aria-controls"))));
  document.querySelectorAll("[data-home-view-jump]").forEach(link=>link.addEventListener("click",event=>{const target=link.dataset.homeViewJump; if(!target) return; event.preventDefault(); activate(target); document.querySelector(link.getAttribute("href"))?.scrollIntoView({behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"auto":"smooth",block:"start"});}));
  activate(window.location.hash==="#home-eda-panel" ? "home-eda-view" : "home-story-view");
}
  window.CopHomeEda = Object.freeze({setupHomeViewTabs, loadHomeEda});
})();
