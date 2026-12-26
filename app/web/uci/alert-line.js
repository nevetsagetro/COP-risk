/* UCI decision story: "How cautious would you be?"

   100 dots stand for 100 credit card clients, ordered from higher to lower
   predicted risk. They never move. Only the alert line moves; the state of a
   dot follows from the side of the line it is on and from what happened.

   Counts come from the cached LightGBM threshold sweep (validation), scaled to
   100. The order of the dots inside each group is illustrative.

   Pure parts: perHundred (counts) · difference (what a switch changes) ·
   placeClients (order) · layout (positions). The component below draws them and
   plays one demonstration: intro, three scenarios, back to Balanced, stop. */
(() => {
  const COUNT = 100;
  const ORDER_SEED = 20261226;
  const CELL = 44;
  const RADIUS = 16;
  const GAP = 30; // room for the alert line between two groups
  const SCENARIOS = ["catch", "balanced", "selective"];
  const MOVE_SECONDS = 1; // the line moves
  const EMPHASIS_SECONDS = 1.8; // the dots that changed stand out
  /* One demonstration. The intro stages come first; the last step has no end. */
  const DEMONSTRATION = [
    {stage: "dots", seconds: 2.6},
    {stage: "outlined", seconds: 3.4},
    {stage: "classify", scenario: "balanced", seconds: 2.8},
    {stage: "scenario", scenario: "balanced", seconds: 6},
    {stage: "scenario", scenario: "catch", seconds: 7.5},
    {stage: "scenario", scenario: "selective", seconds: 7.5},
    {stage: "scenario", scenario: "balanced", seconds: 0},
  ];
  const STATES = ["identified", "falseAlarm", "missed", "leftAlone"];

  const copy = {
    en: {
      title: "How cautious would you be?",
      intro: missed => `Imagine you're reviewing 100 credit card clients. ${missed} will miss their next payment. Can you identify them without unnecessarily flagging everyone else?`,
      subtitle: "One dot represents one client.",
      choose: "Choose how cautious to be",
      scenarios: {catch: "Catch more", balanced: "Balanced", selective: "Be selective"},
      line: "Alert line",
      flagged: "← Higher risk · flagged",
      unflagged: "Lower risk · not flagged →",
      states: {
        identified: "Correctly identified a missed payment",
        falseAlarm: "Flagged, but paid on time",
        missed: "Missed payment we overlooked",
        leftAlone: "Correctly left unflagged",
      },
      counters: {identified: "Correctly identified", falseAlarm: "False alarms", missed: "Missed"},
      headline: (found, total) => `${found} of ${total} missed payments identified.`,
      takeaway: {
        catch: c => `We catch almost every missed payment, but ${c.falseAlarm} clients are flagged unnecessarily.`,
        balanced: c => c.identified === c.falseAlarm
          ? `We identify ${c.identified} missed payments, with one false alarm for every correct alert.`
          : `We identify ${c.identified} missed payments, with ${c.falseAlarm} false alarms.`,
        selective: c => `We reduce false alarms to just ${c.falseAlarm}, but overlook ${c.missed} missed payments.`,
      },
      stages: {
        dots: () => "Here are 100 card clients.",
        outlined: total => `${total} missed their next payment.`,
        classify: () => "Let's see how many the model can identify.",
      },
      more: (found, alarms) => `Finding ${found} additional missed payments requires ${alarms} additional false alarms.`,
      fewer: (found, alarms) => `Avoiding ${alarms} false alarms means overlooking ${found} more missed payments.`,
      pause: "Pause animation",
      play: "Play animation",
      replay: "Replay animation",
      picture: (name, c) => `100 clients ordered from higher to lower predicted risk. ${name}: ${c.identified} correctly identified, ${c.falseAlarm} false alarms, ${c.missed} missed, ${c.leftAlone} correctly left unflagged.`,
      note: "Real validation results from the LightGBM model, scaled to 100 clients. The order within each group is illustrative.",
      lessonTitle: "Why there's no perfect setting",
      lesson: "Catching more missed payments also means flagging more people who would have paid on time. Choosing the right balance is a human decision.",
      loading: "Loading saved results…",
      unavailable: "The saved results could not be loaded. Reload the page to try again.",
    },
    es: {
      title: "¿Cuánta cautela tendrías?",
      intro: missed => `Imagina que revisas 100 clientes de tarjeta de crédito. ${missed} no harán su próximo pago. ¿Puedes identificarlos sin señalar innecesariamente a los demás?`,
      subtitle: "Un punto representa a un cliente.",
      choose: "Elige cuánta cautela tener",
      scenarios: {catch: "Detectar más", balanced: "Equilibrado", selective: "Ser selectivo"},
      line: "Línea de alerta",
      flagged: "← Mayor riesgo · con alerta",
      unflagged: "Menor riesgo · sin alerta →",
      states: {
        identified: "Impago identificado correctamente",
        falseAlarm: "Con alerta, pero pagó a tiempo",
        missed: "Impago que se nos escapó",
        leftAlone: "Sin alerta, correctamente",
      },
      counters: {identified: "Bien identificados", falseAlarm: "Falsas alarmas", missed: "No detectados"},
      headline: (found, total) => `${found} de ${total} impagos identificados.`,
      takeaway: {
        catch: c => `Detectamos casi todos los impagos, pero ${c.falseAlarm} clientes reciben una alerta innecesaria.`,
        balanced: c => c.identified === c.falseAlarm
          ? `Identificamos ${c.identified} impagos, con una falsa alarma por cada alerta correcta.`
          : `Identificamos ${c.identified} impagos, con ${c.falseAlarm} falsas alarmas.`,
        selective: c => `Reducimos las falsas alarmas a solo ${c.falseAlarm}, pero se nos escapan ${c.missed} impagos.`,
      },
      stages: {
        dots: () => "Estos son 100 clientes de tarjeta.",
        outlined: total => `${total} no hicieron su siguiente pago.`,
        classify: () => "Veamos a cuántos puede identificar el modelo.",
      },
      more: (found, alarms) => `Encontrar ${found} impagos más exige ${alarms} falsas alarmas adicionales.`,
      fewer: (found, alarms) => `Evitar ${alarms} falsas alarmas significa que se nos escapan ${found} impagos más.`,
      pause: "Pausar animación",
      play: "Reproducir animación",
      replay: "Repetir animación",
      picture: (name, c) => `100 clientes ordenados de mayor a menor riesgo estimado. ${name}: ${c.identified} bien identificados, ${c.falseAlarm} falsas alarmas, ${c.missed} no detectados, ${c.leftAlone} correctamente sin alerta.`,
      note: "Resultados reales de validación del modelo LightGBM, escalados a 100 clientes. El orden dentro de cada grupo es ilustrativo.",
      lessonTitle: "Por qué no existe un ajuste perfecto",
      lesson: "Detectar más impagos también significa señalar a más personas que habrían pagado a tiempo. Elegir el equilibrio adecuado es una decisión humana.",
      loading: "Cargando los resultados guardados…",
      unavailable: "No se pudieron cargar los resultados guardados. Recarga la página para intentarlo de nuevo.",
    },
  };

  // ---------- Counts ----------
  /* Scales one sweep row to 100 clients. Largest remainder rounding keeps the
     four counts adding up to exactly 100. */
  function perHundred(row) {
    const raw = [row.true_positives, row.false_positives, row.false_negatives, row.true_negatives].map(Number);
    const total = raw.reduce((sum, value) => sum + value, 0);
    const exact = raw.map(value => value / total * COUNT);
    const counts = exact.map(Math.floor);
    const byRemainder = exact.map((value, index) => ({index, rest: value - counts[index]})).sort((a, b) => b.rest - a.rest || a.index - b.index);
    const left = COUNT - counts.reduce((sum, value) => sum + value, 0);
    byRemainder.slice(0, left).forEach(({index}) => { counts[index] += 1; });
    return Object.fromEntries(STATES.map((state, index) => [state, counts[index]]));
  }

  function scenarioCounts(sweep) {
    const at = threshold => sweep.points.reduce((best, row) => Math.abs(row.threshold - threshold) < Math.abs(best.threshold - threshold) ? row : best);
    return {catch: perHundred(at(0.1)), balanced: perHundred(sweep.best_f1), selective: perHundred(at(0.5))};
  }

  /* What changes when moving from one scenario to another. */
  const difference = (from, to) => Object.fromEntries(STATES.map(state => [state, to[state] - from[state]]));

  // ---------- Order ----------
  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Four groups of clients, from higher to lower risk. Group edges are the
     three line positions, so one fixed order is right for every scenario.
     Returns groups of booleans: true = missed the payment. */
  function placeClients(counts) {
    const edges = ["selective", "balanced", "catch"].map(name => ({size: counts[name].identified + counts[name].falseAlarm, missed: counts[name].identified}));
    edges.push({size: COUNT, missed: counts.balanced.identified + counts.balanced.missed});
    const random = seededRandom(ORDER_SEED);
    let previous = {size: 0, missed: 0};
    return edges.map(edge => {
      const size = edge.size - previous.size;
      const missed = edge.missed - previous.missed;
      if (size < 0 || missed < 0 || missed > size) throw new Error("The saved scenarios are not nested");
      previous = edge;
      const group = Array.from({length: size}, (_, index) => index < missed);
      for (let i = size - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [group[i], group[j]] = [group[j], group[i]];
      }
      return group;
    });
  }

  // ---------- Positions ----------
  /* Each group fills its own columns, so the alert line is always straight. */
  function layout(groups, rows) {
    const dots = [];
    const edges = [];
    let left = GAP;
    groups.forEach(group => {
      const columns = Math.ceil(group.length / rows);
      let index = 0;
      for (let column = 0; column < columns; column += 1) {
        const size = Math.floor(group.length / columns) + (column < group.length % columns ? 1 : 0);
        for (let row = 0; row < size; row += 1) {
          dots.push({x: left + CELL * (column + 0.5), y: CELL * (row + 0.5 + (rows - size) / 2), missedPayment: group[index]});
          index += 1;
        }
      }
      left += columns * CELL;
      edges.push(left + GAP / 2);
      left += GAP;
    });
    return {dots, lines: {start: GAP / 2, selective: edges[0], balanced: edges[1], catch: edges[2]}, width: left, height: rows * CELL};
  }

  const easeInOut = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const stateOf = (dot, lineX) => dot.x < lineX ? (dot.missedPayment ? "identified" : "falseAlarm") : (dot.missedPayment ? "missed" : "leftAlone");

  /* Flagged dots are filled and the others are hollow; each state also has its
     own symbol, so colour is never the only cue. */
  const SYMBOLS = '<path class="al-mark al-mark-identified" d="M-7 .5l4.5 4.5 9-10"/><path class="al-mark al-mark-falseAlarm" d="M0-8v9M0 6.5v.5"/><path class="al-mark al-mark-missed" d="M-5.5-5.5l11 11M5.5-5.5l-11 11"/>';
  const symbol = state => `<svg class="al-key" viewBox="-18 -18 36 36" width="22" height="22" aria-hidden="true"><g class="al-dot" data-state="${state}"><circle r="${RADIUS}"/>${SYMBOLS}</g></svg>`;

  // ---------- Component ----------
  class AlertLine {
    constructor(root, counts) {
      this.root = root;
      this.counts = counts;
      this.groups = placeClients(counts);
      this.scenario = "balanced";
      this.stage = "scenario"; // dots → outlined → classify → scenario
      this.revealed = true; // clients below the line are classified too
      this.change = null; // counts that changed in the last switch
      this.demo = null; // {index, elapsed} while the demonstration plays
      this.move = null; // {from, to, elapsed} while the line moves
      this.emphasis = 0; // seconds left highlighting the changed dots
      this.paused = false;
      this.inView = false;
      this.frameId = null;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.narrow = window.matchMedia("(max-width: 640px)");
      this.build();
      this.arrange();
      this.applyCopy();
      this.narrow.addEventListener("change", () => this.arrange());
      document.addEventListener("cop-language-change", () => this.applyCopy());
      document.addEventListener("visibilitychange", () => this.sync());
      this.reducedMotion.addEventListener("change", event => { if (event.matches) this.settle(); });
      if (window.IntersectionObserver) {
        // The demonstration waits until the dots are on screen, and pauses off it.
        new IntersectionObserver(entries => { this.inView = entries[entries.length - 1].isIntersecting; this.sync(); }, {threshold: 0.4}).observe(this.find(".al-stage"));
        if (!this.reducedMotion.matches) this.play();
      }
    }

    text() { return copy[document.documentElement.lang === "es" ? "es" : "en"]; }
    find(selector) { return this.root.querySelector(selector); }

    build() {
      this.root.innerHTML = `
        <div class="al-choices" role="group">${SCENARIOS.map(name => `<button type="button" class="al-choice" data-scenario="${name}" aria-pressed="false"></button>`).join("")}</div>
        <div class="al-stage">
          <svg class="al-svg" role="img"><rect class="al-zone" x="0" y="0"></rect><g class="al-dots"></g><line class="al-line"></line></svg>
          <span class="al-line-label" aria-hidden="true"></span>
        </div>
        <div class="al-axis" aria-hidden="true"><span class="al-flagged"></span><span class="al-unflagged"></span></div>
        <ul class="al-legend">${STATES.map(state => `<li>${symbol(state)}<span data-legend="${state}"></span></li>`).join("")}</ul>
        <dl class="al-counters">${STATES.slice(0, 3).map(state => `<div data-counter="${state}"><dt></dt><dd><b></b><span class="al-delta" aria-hidden="true"></span></dd></div>`).join("")}</dl>
        <div class="al-takeaway"><b class="al-headline"></b><p class="al-sentence"></p><p class="al-compare"></p></div>
        <p class="visually-hidden al-status" role="status"></p>
        <div class="al-footer">
          <div class="al-controls"><button type="button" class="rda-button" data-al="toggle"></button><button type="button" class="rda-button" data-al="replay"></button></div>
          <p class="al-note"></p>
        </div>`;
      this.svg = this.find(".al-svg");
      this.buttons = [...this.root.querySelectorAll("[data-scenario]")];
      this.buttons.forEach(button => button.addEventListener("click", () => this.choose(button.dataset.scenario)));
      this.toggleButton = this.find('[data-al="toggle"]');
      this.replayButton = this.find('[data-al="replay"]');
      this.toggleButton.addEventListener("click", () => { this.paused = !this.paused; this.renderControls(); this.sync(); });
      this.replayButton.addEventListener("click", () => this.play());
    }

    /* Rebuilds the drawing for the current width: 5 rows, or 10 on a phone. */
    arrange() {
      this.plan = layout(this.groups, this.narrow.matches ? 10 : 5);
      const {dots, width, height} = this.plan;
      this.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      this.find(".al-zone").setAttribute("height", height);
      this.find(".al-dots").innerHTML = dots.map(dot => `<g transform="translate(${dot.x} ${dot.y})"><g class="al-dot"><circle r="${RADIUS}"/>${SYMBOLS}</g></g>`).join("");
      this.dotElements = [...this.root.querySelectorAll(".al-dots .al-dot")];
      const line = this.find(".al-line");
      line.setAttribute("y1", 0);
      line.setAttribute("y2", height);
      this.move = null;
      this.highlight(null); // the dots are new, so none is "changing" any more
      if (this.stage === "scenario" || this.stage === "classify") this.revealed = true;
      this.moveLine(this.isIntro() ? this.plan.lines.start : this.plan.lines[this.scenario]);
    }

    isIntro() { return this.stage === "dots" || this.stage === "outlined"; }

    /* During the intro, clients are neutral, then outlined if they missed the
       payment; the line classifies them from left to right. */
    displayState(dot, x) {
      if (!this.isIntro() && (this.revealed || dot.x < x)) return stateOf(dot, x);
      return this.stage !== "dots" && dot.missedPayment ? "outlined" : "neutral";
    }

    /* The only thing that changes the picture: everything follows the line. */
    moveLine(x) {
      this.lineX = x;
      const line = this.find(".al-line");
      line.setAttribute("x1", x);
      line.setAttribute("x2", x);
      this.find(".al-zone").setAttribute("width", x);
      this.find(".al-line-label").style.left = `${x / this.plan.width * 100}%`;
      const shown = Object.fromEntries(STATES.map(state => [state, 0]));
      this.plan.dots.forEach((dot, index) => {
        const state = this.displayState(dot, x);
        shown[state] += 1;
        if (this.dotElements[index].dataset.state !== state) this.dotElements[index].dataset.state = state;
      });
      STATES.slice(0, 3).forEach(state => { this.find(`[data-counter="${state}"] b`).textContent = this.isIntro() || (state === "missed" && !this.revealed) ? "–" : shown[state]; });
    }

    // ---------- Scenarios ----------
    /* Shows a stage. The change is measured from the scenario on screen before,
       so quick clicks can never leave a wrong comparison. */
    show({stage, scenario = "balanced"}, animate) {
      const from = this.stage === "scenario" ? this.scenario : null;
      if (stage === "scenario" && from && from !== scenario) this.change = difference(this.counts[from], this.counts[scenario]);
      else if (stage !== "scenario" || !from) this.change = null;
      this.stage = stage;
      this.scenario = scenario;
      if (this.isIntro()) {
        this.revealed = false;
        this.move = null;
        this.highlight(null);
        this.moveLine(this.plan.lines.start);
      } else {
        const target = this.plan.lines[scenario];
        if (animate && this.lineX !== target) {
          this.move = {from: this.lineX, to: target, elapsed: 0};
          this.highlight(this.revealed ? [Math.min(this.lineX, target), Math.max(this.lineX, target)] : null);
        } else {
          this.move = null;
          this.highlight(null);
          this.revealed = true;
          this.moveLine(target);
        }
      }
      this.render();
      this.sync();
    }

    /* Emphasises only the clients whose classification changes. */
    highlight(range) {
      this.emphasis = range ? EMPHASIS_SECONDS : 0;
      this.root.classList.toggle("is-shifting", Boolean(range));
      this.plan.dots.forEach((dot, index) => this.dotElements[index].classList.toggle("is-changing", Boolean(range) && dot.x > range[0] && dot.x < range[1]));
    }

    choose(name) {
      this.endDemonstration();
      if (this.stage !== "scenario" || this.scenario !== name) this.show({stage: "scenario", scenario: name}, !this.reducedMotion.matches);
      this.find(".al-status").textContent = [".al-headline", ".al-sentence", ".al-compare"].map(part => this.find(part).textContent).join(" ").trim();
    }

    // ---------- Demonstration ----------
    /* Replay is an explicit request, so it also plays with reduced motion. */
    play() {
      this.demo = {index: 0, elapsed: 0};
      this.paused = false;
      this.find(".al-status").textContent = "";
      this.show(DEMONSTRATION[0], false);
      this.renderControls();
    }
    endDemonstration() {
      this.demo = null;
      this.paused = false;
      this.renderControls();
      this.sync(); // a line stopped halfway must still reach its scenario
    }
    settle() {
      this.endDemonstration();
      this.show({stage: "scenario", scenario: this.scenario}, false);
    }
    advance() {
      const index = this.demo.index + 1;
      this.demo = {index, elapsed: 0};
      this.show(DEMONSTRATION[index], true);
      if (index === DEMONSTRATION.length - 1) this.endDemonstration();
    }

    // ---------- Clock ----------
    shouldRun() {
      return !this.paused && !document.hidden && (this.demo ? this.inView : Boolean(this.move) || this.emphasis > 0);
    }
    sync() {
      if (this.shouldRun() && this.frameId === null) {
        this.last = null;
        this.frameId = requestAnimationFrame(now => this.tick(now));
      } else if (!this.shouldRun() && this.frameId !== null) {
        cancelAnimationFrame(this.frameId);
        this.frameId = null;
      }
    }
    tick(now) {
      this.frameId = null;
      const seconds = this.last === null ? 0 : Math.min((now - this.last) / 1000, 0.1);
      const last = now;
      if (this.move) {
        this.move.elapsed += seconds;
        const {from, to, elapsed} = this.move;
        if (elapsed >= MOVE_SECONDS) {
          this.move = null;
          this.revealed = true;
          this.moveLine(to);
        } else this.moveLine(from + (to - from) * easeInOut(elapsed / MOVE_SECONDS));
      }
      if (this.emphasis > 0) {
        this.emphasis -= seconds;
        if (this.emphasis <= 0) this.highlight(null);
      }
      if (this.demo) {
        this.demo.elapsed += seconds;
        if (this.demo.elapsed >= DEMONSTRATION[this.demo.index].seconds) this.advance();
      }
      this.sync();
      this.last = last;
    }

    // ---------- Text ----------
    render() {
      const text = this.text();
      const counts = this.counts[this.scenario];
      const total = counts.identified + counts.missed;
      const story = this.stage !== "scenario";
      this.root.classList.toggle("is-intro", this.isIntro());
      this.buttons.forEach(button => button.setAttribute("aria-pressed", String(!story && button.dataset.scenario === this.scenario)));
      this.find(".al-headline").textContent = story ? text.stages[this.stage](total) : text.headline(counts.identified, total);
      this.find(".al-sentence").textContent = story ? "" : text.takeaway[this.scenario](counts);
      this.find(".al-compare").textContent = !this.change ? "" : this.change.identified > 0
        ? text.more(this.change.identified, this.change.falseAlarm)
        : text.fewer(-this.change.identified, -this.change.falseAlarm);
      STATES.slice(0, 3).forEach(state => {
        const value = this.change?.[state];
        const delta = document.createElement("span");
        delta.className = "al-delta";
        delta.setAttribute("aria-hidden", "true");
        delta.textContent = value ? `${value > 0 ? "↑" : "↓"} ${Math.abs(value)}` : "";
        // A new element restarts the fade-out.
        this.find(`[data-counter="${state}"] .al-delta`).replaceWith(delta);
      });
      this.svg.setAttribute("aria-label", story ? text.stages[this.stage](total) : text.picture(text.scenarios[this.scenario], counts));
    }

    renderControls() {
      const text = this.text();
      const label = (button, name, icon) => {
        button.setAttribute("aria-label", name);
        button.title = name;
        button.innerHTML = CopIcons.icon(icon, {size: 16});
      };
      label(this.toggleButton, this.paused ? text.play : text.pause, this.paused ? "play" : "pause");
      label(this.replayButton, text.replay, "rotate-ccw");
      if (!this.demo && document.activeElement === this.toggleButton) this.replayButton.focus();
      this.toggleButton.hidden = !this.demo;
    }

    applyCopy() {
      const text = this.text();
      this.find(".al-choices").setAttribute("aria-label", text.choose);
      this.buttons.forEach(button => { button.textContent = text.scenarios[button.dataset.scenario]; });
      this.find(".al-line-label").textContent = text.line;
      this.find(".al-flagged").textContent = text.flagged;
      this.find(".al-unflagged").textContent = text.unflagged;
      STATES.forEach(state => { this.find(`[data-legend="${state}"]`).textContent = text.states[state]; });
      STATES.slice(0, 3).forEach(state => { this.find(`[data-counter="${state}"] dt`).textContent = text.counters[state]; });
      this.find(".al-note").textContent = text.note;
      this.find(".al-status").textContent = "";
      this.render();
      this.renderControls();
    }
  }

  // ---------- Page text and loading ----------
  let component = null;
  let request = null;
  let failed = false;

  function applyPageCopy() {
    const text = copy[document.documentElement.lang === "es" ? "es" : "en"];
    const set = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value; };
    set("#uci-decision-title", text.title);
    set("#uci-decision-subtitle", text.subtitle);
    set("#uci-lesson-title", text.lessonTitle);
    set("#uci-lesson-text", text.lesson);
    if (component) {
      const {identified, missed} = component.counts.balanced;
      set("#uci-decision-intro", text.intro(identified + missed));
    } else set("#uci-alert-line", failed ? text.unavailable : text.loading);
  }

  function load() {
    const root = document.querySelector("#uci-alert-line");
    if (!root || component || request) return;
    request = CopRuntime.api("/api/threshold-sweep?model=lightgbm")
      .then(sweep => { component = new AlertLine(root, scenarioCounts(sweep)); failed = false; })
      .catch(error => { failed = true; console.error("Could not load the UCI alert line", error); })
      .finally(() => { request = null; applyPageCopy(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", applyPageCopy);
  window.CopUciAlertLine = Object.freeze({perHundred, scenarioCounts, difference, placeClients, layout, stateOf});
})();
