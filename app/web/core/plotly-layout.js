/* Plotly frame normalization: keep the SVG and its nested containers aligned. */
(() => {
  function sync(target) {
    const element = typeof target === "string" ? document.getElementById(target) : target;
    const svg = element?.querySelector(".main-svg");
    if (!element || !svg) return;
    const height = Number(element._fullLayout?.height) || Number(svg.getAttribute("height"));
    if (!Number.isFinite(height) || height <= 0) return;
    const plot = element.classList.contains("js-plotly-plot")
      ? element
      : element.querySelector(":scope > .plotly-graph-div");
    const container = element.querySelector(":scope > .plot-container")
      || plot?.querySelector(":scope > .plot-container");
    const svgContainer = container?.querySelector(":scope > .svg-container");
    [plot, container, svgContainer].forEach(node => {
      if (node) node.style.height = `${height}px`;
    });
    element.style.height = `${height}px`;
    element.style.minHeight = `${height}px`;
    svg.style.display = "block";
    svg.style.marginInline = "auto";
  }

  /* One chart typography for every view: fill in the page font and text
     colours unless a chart sets its own. Only presentation defaults change;
     traces and values pass through untouched. */
  const FONT = '"Inter", "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  function withDefaults(layout) {
    const base = layout && typeof layout === "object" ? layout : {};
    return {
      ...base,
      font: {family: FONT, color: "#475569", size: 13, ...(base.font || {})},
      hoverlabel: {...(base.hoverlabel || {}), font: {family: FONT, ...(base.hoverlabel?.font || {})}},
    };
  }
  if (window.Plotly && !window.Plotly.__copDefaults) {
    ["newPlot", "react"].forEach(name => {
      const original = window.Plotly[name].bind(window.Plotly);
      window.Plotly[name] = (target, data, layout, config) =>
        Array.isArray(data) ? original(target, data, withDefaults(layout), config) : original(target, data, layout, config);
    });
    window.Plotly.__copDefaults = true;
  }

  window.CopPlotlyLayout = Object.freeze({sync});
})();
