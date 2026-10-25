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

  window.CopPlotlyLayout = Object.freeze({sync});
})();
