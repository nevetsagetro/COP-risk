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
  // The guided demo starts from this baseline policy; home/demo.js swaps in
  // the final v6 evidence when the academic payload arrives.
  CopHomeDemo.setup(data.final_test, data.policy?.models, "baseline");
}
  window.CopHomeOverview = Object.freeze({renderHomeCredit});
})();
