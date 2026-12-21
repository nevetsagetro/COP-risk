const {chartColors} = CopPresentation;
const chartTheme = {
  paper_bgcolor: "transparent",
  plot_bgcolor: "transparent",
  font: {family: "Inter, ui-sans-serif, system-ui, sans-serif", color: "#172033", size: 12},
  hoverlabel: {bgcolor: "#ffffff", bordercolor: "#cbd5e1", font: {color: "#172033", size: 12}},
  colorway: [chartColors.logistic_regression, chartColors.lightgbm, chartColors.mlp, chartColors.reference]
};
const plotConfig = {displayModeBar:false, scrollZoom:false, responsive:true};
CopChartLifecycle.configurePlotly(chartTheme, plotConfig);
const {setupDatasetTabs} = CopUci;

const {setupHomeViewTabs, setupHomeStoryMotion, setupDeepDive, loadHomeCredit, handleLanguageChange} = CopHomeController;
function init() { document.addEventListener("cop-language-change",handleLanguageChange); CopReviewImpact.setup(); setupDatasetTabs(); setupHomeViewTabs(); setupHomeStoryMotion(); setupDeepDive(); loadHomeCredit(); window.addEventListener("load",()=>{CopUciCharts.resize(); CopHomeCharts.observe();}); }
init();
