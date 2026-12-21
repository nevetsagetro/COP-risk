/* Reusable presentation components shared by the hero and the Home Credit demo.
   They only turn already-computed evidence into markup: no fetching, no maths
   beyond scaling a bar to its value. */
(() => {
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);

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

  window.CopComponents = Object.freeze({escapeHtml, compareBars});
})();
