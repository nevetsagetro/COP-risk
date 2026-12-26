/* UCI story: "What happens when we flag more clients?"

   Two permanent groups of dots: the clients who missed a payment and those who
   paid on time. A dot is coloured when the model flags that client: green is a
   missed payment identified, amber is an unnecessary alert. Dots never move.

   Counts come from the cached LightGBM validation sweep, scaled to 100. Dots
   and numbers are both drawn from one value (`lit`), so they cannot disagree. */
(() => {
  const COUNT = 100;
  const SCENARIOS = ["catch", "balanced", "selective"];
  const CHANGE_SECONDS = 0.8;
  const SCENARIO_SECONDS = 4;
  /* One demonstration; it stops on the last scenario. */
  const DEMONSTRATION = ["balanced", "catch", "selective", "balanced"];

  const copy = {
    en: {
      title: "What happens when we flag more clients?",
      context: "Imagine a bank wants to offer early support to customers who may struggle with their next payment. Contacting too few means overlooking people who need help. Contacting too many means raising unnecessary concerns.",
      guide: "Each dot represents one client. Colored dots show who the model flags.",
      flagged: "of 100 clients flagged",
      choose: "How many clients to flag",
      scenarios: {catch: "Catch more", balanced: "Balanced", selective: "Be selective"},
      groups: {identified: "Missed a payment", falseAlarm: "Paid on time"},
      counts: {identified: total => `of ${total} identified`, falseAlarm: total => `of ${total} flagged unnecessarily`},
      takeaway: {
        balanced: c => c.identified === c.falseAlarm
          ? `Half of the ${c.identified + c.falseAlarm} alerts correctly identified a missed payment.`
          : `${c.identified} of the ${c.identified + c.falseAlarm} alerts correctly identified a missed payment.`,
        catch: (c, balanced) => `Finding ${c.identified - balanced.identified} more missed payments than Balanced means ${c.falseAlarm - balanced.falseAlarm} additional false alarms.`,
        selective: c => `Only ${c.falseAlarm} false alarms, but ${c.missed} of the ${c.identified + c.missed} missed payments go undetected.`,
      },
      note: "LightGBM validation results, scaled to 100 clients.",
      pause: "Pause animation",
      play: "Play animation",
      replay: "Replay animation",
      loading: "Loading saved results…",
      unavailable: "The saved results could not be loaded. Reload the page to try again.",
    },
    es: {
      title: "¿Qué pasa cuando alertamos sobre más clientes?",
      context: "Imagina que un banco quiere ofrecer apoyo temprano a clientes que podrían tener dificultades con su próximo pago. Contactar a muy pocos deja fuera a personas que necesitan ayuda. Contactar a demasiados genera preocupaciones innecesarias.",
      guide: "Cada punto representa a un cliente. Los puntos de color muestran a quién alerta el modelo.",
      flagged: "de 100 clientes con alerta",
      choose: "Sobre cuántos clientes alertar",
      scenarios: {catch: "Detectar más", balanced: "Equilibrado", selective: "Ser selectivo"},
      groups: {identified: "No pagaron", falseAlarm: "Pagaron a tiempo"},
      counts: {identified: total => `de ${total} identificados`, falseAlarm: total => `de ${total} con alerta innecesaria`},
      takeaway: {
        balanced: c => c.identified === c.falseAlarm
          ? `La mitad de las ${c.identified + c.falseAlarm} alertas identificaron correctamente un impago.`
          : `${c.identified} de las ${c.identified + c.falseAlarm} alertas identificaron correctamente un impago.`,
        catch: (c, balanced) => `Encontrar ${c.identified - balanced.identified} impagos más que en Equilibrado supone ${c.falseAlarm - balanced.falseAlarm} falsas alarmas adicionales.`,
        selective: c => `Solo ${c.falseAlarm} falsas alarmas, pero ${c.missed} de los ${c.identified + c.missed} impagos pasan desapercibidos.`,
      },
      note: "Resultados de validación de LightGBM, escalados a 100 clientes.",
      pause: "Pausar animación",
      play: "Reproducir animación",
      replay: "Repetir animación",
      loading: "Cargando los resultados guardados…",
      unavailable: "No se pudieron cargar los resultados guardados. Recarga la página para intentarlo de nuevo.",
    },
  };
  const language = () => copy[document.documentElement.lang === "es" ? "es" : "en"];

  // ---------- Counts ----------
  /* Scales one sweep row to 100 clients. Largest remainder rounding keeps the
     four counts adding up to exactly 100. */
  function perHundred(row) {
    const raw = [row.true_positives, row.false_positives, row.false_negatives, row.true_negatives].map(Number);
    const total = raw.reduce((sum, value) => sum + value, 0);
    const exact = raw.map(value => value / total * COUNT);
    const counts = exact.map(Math.floor);
    const byRemainder = exact.map((value, index) => ({index, rest: value - counts[index]})).sort((a, b) => b.rest - a.rest || a.index - b.index);
    byRemainder.slice(0, COUNT - counts.reduce((sum, value) => sum + value, 0)).forEach(({index}) => { counts[index] += 1; });
    const [identified, falseAlarm, missed, leftAlone] = counts;
    return {identified, falseAlarm, missed, leftAlone};
  }

  /* The sweep row behind each scenario. */
  function scenarioRows(sweep) {
    const at = threshold => sweep.points.reduce((best, row) => Math.abs(row.threshold - threshold) < Math.abs(best.threshold - threshold) ? row : best);
    return {catch: at(0.1), balanced: sweep.best_f1, selective: at(0.5)};
  }

  function scenarioCounts(sweep) {
    const counts = Object.fromEntries(Object.entries(scenarioRows(sweep)).map(([name, row]) => [name, perHundred(row)]));
    const totals = new Set(Object.values(counts).map(c => c.identified + c.missed));
    if (totals.size !== 1) throw new Error("The saved scenarios do not describe the same 100 clients");
    return counts;
  }

  const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // ---------- Component ----------
  class ClientGroups {
    constructor(root, counts) {
      this.root = root;
      this.counts = counts;
      this.totals = {identified: counts.balanced.identified + counts.balanced.missed, falseAlarm: counts.balanced.falseAlarm + counts.balanced.leftAlone};
      this.scenario = "balanced";
      this.change = null; // {from, elapsed} while dots change
      this.demo = null; // {index, elapsed} while the demonstration plays
      this.paused = false;
      this.inView = false;
      this.frameId = null;
      this.last = null;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.build();
      this.draw(counts.balanced);
      this.applyCopy();
      document.addEventListener("cop-language-change", () => this.applyCopy());
      document.addEventListener("visibilitychange", () => this.sync());
      this.reducedMotion.addEventListener("change", event => { if (event.matches) { this.endDemonstration(); this.show(this.scenario, false); } });
      if (window.IntersectionObserver) {
        // The demonstration waits until the dots are on screen, and pauses off it.
        new IntersectionObserver(entries => { this.inView = entries[entries.length - 1].isIntersecting; this.sync(); }, {threshold: 0.4}).observe(this.find(".cg-groups"));
        if (!this.reducedMotion.matches) this.play();
      }
    }

    find(selector) { return this.root.querySelector(selector); }

    build() {
      const group = name => `<div class="cg-group" data-group="${name}">
          <h3></h3>
          <p><b></b> <span></span></p>
          <div class="cg-dots" aria-hidden="true">${"<i></i>".repeat(this.totals[name])}</div>
        </div>`;
      this.root.innerHTML = `
        <div class="cg-head">
          <div class="cg-choices" role="group">${SCENARIOS.map(name => `<button type="button" class="cg-choice" data-scenario="${name}"></button>`).join("")}</div>
          <p class="cg-flagged"><b></b> <span></span></p>
        </div>
        <div class="cg-groups">${group("identified")}${group("falseAlarm")}</div>
        <p class="cg-takeaway"></p>
        <div class="cg-footer">
          <p class="cg-note"></p>
          <div class="cg-controls"><button type="button" class="rda-button" data-cg="toggle"></button><button type="button" class="rda-button" data-cg="replay"></button></div>
        </div>
        <p class="visually-hidden cg-status" role="status"></p>`;
      this.buttons = [...this.root.querySelectorAll("[data-scenario]")];
      this.dots = Object.fromEntries(["identified", "falseAlarm"].map(name => [name, [...this.root.querySelectorAll(`[data-group="${name}"] i`)]]));
      this.toggleButton = this.find('[data-cg="toggle"]');
      this.replayButton = this.find('[data-cg="replay"]');
      this.buttons.forEach(button => button.addEventListener("click", () => this.choose(button.dataset.scenario)));
      this.toggleButton.addEventListener("click", () => { this.paused = !this.paused; this.renderControls(); this.sync(); });
      this.replayButton.addEventListener("click", () => this.play());
      // Touching the picture also hands control to the visitor.
      this.find(".cg-groups").addEventListener("click", () => this.endDemonstration());
    }

    /* The single source of the picture: how many dots are lit in each group. */
    draw({identified, falseAlarm}) {
      this.lit = {identified, falseAlarm};
      Object.entries(this.lit).forEach(([name, value]) => {
        const shown = Math.round(value);
        this.dots[name].forEach((dot, index) => dot.classList.toggle("is-on", index < shown));
        this.find(`[data-group="${name}"] b`).textContent = shown;
      });
      this.find(".cg-flagged b").textContent = Math.round(identified) + Math.round(falseAlarm);
    }

    show(scenario, animate) {
      this.scenario = scenario;
      const target = this.counts[scenario];
      const same = this.lit.identified === target.identified && this.lit.falseAlarm === target.falseAlarm;
      this.change = animate && !same ? {from: this.lit, elapsed: 0} : null;
      if (!this.change) this.draw(target);
      this.render();
      this.sync();
    }

    choose(scenario) {
      this.endDemonstration();
      this.show(scenario, !this.reducedMotion.matches);
      const text = language();
      const counts = this.counts[scenario];
      const sentence = name => `${text.groups[name]}: ${counts[name]} ${text.counts[name](this.totals[name])}.`;
      this.find(".cg-status").textContent = `${counts.identified + counts.falseAlarm} ${text.flagged}. ${sentence("identified")} ${sentence("falseAlarm")} ${this.find(".cg-takeaway").textContent}`;
    }

    // ---------- Demonstration ----------
    /* Replay is an explicit request, so it also plays with reduced motion. */
    play() {
      this.demo = {index: 0, elapsed: 0};
      this.paused = false;
      this.find(".cg-status").textContent = "";
      this.show(DEMONSTRATION[0], true);
      this.renderControls();
    }
    endDemonstration() {
      this.demo = null;
      this.paused = false;
      this.renderControls();
      this.sync(); // a change stopped halfway must still finish
    }
    advance() {
      this.demo = {index: this.demo.index + 1, elapsed: 0};
      this.show(DEMONSTRATION[this.demo.index], true);
    }

    // ---------- Clock ----------
    shouldRun() { return !this.paused && !document.hidden && (this.demo ? this.inView : Boolean(this.change)); }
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
      const seconds = this.last === null ? 0 : Math.min((now - this.last) / 1000, 0.1);
      if (this.change) {
        this.change.elapsed += seconds;
        const {from, elapsed} = this.change;
        const to = this.counts[this.scenario];
        if (elapsed >= CHANGE_SECONDS) {
          this.change = null;
          this.draw(to);
        } else {
          const part = easeInOut(elapsed / CHANGE_SECONDS);
          this.draw({identified: from.identified + (to.identified - from.identified) * part, falseAlarm: from.falseAlarm + (to.falseAlarm - from.falseAlarm) * part});
        }
      }
      if (this.demo) {
        this.demo.elapsed += seconds;
        // The last change can still be paused, so the end waits for it.
        const last = this.demo.index === DEMONSTRATION.length - 1;
        if (last && !this.change) this.endDemonstration();
        else if (!last && this.demo.elapsed >= SCENARIO_SECONDS) this.advance();
      }
      this.frameId = null;
      this.sync();
      this.last = now;
    }

    // ---------- Text ----------
    render() {
      this.buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.scenario === this.scenario)));
      this.find(".cg-takeaway").textContent = language().takeaway[this.scenario](this.counts[this.scenario], this.counts.balanced);
    }
    renderControls() {
      const text = language();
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
      const text = language();
      this.find(".cg-choices").setAttribute("aria-label", text.choose);
      this.buttons.forEach(button => { button.textContent = text.scenarios[button.dataset.scenario]; });
      Object.entries(this.totals).forEach(([name, total]) => {
        this.find(`[data-group="${name}"] h3`).textContent = text.groups[name];
        this.find(`[data-group="${name}"] span`).textContent = text.counts[name](total);
      });
      this.find(".cg-flagged span").textContent = text.flagged;
      this.find(".cg-note").textContent = text.note;
      this.find(".cg-status").textContent = "";
      this.render();
      this.renderControls();
    }
  }

  // ---------- Page text and loading ----------
  let component = null;
  let request = null;
  let failed = false;

  function applyPageCopy() {
    const text = language();
    const set = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value; };
    set("#uci-decision-title", text.title);
    set("#uci-decision-intro", text.context);
    set("#uci-decision-guide", text.guide);
    if (!component) set("#uci-client-groups", failed ? text.unavailable : text.loading);
  }

  function load() {
    const root = document.querySelector("#uci-client-groups");
    if (!root || component || request) return;
    request = CopRuntime.api("/api/threshold-sweep?model=lightgbm")
      .then(sweep => { component = new ClientGroups(root, scenarioCounts(sweep)); failed = false; })
      .catch(error => { failed = true; console.error("Could not load the UCI client groups", error); })
      .finally(() => { request = null; applyPageCopy(); });
  }

  document.addEventListener("cop-dataset-change", event => { if (event.detail === "tab-uci") load(); });
  document.addEventListener("cop-language-change", applyPageCopy);
  window.CopUciClientGroups = Object.freeze({scenarioRows});
})();
