/* UCI reflection: two findings, then how to use them and what to test next.
   The findings are new to the page and calculated from cached evidence. */
(() => {
  const copy = {
    en: {
      title: "What I learned from building this model",
      first: ["Who to review first", f => `The ranking is sharpest at the top. Among the ${f.narrow}% of clients it rated riskiest, ${f.narrowRight}% missed a payment. Widening the review to ${f.wide}% lowers that to ${f.wideRight}%, so I would always work from the top down.`],
      cost: ["The cost of catching more", f => `The first alerts were worth far more than the last. At Balanced, about 1 in ${f.balancedOneIn} was right. Of the extra alerts needed to reach Catch more, only about 1 in ${f.extraOneIn} was, and each one means contacting a real person.`],
      setting: ["How I'd choose a setting", () => "I would start with people, not with a metric: how many clients the team can contact well, and what an unnecessary call costs a client. The model can order the list, but the team should decide where to stop."],
      next: ["What I'd test next", () => "First, whether the results hold in later months, which this data cannot show, and whether they are fair across customer groups. Then, whether an early call really helps clients pay, because that is the goal."],
      note: "Figures from LightGBM validation results.",
    },
    es: {
      title: "Lo que aprendí al construir este modelo",
      first: ["A quién revisar primero", f => `El orden es más preciso al principio. Entre el ${f.narrow}% de clientes con mayor riesgo estimado, el ${f.narrowRight}% no pagó. Si se amplía la revisión al ${f.wide}%, baja al ${f.wideRight}%, así que siempre empezaría por arriba.`],
      cost: ["El coste de detectar más", f => `Las primeras alertas valieron mucho más que las últimas. En Equilibrado acertó cerca de 1 de cada ${f.balancedOneIn}. De las alertas extra para llegar a Detectar más, solo cerca de 1 de cada ${f.extraOneIn}, y cada una supone contactar a una persona.`],
      setting: ["Cómo elegiría un ajuste", () => "Empezaría por las personas, no por una métrica: a cuántos clientes puede atender bien el equipo y qué le cuesta a un cliente una llamada innecesaria. El modelo puede ordenar la lista, pero el equipo debe decidir dónde parar."],
      next: ["Qué probaría después", () => "Primero, si los resultados se mantienen en meses posteriores, algo que estos datos no pueden mostrar, y si son justos entre grupos de clientes. Después, si una llamada temprana ayuda de verdad a pagar, que es el objetivo."],
      note: "Cifras de los resultados de validación de LightGBM.",
    },
  };
  const NARROW = 0.05;
  const WIDE = 0.3;
  let figures = null;
  let request = null;

  function render() {
    const text = copy[document.documentElement.lang === "es" ? "es" : "en"];
    const set = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value; };
    set("#uci-reflection-title", text.title);
    ["first", "cost", "setting", "next"].forEach(name => {
      const [title, body] = text[name];
      set(`[data-lesson="${name}"] h3`, title);
      if (figures || !body.length) set(`[data-lesson="${name}"] p`, body(figures));
    });
    set("#uci-reflection-note", text.note);
    // Without evidence there are no findings to state.
    document.querySelectorAll("[data-findings]").forEach(element => { element.hidden = !figures; });
  }

  /* How many alerts it takes to be right once. */
  const oneIn = ({found, alarms}) => Math.round((found + alarms) / found);

  function load() {
    if (figures || request) return;
    const policy = capacity => CopRuntime.api(`/api/policy-capacity?capacity=${capacity.toFixed(2)}`)
      .then(data => data.models.find(item => item.model === "lightgbm"));
    request = Promise.all([policy(NARROW), policy(WIDE), CopRuntime.api("/api/threshold-sweep?model=lightgbm")])
      .then(([narrow, wide, sweep]) => {
        const {catch: more, balanced} = CopUciClientGroups.scenarioRows(sweep);
        const percent = value => Math.round(Number(value) * 100);
        figures = {
          narrow: percent(narrow.capacity), narrowRight: percent(narrow.precision_at_capacity),
          wide: percent(wide.capacity), wideRight: percent(wide.precision_at_capacity),
          balancedOneIn: oneIn({found: balanced.true_positives, alarms: balanced.false_positives}),
          extraOneIn: oneIn({found: more.true_positives - balanced.true_positives, alarms: more.false_positives - balanced.false_positives}),
        };
      })
      .catch(error => console.error("Could not load the UCI reflection figures", error))
      .finally(() => { request = null; render(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", render);
})();
