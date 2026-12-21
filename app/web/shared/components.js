/* Reusable presentation components shared by the hero and the Home Credit demo.
   They only turn already-computed evidence into markup: no fetching, no maths
   beyond scaling a bar to its value. */
(() => {
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);

  /* Consistent 24px line icons (stroke only, currentColor). */
  const iconPaths = {
    application: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/>',
    score: '<path d="M4 19h16"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
    queue: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    review: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  };
  const icon = (name, label = "") => `<svg class="ui-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"${label ? ` role="img" aria-label="${escapeHtml(label)}"` : ' aria-hidden="true"'}>${iconPaths[name] || ""}</svg>`;

  /* Horizontal proportional bars. Every row shares one scale (`max`), so bar
     lengths can be compared directly; the value is printed on each bar.
     rows: [{label, value, display, tone: "model" | "baseline"}] */
  function compareBars({title = "", rows = [], max = 1, caption = "", id = ""}) {
    const scale = Number(max) > 0 ? Number(max) : 1;
    const items = rows.map(row => {
      const share = Math.max(0, Math.min(1, Number(row.value) / scale));
      return `<div class="compare-row compare-row-${row.tone || "model"}">
        <span class="compare-label">${escapeHtml(row.label)}</span>
        <span class="compare-track"><span class="compare-fill" style="width:${(share * 100).toFixed(2)}%"></span></span>
        <b class="compare-value">${escapeHtml(row.display)}</b>
      </div>`;
    }).join("");
    const summary = rows.map(row => `${row.label}: ${row.display}`).join("; ");
    return `<figure class="compare-bars"${id ? ` id="${escapeHtml(id)}"` : ""}>
      ${title ? `<figcaption class="compare-title">${escapeHtml(title)}</figcaption>` : ""}
      <div class="compare-rows" role="img" aria-label="${escapeHtml(`${title} ${summary}`.trim())}">${items}</div>
      ${caption ? `<p class="compare-caption">${escapeHtml(caption)}</p>` : ""}
    </figure>`;
  }

  window.CopComponents = Object.freeze({escapeHtml, icon, compareBars});
})();
