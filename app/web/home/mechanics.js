/* Artifact-backed Home Credit model mechanics. Home-only; no training or scoring. */
(() => {
  let representation = null;
  let selected = "logistic_regression";
  let phase = 0;
  let manualPhaseUntil = 0;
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
  const displayFeature = value => {
    const label = String(value ?? "").replace(/^(numeric__|categorical__)/, "");
    return label.length > 35 ? `${label.slice(0, 32)}…` : label;
  };
  const modelCopy = name => {
    const texts = {
      logistic_regression: {
        mechanism: ["Weighted evidence", "Each transformed feature contributes a signed amount. The model adds those contributions before applying the logistic link.", "Weights show direction in the transformed feature space; they are not causal effects."],
        output: "A smooth weighted score ranks applications from lower to higher estimated risk."
      },
      lightgbm: {
        mechanism: ["Many small decision trees", "Each tree makes a set of threshold splits. The fitted ensemble adds their small corrections to form the final score.", "The displayed tree is one factual structural sample; the complete model contains many trees."],
        output: "The ensemble score is the accumulated evidence from many trees, not one business rule."
      },
      xgboost: {
        mechanism: ["Correct the remaining error", "XGBoost starts with a baseline score, measures the remaining error, and adds a new tree whose job is to correct part of that error. The corrections accumulate step by step.", "Conceptual XGBoost flow: the cached artifact does not materialize the fitted tree sequence."],
        output: "XGBoost does not make four independent decisions. It starts with a first estimate, uses each new tree to correct what remains wrong, and adds those corrections into the final score."
      },
      catboost: {
        mechanism: ["Represent categories, then boost", "CatBoost first turns categorical information into a learner-safe representation without treating category names as ordered numbers. Boosted trees then combine that signal with numeric features.", "Conceptual CatBoost flow: the cached artifact does not expose the fitted categorical transformations or tree sequence."],
        output: "The ensemble combines category-aware and numeric patterns into one ranking score."
      },
      mlp: {
        mechanism: ["Transform through hidden layers", "The input vector is repeatedly transformed by learned weights and ReLU activations before the output logit.", "The layer sizes, activation functions and parameter count are factual; individual weights are not shown."],
        output: "The MLP does not use one visible rule. Each layer transforms the representation, ReLU keeps positive activations while suppressing negative ones, and the final neuron emits a logit used to produce the academic score."
      }
    };
    return texts[name] || texts.logistic_regression;
  };
  const tabButtons = () => [...document.querySelectorAll("[data-mechanics-model]")];
  const setSelected = name => {
    selected = name;
    phase = 0;
    tabButtons().forEach(button => {
      const active = button.dataset.mechanicsModel === name;
      button.setAttribute("aria-selected", String(active));
      button.classList.toggle("is-active", active);
    });
    document.querySelectorAll("[data-mechanics-phase]").forEach(button => {
      button.classList.toggle("is-active", Number(button.dataset.mechanicsPhase) === 0);
      button.setAttribute("aria-current", Number(button.dataset.mechanicsPhase) === 0 ? "step" : "false");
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
      const value = Number(row.coefficient); const width = Math.abs(value) / max * 135; const y = 30 + index * 28; const axis = 310; const x = value >= 0 ? axis : axis - width; const color = value >= 0 ? "#b45309" : "#155eef";
      return `<text x="0" y="${y + 4}" class="home-mechanics-label">${esc(displayFeature(row.feature))}</text><line x1="${axis}" y1="${y}" x2="${value >= 0 ? axis + width : x}" y2="${y}" stroke="${color}" stroke-width="10" stroke-linecap="round"/><text x="${value >= 0 ? axis + width + 8 : x - 8}" y="${y + 4}" text-anchor="${value >= 0 ? "start" : "end"}" class="home-mechanics-value">${value >= 0 ? "+" : ""}${value.toFixed(2)}</text>`;
    }).join("");
    return frame(`<svg class="home-mechanics-svg" viewBox="0 0 620 ${Math.max(190, 50 + rows.length * 28)}" role="img" aria-label="Logistic Regression fitted coefficient directions"><text x="310" y="16" text-anchor="middle" class="home-mechanics-axis">${copy().contribution}</text>${bars}<path d="M310 20V${35 + rows.length * 28}" stroke="#cbd5e1" stroke-dasharray="3 3"/></svg>`, true, model?.interpretation || copy().direction);
  }

  function treeNodes(node, depth, x, y, span, nodes, edges) {
    if (!node || depth > 2) return;
    const isSplit = node.kind === "split";
    nodes.push({node, x, y, depth, collapsed: isSplit && depth === 2});
    if (!isSplit || depth === 2) return;
    const childY = y + 66; const leftX = x - span / 2; const rightX = x + span / 2;
    edges.push([x, y + 14, leftX, childY - 14, "yes"], [x, y + 14, rightX, childY - 14, "no"]);
    treeNodes(node.left, depth + 1, leftX, childY, Math.max(48, span / 1.8), nodes, edges);
    treeNodes(node.right, depth + 1, rightX, childY, Math.max(48, span / 1.8), nodes, edges);
  }
  function lightgbmView(model) {
    const nodes = []; const edges = []; treeNodes(model?.representative_tree?.structure, 0, 360, 84, 310, nodes, edges);
    const lines = edges.map(([x1,y1,x2,y2,label]) => { const lx = (x1+x2)/2; const ly = (y1+y2)/2 - 5; const branch = label === "yes" ? copy().splitYes : copy().splitNo; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><g transform="translate(${lx - 12} ${ly - 9})"><rect width="24" height="14" rx="4" class="home-mechanics-edge-label-bg"/><text x="12" y="10" text-anchor="middle" class="home-mechanics-edge-label">${branch}</text></g>`; }).join("");
    const collapsedDetails = [];
    const shapes = nodes.map(({node,x,y,collapsed}) => { const split = node.kind === "split"; const rawFeature = displayFeature(node.feature); const label = split ? `${rawFeature} ${node.decision_type} ${Number(node.threshold).toFixed(2)}` : `${copy().leaf} ${Number(node.leaf_value || 0).toFixed(2)}`; let display = label; if (collapsed) { const code = `S${collapsedDetails.length + 1}`; collapsedDetails.push({code, label}); display = code; } const width = collapsed ? 42 : 146; const textAttrs = collapsed ? "" : 'textLength="126" lengthAdjust="spacingAndGlyphs"'; return `<rect x="${x-width/2}" y="${y-16}" width="${width}" height="32" rx="${collapsed ? 16 : 8}" class="${collapsed ? "home-artifact-tree-collapsed" : split ? "home-artifact-tree-split" : "home-artifact-tree-leaf"}"/><text x="${x}" y="${y+4}" text-anchor="middle" ${textAttrs} class="home-mechanics-tree-node-label">${esc(display)}</text>`; }).join("");
    const detailLegend = collapsedDetails.map((item, index) => `<text x="${index % 2 ? 370 : 24}" y="${270 + Math.floor(index / 2) * 18}" class="home-mechanics-tree-detail">${esc(`${item.code}: ${item.label.length > 37 ? `${item.label.slice(0, 34)}…` : item.label}`)}</text>`).join("");
    const svg = `<svg class="home-mechanics-svg home-mechanics-tree-svg" viewBox="0 0 720 330" role="img" aria-label="Representative fitted LightGBM tree"><text x="360" y="18" text-anchor="middle" class="home-mechanics-axis">one fitted tree · threshold splits route a case to a leaf</text><text x="360" y="38" text-anchor="middle" class="home-mechanics-tree-legend">yes = left branch · no = right branch · S nodes continue below</text><rect x="24" y="50" width="12" height="12" rx="3" class="home-artifact-tree-split"/><text x="42" y="60" class="home-mechanics-axis">split node</text><rect x="112" y="50" width="12" height="12" rx="3" class="home-artifact-tree-leaf"/><text x="130" y="60" class="home-mechanics-axis">leaf output</text>${lines}<g class="home-mechanics-tree-lines">${shapes}</g>${detailLegend}</svg>`;
    return frame(svg, true, "Factual representative tree · the visible path shows two split levels; lower branches are collapsed to keep the fitted structure readable. ");
  }

  function mlpView(model) {
    const layers = model?.layers || []; const xPositions = layers.map((_, index) => 58 + index * 168); const shapes = []; const edges = [];
    layers.forEach((layer, index) => { const x = xPositions[index]; const count = Math.min(layer.units > 32 ? 6 : Math.max(1, layer.units), 6); const ys = Array.from({length: count}, (_, i) => 54 + i * 34); ys.forEach(y => shapes.push(`<circle cx="${x}" cy="${y}" r="8" class="home-artifact-network-node"/>`)); if (index < layers.length - 1) { const nextCount = Math.min(layers[index+1].units > 32 ? 6 : Math.max(1, layers[index+1].units), 6); ys.forEach(y => Array.from({length: nextCount}, (_, i) => edges.push(`<line x1="${x+9}" y1="${y}" x2="${xPositions[index+1]-9}" y2="${54+i*34}" class="home-artifact-network-edge"/>`))); } });
    const roleLabel = role => ({input:isSpanish() ? "entrada" : "input", hidden:isSpanish() ? "oculta" : "hidden", output:copy().output}[role] || role);
    const labels = layers.map((layer,index) => `<text x="${xPositions[index]}" y="18" text-anchor="middle" class="home-mechanics-axis">${roleLabel(layer.role)}</text><text x="${xPositions[index]}" y="270" text-anchor="middle" class="home-mechanics-value">${layer.units} ${copy().units}</text><text x="${xPositions[index]}" y="286" text-anchor="middle" class="home-mechanics-axis">${esc(layer.activation)}</text>`).join("");
    return frame(`<svg class="home-mechanics-svg home-mechanics-mlp-svg" viewBox="0 0 620 300" role="img" aria-label="Fitted MLP layer architecture"><g>${edges.join("")}</g><g>${shapes.join("")}</g>${labels}<circle class="home-mechanics-pulse" cx="58" cy="54" r="5"/></svg>`, true, `${copy().layers} ${model?.parameter_count ? `${model.parameter_count.toLocaleString()} parameters · best epoch ${model.best_epoch} · dropout ${model.dropout}.` : ""} ${copy().pulse}`);
  }

  function modelMechanismView(name) {
    const title = modelCopy(name).mechanism[0];
    if (name === "logistic_regression") {
      const rows = [...(representation.models?.[name]?.positive || []).slice(0, 4), ...(representation.models?.[name]?.negative || []).slice(0, 2)];
      const bars = rows.map((row, index) => {
        const positive = Number(row.coefficient) >= 0; const width = Math.min(92, Math.abs(Number(row.coefficient)) * 42);
        return `<g class="home-mechanics-signal" style="--signal-delay:${index * 90}ms"><text x="10" y="${35 + index * 28}" class="home-mechanics-node-label">${esc(displayFeature(row.feature))}</text><line x1="250" y1="${31 + index * 28}" x2="${positive ? 250 + width : 250 - width}" y2="${31 + index * 28}" class="${positive ? "home-mechanics-positive" : "home-mechanics-negative"}"/><circle cx="${positive ? 250 + width : 250 - width}" cy="${31 + index * 28}" r="4"/></g>`;
      }).join("");
      return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 205" role="img" aria-label="Logistic Regression weighted evidence"><text x="250" y="15" text-anchor="middle" class="home-mechanics-axis">${copy().contribution}</text><line x1="250" y1="20" x2="250" y2="190" class="home-mechanics-zero-line"/>${bars}<path d="M430 105h92" class="home-mechanics-arrow"/><text x="475" y="96" text-anchor="middle" class="home-mechanics-axis">${copy().combinedScore}</text><circle cx="540" cy="105" r="17" class="home-mechanics-output-node"/></svg>`, true, modelCopy(name).mechanism[2]);
    }
    if (name === "mlp") return mlpView(representation.models?.[name]);
    if (name === "lightgbm") {
      const trees = ["Tree 1", "Tree 2", "Tree 3", "many trees"].map((label, index) => `<g class="home-mechanics-boost-step" style="--signal-delay:${index * 150}ms" transform="translate(${8 + index * 150} 48)"><rect width="126" height="105" rx="10" class="home-mechanics-schematic-card"/><text x="63" y="21" text-anchor="middle" class="home-mechanics-axis">${label}</text><path d="M63 34v19M63 53L34 78M63 53l29 25" class="home-mechanics-tree-glyph"/><circle cx="63" cy="34" r="7" class="home-mechanics-step-node"/><circle cx="34" cy="78" r="7" class="home-mechanics-step-node"/><circle cx="92" cy="78" r="7" class="home-mechanics-step-node"/><text x="63" y="98" text-anchor="middle" class="home-mechanics-node-label">${index === 3 ? "ensemble" : "adds correction"}</text></g>`).join("");
      return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 190" role="img" aria-label="LightGBM additive tree ensemble"><text x="310" y="18" text-anchor="middle" class="home-mechanics-axis">one case → several small tree corrections → combined score</text>${trees}<path d="M28 168H592" class="home-mechanics-flow-line"/></svg>`, false, modelCopy(name).mechanism[2]);
    }
    const steps = name === "xgboost" ? [["1", "baseline score", "starting point"], ["2", "measure error", "what remains wrong"], ["3", "add a tree", "correct the error"], ["4", "add corrections", "final score"]] : [["1", "categorical value", "e.g. contract type"], ["2", "safe representation", "category signal"], ["3", "boosted trees", "combine patterns"], ["4", "combined score", "rank cases"]];
    const groups = steps.map(([number, label, sublabel], index) => `<g class="home-mechanics-boost-step" style="--signal-delay:${index * 150}ms" transform="translate(${18 + index * 150} 48)"><rect width="112" height="86" rx="10" class="home-mechanics-schematic-card"/><circle cx="18" cy="18" r="9" class="home-mechanics-step-node"/><text x="18" y="21" text-anchor="middle" class="home-mechanics-step-number">${number}</text><text x="56" y="40" text-anchor="middle" class="home-mechanics-node-label">${esc(label)}</text><text x="56" y="59" text-anchor="middle" class="home-mechanics-axis">${esc(sublabel)}</text>${index < 3 ? `<path d="M82 73h18" class="home-mechanics-arrow"/><path d="M94 67l8 6-8 6" class="home-mechanics-arrow-head"/>` : ""}</g>`).join("");
    return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 180" role="img" aria-label="${esc(title)}"><text x="310" y="18" text-anchor="middle" class="home-mechanics-axis">${esc(title)}</text>${groups}</svg>`, false, modelCopy(name).mechanism[2]);
  }

  function inputView(name) {
    const nodes = [isSpanish() ? "77 variables" : "77 encoded features", modelName(name), isSpanish() ? "score académico" : "academic score"];
    const body = nodes.map((label, index) => `<g class="home-mechanics-input-node" style="--signal-delay:${index * 160}ms" transform="translate(${index * 190 + 25} 65)"><rect width="145" height="58" rx="11" class="home-mechanics-schematic-card"/><text x="72" y="26" text-anchor="middle" class="home-mechanics-node-label">${esc(label)}</text><text x="72" y="43" text-anchor="middle" class="home-mechanics-axis">${index === 0 ? (isSpanish() ? "entrada" : "input") : index === 1 ? (isSpanish() ? "aprende patrones" : "learns patterns") : (isSpanish() ? "ordena casos" : "ranks cases")}</text></g>${index < 2 ? `<path d="M${index * 190 + 170} 94h35" class="home-mechanics-arrow"/><path d="M${index * 190 + 198} 87l9 7-9 7" class="home-mechanics-arrow-head"/>` : ""}`).join("");
    return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 190" role="img" aria-label="Prediction pipeline for ${esc(modelName(name))}">${body}</svg>`, false, isSpanish() ? "Esquema de flujo; no representa cada operación interna del modelo." : "Conceptual flow; it does not show every internal model operation.");
  }

  function outputView(name) {
    const title = `${modelName(name)} · ${copy().combinedScore}`;
    let body = "";
    if (name === "logistic_regression") {
      body = `<path d="M55 142H565" class="home-mechanics-ranking-axis"/><path d="M70 135C155 133 175 117 245 93S370 52 535 42" class="home-mechanics-score-curve"/><circle cx="390" cy="65" r="8" class="home-mechanics-highlight-dot"/><text x="55" y="164" class="home-mechanics-axis">weighted evidence</text><text x="565" y="164" text-anchor="end" class="home-mechanics-axis">higher estimated score</text><text x="390" y="48" text-anchor="middle" class="home-mechanics-output-label">logistic link</text>`;
    } else if (name === "lightgbm") {
      body = `<path d="M48 145H570" class="home-mechanics-ranking-axis"/><path d="M65 124H175V108H285V88H395V63H540" class="home-mechanics-step-curve"/>${[0,1,2,3].map(index => `<circle cx="${120 + index * 110}" cy="${124 - index * 20}" r="7" class="home-mechanics-highlight-dot"/>`).join("")}<text x="55" y="166" class="home-mechanics-axis">tree 1</text><text x="280" y="166" text-anchor="middle" class="home-mechanics-axis">tree corrections accumulate</text><text x="565" y="166" text-anchor="end" class="home-mechanics-axis">ensemble score</text>`;
    } else if (name === "xgboost") {
      body = `<g class="home-mechanics-xgb-output-step" style="--signal-delay:0ms"><rect x="28" y="68" width="130" height="34" rx="8" class="home-mechanics-output-neutral"/><text x="93" y="83" text-anchor="middle" class="home-mechanics-node-label">first estimate</text><text x="93" y="95" text-anchor="middle" class="home-mechanics-axis">baseline</text></g><path d="M168 85h38" class="home-mechanics-arrow"/><g class="home-mechanics-xgb-output-step" style="--signal-delay:180ms"><rect x="214" y="52" width="130" height="66" rx="8" class="home-mechanics-output-error"/><text x="279" y="76" text-anchor="middle" class="home-mechanics-node-label">remaining error</text><rect x="238" y="88" width="82" height="8" rx="4" class="home-mechanics-residual-fill is-error"/><text x="279" y="108" text-anchor="middle" class="home-mechanics-axis">what tree 1 targets</text></g><path d="M354 85h38" class="home-mechanics-arrow"/><g class="home-mechanics-xgb-output-step" style="--signal-delay:360ms"><rect x="400" y="52" width="84" height="66" rx="8" class="home-mechanics-schematic-card"/><text x="442" y="76" text-anchor="middle" class="home-mechanics-node-label">new tree</text><text x="442" y="94" text-anchor="middle" class="home-mechanics-axis">adds a correction</text></g><path d="M494 85h38" class="home-mechanics-arrow"/><g class="home-mechanics-xgb-output-step" style="--signal-delay:540ms"><rect x="540" y="62" width="62" height="46" rx="23" class="home-mechanics-output-node"/><text x="571" y="82" text-anchor="middle" class="home-mechanics-output-node-label">updated</text><text x="571" y="95" text-anchor="middle" class="home-mechanics-output-node-label">score</text></g><text x="310" y="153" text-anchor="middle" class="home-mechanics-axis">new trees repeat this correction loop; the additions accumulate</text>`;
    } else if (name === "mlp") {
      const layers = representation.models?.mlp?.layers || [];
      const labels = layers.length ? layers.map(layer => `${layer.units} ${layer.role}`) : ["77 inputs", "hidden layer", "hidden layer", "output logit"];
      const activations = layers.length ? layers.map(layer => layer.activation) : ["identity", "ReLU", "ReLU", "logit"];
      const cards = labels.map((label, index) => `<g class="home-mechanics-mlp-output-card" style="--signal-delay:${index * 150}ms" transform="translate(${8 + index * 150} 58)"><rect width="126" height="70" rx="10"/><text x="63" y="22" text-anchor="middle" class="home-mechanics-axis">step ${index + 1}</text><text x="63" y="40" text-anchor="middle" class="home-mechanics-node-label">${esc(label)}</text><text x="63" y="57" text-anchor="middle" class="home-mechanics-axis">${esc(activations[index])}</text></g>${index < labels.length - 1 ? `<path d="M${index * 150 + 134} 93h12" class="home-mechanics-arrow"/>` : ""}`).join("");
      const params = representation.models?.mlp?.parameter_count;
      body = `<text x="310" y="40" text-anchor="middle" class="home-mechanics-axis">features → learned transformations → one output logit</text>${cards}<path d="M30 151h560" class="home-mechanics-mlp-output-track"/><circle cx="30" cy="151" r="5" class="home-mechanics-mlp-output-pulse"/><path d="M30 151h70M30 151v-12M100 151v-12M30 151C48 122 72 122 100 151" class="home-mechanics-activation-curve"/><text x="65" y="170" text-anchor="middle" class="home-mechanics-axis">ReLU: max(0, x)</text><text x="310" y="170" text-anchor="middle" class="home-mechanics-axis">${params ? `${params.toLocaleString()} learned parameters` : "learned parameters"}</text><text x="575" y="170" text-anchor="end" class="home-mechanics-axis">score for ranking</text>`;
    } else if (name === "catboost") {
      body = `<g class="home-mechanics-boost-step" style="--signal-delay:0ms"><rect x="45" y="70" width="150" height="55" rx="10" class="home-mechanics-schematic-card"/><text x="120" y="93" text-anchor="middle" class="home-mechanics-node-label">category signal</text><text x="120" y="110" text-anchor="middle" class="home-mechanics-axis">ordered representation</text></g><path d="M205 98h70" class="home-mechanics-arrow"/><g class="home-mechanics-boost-step" style="--signal-delay:180ms"><rect x="280" y="70" width="130" height="55" rx="10" class="home-mechanics-schematic-card"/><text x="345" y="102" text-anchor="middle" class="home-mechanics-node-label">boosted trees</text></g><path d="M420 98h70" class="home-mechanics-arrow"/><circle cx="525" cy="98" r="22" class="home-mechanics-output-node"/><text x="525" y="143" text-anchor="middle" class="home-mechanics-axis">combined score</text>`;
    } else {
      body = `<g class="home-mechanics-network-node"><circle cx="95" cy="96" r="20"/><circle cx="175" cy="72" r="15"/><circle cx="175" cy="120" r="15"/><circle cx="270" cy="96" r="20"/><circle cx="380" cy="96" r="24" class="home-mechanics-highlight-dot"/></g><path d="M115 96h40M190 72l60 18M190 120l60-18M290 96h66" class="home-mechanics-arrow"/><text x="95" y="145" text-anchor="middle" class="home-mechanics-axis">input</text><text x="270" y="145" text-anchor="middle" class="home-mechanics-axis">ReLU transforms</text><text x="380" y="145" text-anchor="middle" class="home-mechanics-axis">output logit</text>`;
    }
    const note = name === "mlp" && representation.models?.mlp?.parameter_count ? `${modelCopy(name).output} Factual architecture: ${representation.models.mlp.layers.map(layer => layer.units).join(" → ")} · ${representation.models.mlp.parameter_count.toLocaleString()} parameters.` : modelCopy(name).output;
    return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 190" role="img" aria-label="${esc(title)}"><text x="310" y="20" text-anchor="middle" class="home-mechanics-axis">${esc(title)}</text>${body}</svg>`, false, note);
  }

  function fittedView(name, model) {
    if (name === "logistic_regression") return logisticView(model);
    if (name === "lightgbm") return lightgbmView(model);
    if (name === "mlp") {
      const layers = model?.layers || [];
      const cards = layers.map((layer, index) => `<g class="home-mechanics-boost-step" style="--signal-delay:${index * 140}ms" transform="translate(${18 + index * 145} 55)"><rect width="112" height="70" rx="10" class="home-mechanics-schematic-card"/><text x="56" y="22" text-anchor="middle" class="home-mechanics-axis">${esc(layer.role)}</text><text x="56" y="43" text-anchor="middle" class="home-mechanics-node-label">${layer.units} units</text><text x="56" y="59" text-anchor="middle" class="home-mechanics-axis">${esc(layer.activation)}</text></g>${index < layers.length - 1 ? `<path d="M${index * 145 + 130} 90h25" class="home-mechanics-arrow"/>` : ""}`).join("");
      return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 180" role="img" aria-label="Fitted MLP layer transformation"><text x="310" y="20" text-anchor="middle" class="home-mechanics-axis">77 inputs → hidden transformations → one output logit</text>${cards}</svg>`, true, `${copy().layers} ${model?.parameter_count ? `${model.parameter_count.toLocaleString()} parameters · ${model.dropout} dropout · best epoch ${model.best_epoch}.` : ""}`);
    }
    if (name === "xgboost") {
      const stages = ["base score", "error remains", "tree correction", "updated score"];
      const cards = stages.map((label, index) => `<g class="home-mechanics-boost-step" style="--signal-delay:${index * 150}ms" transform="translate(${18 + index * 150} 55)"><rect width="112" height="68" rx="10" class="home-mechanics-schematic-card"/><text x="56" y="25" text-anchor="middle" class="home-mechanics-node-label">${label}</text><rect x="20" y="37" width="72" height="8" rx="4" class="home-mechanics-residual-bar ${index === 1 ? "is-error" : ""}"/><rect x="20" y="37" width="${index === 1 ? 43 : 68}" height="8" rx="4" class="home-mechanics-residual-fill"/></g>`).join("");
      return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 180" role="img" aria-label="XGBoost sequential residual corrections"><text x="310" y="20" text-anchor="middle" class="home-mechanics-axis">${copy().correct} · residual error becomes the next target</text>${cards}</svg>`, false, modelCopy(name).mechanism[2]);
    }
    const categories = ["category", "ordered signal", "tree ensemble", "score"];
    const cards = categories.map((label, index) => `<g class="home-mechanics-boost-step" style="--signal-delay:${index * 150}ms" transform="translate(${18 + index * 150} 55)"><rect width="112" height="68" rx="10" class="home-mechanics-schematic-card"/><text x="56" y="26" text-anchor="middle" class="home-mechanics-node-label">${label}</text><circle cx="35" cy="48" r="5" class="home-mechanics-step-node"/><circle cx="56" cy="48" r="5" class="home-mechanics-step-node"/><circle cx="77" cy="48" r="5" class="home-mechanics-step-node"/></g>`).join("");
    return frame(`<svg class="home-mechanics-svg home-mechanics-model-svg" viewBox="0 0 620 180" role="img" aria-label="CatBoost categorical signal transformation"><text x="310" y="20" text-anchor="middle" class="home-mechanics-axis">category-aware representation → boosted trees → score</text>${cards}</svg>`, false, modelCopy(name).mechanism[2]);
  }

  function renderStage() {
    const stage = document.querySelector("#home-mechanics-stage"); if (!stage || !representation) return;
    const model = representation.models?.[selected];
    const step = copy().guide[phase];
    stage.dataset.phase = String(phase);
    const visual = phase === 0 ? inputView(selected) : phase === 1 ? modelMechanismView(selected) : phase === 2 ? fittedView(selected, model) : outputView(selected);
    const stageDescription = phase === 1 ? modelCopy(selected).mechanism[1] : phase === 2 ? modelCopy(selected).mechanism[2] : phase === 3 ? modelCopy(selected).output : step[1];
    stage.innerHTML = `<div class="home-mechanics-stage-heading"><span class="eyebrow">${esc(step[0])}</span><h3>${modelName(selected)}</h3><p>${esc(stageDescription)}</p></div>${visual}`;
  }

  function renderGuide() {
    const guide = document.querySelector("#home-mechanics-guide");
    if (!guide) return;
    guide.innerHTML = `<p class="home-mechanics-guide-label">${esc(copy().guideLabel)}</p>${copy().guide.map((step, index) => `<button type="button" class="home-mechanics-step${index === phase ? " is-active" : ""}" data-mechanics-phase="${index}" aria-current="${index === phase ? "step" : "false"}"><span>${esc(step[0])}</span><strong>${esc(step[1])}</strong></button>`).join("")}`;
    guide.querySelectorAll("[data-mechanics-phase]").forEach(button => { button.onclick = () => { manualPhaseUntil = Date.now() + 1400; setPhase(button.dataset.mechanicsPhase); }; });
  }

  function observeGuide() {
    guideObserver?.disconnect();
    if (guideScrollHandler) window.removeEventListener("scroll", guideScrollHandler);
    guideScrollHandler = null;
    const guide = document.querySelector("#home-mechanics-guide");
    if (!guide || !document.querySelector("#home-mechanics-panel")?.open) return;
    const steps = [...guide.querySelectorAll("[data-mechanics-phase]")];
    const updateFromScroll = () => {
      if (Date.now() < manualPhaseUntil) return;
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
