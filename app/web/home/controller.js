/* Home Credit coordinator. */
(() => {
  const {state, api} = CopRuntime;
  const setupHomeViewTabs = () => CopHomeEda.setupHomeViewTabs();
  function setupHomeStoryMotion() { const chapters=[...document.querySelectorAll("[data-story-chapter]")]; const links=[...document.querySelectorAll(".home-story-nav a")]; if(!chapters.length) return; if(!("IntersectionObserver" in window)) { chapters.forEach(chapter=>chapter.classList.add("is-visible")); return; } const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting) return; entry.target.classList.add("is-visible"); links.forEach(link=>{const active=link.getAttribute("href")===`#${entry.target.id}`; link.classList.toggle("is-active",active); if(active) link.setAttribute("aria-current","step"); else link.removeAttribute("aria-current");});}),{rootMargin:"-25% 0px -55% 0px",threshold:.01}); chapters.forEach(chapter=>observer.observe(chapter)); }
async function loadHomeCredit() { try { CopHomeOverview.renderHomeCredit(await api("/api/home-credit")); } catch(error) { document.querySelector("#home-credit-status").textContent="Report unavailable"; document.querySelector("#home-credit-limitation").textContent=`Build the static snapshot and baseline to enable this panel: ${error.message}`; } try { const academic=await api("/api/home-credit/academic"); CopHomeAcademic.renderHomeAcademic(academic); CopHomeJourney.render(academic); CopHomeDemo.useCurrentPolicy(academic); } catch(error) { const status=document.querySelector("#home-academic-status"); status.className="lab-status is-error"; status.textContent=`Academic evidence unavailable: ${error.message}`; ["#home-split-chart","#home-reproducibility","#home-feature-groups","#home-feature-comparison","#home-feature-ablation-chart","#home-trial-chart","#home-classical-benchmark","#home-classical-benchmark-chart","#home-deep-learning","#home-deep-learning-chart","#home-deep-learning-comparison","#home-v3-development","#home-v3-ablation-chart","#home-v3-benchmark-chart","#home-v3-stability-chart","#home-v3-resampling-chart","#home-v3-errors-chart","#home-v3-capacity-chart","#home-v5-breadth-chart","#home-v5-breadth-evidence","#home-iteration-result","#home-iteration-summary","#home-iteration-table tbody","#home-validation-chart","#home-calibration-chart","#home-policy-chart","#home-policy-lift-chart","#home-explainer-scenes"].forEach(selector=>{const element=document.querySelector(selector); if(element) element.innerHTML="Academic evidence unavailable.";}); document.querySelector("#home-academic-conclusion").textContent="Academic evidence could not be loaded."; document.querySelector("#home-calibration-note").textContent="Academic evidence could not be loaded."; } }
  function handleLanguageChange() { if (state.homeAcademic) CopHomeAcademic.renderHomeAcademic(state.homeAcademic); }
  /* The technical deep dive is collapsed for first-time readers. Any link or
     URL hash that points inside it opens it first, so chapter links, demo
     buttons and shared deep links keep working. */
  /* Make an in-page link target visible before the browser scrolls to it:
     switch to the dataset and story view that contain it if another view is
     showing, and open the collapsed deep dive when the target is inside it.
     Returns true when the layout changed, so the caller re-scrolls. */
  function revealTarget(target) {
    if (!target) return false;
    let changed = false;
    [["#tab-home", "#overview", "#tab-home-button"], ["#tab-uci", "#uci-overview", "#tab-uci-button"]].forEach(([panelId, topId, buttonId]) => {
      const panel = document.querySelector(panelId);
      if (panel?.hidden && (panel.contains(target) || document.querySelector(topId)?.contains(target))) { document.querySelector(buttonId)?.click(); changed = true; }
    });
    const storyView = document.querySelector("#home-story-view");
    if (storyView?.hidden && storyView.contains(target)) { document.querySelector("#home-story-button")?.click(); changed = true; }
    const deepDive = target.closest?.("details.home-deep-dive");
    if (deepDive && !deepDive.open) { deepDive.open = true; changed = true; }
    return changed;
  }
  /* Highlight the header link for the section currently in view. */
  let siteNavObserver = null;
  function setupSiteNav() {
    // The header links change with the dataset, so this runs again on each switch.
    siteNavObserver?.disconnect();
    const links = [...document.querySelectorAll(".site-nav a[href^='#']")];
    links.forEach(link => link.removeAttribute("aria-current"));
    const sections = links.map(link => document.getElementById(link.getAttribute("href").slice(1))).filter(Boolean);
    if (!sections.length || !window.IntersectionObserver) return;
    const visible = new Map();
    const update = () => {
      const current = sections.find(section => visible.get(section));
      links.forEach(link => {
        const active = Boolean(current) && link.getAttribute("href") === `#${current.id}`;
        if (active && !link.hasAttribute("aria-current")) {
          link.setAttribute("aria-current", "true");
          // On narrow screens the nav scrolls sideways: keep the active link visible
          // without moving the page.
          const nav = link.parentElement;
          if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({left: Math.max(0, link.offsetLeft - 12), behavior: "smooth"});
        } else if (!active) link.removeAttribute("aria-current");
      });
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => visible.set(entry.target, entry.isIntersecting));
      update();
    }, {rootMargin: "-45% 0px -50% 0px"});
    sections.forEach(section => observer.observe(section));
    siteNavObserver = observer;
  }
  function setupDeepDive() {
    const deepDive = document.querySelector("#home-deep-dive");
    if (!deepDive) return;
    deepDive.addEventListener("toggle", () => { if (deepDive.open) { CopHomeCharts.observe(); CopHomeCharts.resize(); } });
    document.addEventListener("click", event => {
      const link = event.target.closest?.('a[href^="#"]');
      const id = link?.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      if (revealTarget(target) && window.location.hash === `#${id}`) {
        // Same hash again: the browser will not scroll on its own.
        requestAnimationFrame(() => target.scrollIntoView({block: "start"}));
      }
    }, true);
    const fromHash = () => {
      const target = window.location.hash.length > 1 ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
      if (revealTarget(target)) requestAnimationFrame(() => target.scrollIntoView({block: "start"}));
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
    setupSiteNav();
    document.addEventListener("cop-dataset-change", setupSiteNav);
  }
  window.CopHomeController = Object.freeze({setupHomeViewTabs, setupHomeStoryMotion, setupDeepDive, loadHomeCredit, handleLanguageChange});
})();
