/* UCI reference controller: independent from Home Credit. */
(() => {
  const resizeUciCharts = () => CopUciCharts.resize();
  function persistDataset(target) {
    const url = new URL(window.location.href);
    url.searchParams.set("dataset", target === "tab-uci" ? "uci" : "home");
    // A section of the other dataset would win over ?dataset= on reload.
    const section = url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
    if (section?.closest("[hidden]")) url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  /* Each dataset has its own top section and header links. */
  const headerLinks = {
    "tab-home": {overview: "#overview", performance: "#home-journey", demo: "#home-demo", methodology: "#home-deep-dive"},
    "tab-uci": {overview: "#uci-overview", performance: "#metrics-panel", demo: "#uci-decision", methodology: "#methods-panel"},
  };
  function showTopSection(target) {
    document.querySelector("#overview").hidden = target === "tab-uci";
    document.querySelector("#uci-overview").hidden = target !== "tab-uci";
    const links = headerLinks[target];
    document.querySelectorAll("[data-site-nav]").forEach(link => link.setAttribute("href", links[link.dataset.siteNav]));
    document.querySelector(".wordmark")?.setAttribute("href", links.overview);
  }
  function setupDeepDive() {
    const deepDive = document.querySelector("#uci-deep-dive");
    // Charts drawn inside a closed section have no size until it opens.
    [deepDive, document.querySelector("#uci-trials")].forEach(element => element?.addEventListener("toggle", () => { if (element.open) resizeUciCharts(); }));
  }
  function activateDataset(button, persist = true) {
    const tabTop = button.getBoundingClientRect().top;
    const tabs = document.querySelectorAll(".dataset-tab");
    const target = button.dataset.tab || button.getAttribute("aria-controls");
    tabs.forEach(item => { const active = item === button; item.classList.toggle("is-active", active); item.setAttribute("aria-selected", String(active)); });
    document.querySelectorAll(".dataset-tab-panel").forEach(panel => { panel.hidden = panel.id !== target; });
    showTopSection(target);
    // The top sections differ in height: keep the tabs where the reader clicked.
    if (persist) window.scrollBy({top: button.getBoundingClientRect().top - tabTop, behavior: "instant"});
    if (persist) persistDataset(target);
    document.dispatchEvent(new CustomEvent("cop-dataset-change", {detail: target}));
    if (target === "tab-uci") { CopUciDeepDive.load(); resizeUciCharts(); }
    if (target === "tab-home") { CopHomeCharts.observe(); CopHomeCharts.resize(); }
  }
  function setupDatasetTabs() {
    setupDeepDive();
    const tabs = document.querySelectorAll(".dataset-tab");
    tabs.forEach(button => button.addEventListener("click", () => activateDataset(button)));
    const requestedDataset = new URLSearchParams(window.location.search).get("dataset");
    const initialTarget = requestedDataset === "uci" || window.location.hash === "#tab-uci" ? "tab-uci" : "tab-home";
    const initialButton = document.querySelector(`[aria-controls="${initialTarget}"]`);
    if (initialButton) activateDataset(initialButton, false);
  }
  window.CopUci = Object.freeze({setupDatasetTabs, loadUciReference: CopUciDeepDive.load});
})();
