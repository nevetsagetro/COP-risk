/* Artifact-backed Home Credit model mechanics. Home-only; no training or scoring. */
(() => {
  let representation = null;
  let selected = "logistic_regression";
  let phase = 0;
  let guideObserver = null;
  let guideScrollHandler = null;

  const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[character]));
  const isSpanish = () => document.documentElement.lang === "es";
  const copy = () => isSpanish() ? {
    summary: "+ Explicar la mecánica del modelo ajustado",
    summaryNote: "Deep dive opcional basado en artefactos · solo Home Credit",
    title: "¿Cómo convierten los modelos ajustados las variables en un score?",
    intro: "Estas vistas usan el artefacto de representación materializado localmente. Muestran coeficientes factuales, un árbol ajustado representativo y el contrato de capas del MLP; cuando no existe una representación interna, el visual se marca explícitamente como esquema.",
    factual: "Representación factual materializada localmente",
    schematic: "Esquema conceptual · representación interna no materializada",
    direction: "La dirección pertenece al espacio transformado; no es causal ni una regla de decisión.",
    ensemble: "El score completo suma muchos árboles; este árbol es solo una muestra estructural.",
    unavailable: "No hay una representación interna materializada para esta familia.",
    layers: "Capas factuales del MLP · las ponderaciones individuales no se muestran como explicación humana.",
    pulse: "El movimiento representa el flujo hacia delante; no muestra cada peso aprendido.",
    feature: "variable", threshold: "corte", units: "unidades", output: "salida",
    contribution: "0 · contribución combinada", splitYes: "sí", splitNo: "no", subtree: "… subárbol", leaf: "hoja", tree: "árbol", correct: "corrige", combine: "combina", combinedScore: "score combinado",
    guideLabel: "Recorrido de la predicción",
    guide: [["01 · Entradas", "Las variables llegan al modelo como un vector de entradas transformadas."], ["02 · Señales", "Cada familia combina esas entradas de una manera distinta; el esquema no es una decisión de crédito."], ["03 · Cálculo", "La representación muestra la contribución, el árbol o las capas que sí están materializados."], ["04 · Salida", "El resultado es un score académico que sirve para ordenar casos, no una aprobación automática."]],
  } : {
    summary: "+ Explain the fitted model mechanics",
    summaryNote: "Optional artifact-backed deep dive · Home Credit only",
    title: "How do fitted models turn features into a score?",
    intro: "These views use the locally materialized representation artifact. They reveal factual coefficients, a representative fitted tree, and the MLP layer contract; where an internal representation is unavailable, the visual is explicitly schematic.",
    factual: "Factual locally materialized representation",
    schematic: "Conceptual schematic · fitted internals not materialized",
    direction: "The direction belongs to the transformed feature space; it is not causal or a decision rule.",
    ensemble: "The complete score adds many trees; this tree is only a structural sample.",
    unavailable: "No fitted internal representation is materialized for this family.",
    layers: "Factual MLP layers · individual weights are not shown as a human explanation.",
    pulse: "The motion represents forward flow; it does not display every learned weight.",
    feature: "feature", threshold: "split", units: "units", output: "output",
    contribution: "0 · combined contribution", splitYes: "yes", splitNo: "no", subtree: "… subtree", leaf: "leaf", tree: "tree", correct: "correct", combine: "combine", combinedScore: "combined score",
    guideLabel: "Prediction walkthrough",
    guide: [["01 · Inputs", "Variables enter the model as a transformed input vector."], ["02 · Signals", "Each family combines those inputs differently; the schematic is not a credit decision."], ["03 · Calculation", "The representation shows the contribution, tree, or layers that are actually materialized."], ["04 · Output", "The result is an academic score used to rank cases, not an automatic approval."]],
  };

  const modelName = name => ({logistic_regression:"Logistic Regression",lightgbm:"LightGBM",xgboost:"XGBoost",catboost:"CatBoost",mlp:"MLP"}[name] || name);
  const tabButtons = () => [...document.querySelectorAll("[data-mechanics-model]")];
  const setSelected = name => {
    selected = name;
    tabButtons().forEach(button => {
      const active = button.dataset.mechanicsModel === name;
      button.setAttribute("aria-selected", String(active));
      button.classList.toggle("is-active", active);
    });
    renderStage();
  };
  const setPhase = next => {
    const nextPhase = Math.max(0, Math.min(3, Number(next) || 0));
    if (nextPhase === phase) return;
    phase = nextPhase;
    document.querySelectorAll("[data-mechanics-phase]").forEach(button => {
      const active = Number(button.dataset.mechanicsPhase) === phase;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-current", active ? "step" : "false");
    });
    renderStage();
  };
  const badge = (text, factual) => `<span class="home-mechanics-badge ${factual ? "is-factual" : "is-schematic"}">${esc(text)}</span>`;
  const frame = (body, factual, note) => `<div class="home-mechanics-visual">${body}</div><p class="home-artifact-note">${badge(factual ? copy().factual : copy().schematic, factual)} ${esc(note)}</p>`;

  function logisticView(model) {
    const rows = [...(model?.positive || []).slice(0, 5), ...(model?.negative || []).slice(0, 5)];
    const max = Math.max(...rows.map(row => Math.abs(Number(row.coefficient))), 1);
    const bars = rows.map((row, index) => {
      const value = Number(row.coefficient); const width = Math.abs(value) / max * 150; const y = 30 + index * 28; const x = value >= 0 ? 250 : 250 - width; const color = value >= 0 ? "#b45309" : "#2563eb";
      return `<text x="0" y="${y + 4}" class="home-mechanics-label">${esc(row.feature)}</text><line x1="250" y1="${y}" x2="${value >= 0 ? 250 + width : x}" y2="${y}" stroke="${color}" stroke-width="10" stroke-linecap="round"/><text x="${value >= 0 ? 258 + width : x - 8}" y="${y + 4}" text-anchor="${value >= 0 ? "start" : "end"}" class="home-mechanics-value">${value >= 0 ? "+" : ""}${value.toFixed(2)}</text>`;
    }).join("");
    return frame(`<svg class="home-mechanics-svg" viewBox="0 0 620 ${Math.max(190, 50 + rows.length * 28)}" role="img" aria-label="Logistic Regression fitted coefficient directions"><text x="250" y="16" text-anchor="middle" class="home-mechanics-axis">${copy().contribution}</text>${bars}<path d="M250 20V${35 + rows.length * 28}" stroke="#cbd5e1" stroke-dasharray="3 3"/></svg>`, true, model?.interpretation || copy().direction);
  }

  function treeNodes(node, depth, x, y, span, nodes, edges) {
    if (!node || depth > 3) return;
    const isSplit = node.kind === "split";
    nodes.push({node, x, y, depth});
    if (!isSplit) return;
    const childY = y + 66; const leftX = x - span / 2; const rightX = x + span / 2;
    edges.push([x, y + 14, leftX, childY - 14, "yes"], [x, y + 14, rightX, childY - 14, "no"]);
    treeNodes(node.left, depth + 1, leftX, childY, Math.max(48, span / 1.8), nodes, edges);
    treeNodes(node.right, depth + 1, rightX, childY, Math.max(48, span / 1.8), nodes, edges);
  }
  function lightgbmView(model) {
    const nodes = []; const edges = []; treeNodes(model?.representative_tree?.structure, 0, 310, 34, 230, nodes, edges);
    const lines = edges.map(([x1,y1,x2,y2,label]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${(x1+x2)/2}" y="${(y1+y2)/2 - 3}" class="home-mechanics-edge-label">${label === "yes" ? copy().splitYes : copy().splitNo}</text>`).join("");
    const shapes = nodes.map(({node,x,y}) => { const split = node.kind === "split"; const label = split ? `${node.feature} ${node.decision_type} ${Number(node.threshold).toFixed(2)}` : node.kind === "continuation" ? copy().subtree : `${copy().leaf} ${Number(node.leaf_value || 0).toFixed(2)}`; return `<rect x="${x-62}" y="${y-14}" width="124" height="28" rx="7" class="${split ? "home-artifact-tree-split" : "home-artifact-tree-leaf"}"/><text x="${x}" y="${y+4}" text-anchor="middle" class="home-mechanics-node-label">${esc(label.slice(0, 23))}</text>`; }).join("");
    const svg = `<svg class="home-mechanics-svg home-mechanics-tree-svg" viewBox="0 0 620 300" role="img" aria-label="Representative fitted LightGBM tree">${lines}<g class="home-mechanics-tree-lines">${shapes}</g></svg>`;
    return frame(svg, true, model?.representative_tree?.interpretation || copy().ensemble);
  }

  function mlpView(model) {
    const layers = model?.layers || []; const xPositions = layers.map((_, index) => 58 + index * 168); const shapes = []; const edges = [];
    layers.forEach((layer, index) => { const x = xPositions[index]; const count = Math.min(layer.units > 32 ? 6 : Math.max(1, layer.units), 6); const ys = Array.from({length: count}, (_, i) => 54 + i * 34); ys.forEach(y => shapes.push(`<circle cx="${x}" cy="${y}" r="8" class="home-artifact-network-node"/>`)); if (index < layers.length - 1) { const nextCount = Math.min(layers[index+1].units > 32 ? 6 : Math.max(1, layers[index+1].units), 6); ys.forEach(y => Array.from({length: nextCount}, (_, i) => edges.push(`<line x1="${x+9}" y1="${y}" x2="${xPositions[index+1]-9}" y2="${54+i*34}" class="home-artifact-network-edge"/>`))); } });
    const roleLabel = role => ({input:isSpanish() ? "entrada" : "input", hidden:isSpanish() ? "oculta" : "hidden", output:copy().output}[role] || role);
    const labels = layers.map((layer,index) => `<text x="${xPositions[index]}" y="18" text-anchor="middle" class="home-mechanics-axis">${roleLabel(layer.role)}</text><text x="${xPositions[index]}" y="270" text-anchor="middle" class="home-mechanics-value">${layer.units} ${copy().units}</text><text x="${xPositions[index]}" y="286" text-anchor="middle" class="home-mechanics-axis">${esc(layer.activation)}</text>`).join("");
    return frame(`<svg class="home-mechanics-svg home-mechanics-mlp-svg" viewBox="0 0 620 300" role="img" aria-label="Fitted MLP layer architecture"><g>${edges.join("")}</g><g>${shapes.join("")}</g>${labels}<circle class="home-mechanics-pulse" cx="58" cy="54" r="5"/></svg>`, true, `${copy().layers} ${model?.parameter_count ? `${model.parameter_count.toLocaleString()} parameters · best epoch ${model.best_epoch}.` : ""} ${copy().pulse}`);
  }

  function schematicView(name) {
    const title = name === "xgboost" ? (isSpanish() ? "Corrección residual mediante árboles boosted" : "Residual correction across boosted trees") : (isSpanish() ? "Señal categórica mediante árboles boosted" : "Categorical signal through boosted trees");
    const description = name === "xgboost" ? (isSpanish() ? "Los árboles sucesivos se muestran corrigiendo los errores restantes." : "Successive trees are shown correcting remaining errors.") : (isSpanish() ? "Los árboles boosted se muestran combinando señales categóricas y numéricas codificadas." : "Boosted trees are shown combining encoded categorical and numeric signals.");
    const groups = [0,1,2,3].map(index => `<g transform="translate(${30 + index*145} 55)"><rect width="105" height="110" rx="10" class="home-mechanics-schematic-card"/><text x="52" y="22" text-anchor="middle" class="home-mechanics-axis">${copy().tree} ${index+1}</text><path d="M52 35v18M52 53L28 76M52 53l24 23"/><circle cx="52" cy="35" r="7"/><circle cx="28" cy="76" r="7"/><circle cx="76" cy="76" r="7"/><text x="52" y="99" text-anchor="middle" class="home-mechanics-node-label">${name === "xgboost" ? copy().correct : copy().combine}</text></g>`).join("");
    return frame(`<svg class="home-mechanics-svg" viewBox="0 0 620 220" role="img" aria-label="${esc(title)}"><path d="M18 185H600" stroke="#cbd5e1"/>${groups}<path d="M80 185H540" stroke="#7c3aed" stroke-width="3" stroke-dasharray="5 5" class="home-mechanics-flow-line"/><text x="310" y="208" text-anchor="middle" class="home-mechanics-axis">${copy().combinedScore}</text></svg>`, false, `${description} ${copy().unavailable}`);
  }

  function renderStage() {
    const stage = document.querySelector("#home-mechanics-stage"); if (!stage || !representation) return;
    const model = representation.models?.[selected];
    const step = copy().guide[phase];
    stage.dataset.phase = String(phase);
    stage.innerHTML = `<div class="home-mechanics-stage-heading"><span class="eyebrow">${esc(step[0])}</span><h3>${modelName(selected)}</h3><p>${esc(step[1])}</p></div>${selected === "logistic_regression" ? logisticView(model) : selected === "lightgbm" ? lightgbmView(model) : selected === "mlp" ? mlpView(model) : schematicView(selected)}`;
  }

  function renderGuide() {
    const guide = document.querySelector("#home-mechanics-guide");
    if (!guide) return;
    guide.innerHTML = `<p class="home-mechanics-guide-label">${esc(copy().guideLabel)}</p>${copy().guide.map((step, index) => `<button type="button" class="home-mechanics-step${index === phase ? " is-active" : ""}" data-mechanics-phase="${index}" aria-current="${index === phase ? "step" : "false"}"><span>${esc(step[0])}</span><strong>${esc(step[1])}</strong></button>`).join("")}`;
    guide.querySelectorAll("[data-mechanics-phase]").forEach(button => { button.onclick = () => setPhase(button.dataset.mechanicsPhase); });
  }

  function observeGuide() {
    guideObserver?.disconnect();
    if (guideScrollHandler) window.removeEventListener("scroll", guideScrollHandler);
    guideScrollHandler = null;
    const guide = document.querySelector("#home-mechanics-guide");
    if (!guide || !document.querySelector("#home-mechanics-panel")?.open) return;
    const steps = [...guide.querySelectorAll("[data-mechanics-phase]")];
    const updateFromScroll = () => {
      const visible = steps.filter(step => {
        const rect = step.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
      if (!visible.length) return;
      const viewportCenter = window.innerHeight / 2;
      const closest = visible.reduce((current, candidate) => {
        const currentDistance = Math.abs(current.getBoundingClientRect().top + current.getBoundingClientRect().height / 2 - viewportCenter);
        const candidateDistance = Math.abs(candidate.getBoundingClientRect().top + candidate.getBoundingClientRect().height / 2 - viewportCenter);
        return candidateDistance < currentDistance ? candidate : current;
      });
      setPhase(closest.dataset.mechanicsPhase);
    };
    guideScrollHandler = updateFromScroll;
    window.addEventListener("scroll", guideScrollHandler, {passive:true});
    if ("IntersectionObserver" in window) {
      guideObserver = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) updateFromScroll(); }), {rootMargin:"-42% 0px -42% 0px", threshold:.01});
      steps.forEach(step => guideObserver.observe(step));
    }
    updateFromScroll();
  }

  function render(data) {
    representation = data || null;
    const panel = document.querySelector("#home-mechanics-panel"); if (!panel) return;
    const currentCopy = copy();
    panel.querySelector("summary span").textContent = currentCopy.summary;
    panel.querySelector("summary small").textContent = currentCopy.summaryNote;
    panel.querySelector(".home-mechanics-heading h2").textContent = currentCopy.title;
    panel.querySelector(".home-mechanics-heading p").textContent = currentCopy.intro;
    renderGuide();
    tabButtons().forEach(button => { button.onclick = () => setSelected(button.dataset.mechanicsModel); button.onkeydown = event => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); const buttons = tabButtons(); const index = buttons.indexOf(button); buttons[(index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length].focus(); setSelected(buttons[(index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length].dataset.mechanicsModel); } }; });
    panel.ontoggle = () => { if (panel.open) { renderStage(); observeGuide(); } else { guideObserver?.disconnect(); if (guideScrollHandler) window.removeEventListener("scroll", guideScrollHandler); guideScrollHandler = null; } };
    renderStage();
    observeGuide();
  }
  window.CopHomeMechanics = Object.freeze({render});
})();
