/* Shared labels and presentation primitives. No dataset or model state lives here. */
(() => {
  const chartColors = Object.freeze({
    logistic_regression: "#2563eb",
    lightgbm: "#0f766e",
    catboost: "#64748b",
    xgboost: "#111827",
    mlp: "#7c3aed",
    knn: "#94a3b8",
    reference: "#94a3b8",
    precision: "#2563eb",
    recall: "#0f766e",
    f1: "#7c3aed",
    warning: "#b45309"
  });
  const fmt = value => `${(Number(value) * 100).toFixed(1)}%`;
  const readableTestStatus = status => status === "unopened" ? "final test held out for final evaluation" : status === "consumed" ? "final test evaluated once (pre-registered)" : status;
  const modelLabel = name => name === "blend" || name === "lightgbm_xgboost_oof_blend" ? "OOF Blend" : name === "lightgbm" || name === "lightgbm_optuna" ? "LightGBM" : name === "catboost" ? "CatBoost" : name === "xgboost" ? "XGBoost" : name === "mlp" ? "MLP" : name === "knn" ? "KNN" : "Logistic Regression";
  const trialLabel = (name, candidate) => `${modelLabel(name)} · Trial ${String(candidate.trial_id).split("-trial-")[1]}`;
  const parameterText = parameters => Object.entries(parameters).map(([key, value]) => `${key}=${value}`).join(" · ");
  window.CopPresentation = Object.freeze({ chartColors, fmt, readableTestStatus, modelLabel, trialLabel, parameterText });
})();
