/* Home Credit chart lifecycle: isolated from the UCI reference lab. */
(() => {
  let observer = null;
  let frame = null;

  const scope = "#tab-home";
  const selectors = `${scope} .home-chart, ${scope} .home-chapter .chart`;
  const resize = () => CopChartLifecycle.resize(scope);

  function observe() {
    observer?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    const containers = [...document.querySelectorAll(selectors)].filter(
      element => element.isConnected,
    );
    if (!containers.length || !window.ResizeObserver) {
      resize();
      return;
    }
    const widths = new WeakMap();
    const schedule = entries => {
      const changed = entries.some(entry => {
        const width = Math.round(entry.contentRect.width);
        if (widths.get(entry.target) === width) return false;
        widths.set(entry.target, width);
        return true;
      });
      if (!changed) return;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = null;
        resize();
      });
    };
    observer = new ResizeObserver(schedule);
    containers.forEach(element => observer.observe(element));
    schedule(
      containers.map(target => ({target, contentRect: target.getBoundingClientRect()})),
    );
  }

  window.CopHomeCharts = Object.freeze({observe, resize});
})();
