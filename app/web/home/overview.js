/* Home Credit snapshot summary. */
(() => {
  const {fmt, readableTestStatus, modelLabel} = CopPresentation;
  function renderHomeCredit(data) {
  document.querySelector("#home-credit-status").textContent=`${data.snapshot.rows.toLocaleString()} rows · ${readableTestStatus(data.test_status)}`;
  document.querySelector("#home-credit-summary").innerHTML=`<article class="model-card"><h3>Static snapshot</h3><div><span>Model features</span><b>${data.snapshot.features}</b></div><div><span>Entity-disjoint splits</span><b>${data.snapshot.train_rows.toLocaleString()} / ${data.snapshot.validation_rows.toLocaleString()} / ${data.snapshot.test_rows.toLocaleString()}</b></div></article><article class="model-card"><h3>Policy evidence</h3><div><span>Review capacities</span><b>1% · 5% · 10% · 20%</b></div><div><span>Primary selection metric</span><b>Train-CV Average Precision</b></div><div><span>Test status</span><b>${data.test_status}</b></div></article>`;
  const atTen=Object.fromEntries(data.policy.models?Object.entries(data.policy.models).map(([name,rows])=>[name,rows.find(row=>Number(row.capacity)===.1)]):[]);
  document.querySelector("#home-credit-table tbody").innerHTML=data.models.map(row=>{const policy=atTen[row.model]||{};const metric=row.validation;return `<tr><td><b>${modelLabel(row.model)}</b></td><td>${row.selected_trial}</td><td>${fmt(row.cv_average_precision)}</td><td>${fmt(metric.average_precision)}</td><td>${Number(metric.roc_auc).toFixed(3)}</td><td>${fmt(policy.precision_at_capacity||0)}</td><td>${fmt(policy.recall_at_capacity||0)}</td></tr>`;}).join("");
  document.querySelector("#home-credit-policy-cards").innerHTML=Object.entries(atTen).map(([name,row])=>`<article class="model-card"><h3>${modelLabel(name)} · 10% review</h3><div><span>Cases reviewed</span><b>${row.reviewed_rows.toLocaleString()}</b></div><div><span>Precision@capacity</span><b>${fmt(row.precision_at_capacity)}</b></div><div><span>Recall@capacity</span><b>${fmt(row.recall_at_capacity)}</b></div><div><span>Lift</span><b>${Number(row.lift).toFixed(2)}×</b></div></article>`).join("");
  document.querySelector("#home-credit-limitation").textContent=`${data.note} ${data.limitation}`;
  setupDemo(data.final_test, data.policy?.models, "Baseline model (v0 features)");
}

/* The demo starts from the baseline policy in /api/home-credit and switches to
   the final v6 validation evidence once the academic payload arrives, so its
   numbers match the hero and the improvement journey. */
function useCurrentPolicy(academic) {
  const models = academic?.v6_tuning_improvement?.decision_quality?.models || {};
  const current = Object.fromEntries(Object.entries(models).map(([name, report]) => [name, report.raw_capacity || []]).filter(([, rows]) => rows.length));
  if (!Object.keys(current).length) return;
  setupDemo(academic.final_test, current, "Final model generation (v6 features)");
}

function setupDemo(finalTest, models, sourceLabel) {
  const evidence = document.querySelector("#home-demo-evidence");
  const meta = document.querySelector("#home-demo-meta");
  const modelSelect = document.querySelector("#home-demo-model");
  const capacitySelect = document.querySelector("#home-demo-capacity");
  if (evidence && modelSelect && capacitySelect) {
    const final = finalTest || {};
    const metrics = final.metrics || {};
    const available = final.status === "available" && final.test_status === "consumed";
    const policyModels = models || {};
    const modelNames = Object.keys(policyModels);
    modelSelect.innerHTML = modelNames.map(name => `<option value="${name}">${modelLabel(name)}</option>`).join("");
    const capacities = [...new Set(Object.values(policyModels).flat().map(row => Number(row.capacity)))].sort((a,b) => a-b);
    capacitySelect.innerHTML = capacities.map(value => `<option value="${value}">${(value * 100).toFixed(0)}% of cases</option>`).join("");
    const renderScenario = () => {
      const model = modelSelect.value || final.candidate_model || "lightgbm";
      const capacity = Number(capacitySelect.value || .1);
      const row = (policyModels[model] || []).find(item => Number(item.capacity) === capacity);
      const finalCard = available ? `<span>Final candidate</span><b>${modelLabel(final.candidate_model || "lightgbm")}</b><small>One-shot test AP ${fmt(metrics.average_precision)} · ROC-AUC ${Number(metrics.roc_auc || 0).toFixed(3)}</small>` : `<span>Final evidence</span><b>Academic validation only</b><small>No final result is invented.</small>`;
      evidence.innerHTML = row
        ? `<article><span>Cases to look at first</span><b>${Number(row.reviewed_rows).toLocaleString()}</b><small>The selected share of the queue · technical name: review capacity</small></article><article><span>Useful alerts in that group</span><b>${fmt(row.precision_at_capacity)}</b><small>Of the cases reviewed, this share matched the observed target · precision@capacity</small></article><article><span>Observed cases found</span><b>${fmt(row.recall_at_capacity)}</b><small>Share of all observed positives found by this queue · recall@capacity</small></article>`
        : `<article class="is-unavailable"><span>Scenario evidence</span><b>Unavailable</b><small>No cached result exists for this model and capacity.</small></article>`;
      if (meta) meta.innerHTML = `<div>${finalCard}</div><div><span>Evidence used</span><b>${sourceLabel}</b><small>Validation applications; the final test is not used to choose the queue.</small></div><div><span>Human responsibility</span><b>Review the cases</b><small>The model prioritizes attention; it does not approve or reject credit.</small></div>`;
      const chart = document.querySelector("#home-demo-chart");
      const note = document.querySelector("#home-demo-chart-note");
      if (chart && row && window.Plotly) {
        const prevalence = Number(row.prevalence || .081);
        const labels = ["Useful alerts among reviewed", "Observed positives covered"];
        const modelValues = [Number(row.precision_at_capacity), Number(row.recall_at_capacity)];
        const randomValues = [prevalence, capacity];
        Plotly.react(chart, [
          {type:"bar", name:modelLabel(model), x:labels, y:modelValues, marker:{color:"#2563eb"}, text:modelValues.map(value=>fmt(value)), textposition:"auto", hovertemplate:"Model queue<br>%{x}: %{y:.1%}<extra></extra>"},
          {type:"bar", name:"Random ordering", x:labels, y:randomValues, marker:{color:"#cbd5e1"}, text:randomValues.map(value=>fmt(value)), textposition:"auto", hovertemplate:"Random ordering<br>%{x}: %{y:.1%}<extra></extra>"}
        ], {height:290, margin:{l:55,r:18,t:18,b:88}, barmode:"group", yaxis:{title:"Share", range:[0,1], tickformat:".0%", gridcolor:"#e7edf5"}, xaxis:{automargin:true}, legend:{orientation:"h", x:.5, y:-.3, xanchor:"center", yanchor:"top"}}, {displayModeBar:false, responsive:true});
        if (note) note.textContent = `At ${(capacity * 100).toFixed(0)}% capacity, the model concentrates more observed positives in the same queue than random ordering. This is review focus, not a claim of financial savings.`;
      }
      const queue = document.querySelector("#home-demo-queue-cells");
      const queueLabel = document.querySelector("#home-demo-queue-label");
      if (queue && queueLabel) {
        const selected = Math.max(1, Math.round(capacity * 40));
        queue.innerHTML = Array.from({length:40}, (_, index) => `<span class="home-demo-queue-cell${index < selected ? " is-selected" : ""}" aria-hidden="true"></span>`).join("");
        queueLabel.textContent = `${(capacity * 100).toFixed(0)}% selected · ${selected} of 40 schematic cases`;
      }
    };
    // Assignment (not addEventListener) so re-rendering with newer evidence
    // never stacks handlers.
    modelSelect.onchange = renderScenario;
    capacitySelect.onchange = renderScenario;
    if (final.candidate_model && modelNames.includes(final.candidate_model)) modelSelect.value = final.candidate_model;
    if (capacities.includes(.1)) capacitySelect.value = String(.1);
    renderScenario();
  }
}
  window.CopHomeOverview = Object.freeze({renderHomeCredit, useCurrentPolicy});
})();
