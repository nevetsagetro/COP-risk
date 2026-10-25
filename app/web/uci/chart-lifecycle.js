/* UCI chart lifecycle: isolated from Home Credit responsive observation. */
(() => {
  const resize = () => CopChartLifecycle.resize("#tab-uci");
  window.CopUciCharts = Object.freeze({resize});
})();
