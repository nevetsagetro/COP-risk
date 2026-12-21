/* RiskDistributionAnimation: an illustrative hero animation showing how a
   risk ranking turns into a review shortlist.

   It is an educational illustration. The 100 dots and their scores are
   deterministic synthetic values, not applicants and not model output. They
   are never mixed with the validation or final-test evidence shown elsewhere
   on the page. Exactly 10 of 100 dots (the 10% review capacity) are selected.

   Responsibilities are kept in separate functions:
   illustrativeApplications (data) · rankByRisk (ranking) · gridLayout /
   distributionLayout (positions) · thresholdBetween (threshold) · frame
   (timeline) · Captions (copy) · controls / observers (playback). */
(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const COUNT = 100;
  const SELECTED = 10; // 10% review capacity
  const VIEW = {width: 500, height: 306};
  const DOT_RADIUS = 6;
  const BASELINE = 290; // y of the distribution floor
  /* Selected-dot geometry: a 6px dot inside a 8.75px ring (1.5px stroke) with
     a white gap. Full ring diameter = 2 × (8.75 + 0.75) = 19, so 26 × 26
     spacing leaves 7 units between neighbouring rings: at least 5px wherever
     the plot renders at 0.75× or more (every layout from 1024px up). */
  const RING_RADIUS = 8.75;
  const RING_STROKE = 1.5;
  const RING_OUTER = RING_RADIUS + RING_STROKE / 2;
  const PITCH_X = 26;
  const PITCH_Y = 26;
  const FLOOR = BASELINE - RING_OUTER - 0.5; // lowest dot centre: rings clear the baseline
  const CYCLE = 14.6; // seconds: six phases plus a soft return
  const EASE = cubicBezier(0.22, 1, 0.36, 1);
  const EASE_IN_OUT = cubicBezier(0.65, 0, 0.35, 1);

  const COLORS = {
    entering: [203, 213, 225], // #cbd5e1
    lowRisk: [174, 198, 232], // #aec6e8
    highRisk: [96, 140, 222], // soft blue for the riskier inactive dots
    selected: [37, 99, 235], // #2563eb
    muted: [203, 213, 225], // #cbd5e1
    outcome: [180, 35, 24], // #b42318: later had payment difficulties (TARGET = 1)
  };

  const copy = {
    en: {
      title: "Risk distribution",
      subtitle: "Illustrative simulation · 10% review capacity",
      lower: "Lower risk",
      higher: "Higher risk",
      top: "Top 10%",
      captions: [
        "100 applications enter the review process.",
        "The model estimates relative default risk.",
        "Applications are ranked by estimated risk.",
        "The highest-risk 10% are prioritized.",
        "10 applications prioritized for human review.",
      ],
      outcome: (found, random) => `${found} of the 10 reviewed later had payment difficulties; a random 10 would hold about ${random}.`,
      outcomeDesc: "In the last step, red dots mark applications that later had payment difficulties (the observed target). Their counts are scaled to 100 dots from the active dataset's validation results.",
      pause: "Pause animation",
      play: "Play animation",
      replay: "Replay animation",
      svgTitle: "Illustrative risk distribution of 100 applications",
      svgDesc: "An illustration with synthetic values, not real applicants or model results. 100 dots enter, receive an illustrative risk score, and are stacked from lower risk on the left to higher risk on the right. A dashed threshold marks the 10 highest-risk dots, which are highlighted and outlined for human review; people make the final decision.",
      staticNote: "Animation paused for reduced motion.",
    },
    es: {
      title: "Distribución del riesgo",
      subtitle: "Simulación ilustrativa · capacidad de revisión del 10%",
      lower: "Menor riesgo",
      higher: "Mayor riesgo",
      top: "10% superior",
      captions: [
        "Entran 100 solicitudes en el proceso de revisión.",
        "El modelo estima el riesgo relativo de impago.",
        "Las solicitudes se ordenan por riesgo estimado.",
        "Se prioriza el 10% de mayor riesgo.",
        "10 solicitudes priorizadas para revisión humana.",
      ],
      outcome: (found, random) => `${found} de las 10 revisadas tuvieron después dificultades de pago; 10 al azar tendrían alrededor de ${random}.`,
      outcomeDesc: "En el último paso, los puntos rojos marcan solicitudes que después tuvieron dificultades de pago (el target observado). Sus cantidades se escalan a 100 puntos a partir de los resultados de validación del dataset activo.",
      pause: "Pausar animación",
      play: "Reproducir animación",
      replay: "Repetir animación",
      svgTitle: "Distribución ilustrativa del riesgo de 100 solicitudes",
      svgDesc: "Una ilustración con valores sintéticos, no solicitantes reales ni resultados del modelo. Entran 100 puntos, reciben una puntuación de riesgo ilustrativa y se apilan de menor riesgo a la izquierda a mayor riesgo a la derecha. Un umbral discontinuo marca los 10 puntos de mayor riesgo, que se resaltan y se rodean para revisión humana; las personas toman la decisión final.",
      staticNote: "Animación detenida por preferencia de movimiento reducido.",
    },
  };

  /* Phase boundaries in seconds. */
  const OUTCOME_SEED = 20261222;
  const PHASES = [0, 2, 4, 7, 9, 11, 14];
  const OUTCOME_START = PHASES[5];

  // ---------- Illustrative data ----------
  function mulberry32(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Deterministic, right-skewed illustrative scores in [0, 1). */
  function illustrativeApplications(seed = 20261221) {
    const random = mulberry32(seed);
    return Array.from({length: COUNT}, (_, id) => {
      const u = (random() + random() + random()) / 3; // bell-ish
      return {id, score: Math.pow(u, 1.6)}; // skew toward lower risk
    });
  }

  // ---------- Ranking ----------
  /* rank 0 = lowest risk; ties broken by id so the order is stable. */
  function rankByRisk(applications) {
    const order = [...applications].sort((a, b) => a.score - b.score || a.id - b.id);
    const rank = new Map(order.map((application, index) => [application.id, index]));
    return applications.map(application => ({...application, rank: rank.get(application.id), selected: rank.get(application.id) >= COUNT - SELECTED}));
  }

  // ---------- Layouts ----------
  /* Phase 1: an even 10 × 10 grid in arrival order. */
  function gridLayout(applications) {
    const pitch = 22;
    const columns = 10;
    const left = VIEW.width / 2 - (pitch * (columns - 1)) / 2;
    const top = BASELINE - pitch * 9 - 8;
    return applications.map(application => ({
      x: left + (application.id % columns) * pitch,
      y: top + Math.floor(application.id / columns) * pitch,
    }));
  }

  /* Column heights of the stacked, right-skewed distribution. The last six
     columns (the higher-risk tail) hold exactly the 10 selected dots, so the
     threshold falls between two columns and never crosses a dot. */
  const COLUMN_COUNTS = [3, 5, 8, 10, 11, 11, 10, 9, 8, 7, 5, 3, 3, 2, 2, 1, 1, 1];
  const TAIL_COLUMNS = 6;

  function distributionLayout(applications) {
    const pitchX = PITCH_X;
    const pitchY = PITCH_Y;
    const tailGap = 24; // extra room so the threshold sits clear of every ring
    const firstTail = COLUMN_COUNTS.length - TAIL_COLUMNS;
    const left = VIEW.width / 2 - (pitchX * (COLUMN_COUNTS.length - 1) + tailGap) / 2;
    const slots = [];
    COLUMN_COUNTS.forEach((count, column) => {
      const x = left + column * pitchX + (column >= firstTail ? tailGap : 0);
      for (let level = 0; level < count; level += 1) slots.push({x, y: FLOOR - level * pitchY, column});
    });
    // Fill slots in rank order: lowest risk at the left, highest at the right.
    return applications.map(application => slots[application.rank]);
  }

  // ---------- Threshold ----------
  function thresholdBetween(layout, applications) {
    const selectedX = applications.filter(item => item.selected).map(item => layout[item.id].x);
    const otherX = applications.filter(item => !item.selected).map(item => layout[item.id].x);
    const lastOther = Math.max(...otherX);
    const firstSelected = Math.min(...selectedX);
    // The selection region pads every ring by 8 units on each side.
    return {x: (lastOther + firstSelected) / 2, from: firstSelected - RING_OUTER - 8, to: Math.max(...selectedX) + RING_OUTER + 8};
  }

  // ---------- Easing and colour helpers ----------
  function cubicBezier(x1, y1, x2, y2) {
    const sample = (a1, a2, t) => ((1 - 3 * a2 + 3 * a1) * t + (3 * a2 - 6 * a1)) * t * t + 3 * a1 * t;
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let low = 0;
      let high = 1;
      let t = x;
      for (let i = 0; i < 18; i += 1) {
        const value = sample(x1, x2, t);
        if (Math.abs(value - x) < 1e-4) break;
        if (value < x) low = t; else high = t;
        t = (low + high) / 2;
      }
      return sample(y1, y2, t);
    };
  }
  const clamp01 = value => Math.max(0, Math.min(1, value));
  const progress = (time, start, duration) => clamp01((time - start) / duration);
  const mix = (a, b, t) => a + (b - a) * t;
  const mixColor = (a, b, t) => a.map((channel, index) => Math.round(mix(channel, b[index], t)));
  const rgb = color => `rgb(${color[0]},${color[1]},${color[2]})`;

  // ---------- Component ----------
  class RiskDistributionAnimation {
    constructor(root) {
      this.root = root;
      this.applications = rankByRisk(illustrativeApplications());
      this.grid = gridLayout(this.applications);
      this.distribution = distributionLayout(this.applications);
      this.threshold = thresholdBetween(this.distribution, this.applications);
      this.time = 0;
      this.last = null;
      this.frameId = null;
      this.userPaused = false;
      this.inView = true;
      this.pageVisible = !document.hidden;
      this.phase = -1;
      this.reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
      this.cleanups = [];
      this.outcomes = null;
      this.build();
      this.applyCopy();
      this.observe();
      if (this.reducedMotion?.matches) this.showStatic(); else this.update();
    }

    language() { return document.documentElement.lang === "es" ? "es" : "en"; }

    build() {
      this.root.innerHTML = `
        <div class="rda-head">
          <div><h2 class="rda-title"></h2><p class="rda-subtitle"></p></div>
          <div class="rda-controls">
            <button type="button" class="rda-button" data-rda="toggle"></button>
            <button type="button" class="rda-button" data-rda="replay"></button>
          </div>
        </div>
        <div class="rda-stage">
          <svg class="rda-svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" role="img" aria-labelledby="rda-svg-title rda-svg-desc" preserveAspectRatio="xMidYMid meet">
            <title id="rda-svg-title"></title><desc id="rda-svg-desc"></desc>
            <g class="rda-grid" aria-hidden="true"></g>
            <rect class="rda-highlight" aria-hidden="true"></rect>
            <line class="rda-scan" aria-hidden="true"></line>
            <g class="rda-rings" aria-hidden="true"></g>
            <g class="rda-dots" aria-hidden="true"></g>
            <line class="rda-threshold" aria-hidden="true"></line>
          </svg>
          <span class="rda-annotation" aria-hidden="true"><span class="rda-annotation-text"></span><svg class="rda-check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </div>
        <div class="rda-axis" aria-hidden="true"><span class="rda-lower"></span><span class="rda-higher"></span></div>
        <div class="rda-footer">
          <p class="rda-caption" aria-live="off"></p>
          <ol class="rda-progress" aria-hidden="true">${PHASES.slice(0, 6).map(() => "<li></li>").join("")}</ol>
        </div>`;
      this.svg = this.root.querySelector(".rda-svg");
      const gridGroup = this.root.querySelector(".rda-grid");
      for (let i = 1; i <= 5; i += 1) {
        const y = BASELINE - i * 52;
        gridGroup.insertAdjacentHTML("beforeend", `<line x1="8" x2="${VIEW.width - 8}" y1="${y}" y2="${y}"/>`);
      }
      gridGroup.insertAdjacentHTML("beforeend", `<line class="rda-baseline" x1="8" x2="${VIEW.width - 8}" y1="${BASELINE}" y2="${BASELINE}"/>`);
      const dots = this.root.querySelector(".rda-dots");
      const rings = this.root.querySelector(".rda-rings");
      this.dots = this.applications.map(() => {
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.setAttribute("r", DOT_RADIUS);
        dots.appendChild(dot);
        return dot;
      });
      // Selected dots also get an outline ring, so selection is not shown by colour alone.
      this.rings = new Map(this.applications.filter(item => item.selected).map(item => {
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("r", RING_RADIUS);
        ring.setAttribute("stroke-width", RING_STROKE);
        ring.setAttribute("cx", this.distribution[item.id].x);
        ring.setAttribute("cy", this.distribution[item.id].y);
        rings.appendChild(ring);
        return [item.id, ring];
      }));
      const {x, from, to} = this.threshold;
      const top = FLOOR - (Math.max(...COLUMN_COUNTS) - 1) * PITCH_Y - RING_OUTER - 4;
      this.thresholdLine = this.root.querySelector(".rda-threshold");
      Object.entries({x1: x, x2: x, y1: BASELINE + 4, y2: top}).forEach(([key, value]) => this.thresholdLine.setAttribute(key, value));
      this.thresholdLength = BASELINE + 4 - top;
      this.thresholdLine.style.strokeDasharray = "4 4";
      this.highlight = this.root.querySelector(".rda-highlight");
      // The highlight hugs the selected tail; the annotation sits just above it.
      const tailTop = Math.min(...this.applications.filter(item => item.selected).map(item => this.distribution[item.id].y)) - RING_OUTER - 8;
      Object.entries({x: from, y: tailTop, width: to - from, height: FLOOR + RING_OUTER + 8 - tailTop, rx: 8}).forEach(([key, value]) => this.highlight.setAttribute(key, value));
      this.scan = this.root.querySelector(".rda-scan");
      const gridTop = this.grid[0].y - 14;
      this.scan.setAttribute("y1", gridTop);
      this.scan.setAttribute("y2", this.grid[COUNT - 1].y + 14);
      this.gridSpan = {left: this.grid[0].x - 16, right: this.grid[9].x + 16};
      this.annotation = this.root.querySelector(".rda-annotation");
      // Position the HTML annotation over the selected region, in viewBox percentages.
      this.annotation.style.left = `${((from + to) / 2 / VIEW.width) * 100}%`;
      this.annotation.style.top = `${((tailTop - 6) / VIEW.height) * 100}%`;
      this.caption = this.root.querySelector(".rda-caption");
      this.progressItems = [...this.root.querySelectorAll(".rda-progress li")];
      this.toggleButton = this.root.querySelector('[data-rda="toggle"]');
      this.replayButton = this.root.querySelector('[data-rda="replay"]');
      this.toggleButton.addEventListener("click", () => this.setUserPaused(!this.userPaused));
      this.replayButton.addEventListener("click", () => this.replay());
    }

    applyCopy() {
      const text = copy[this.language()];
      this.root.querySelector(".rda-title").textContent = text.title;
      this.root.querySelector(".rda-subtitle").textContent = text.subtitle;
      this.root.querySelector(".rda-lower").textContent = text.lower;
      this.root.querySelector(".rda-higher").textContent = text.higher;
      this.root.querySelector(".rda-annotation-text").textContent = text.top;
      this.root.querySelector("#rda-svg-title").textContent = text.svgTitle;
      this.root.querySelector("#rda-svg-desc").textContent = `${text.svgDesc} ${text.outcomeDesc}`;
      this.replayButton.setAttribute("aria-label", text.replay);
      this.replayButton.title = text.replay;
      this.replayButton.innerHTML = CopIcons.icon("rotate-ccw", {size: 16});
      this.updateToggle();
      if (this.phase >= 0) this.renderCaption(this.phase);
    }

    // ---------- Outcomes ----------
    /* Scales one cached validation row to the 100 illustrative dots: the
       reviewed 10 get round(precision × 10) outcomes and the whole 100 get
       round(prevalence × 100). Which dots carry them is a fixed, seeded
       choice weighted by the illustrative score. */
    setOutcomes({precision, prevalence} = {}) {
      if (!Number.isFinite(Number(precision)) || !(Number(prevalence) > 0)) return;
      const found = Math.max(0, Math.min(SELECTED, Math.round(Number(precision) * SELECTED)));
      const total = Math.round(Number(prevalence) * COUNT);
      const others = Math.max(0, Math.min(COUNT - SELECTED, total - found));
      const random = Math.round(Number(prevalence) * SELECTED);
      const random01 = mulberry32(OUTCOME_SEED);
      const pick = (pool, count) => pool
        .map(item => ({item, key: Math.pow(random01(), 1 / (0.05 + item.score))}))
        .sort((left, right) => right.key - left.key)
        .slice(0, count)
        .map(entry => entry.item.id);
      this.outcomes = {found, random, ids: new Set([
        ...pick(this.applications.filter(item => item.selected), found),
        ...pick(this.applications.filter(item => !item.selected), others),
      ])};
      if (this.phase === 5) this.renderCaption(5);
      this.update();
    }

    captionFor(phase) {
      const text = copy[this.language()];
      if (phase === 5) return this.outcomes ? text.outcome(this.outcomes.found, this.outcomes.random) : text.captions[4];
      return text.captions[phase];
    }

    renderCaption(phase) {
      this.caption.textContent = this.captionFor(phase);
      this.caption.classList.toggle("has-outcome", phase === 5 && Boolean(this.outcomes));
    }

    updateToggle() {
      const text = copy[this.language()];
      const paused = this.userPaused || this.reducedMotion?.matches;
      this.toggleButton.setAttribute("aria-label", paused ? text.play : text.pause);
      this.toggleButton.title = paused ? text.play : text.pause;
      this.toggleButton.setAttribute("aria-pressed", String(!paused));
      this.toggleButton.innerHTML = CopIcons.icon(paused ? "play" : "pause", {size: 16});
    }

    // ---------- Caption management ----------
    setPhase(phase) {
      if (phase === this.phase) return;
      this.phase = phase;
      this.progressItems.forEach((item, index) => item.classList.toggle("is-active", index <= phase));
      this.caption.classList.add("is-changing");
      clearTimeout(this.captionTimer);
      this.captionTimer = setTimeout(() => {
        this.renderCaption(this.phase);
        this.caption.classList.remove("is-changing");
      }, 180);
    }

    // ---------- Timeline ----------
    frame(time) {
      const t = time;
      const phase = t < PHASES[1] ? 0 : t < PHASES[2] ? 1 : t < PHASES[3] ? 2 : t < PHASES[4] ? 3 : t < OUTCOME_START ? 4 : 5;
      this.setPhase(phase);
      const fadeOut = 1 - EASE_IN_OUT(progress(t, 13.8, 0.8)); // soft return to the start
      // Phase 6: the observed outcome is revealed on the dots that carry it.
      const reveal = this.outcomes ? EASE_IN_OUT(progress(t, OUTCOME_START + 0.2, 0.5)) : 0;
      const scanProgress = progress(t, 2, 1.7);
      const scanX = mix(this.gridSpan.left, this.gridSpan.right, EASE_IN_OUT(scanProgress));
      this.scan.setAttribute("x1", scanX);
      this.scan.setAttribute("x2", scanX);
      this.scan.style.opacity = t > 2 && t < 4 ? String(Math.sin(Math.PI * scanProgress) * 0.9) : "0";
      const thresholdIn = EASE(progress(t, 7, 1.1));
      const emphasis = progress(t, 9.3, 0.9);
      this.applications.forEach(item => {
        const dot = this.dots[item.id];
        const start = this.grid[item.id];
        const end = this.distribution[item.id];
        // Phase 1: staggered arrival.
        const arrive = EASE(progress(t, item.id * 0.012, 0.9));
        // Phase 3: a left-to-right sweep in rank order, each dot on a gentle arc.
        const move = EASE_IN_OUT(progress(t, 4 + (item.rank / COUNT) * 1.7, 1.2));
        const lift = Math.sin(Math.PI * move) * 14;
        const x = mix(start.x, end.x, move);
        const y = mix(start.y + (1 - arrive) * 10, end.y, move) - lift;
        // Phase 2: colour by illustrative score once the scan passes.
        const scanned = clamp01((scanX - start.x) / 24 + 0.5) * (t >= 2 ? 1 : 0);
        let color = mixColor(COLORS.entering, mixColor(COLORS.lowRisk, COLORS.highRisk, item.score), t >= 4 ? 1 : scanned);
        let opacity = arrive;
        // Phase 4: selected dots turn vivid; the rest soften.
        if (item.selected) color = mixColor(color, COLORS.selected, thresholdIn);
        else { color = mixColor(color, COLORS.muted, thresholdIn * 0.6); opacity *= 1 - thresholdIn * 0.25; }
        if (reveal > 0 && this.outcomes.ids.has(item.id)) {
          color = mixColor(color, COLORS.outcome, reveal);
          opacity = mix(opacity, arrive, reveal);
        }
        dot.setAttribute("cx", x.toFixed(2));
        dot.setAttribute("cy", y.toFixed(2));
        dot.setAttribute("fill", rgb(color));
        // Phase 5: one gentle emphasis of the selected dots.
        // Kept small so the dot never reaches its ring's white gap.
        const scale = item.selected ? 1 + Math.sin(Math.PI * emphasis) * 0.1 : 1;
        dot.setAttribute("r", (DOT_RADIUS * scale).toFixed(2));
        dot.style.opacity = (opacity * fadeOut).toFixed(3);
      });
      // Rings fade in over 300ms once the dots have settled.
      const ringIn = EASE_IN_OUT(progress(t, 7.35, 0.3));
      this.rings.forEach(ring => { ring.style.opacity = (ringIn * fadeOut).toFixed(3); });
      this.thresholdLine.style.opacity = String(fadeOut * (thresholdIn > 0 ? 1 : 0));
      this.thresholdLine.style.strokeDashoffset = "0";
      this.thresholdLine.setAttribute("y2", mix(BASELINE + 4, BASELINE + 4 - this.thresholdLength, thresholdIn).toFixed(2));
      this.highlight.style.opacity = (thresholdIn * fadeOut).toFixed(3);
      this.annotation.style.opacity = (EASE(progress(t, 7.6, 0.6)) * fadeOut).toFixed(3);
      this.annotation.classList.toggle("is-reviewed", t >= 9.2);
    }

    update() { this.frame(this.time); }

    tick(now) {
      if (this.last === null) this.last = now;
      const delta = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.time = (this.time + delta) % CYCLE;
      this.frame(this.time);
      this.frameId = requestAnimationFrame(next => this.tick(next));
    }

    // ---------- Playback ----------
    shouldRun() { return !this.userPaused && this.inView && this.pageVisible && !this.reducedMotion?.matches; }
    sync() {
      if (this.shouldRun() && this.frameId === null) {
        this.last = null;
        this.frameId = requestAnimationFrame(now => this.tick(now));
      } else if (!this.shouldRun() && this.frameId !== null) {
        cancelAnimationFrame(this.frameId);
        this.frameId = null;
      }
    }
    setUserPaused(paused) {
      if (this.reducedMotion?.matches && !paused) {
        // An explicit play request overrides reduced motion for this session.
        this.reducedMotion = null;
        this.root.classList.remove("is-static");
      }
      this.userPaused = paused;
      this.updateToggle();
      this.sync();
    }
    replay() {
      this.time = 0;
      this.phase = -1;
      if (this.reducedMotion?.matches) { this.reducedMotion = null; this.root.classList.remove("is-static"); }
      this.userPaused = false;
      this.updateToggle();
      this.frame(0);
      this.sync();
    }
    showStatic() {
      this.root.classList.add("is-static");
      this.time = 12.5; // final distribution, selection and observed outcomes
      this.phase = -1;
      this.frame(this.time);
      this.renderCaption(5);
      this.caption.classList.remove("is-changing");
      clearTimeout(this.captionTimer);
    }

    // ---------- Observers (responsive and lifecycle) ----------
    observe() {
      const listen = (target, event, handler) => { target.addEventListener(event, handler); this.cleanups.push(() => target.removeEventListener(event, handler)); };
      listen(document, "visibilitychange", () => { this.pageVisible = !document.hidden; this.sync(); });
      listen(document, "cop-language-change", () => { this.applyCopy(); if (this.root.classList.contains("is-static")) this.renderCaption(5); });
      if (this.reducedMotion?.addEventListener) {
        const onMotion = event => { if (event.matches) { this.sync(); this.showStatic(); } else { this.root.classList.remove("is-static"); this.sync(); } this.updateToggle(); };
        const query = this.reducedMotion;
        query.addEventListener("change", onMotion);
        this.cleanups.push(() => query.removeEventListener("change", onMotion));
      }
      if (window.IntersectionObserver) {
        this.observer = new IntersectionObserver(entries => { this.inView = entries.some(entry => entry.isIntersecting); this.sync(); }, {threshold: 0.15});
        this.observer.observe(this.root);
        this.cleanups.push(() => this.observer.disconnect());
      } else this.sync();
    }

    destroy() {
      if (this.frameId !== null) cancelAnimationFrame(this.frameId);
      this.frameId = null;
      clearTimeout(this.captionTimer);
      this.cleanups.forEach(cleanup => cleanup());
      this.cleanups = [];
    }
  }

  // Exposed for tests and reuse; data, ranking and layout stay pure.
  RiskDistributionAnimation.illustrativeApplications = illustrativeApplications;
  RiskDistributionAnimation.rankByRisk = rankByRisk;
  RiskDistributionAnimation.distributionLayout = distributionLayout;
  RiskDistributionAnimation.thresholdBetween = thresholdBetween;
  RiskDistributionAnimation.COLUMN_COUNTS = COLUMN_COUNTS;
  RiskDistributionAnimation.TAIL_COLUMNS = TAIL_COLUMNS;
  RiskDistributionAnimation.GEOMETRY = Object.freeze({DOT_RADIUS, RING_RADIUS, RING_STROKE, RING_OUTER, PITCH_X, PITCH_Y});
  window.RiskDistributionAnimation = RiskDistributionAnimation;

  function mount() {
    const root = document.querySelector("#risk-distribution");
    if (root && !root.dataset.mounted) {
      root.dataset.mounted = "true";
      window.copRiskDistribution = new RiskDistributionAnimation(root);
      // Outcomes published before the animation mounted.
      if (window.copRiskOutcomes) window.copRiskDistribution.setOutcomes(window.copRiskOutcomes);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once: true});
  else mount();
})();
