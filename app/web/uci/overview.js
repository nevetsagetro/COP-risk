/* UCI top section: three plain-language figures and one comparison (ten clients
   picked at random or by the model), read from cached evidence.
   Independent from the Home Credit hero; nothing is hardcoded. */
(() => {
  const copy = {
    en: {
      rows: "real, anonymized credit card clients (public UCI data)",
      missed: "clients missed the following month's payment",
      missedValue: value => `${value} in 100`,
      lift: "as many missed payments found as by picking clients at random (top 10% reviewed, validation)",
      compare: {
        title: "Who would you review first?",
        question: "If you could review only 10 out of every 100 clients, how many missed payments would you find?",
        random: "Random selection",
        model: "Model selection",
        value: count => `About ${count} of 10`,
        note: "LightGBM validation results, rounded to 10 clients.",
      },
      unavailable: "The saved UCI evidence could not be loaded. Reload the page to try again.",
    },
    es: {
      rows: "clientes reales y anonimizados de tarjeta de crédito (datos públicos UCI)",
      missed: "clientes no pagaron el mes siguiente",
      missedValue: value => `${value} de 100`,
      lift: "los impagos que se encontrarían eligiendo clientes al azar (se revisa el 10% superior, validación)",
      compare: {
        title: "¿A quién revisarías primero?",
        question: "Si solo pudieras revisar a 10 de cada 100 clientes, ¿cuántos impagos encontrarías?",
        random: "Selección al azar",
        model: "Selección del modelo",
        value: count => `Unos ${count} de 10`,
        note: "Resultados de validación de LightGBM, redondeados a 10 clientes.",
      },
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
    renderCompare(text.compare);
    const status = document.querySelector("#uci-hero-status");
    if (status) { status.hidden = !failed; status.textContent = failed ? text.unavailable : ""; }
  }

  /* Ten reviewed clients per row. The dots light up one after another, once,
     when the comparison is first on screen (in CSS, off with reduced motion). */
  function renderCompare(text) {
    const root = document.querySelector(".uci-compare");
    if (!root) return;
    root.querySelector("h2").textContent = text.title;
    root.querySelector("#uci-compare-question").textContent = text.question;
    root.querySelector("#uci-compare-note").textContent = text.note;
    Object.entries({random: figures?.prevalence, model: figures?.precision}).forEach(([name, rate]) => {
      const row = root.querySelector(`[data-compare="${name}"]`);
      const found = figures ? Math.round(rate * 10) : 0;
      row.querySelector(".uci-compare-label").textContent = text[name];
      row.querySelector(".uci-compare-value").textContent = figures ? text.value(found) : "—";
      const dots = row.querySelector(".uci-compare-dots");
      if (!dots.children.length) dots.innerHTML = Array.from({length: 10}, (_, index) => `<i style="--step:${index}"></i>`).join("");
      [...dots.children].forEach((dot, index) => dot.classList.toggle("is-found", index < found));
    });
    if (!figures || root.classList.contains("is-shown") || root.dataset.watched) return;
    root.dataset.watched = "true";
    const show = () => root.classList.add("is-shown");
    if (!window.IntersectionObserver) { show(); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { show(); observer.disconnect(); } }, {threshold: 0.5});
    observer.observe(root);
  }

  function load() {
    if (figures || request) return;
    request = Promise.all([CopRuntime.api("/api/overview"), CopRuntime.api("/api/policy-capacity?capacity=0.10")])
      .then(([overview, policy]) => {
        const row = policy.models.find(item => item.model === "lightgbm");
        figures = {rows: overview.journey.dataset.rows, prevalence: Number(row.prevalence), precision: Number(row.precision_at_capacity), lift: Number(row.lift)};
        failed = false;
      })
      .catch(error => { failed = true; console.error("Could not load the UCI overview", error); })
      .finally(() => { request = null; render(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", render);
})();
