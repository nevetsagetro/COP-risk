/* UCI top section: three plain-language figures read from cached evidence.
   Independent from the Home Credit hero; nothing is hardcoded. */
(() => {
  const copy = {
    en: {
      rows: "real, anonymized credit card clients (public UCI data)",
      missed: "clients missed the following month's payment",
      missedValue: value => `${value} in 100`,
      lift: "as many missed payments found as by picking clients at random (top 10% reviewed, validation)",
      unavailable: "The saved UCI evidence could not be loaded. Reload the page to try again.",
    },
    es: {
      rows: "clientes reales y anonimizados de tarjeta de crédito (datos públicos UCI)",
      missed: "clientes no pagaron el mes siguiente",
      missedValue: value => `${value} de 100`,
      lift: "los impagos que se encontrarían eligiendo clientes al azar (se revisa el 10% superior, validación)",
      unavailable: "No se pudo cargar la evidencia UCI guardada. Recarga la página para intentarlo de nuevo.",
    },
  };
  let request = null;
  let figures = null;
  let failed = false;

  const language = () => document.documentElement.lang === "es" ? "es" : "en";
  const number = (value, digits = 0) => Number(value).toLocaleString(language() === "es" ? "es-ES" : "en-US", {minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: "always"});

  function render() {
    const text = copy[language()];
    const set = (key, value, label) => {
      const figure = document.querySelector(`[data-uci-kpi="${key}"]`);
      const caption = document.querySelector(`[data-uci-kpi-label="${key}"]`);
      if (figure) figure.textContent = value;
      if (caption) caption.textContent = label;
    };
    set("rows", figures ? number(figures.rows) : "—", text.rows);
    set("missed", figures ? text.missedValue(number(figures.prevalence * 100)) : "—", text.missed);
    set("lift", figures ? `${number(figures.lift, 1)}×` : "—", text.lift);
    const status = document.querySelector("#uci-hero-status");
    if (status) { status.hidden = !failed; status.textContent = failed ? text.unavailable : ""; }
  }

  function load() {
    if (figures || request) return;
    request = Promise.all([CopRuntime.api("/api/overview"), CopRuntime.api("/api/policy-capacity?capacity=0.10")])
      .then(([overview, policy]) => {
        const row = policy.models.find(item => item.model === "lightgbm");
        figures = {rows: overview.journey.dataset.rows, prevalence: Number(row.prevalence), lift: Number(row.lift)};
        failed = false;
      })
      .catch(error => { failed = true; console.error("Could not load the UCI overview", error); })
      .finally(() => { request = null; render(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", render);
})();
