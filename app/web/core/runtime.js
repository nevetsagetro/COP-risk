/* Dataset-neutral runtime state and API access. */
(() => {
  const labels = {
    LIMIT_BAL: "Credit limit", PAY_0: "Payment status · September", PAY_2: "Payment status · August", PAY_3: "Payment status · July", PAY_4: "Payment status · June", PAY_5: "Payment status · May", PAY_6: "Payment status · April",
    BILL_AMT1: "Balance · September", BILL_AMT2: "Balance · August", BILL_AMT3: "Balance · July", BILL_AMT4: "Balance · June", BILL_AMT5: "Balance · May", BILL_AMT6: "Balance · April",
    PAY_AMT1: "Payment made · September", PAY_AMT2: "Payment made · August", PAY_AMT3: "Payment made · July", PAY_AMT4: "Payment made · June", PAY_AMT5: "Payment made · May", PAY_AMT6: "Payment made · April"
  };
  const paymentStatuses = [[-2,"No consumption"],[-1,"On-time payment"],[0,"No delay"],[1,"1 month late"],[2,"2 months late"],[3,"3 months late"],[4,"4 months late"],[5,"5 months late"],[6,"6 months late"],[7,"7 months late"],[8,"8 months late"],[9,"9+ months late"]];
  const defaults = {LIMIT_BAL:50000, BILL_AMT1:20000, BILL_AMT2:20000, BILL_AMT3:20000, BILL_AMT4:20000, BILL_AMT5:20000, BILL_AMT6:20000};
  const categorical = new Set(["PAY_0","PAY_2","PAY_3","PAY_4","PAY_5","PAY_6"]);
  const state = { sweeps:{}, timer:null, features:{}, baseFeatures:{}, overrides:{}, examples:[], activeExample:null, homeAcademic:null, activeDataset:"home" };
  // Static mode (GitHub Pages) reads the committed aggregate evidence instead of
  // the local FastAPI endpoints. The mapping mirrors static-evidence/ exactly.
  const staticMode = document.documentElement.dataset.mode === "static";
  const staticFiles = {
    "/api/overview": "overview.json", "/api/metrics": "metrics.json", "/api/roc": "roc.json",
    "/api/probabilities": "probabilities.json", "/api/calibration": "calibration.json",
    "/api/model-lab": "model-lab.json", "/api/home-credit": "home-credit.json",
    "/api/home-credit/academic": "home-credit-academic.json", "/api/home-credit/eda": "home-credit-eda.json"
  };
  const staticCache = new Map();
  // "no-cache" asks the server whether a saved copy is still current. Without it
  // a browser can combine new code with evidence from before a deployment.
  const readStatic = async file => {
    if (!staticCache.has(file)) staticCache.set(file, fetch(`data/${file}`, {cache: "no-cache"}).then(async response => { if (!response.ok) throw new Error(`Static evidence unavailable: ${file}`); return response.json(); }));
    return staticCache.get(file);
  };
  const nearestCapacity = (grid, capacity) => {
    const index = grid.capacities.reduce((best, value, position) => Math.abs(value - capacity) < Math.abs(grid.capacities[best] - capacity) ? position : best, 0);
    return {capacity: grid.capacities[index], models: Object.values(grid.models).map(rows => rows[index]), selection: grid.selection, note: grid.note, evaluation_split: grid.evaluation_split, test_status: grid.test_status};
  };
  const staticApi = async path => {
    const url = new URL(path, "http://static.local");
    if (staticFiles[url.pathname]) return readStatic(staticFiles[url.pathname]);
    if (url.pathname === "/api/threshold-sweep") return readStatic(`threshold-sweep-${url.searchParams.get("model") || "lightgbm"}.json`);
    if (url.pathname === "/api/policy-capacity") return nearestCapacity(await readStatic("policy-capacity-grid.json"), Number(url.searchParams.get("capacity") || 0.1));
    throw new Error(`Not available in the static portfolio: ${url.pathname}`);
  };
  const api = async (path, options={}) => {
    if (staticMode) return staticApi(path);
    const response = await fetch(path, options); if (!response.ok) throw new Error(await response.text()); return response.json();
  };
  window.CopRuntime = Object.freeze({labels, paymentStatuses, defaults, categorical, state, api, staticMode});
})();
