/* UCI reflection: what the project taught and what production would need.
   The figures come from the same cached evidence as the rest of the page. */
(() => {
  const copy = {
    en: {
      title: "What I learned from building this model",
      right: ["Finding the right clients", f => `Reviewing the highest-risk 10% identified ${f.lift} times as many missed payments as random selection.`],
      cost: ["The cost of false alarms", f => `Moving from Balanced to Catch more identified ${f.found} additional missed payments per 100 clients but generated ${f.alarms} more false alarms.`],
      judgment: ["Where human judgment matters", () => "The appropriate setting depends on the review team's capacity and the consequences of an unnecessary alert."],
      productionTitle: "What I would do differently in production",
      production: "Before choosing an alert threshold, I would work with the team responsible for reviewing cases to understand their capacity and the cost of unnecessary alerts. I would also evaluate fairness across customer groups and monitor how predictions change over time.",
    },
    es: {
      title: "Lo que aprendí al construir este modelo",
      right: ["Encontrar a los clientes adecuados", f => `Revisar el 10% de mayor riesgo identificó ${f.lift} veces los impagos de una selección al azar.`],
      cost: ["El coste de las falsas alarmas", f => `Pasar de Equilibrado a Detectar más identificó ${f.found} impagos adicionales por cada 100 clientes, pero generó ${f.alarms} falsas alarmas más.`],
      judgment: ["Dónde importa el criterio humano", () => "El ajuste adecuado depende de la capacidad del equipo de revisión y de las consecuencias de una alerta innecesaria."],
      productionTitle: "Qué haría de otra forma en producción",
      production: "Antes de elegir un umbral de alerta, trabajaría con el equipo que revisa los casos para entender su capacidad y el coste de las alertas innecesarias. También evaluaría la equidad entre grupos de clientes y vigilaría cómo cambian las predicciones con el tiempo.",
    },
  };
  let figures = null;
  let request = null;

  function render() {
    const spanish = document.documentElement.lang === "es";
    const text = copy[spanish ? "es" : "en"];
    const set = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value; };
    set("#uci-reflection-title", text.title);
    set("#uci-production-title", text.productionTitle);
    set("#uci-production-text", text.production);
    const shown = figures && {...figures, lift: figures.lift.toLocaleString(spanish ? "es-ES" : "en-US", {minimumFractionDigits: 1, maximumFractionDigits: 1})};
    ["right", "cost", "judgment"].forEach(name => {
      const [title, body] = text[name];
      set(`[data-lesson="${name}"] h3`, title);
      // Without evidence there is no figure to state.
      set(`[data-lesson="${name}"] p`, shown || name === "judgment" ? body(shown) : "—");
    });
  }

  function load() {
    if (figures || request) return;
    request = Promise.all([CopRuntime.api("/api/policy-capacity?capacity=0.10"), CopRuntime.api("/api/threshold-sweep?model=lightgbm")])
      .then(([policy, sweep]) => {
        const counts = CopUciClientGroups.scenarioCounts(sweep);
        figures = {
          lift: Number(policy.models.find(item => item.model === "lightgbm").lift),
          found: counts.catch.identified - counts.balanced.identified,
          alarms: counts.catch.falseAlarm - counts.balanced.falseAlarm,
        };
      })
      .catch(error => console.error("Could not load the UCI reflection figures", error))
      .finally(() => { request = null; render(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", render);
})();
