/* Shared Plotly lifecycle for the static Home Credit and UCI labs. */
(() => {
  function configurePlotly(theme, config) {
    const originalNewPlot = Plotly.newPlot.bind(Plotly);
    const originalReact = Plotly.react.bind(Plotly);
    const themedLayout = (layout = {}) => ({
      ...theme,
      ...layout,
      font: { ...theme.font, ...(layout.font || {}) },
      hoverlabel: { ...theme.hoverlabel, ...(layout.hoverlabel || {}) },
    });
    Plotly.newPlot = (target, data, layout, plotConfig = config) =>
      originalNewPlot(target, data, themedLayout(layout), plotConfig).then(result => {
        CopPlotlyLayout.sync(target);
        return result;
      });
    Plotly.react = (target, data, layout, plotConfig = config) =>
      originalReact(target, data, themedLayout(layout), plotConfig).then(result => {
        CopPlotlyLayout.sync(target);
        return result;
      });
  }

  function resize(scope) {
    const run = () => document.querySelectorAll(`${scope} .js-plotly-plot`).forEach(chart => {
      if (chart.isConnected && chart.clientWidth > 0 && chart.parentElement?.clientWidth > 0) {
        Plotly.Plots.resize(chart);
        CopPlotlyLayout.sync(chart);
      }
    });
    requestAnimationFrame(run);
    requestAnimationFrame(() => requestAnimationFrame(run));
    window.setTimeout(run, 120);
    window.setTimeout(run, 400);
  }

  function purge(target) {
    const element = typeof target === "string" ? document.getElementById(target) : target;
    if (!element) return;
    if (element.classList.contains("js-plotly-plot")) Plotly.purge(element);
    element.replaceChildren();
  }

  window.CopChartLifecycle = Object.freeze({ configurePlotly, purge, resize });
})();
