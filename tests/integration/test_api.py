from __future__ import annotations

import asyncio
import json
import re
from typing import Any

import httpx
import pytest

from cop.api import app, get_home_credit_service
from cop.features.uci import UCI_APPROVED_FEATURES


async def _request(method: str, path: str, **kwargs: Any) -> httpx.Response:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        return await client.request(method, path, **kwargs)


def request(method: str, path: str, **kwargs: Any) -> httpx.Response:
    return asyncio.run(_request(method, path, **kwargs))


def test_home_credit_paths_are_stable_when_launched_outside_project(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Any
) -> None:
    get_home_credit_service.cache_clear()
    monkeypatch.chdir(tmp_path)

    service = get_home_credit_service()

    eda = service.eda_report()
    assert eda["artifact_test_status"] == "unopened"
    assert eda["test_status"] == service.final_test_status()
    get_home_credit_service.cache_clear()


def test_uci_dataset_url_selects_uci_panel_in_server_html() -> None:
    response = request("GET", "/?dataset=uci")

    assert response.status_code == 200
    assert 'id="tab-home" class="dataset-tab-panel"' in response.text
    assert (
        'id="tab-home" class="dataset-tab-panel" role="tabpanel" '
        'aria-labelledby="tab-home-button" hidden>'
    ) in response.text
    assert (
        'id="tab-uci" class="dataset-tab-panel" role="tabpanel" '
        'aria-labelledby="tab-uci-button">'
    ) in response.text


def test_health_and_static_frontend() -> None:
    health = request("GET", "/health")
    assert health.status_code == 200
    assert health.json() == {
        "status": "ok",
        "final_test": {"uci": "consumed", "home_credit": "consumed"},
    }

    frontend = request("GET", "/")
    assert frontend.status_code == 200
    assert frontend.headers["cache-control"] == "no-store"
    assert "COP · Credit Risk Model Labs" in frontend.text
    assert 'id="roc-chart"' in frontend.text
    assert (
        "Can the supplied application be associated with the source target?"
        in frontend.text
    )
    assert "Average precision" in frontend.text
    assert "Brier score" in frontend.text
    assert 'id="probability-chart-comparison"' in frontend.text
    # The live what-if predictor is not part of the public page (ExecPlan 0052).
    assert 'id="prediction-form"' not in frontend.text
    assert "Edit the 19 academic variables" not in frontend.text
    assert "Play the story" in frontend.text
    assert 'id="capacity-panel"' in frontend.text
    assert 'id="home-policy-cost-chart"' in frontend.text
    assert "Precision@capacity" in frontend.text
    assert 'id="calibration-panel"' in frontend.text
    assert "Can the probabilities be trusted?" in frontend.text
    assert 'id="language-toggle"' in frontend.text
    assert 'id="model-lab-panel"' in frontend.text
    assert 'id="home-credit-panel"' in frontend.text
    assert 'id="home-academic-story"' in frontend.text
    assert 'id="home-eda-button"' in frontend.text
    assert 'id="home-eda-view"' in frontend.text
    assert 'id="home-eda-correlation-chart"' in frontend.text
    assert 'id="home-academic-status"' in frontend.text
    assert 'id="home-trial-chart"' in frontend.text
    assert 'id="home-iteration-table"' in frontend.text
    assert 'id="home-data-summary"' in frontend.text
    assert 'id="home-feature-comparison"' in frontend.text
    assert 'id="home-feature-ablation-chart"' in frontend.text
    assert 'id="home-classical-benchmark"' in frontend.text
    assert 'id="home-classical-benchmark-chart"' in frontend.text
    assert 'id="home-chapter-neural"' in frontend.text
    assert 'id="home-deep-learning-chart"' in frontend.text
    assert 'id="home-deep-learning-comparison"' in frontend.text
    assert 'id="home-mechanics-panel"' in frontend.text
    assert 'data-mechanics-model="lightgbm"' in frontend.text
    assert 'id="home-chapter-v3"' in frontend.text
    assert 'id="home-v3-ablation-chart"' in frontend.text
    assert 'id="home-v3-benchmark-chart"' in frontend.text
    assert 'id="home-v3-stability-chart"' in frontend.text
    assert 'id="home-v3-resampling-chart"' in frontend.text
    assert 'id="home-v3-errors-chart"' in frontend.text
    assert 'id="home-v3-capacity-chart"' in frontend.text
    assert "Which feature families add signal?" in frontend.text
    assert "Does the ranking survive different seeds?" in frontend.text
    assert "What changes when review capacity changes?" in frontend.text
    assert 'id="home-explainer"' not in frontend.text
    assert 'id="home-explainer-scenes"' not in frontend.text
    assert 'id="home-evidence-map"' in frontend.text
    assert 'data-home-view-jump="home-eda-view"' in frontend.text
    assert 'id="home-reproducibility"' in frontend.text
    assert "academic-process" in frontend.text
    assert 'id="home-audit-only"' in frontend.text
    assert 'id="home-policy-chart"' in frontend.text
    assert 'id="home-policy-chart" class="chart chart-wide"' in frontend.text
    assert 'id="home-validation-chart"' in frontend.text
    assert 'id="home-calibration-chart"' in frontend.text
    assert 'id="home-policy-lift-chart"' in frontend.text
    assert "What can we conclude?" in frontend.text
    assert 'aria-live="polite"' in frontend.text
    assert "data-story-chapter" in frontend.text
    assert 'id="tab-home-button"' in frontend.text
    assert 'id="tab-uci-button"' in frontend.text
    assert 'id="tab-home"' in frontend.text
    assert 'id="tab-uci"' in frontend.text
    assert "static benchmark" in frontend.text
    assert "Home Credit Default Risk" in frontend.text
    assert "See all 12 trials" in frontend.text
    assert 'id="journey-panel"' in frontend.text
    assert "From dataset to final model decision" in frontend.text
    assert "assets/app.js?v=frontend-modular-5" in frontend.text
    assert "assets/core/plotly-layout.js?v=core-7" in frontend.text
    assert "assets/core/chart-lifecycle.js?v=core-5" in frontend.text
    assert "assets/home/chart-lifecycle.js?v=home-3" in frontend.text
    assert "assets/uci/chart-lifecycle.js?v=uci-3" in frontend.text
    assert "assets/core/presentation.js?v=core-7" in frontend.text
    assert "assets/core/runtime.js?v=core-5" in frontend.text
    assert "assets/shared/model-lab.js?v=shared-6" in frontend.text
    assert "assets/uci/controller.js?v=uci-8" in frontend.text
    assert "assets/home/overview.js?v=home-2" in frontend.text
    assert "assets/home/eda.js?v=home-4" in frontend.text
    assert "assets/home/academic.js?v=home-26" in frontend.text
    assert "How to read the trade-off" in frontend.text
    assert 'id="home-policy-feasibility"' in frontend.text
    assert "assets/home/controller.js?v=home-8" in frontend.text
    assert 'href="assets/styles.css?v=design-system-17"' in frontend.text
    assert 'class="model-contract-flow"' in frontend.text
    assert "TARGET probability" in frontend.text
    assert 'id="roc-chart" class="chart uci-chart chart-wide"' in frontend.text
    assert 'id="model-lab-chart" class="model-lab-chart-shell"' in frontend.text
    assert 'href="#tab-uci-button"' not in frontend.text
    assert "3 · UCI reference" not in frontend.text
    assert 'id="tab-home" class="dataset-tab-panel"' in frontend.text
    assert 'id="tab-uci" class="dataset-tab-panel"' in frontend.text
    assert 'id="home-iteration-result"' in frontend.text
    assert 'class="lab-conclusion iteration-results"' in frontend.text
    assert "assets/language.js?v=toggle-15" in frontend.text
    app_script = request("GET", "/assets/app.js?v=model-lab-5")
    assert app_script.status_code == 200
    plotly_layout = request("GET", "/assets/core/plotly-layout.js?v=core-7")
    assert plotly_layout.status_code == 200
    assert "CopPlotlyLayout" in plotly_layout.text
    assert "js-plotly-plot" in plotly_layout.text
    assert '":scope > .plot-container"' in plotly_layout.text
    assert "_fullLayout?.height" in plotly_layout.text
    assert "minHeight" in plotly_layout.text
    chart_lifecycle = request("GET", "/assets/core/chart-lifecycle.js?v=core-5")
    assert chart_lifecycle.status_code == 200
    assert "CopChartLifecycle" in chart_lifecycle.text
    assert "CopPlotlyLayout.sync" in chart_lifecycle.text
    home_charts = request("GET", "/assets/home/chart-lifecycle.js?v=home-3")
    assert home_charts.status_code == 200
    assert "CopHomeCharts" in home_charts.text
    assert "home-chapter .chart" in home_charts.text
    uci_charts = request("GET", "/assets/uci/chart-lifecycle.js?v=uci-3")
    assert uci_charts.status_code == 200
    assert "CopUciCharts" in uci_charts.text
    presentation = request("GET", "/assets/core/presentation.js?v=core-3")
    assert presentation.status_code == 200
    assert "CopPresentation" in presentation.text
    runtime = request("GET", "/assets/core/runtime.js?v=core-2")
    assert runtime.status_code == 200
    assert "CopRuntime" in runtime.text
    # Saved evidence is revalidated, so a deployment never mixes old and new.
    assert 'fetch(`data/${file}`, {cache: "no-cache"})' in runtime.text
    model_lab = request("GET", "/assets/shared/model-lab.js?v=shared-6")
    assert model_lab.status_code == 200
    assert "CopModelLab" in model_lab.text
    assert 'querySelector("#journey-decision")' not in model_lab.text
    uci_controller = request("GET", "/assets/uci/controller.js?v=uci-8")
    assert uci_controller.status_code == 200
    assert "CopUci" in uci_controller.text
    for path, marker in (
        ("overview", "CopHomeOverview"),
        ("eda", "CopHomeEda"),
        ("academic", "CopHomeAcademic"),
        ("controller", "CopHomeController"),
    ):
        home_module = request("GET", f"/assets/home/{path}.js?v=home-3")
        assert home_module.status_code == 200
        assert marker in home_module.text
    assert "function resize(scope)" in chart_lifecycle.text
    assert "readableTestStatus" in presentation.text
    assert "function observeHome()" not in chart_lifecycle.text
    assert "CopHomeCharts.observe()" in uci_controller.text
    assert "resizeCharts(`#${entry.target.id}`)" not in app_script.text
    assert (
        'if (target === "tab-uci") { CopUciDeepDive.load(); resizeUciCharts(); }'
        in uci_controller.text
    )
    assert "const resizeUciCharts" in uci_controller.text
    home_eda = request("GET", "/assets/home/eda.js?v=home-4")
    assert "function loadHomeEda()" in home_eda.text
    assert 'api("/api/home-credit/eda")' in home_eda.text
    assert 'window.location.hash==="#home-eda-panel"' in home_eda.text
    mechanics = request("GET", "/assets/home/mechanics.js?v=home-2")
    assert mechanics.status_code == 200
    assert "CopHomeMechanics" in mechanics.text
    assert "data-mechanics-phase" in mechanics.text
    assert "observeGuide" in mechanics.text
    assert "representative_tree" in mechanics.text
    assert "home-artifact-tree-split" in mechanics.text
    assert "home-mechanics-tree-split" not in mechanics.text
    assert (
        'chapters.forEach(chapter=>chapter.classList.add("is-visible"))'
        in request("GET", "/assets/home/controller.js?v=home-2").text
    )
    home_academic = request("GET", "/assets/home/academic.js?v=home-23")
    assert "testUnopened" in home_academic.text
    assert "iteration-result-line" in home_academic.text
    assert "home-v3-uncertainty-chart" in home_academic.text
    presentation = request("GET", "/assets/core/presentation.js?v=core-3")
    assert 'name === "blend"' in presentation.text
    assert '"OOF Blend"' in presentation.text
    assert "home-v3-anchor-chart" in home_academic.text
    assert "home-v4-feature-chart" in home_academic.text
    assert "home-v5-breadth-chart" in home_academic.text
    assert "historical-breadth candidate" in home_academic.text
    assert "Cached execution record" in home_academic.text
    assert "home-v6-tuning-chart" in home_academic.text
    assert "home-v7-calibration-chart" in home_academic.text
    assert "home-v7-calibration-evidence" in home_academic.text
    assert "home-v7-errors-chart" in home_academic.text
    assert "home-v7-errors-evidence" in home_academic.text
    assert "paired delta" in home_academic.text
    assert (
        'featureComparison?.ablation || {status: "unavailable"}' in home_academic.text
    )
    assert "function persistDataset(target)" in uci_controller.text
    assert 'searchParams.set("dataset"' in uci_controller.text
    assert 'xanchor:"center"' in home_academic.text
    assert "chartRows.length * 38 + 100" in model_lab.text
    assert "xshift: 12" in model_lab.text
    assert 'type:"scatter",mode:"markers+text"' in home_academic.text
    assert "Validation Average Precision · zoomed comparison" in home_academic.text
    assert "Zoomed scale · exact values shown" in home_academic.text
    assert "benchmark-meta" in home_academic.text
    assert "benchmark-results" in home_academic.text
    assert "Resampling check" in home_academic.text
    assert "function renderHomeV3DiagnosticCharts(v3, homePlot)" in home_academic.text
    assert (
        "Error review · concentration by permitted analysis segment"
        in home_academic.text
    )
    assert (
        "Stability check · whiskers show variation across experiment seeds"
        in home_academic.text
    )
    assert "assets/app.js?v=frontend-modular-5" in frontend.text
    assert 'href="assets/styles.css?v=design-system-17"' in frontend.text
    assert "data-home-view-jump" in home_eda.text
    assert "Seven questions, one visual journey" not in frontend.text
    language_script = request("GET", "/assets/language.js?v=toggle-3")
    assert language_script.status_code == 200
    assert "language-toggle" in language_script.text
    assert 'let language = stored === "es" ? "es" : "en";' in language_script.text
    styles = request("GET", "/assets/styles.css?v=home-academic-1")
    assert styles.status_code == 200
    assert "prefers-reduced-motion" in styles.text
    assert ".home-chapter.is-visible" in styles.text
    assert ".model-lab-chart-shell {" in styles.text
    assert ".home-chart {" in styles.text
    assert "overflow:hidden;" in styles.text
    assert ".chart {" in styles.text
    assert ".plotly-notifier" in styles.text
    assert ".modebar" in styles.text
    assert "home-signal-travel" in styles.text
    assert "home-residual-correct" in styles.text
    assert "#home-iteration-table { table-layout:fixed" in styles.text
    assert "setupExamples" not in uci_controller.text
    assert "/api/predict" not in uci_controller.text
    home_controller = request("GET", "/assets/home/controller.js?v=home-3")
    assert "Academic evidence unavailable" in home_controller.text
    assert "Academic evidence loaded" in home_academic.text
    plotly_asset = request("GET", "/assets/plotly.min.js?v=english-1")
    assert plotly_asset.status_code == 200
    assert len(plotly_asset.content) > 1_000_000


def test_read_only_analytical_endpoints_keep_test_closed() -> None:
    overview = request("GET", "/api/overview")
    assert overview.status_code == 200
    assert overview.json()["test_status"] == "consumed"
    assert overview.json()["description"].startswith("Local demo")
    assert overview.json()["target_event"] == "default recorded next month"
    assert overview.json()["disclaimer"] == "Not approved for real credit decisions."
    assert overview.json()["journey"]["dataset"]["rows"] == 30000
    assert overview.json()["journey"]["splits"]["test_status"] == "consumed"
    assert (
        overview.json()["journey"]["selection"]["primary_metric"] == "Average Precision"
    )

    metrics = request("GET", "/api/metrics")
    assert metrics.status_code == 200
    assert {row["model"] for row in metrics.json()["validation"]} == {
        "logistic_regression",
        "lightgbm",
    }

    roc = request("GET", "/api/roc")
    assert roc.status_code == 200
    assert len(roc.json()["curves"]) == 2
    assert all(curve["points"] for curve in roc.json()["curves"])

    probabilities = request("GET", "/api/probabilities")
    assert probabilities.status_code == 200
    assert len(probabilities.json()["distributions"]) == 2

    calibration = request("GET", "/api/calibration")
    assert calibration.status_code == 200
    assert calibration.json()["test_status"] == "consumed"
    assert calibration.json()["evaluation_split"] == "validation"
    assert {row["model"] for row in calibration.json()["models"]} == {
        "logistic_regression",
        "lightgbm",
    }
    assert all(row["points"] for row in calibration.json()["models"])

    examples = request("GET", "/api/examples")
    assert examples.status_code == 200
    assert examples.json()["cases"]
    assert examples.json()["cases"][0]["summary"].startswith(
        "This public validation record"
    )
    assert examples.json()["cases"][0]["naming_convention"].startswith("UCI-VAL")
    assert set(examples.json()["cases"][0]["features"]) == set(UCI_APPROVED_FEATURES)

    sweep = request("GET", "/api/threshold-sweep", params={"model": "lightgbm"})
    assert sweep.status_code == 200
    assert len(sweep.json()["points"]) == 17

    lab = request("GET", "/api/model-lab")
    assert lab.status_code == 200
    # The report predates the final test; the claim decides the current status.
    assert lab.json()["test_status"] == "consumed"
    assert lab.json()["artifact_test_status"] == "unopened"
    assert set(lab.json()["models"]) == {"logistic_regression", "lightgbm", "knn"}

    home_credit = request("GET", "/api/home-credit")
    assert home_credit.status_code == 200
    assert home_credit.json()["authorized_use"] == "academic_static_benchmark_only"
    assert home_credit.json()["test_status"] == "consumed"
    assert {row["model"] for row in home_credit.json()["models"]} == {
        "logistic_regression",
        "lightgbm",
    }

    home_credit_academic = request("GET", "/api/home-credit/academic")
    assert home_credit_academic.status_code == 200
    academic = home_credit_academic.json()
    assert academic["test_status"] == "consumed"
    assert academic["final_test"]["test_status"] == "consumed"
    assert academic["final_test"]["candidate_model"] == "lightgbm"
    assert academic["final_test"]["metrics"]["average_precision"] > 0
    assert academic["evidence_boundary"]["fit_split"] == "train"
    assert academic["evidence_boundary"]["evaluation_split"] == "validation"
    assert academic["reproducibility"]["split_seed"] == 42
    assert academic["reproducibility"]["experiment_seed"] == 42
    assert academic["reproducibility"]["cross_validation_folds"] == 3
    assert academic["reproducibility"]["feature_version"] == "features-v0"
    assert academic["v3_model_improvement"]["status"] == "available"
    assert academic["v3_model_improvement"]["test_status"] == "unopened"
    assert academic["v3_model_improvement"]["feature_version"] == "features-v3"
    v4 = academic["v4_feature_improvement"]
    assert v4["status"] == "available"
    assert v4["feature_version"] == "features-v4"
    assert v4["test_status"] == "unopened"
    assert (
        v4["report"]["results"]["recent_installment_behaviour"]["validation"][
            "average_precision"
        ]
        > v4["report"]["results"]["baseline_v3"]["validation"]["average_precision"]
    )
    assert v4["report"]["decision"]["status"] == "keep_recent_installment_behaviour"
    v5 = academic["v5_breadth_improvement"]
    assert v5["status"] == "available"
    assert v5["feature_version"] == "features-v5"
    assert v5["feature_count"] == 105
    assert v5["test_status"] == "unopened"
    assert set(v5["comparison"]["models"]) == {
        "logistic_regression",
        "lightgbm",
        "xgboost",
        "catboost",
    }
    assert all(
        row["paired_delta"]["verdict"] == "breadth_supported"
        for row in v5["comparison"]["models"].values()
    )
    assert all(
        checkpoint["status"] == "completed"
        for checkpoint in v5["execution"]["checkpoints"].values()
    )
    assert all(
        str(checkpoint["log"]).startswith("logs/")
        for checkpoint in v5["execution"]["checkpoints"].values()
    )
    v6 = academic["v6_tuning_improvement"]
    assert v6["status"] == "available"
    assert v6["feature_version"] == "features-v6"
    assert v6["test_status"] == "unopened"
    assert (
        v6["comparison"]["paired_challenger_minus_baseline"]["verdict"]
        == "not_conclusive"
    )
    assert set(v6["model_comparisons"]) == {"lightgbm", "xgboost", "catboost"}
    assert v6["model_comparisons"]["xgboost"]["model"] == "xgboost"
    assert v6["model_comparisons"]["catboost"]["model"] == "catboost"
    assert v6["repeated_cv"]["test_status"] == "unopened"
    assert v6["repeated_cv"]["models"]["lightgbm"]["summary"]["repeats"] == 3
    assert v6["decision_quality"]["status"] == "available"
    assert set(v6["decision_quality"]["models"]) == {
        "lightgbm",
        "xgboost",
        "catboost",
    }
    assert all(
        "raw_validation" in payload and "calibrated_validation" in payload
        for payload in v6["decision_quality"]["models"].values()
    )
    assert all(
        payload["oof_selected_policy"]["selection_split"] == "train_oof"
        for payload in v6["decision_quality"]["models"].values()
    )
    assert academic["v3_model_improvement"]["stability"]["test_status"] == "unopened"
    assert academic["v3_model_improvement"]["stability"]["seed_count"] == 2
    resampling = academic["v3_model_improvement"]["resampling"]
    assert resampling["status"] == "available"
    assert resampling["test_status"] == "unopened"
    assert resampling["findings"][0]["decision"] == "keep_default_without_smote_tomek"
    assert (
        resampling["variants"]["smote_tomek"]["validation"]["average_precision"]
        < resampling["variants"]["none"]["validation"]["average_precision"]
    )
    assert set(academic["v3_model_improvement"]["stability"]["models"]) == {
        "lightgbm",
        "xgboost",
        "catboost",
    }
    uncertainty = academic["v3_model_improvement"]["uncertainty"]
    assert uncertainty["status"] == "available"
    assert uncertainty["test_status"] == "unopened"
    assert uncertainty["resamples"] == 250
    assert (
        uncertainty["models"]["lightgbm"]["average_precision_ci_95"][0]
        < (uncertainty["models"]["lightgbm"]["average_precision"])
    )
    assert academic["v3_model_improvement"]["anchor"]["status"] == "available"
    assert academic["v3_model_improvement"]["anchor"]["feature_count"] == 3
    decision_quality = academic["v3_model_improvement"]["decision_quality"]
    assert set(decision_quality["models"]) == {
        "logistic_regression",
        "lightgbm",
        "xgboost",
        "catboost",
    }
    assert all(
        {0.05, 0.1, 0.2, 0.3} == {row["capacity"] for row in payload["raw_capacity"]}
        for payload in decision_quality["models"].values()
    )
    assert decision_quality["evaluation_split"] == "validation"
    assert (
        decision_quality["models"]["lightgbm"]["cost_policy"]["primary_scenario"]
        == "review_priority"
    )
    assert (
        "review_priority"
        in decision_quality["models"]["lightgbm"]["cost_policy"]["scenarios"]
    )
    assert academic["model_representation"]["status"] == "available"
    assert academic["model_representation"]["test_status"] == "unopened"
    assert (
        academic["model_representation"]["models"]["logistic_regression"][
            "representation"
        ]
        == "fitted_linear_coefficients"
    )
    assert academic["model_representation"]["models"]["lightgbm"]["tree_count"] > 0
    representative_tree = academic["model_representation"]["models"]["lightgbm"][
        "representative_tree"
    ]
    assert representative_tree["display_depth"] == 3
    assert representative_tree["structure"]["kind"] == "split"
    assert academic["model_representation"]["models"]["mlp"]["architecture"] == [
        128,
        64,
    ]
    assert [
        layer["units"]
        for layer in academic["model_representation"]["models"]["mlp"]["layers"]
    ] == [77, 128, 64, 1]
    representation_text = json.dumps(academic["model_representation"])
    assert '"predictions"' not in representation_text
    assert '"rows"' not in representation_text
    assert (
        academic["v3_model_improvement"]["ensemble"]["models"]["blend"]["validation"][
            "metrics"
        ]["average_precision"]
        > 0
    )
    if academic["feature_comparison"]["status"] == "available":
        assert academic["feature_comparison"]["baseline_feature_count"] == 44
        assert academic["feature_comparison"]["challenger_feature_count"] == 62
        assert all(
            row["validation_average_precision_delta"]
            == pytest.approx(
                row["challenger_validation_average_precision"]
                - row["baseline_validation_average_precision"]
            )
            for row in academic["feature_comparison"]["models"]
        )
    assert academic["feature_groups"]
    assert academic["iterations"]
    home_credit_eda = request("GET", "/api/home-credit/eda")
    assert home_credit_eda.status_code == 200
    eda = home_credit_eda.json()
    assert eda["test_status"] == "consumed"
    assert eda["artifact_test_status"] == "unopened"
    assert eda["population"]["final_test_used"] is False
    assert eda["population"]["analysis_split"] == "train"
    assert eda["correlations"]["method"] == "Pearson correlation"
    assert eda["missingness"]["features"]
    if academic["classical_benchmark"]["status"] == "available":
        assert academic["classical_benchmark"]["test_status"] == "unopened"
        assert academic["classical_benchmark"]["selection_split"] == (
            "train_cross_validation"
        )
        assert academic["classical_benchmark"]["models"]
    if academic["deep_learning"]["status"] == "available":
        assert academic["deep_learning"]["test_status"] == "unopened"
        assert academic["deep_learning"]["architecture"] == [128, 64]
        assert academic["deep_learning"]["validation"]["average_precision"] > 0
    assert all(
        row["iteration_comparison"]["selected_trial"] == row["selected_trial"]
        for row in academic["models"]
    )
    assert all(
        "average_precision_delta" in row["iteration_comparison"]
        for row in academic["models"]
    )
    for row in academic["models"]:
        comparison = row["iteration_comparison"]
        assert comparison["average_precision_delta"] == pytest.approx(
            comparison["selected_average_precision"]
            - comparison["baseline_average_precision"]
        )
    assert academic["calibration"]["status"] == "available"
    assert all(row["points"] for row in academic["calibration"]["models"])
    assert set(academic["policy"]["capacities"]) == {0.01, 0.05, 0.1, 0.2}

    policy = request("GET", "/api/policy-capacity", params={"capacity": 0.1})
    assert policy.status_code == 200
    assert policy.json()["test_status"] == "consumed"
    assert policy.json()["evaluation_split"] == "validation"
    assert {row["model"] for row in policy.json()["models"]} == {
        "logistic_regression",
        "lightgbm",
    }
    assert all(0 <= row["recall_at_capacity"] <= 1 for row in policy.json()["models"])


def test_prediction_endpoint_uses_the_frozen_feature_contract() -> None:
    features = {feature: 0.0 for feature in UCI_APPROVED_FEATURES}
    response = request("POST", "/api/predict", json={"features": features})

    assert response.status_code == 200
    predictions = response.json()["predictions"]
    assert {prediction["model"] for prediction in predictions} == {
        "logistic_regression",
        "lightgbm",
    }
    assert all(0 <= prediction["probability"] <= 1 for prediction in predictions)
    assert response.json()["note"] == "Academic estimate, not a credit decision."


def test_prediction_endpoint_rejects_missing_features() -> None:
    response = request("POST", "/api/predict", json={"features": {}})

    assert response.status_code == 422


def test_prediction_endpoint_applies_only_case_overrides() -> None:
    examples = request("GET", "/api/examples").json()["cases"]
    case_id = examples[0]["case_id"]
    response = request(
        "POST",
        "/api/predict",
        json={"case_id": case_id, "overrides": {"PAY_AMT1": 0.0}},
    )

    assert response.status_code == 200
    assert response.json()["case_id"] == case_id
    assert response.json()["overrides"] == {"PAY_AMT1": 0.0}
    payload = response.json()
    assert {row["model"] for row in payload["baseline_predictions"]} == {
        "logistic_regression",
        "lightgbm",
    }
    assert {row["model"] for row in payload["probability_changes"]} == {
        "logistic_regression",
        "lightgbm",
    }
    assert all(
        row["scenario_probability"]
        == next(
            prediction["probability"]
            for prediction in payload["predictions"]
            if prediction["model"] == row["model"]
        )
        for row in payload["probability_changes"]
    )


def test_recruiter_hero_and_improvement_journey_are_served() -> None:
    frontend = request("GET", "/")
    assert 'class="hero-kpis"' in frontend.text
    assert 'data-kpi="lift"' in frontend.text
    assert 'href="https://github.com/nevetsagetro/COP-risk"' in frontend.text
    assert 'id="home-journey"' in frontend.text
    assert "assets/home/journey.js?v=home-4" in frontend.text
    assert frontend.text.index("assets/home/journey.js") < frontend.text.index(
        "assets/home/controller.js"
    )

    journey = request("GET", "/assets/home/journey.js?v=home-4")
    assert journey.status_code == 200
    assert "CopHomeJourney" in journey.text
    assert "fetch(" not in journey.text

    controller = request("GET", "/assets/home/controller.js?v=home-8")
    assert "CopHomeJourney.render(academic)" in controller.text


def test_home_page_leads_with_journey_and_collapses_the_deep_dive() -> None:
    page = request("GET", "/").text

    journey = page.index('id="home-journey"')
    demo = page.index('id="home-demo"')
    deep_dive = page.index('<details class="home-deep-dive" id="home-deep-dive">')
    assert journey < demo < deep_dive
    # Collapsed by default: no "open" attribute on the deep dive.
    assert '<details class="home-deep-dive" id="home-deep-dive" open' not in page
    for anchor in (
        'id="home-academic-story"',
        'id="home-mechanics-panel"',
        'id="home-credit-panel"',
        'id="home-credit-policy-panel"',
    ):
        assert deep_dive < page.index(anchor)
    # The sticky chapter nav lives inside the story, so it stops with it.
    assert page.index('id="home-academic-story"') < page.index("home-story-nav")
    assert 'class="quick-start' not in page
    assert 'class="story-grid"' not in page

    controller = request("GET", "/assets/home/controller.js?v=home-8").text
    assert "function setupDeepDive()" in controller
    assert "CopHomeDemo.useCurrentPolicy(academic)" in controller
    demo_script = request("GET", "/assets/home/demo.js?v=home-7").text
    assert "v6_tuning_improvement?.decision_quality?.models" in demo_script
    language = request("GET", "/assets/language.js?v=toggle-15").text
    assert "closed by default" not in language


def test_site_header_links_every_story_section() -> None:
    page = request("GET", "/").text
    header = page[page.index('<header class="site-header">') : page.index("</header>")]
    for anchor in ("#overview", "#home-journey", "#home-demo", "#home-deep-dive"):
        assert f'href="{anchor}"' in header
        assert f'id="{anchor[1:]}"' in page
    assert 'href="https://github.com/nevetsagetro/COP-risk"' in header
    assert 'id="language-toggle"' in header
    assert page.index('class="skip-link"') < page.index('<header class="site-header">')
    assert '<main id="main-content"' in page

    controller = request("GET", "/assets/home/controller.js?v=home-8").text
    assert "function revealTarget(target)" in controller
    assert "function setupSiteNav()" in controller
    language = request("GET", "/assets/language.js?v=toggle-15").text
    assert '"Rendimiento del modelo"' in language


def test_stylesheet_uses_design_tokens() -> None:
    css = request("GET", "/assets/styles.css?v=design-system-17").text
    root, rules = css.split("\n}\n", 1)
    for token in (
        "--color-primary:",
        "--color-text-primary:",
        "--radius-md:",
        "--space-4:",
        "--container-max-width:",
        "--shadow-card:",
        "--font-sans:",
    ):
        assert token in root
    # Colours, radii and weights are defined once, as tokens.
    assert re.findall(r"#[0-9a-fA-F]{3,8}\b", rules) == []
    assert re.findall(r"border-radius:\s*\d+px", rules) == []
    weights = set(re.findall(r"font-weight:\s*(\d+)", rules))
    assert weights <= {"400", "500", "600", "700"}
    assert "backdrop-filter" not in rules
    # No text smaller than the 12px label size.
    rem_sizes = re.findall(r"font-size:\s*([0-9]*\.[0-9]+)rem", rules)
    sizes = [float(value) for value in rem_sizes]
    assert min(sizes) >= 0.75


def test_hero_has_animation_kpis_and_impact_panel() -> None:
    page = request("GET", "/").text
    start = page.index('<section class="hero" id="overview"')
    hero = page[start : page.index("</section>", start)]
    grid = hero[hero.index('class="hero-grid"') : hero.index('class="hero-kpis"')]
    assert 'class="hero-main"' in grid
    assert 'id="risk-distribution"' in grid
    assert 'class="stack"' in grid
    # KPIs and the 1,000-reviews panel span the full width below both columns.
    assert hero.index('class="hero-kpis"') < hero.index('id="impact-panel"')
    assert 'href="#home-demo"' in hero

    for asset in (
        "shared/icons.js?v=icons-3",
        "shared/components.js?v=shared-2",
        "shared/review-impact.js?v=shared-4",
        "shared/risk-distribution.js?v=shared-3",
        "home/demo.js?v=home-7",
    ):
        assert f"assets/{asset}" in page
        assert request("GET", f"/assets/{asset}").status_code == 200

    impact = request("GET", "/assets/shared/review-impact.js?v=shared-4").text
    # The panel belongs to Home Credit; UCI reads its own figures.
    assert "CopRuntime.api" not in impact
    uci = request("GET", "/assets/uci/controller.js?v=uci-8").text
    assert 'new CustomEvent("cop-dataset-change"' in uci


def test_risk_distribution_animation_is_illustrative_and_selects_ten() -> None:
    script = request("GET", "/assets/shared/risk-distribution.js?v=shared-3").text
    assert "class RiskDistributionAnimation" in script
    assert "const COUNT = 100;" in script
    assert "const SELECTED = 10;" in script
    counts_text = re.search(r"const COLUMN_COUNTS = \[([0-9, ]+)\];", script)
    tail_text = re.search(r"const TAIL_COLUMNS = (\d+);", script)
    assert counts_text and tail_text
    counts = [int(value) for value in counts_text.group(1).split(",")]
    tail = int(tail_text.group(1))
    # Every dot has a slot, and the tail columns hold exactly the 10 selected.
    assert sum(counts) == 100
    assert sum(counts[-tail:]) == 10
    # Illustrative, deterministic, accessible, and motion-aware.
    assert "mulberry32" in script
    assert "Math.random" not in script
    assert "prefers-reduced-motion" in script
    assert "visibilitychange" in script
    assert "IntersectionObserver" in script
    assert "Illustrative simulation" in script
    assert "Simulación ilustrativa" in script
    assert "fetch(" not in script


def test_guided_demo_has_four_steps_and_keeps_evidence_controls() -> None:
    page = request("GET", "/").text
    end = page.index('<details class="home-deep-dive"')
    demo = page[page.index('id="home-demo"') : end]
    for step in range(1, 5):
        assert f'id="demo-step-{step}-title"' in demo
    controls = ("model", "capacity", "queue-cells", "impact")
    for control in (f"home-demo-{name}" for name in controls):
        assert f'id="{control}"' in demo
    # Step 04 evidence is permanently visible: three columns, no accordions.
    assert "<details" not in demo
    for column in ("model", "validation", "human"):
        assert f'aria-labelledby="evidence-{column}-title"' in demo
        assert f'data-demo-text="{column}Heading"' in demo
    for value in ("final", "source", "tradeoff", "ev-model", "ev-method", "ev-human"):
        assert f'id="home-demo-{value}"' in demo
    assert 'class="evidence-limits"' in demo  # limitations stay visible
    assert 'data-demo-text="limitsBody"' in demo
    for target in ("models", "validation", "conclusion"):
        assert f'href="#home-chapter-{target}"' in demo
    script = request("GET", "/assets/home/demo.js?v=home-7").text
    assert "¿Dónde debería mirar primero un equipo de revisión?" in script
    assert "fetch(" not in script


def test_favicon_and_touch_icon_are_served() -> None:
    page = request("GET", "/").text
    assert 'rel="icon" href="assets/favicon.svg?v=brand-2" type="image/svg+xml"' in page
    assert 'rel="apple-touch-icon" href="assets/apple-touch-icon.png?v=brand-2"' in page
    assert '<meta name="description"' in page

    icon = request("GET", "/assets/favicon.svg?v=brand-2")
    assert icon.status_code == 200
    assert icon.headers["content-type"].startswith("image/svg+xml")
    assert icon.text.lstrip().startswith("<svg")

    touch = request("GET", "/assets/apple-touch-icon.png?v=brand-2")
    assert touch.status_code == 200
    assert touch.headers["content-type"] == "image/png"
    assert touch.content.startswith(b"\x89PNG\r\n\x1a\n")


def test_icon_system_is_local_and_complete() -> None:
    """Icons are vendored SVG paths: no runtime fetches, every slot resolvable."""
    script = request("GET", "/assets/shared/icons.js?v=icons-3").text
    assert "lucide" in script.lower() and "Simple Icons" in script
    code = script.split("*/", 1)[1].replace("http://www.w3.org/2000/svg", "")
    assert "fetch(" not in code and "http" not in code  # no runtime requests
    page = request("GET", "/").text
    lucide = set(re.findall(r'data-icon="([a-z-]+)"', page))
    brands = set(re.findall(r'data-brand="([a-z]+)"', page))
    for name in lucide:
        assert f'"{name}":' in script, name
    for name in brands:
        assert f'"{name}": {{title:' in script, name
    assert {"github", "python", "pytorch", "fastapi", "plotly"} <= brands
    hero = page[page.index('class="hero-actions"') : page.index('class="warning"')]
    assert 'data-brand="github"' in hero and 'data-icon="external-link"' in hero
    assert 'data-icon="play"' in hero and 'data-icon="arrow-right"' in hero


def test_selected_ring_geometry_keeps_rings_apart() -> None:
    script = request("GET", "/assets/shared/risk-distribution.js?v=shared-3").text

    def constant(name: str) -> float:
        match = re.search(rf"const {name} = ([0-9.]+);", script)
        assert match, name
        return float(match.group(1))

    outer = constant("RING_RADIUS") + constant("RING_STROKE") / 2
    assert constant("RING_RADIUS") == 8.75 and constant("DOT_RADIUS") == 6
    assert constant("PITCH_X") == 26 and constant("PITCH_Y") >= 24
    # 7 units keeps a visible gap of at least 5px down to a 0.75x render scale.
    assert constant("PITCH_Y") - 2 * outer >= 7
    assert constant("PITCH_X") - 2 * outer >= 7
    # Rings are drawn beneath the dots so each dot sits inside its ring.
    assert script.index('class="rda-rings"') < script.index('class="rda-dots"')


def test_demo_intro_has_a_live_current_scenario_panel() -> None:
    page = request("GET", "/").text
    demo = page[page.index('id="home-demo"') : page.index('class="demo-process"')]
    grid = demo[demo.index('class="demo-intro-grid"') :]
    assert grid.index('class="demo-intro"') < grid.index('class="scenario-panel"')
    for element in (
        "model",
        "count",
        "bar",
        "selected",
        "remaining",
        "summary",
        "defaults",
        "found",
        "rank",
    ):
        assert f'id="home-demo-scenario-{element}"' in grid
    assert 'data-icon="layers"' in grid
    script = request("GET", "/assets/home/demo.js?v=home-7").text
    # Values come from the cached capacity row, never from literals.
    assert "renderScenarioPanel(row, model, capacityPercent)" in script
    assert "row.reviewed_rows" in script and "Escenario actual" in script
    # The model choice must change a prominent value: saved defaults found.
    assert (
        "row.defaults_found" in script and "renderModelComparison(row, model)" in script
    )
    assert 'id="home-demo-model-spread"' in page
    css = request("GET", "/assets/styles.css?v=design-system-17").text
    assert "transition:transform 400ms ease" in css


def test_footer_links_both_public_data_sources() -> None:
    page = request("GET", "/").text
    footer = page[page.index("<footer>") : page.index("</footer>")]
    assert (
        'href="https://www.kaggle.com/competitions/home-credit-default-risk"' in footer
    )
    assert (
        'href="https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients"'
        in footer
    )


def test_demo_scenario_uses_buttons_and_a_grid_of_saved_combinations() -> None:
    page = request("GET", "/").text
    step = page[
        page.index('id="demo-step-1-title"') : page.index('id="demo-step-2-title"')
    ]
    assert "<select" not in step  # every option visible, one click
    assert '<div class="choice-group" id="home-demo-model">' in step
    assert '<div class="choice-group" id="home-demo-capacity">' in step
    assert 'id="home-demo-grid"' in step and "<fieldset" in step
    script = request("GET", "/assets/home/demo.js?v=home-7").text
    assert 'type="radio"' in script and "aria-pressed" in script
    assert "defaults_found" in script and "is-best" in script


def test_demo_explains_the_target_and_where_it_concentrates() -> None:
    page = request("GET", "/").text
    step = page[
        page.index('id="demo-step-2-title"') : page.index('id="demo-step-3-title"')
    ]
    assert 'aria-labelledby="demo-target-title"' in step and "TARGET = 1" in step
    assert (
        'id="home-demo-queue-finding"' in step and 'id="home-demo-target-share"' in step
    )
    script = request("GET", "/assets/home/demo.js?v=home-7").text
    # Band rates are derived from the saved cumulative capacity rows only.
    assert "function concentration(model)" in script and "total_defaults" in script
    assert "Qué busca el modelo" in script


def test_hero_animation_reveals_outcomes_from_cached_rates() -> None:
    script = request("GET", "/assets/shared/risk-distribution.js?v=shared-3").text
    assert "setOutcomes({precision, prevalence}" in script
    assert "Math.round(Number(precision) * SELECTED)" in script
    assert "later had payment difficulties" in script
    impact = request("GET", "/assets/shared/review-impact.js?v=shared-4").text
    assert "copRiskDistribution?.setOutcomes" in impact


def test_footer_credits_the_author() -> None:
    page = request("GET", "/").text
    footer = page[page.index("<footer>") : page.index("</footer>")]
    assert 'class="footer-credit"' in footer
    assert 'href="https://github.com/nevetsagetro"' in footer
    assert "NevetsAgetro" in footer
    language = request("GET", "/assets/language.js?v=toggle-15").text
    assert 'footerCredit: "Hecho con"' in language


def test_uci_has_its_own_top_section() -> None:
    home_hero = 'id="overview" aria-labelledby="overview-title"'
    uci_hero = 'id="uci-overview" aria-labelledby="uci-overview-title"'
    home = request("GET", "/").text
    assert f"{home_hero}>" in home and f"{uci_hero} hidden>" in home
    page = request("GET", "/?dataset=uci").text
    assert f"{home_hero} hidden>" in page and f"{uci_hero}>" in page

    start = page.index('id="uci-overview"')
    hero = page[start : page.index("</section>", start)]
    assert "Not approved for real credit decisions." in hero
    assert "Home Credit" not in hero
    for key in ("rows", "missed", "lift"):
        assert f'data-uci-kpi="{key}">—<' in hero

    overview = request("GET", "/assets/uci/overview.js?v=uci-2").text
    assert "/api/policy-capacity?capacity=0.10" in overview
    assert "text.unavailable" in overview
    language = request("GET", "/assets/language.js?v=toggle-15").text
    assert "¿Qué clientes podrían no pagar su tarjeta el mes que viene?" in language


def test_uci_technical_panels_are_in_a_collapsed_deep_dive() -> None:
    page = request("GET", "/?dataset=uci").text
    start = page.index('<details class="home-deep-dive" id="uci-deep-dive">')
    deep_dive = page[start : page.index("<footer", start)]
    for panel in (
        "metrics",
        "methods",
        "model-lab",
        "roc",
        "probability",
        "calibration",
        "threshold",
        "capacity",
    ):
        assert f'id="{panel}-panel"' in deep_dive


def test_uci_header_links_and_threshold_buttons() -> None:
    controller = request("GET", "/assets/uci/controller.js?v=uci-8").text
    for anchor in ("#uci-overview", "#metrics-panel", "#methods-panel"):
        assert f'"{anchor}"' in controller
    controller = request("GET", "/assets/uci/deep-dive.js?v=uci-1").text
    # Named positions: "more selective" must still raise a useful number of alerts.
    assert "low: 0.1, balanced: Number(" in controller and "high: 0.5}" in controller
    points = request("GET", "/api/threshold-sweep?model=lightgbm").json()["points"]
    selective = next(row for row in points if row["threshold"] == 0.5)
    assert selective["true_positives"] > 300


def _per_hundred(row: dict[str, Any]) -> list[int]:
    """Largest remainder rounding, as in uci/client-groups.js."""
    keys = ("true_positives", "false_positives", "false_negatives", "true_negatives")
    total = sum(row[key] for key in keys)
    exact = [row[key] / total * 100 for key in keys]
    counts = [int(value) for value in exact]
    order = sorted(range(4), key=lambda index: counts[index] - exact[index])
    for index in order[: 100 - sum(counts)]:
        counts[index] += 1
    return counts


def test_uci_client_group_counts_come_from_the_cached_sweep() -> None:
    sweep = request("GET", "/api/threshold-sweep?model=lightgbm").json()
    rows = {row["threshold"]: row for row in sweep["points"]}
    selective = _per_hundred(rows[0.5])
    balanced = _per_hundred(sweep["best_f1"])
    catch_more = _per_hundred(rows[0.1])
    # identified, false alarms, missed, correctly left unflagged
    assert catch_more == [20, 48, 2, 30]
    assert balanced == [13, 13, 9, 65]
    assert selective == [8, 4, 14, 74]
    # Same 22 clients in every scenario; stricter flags a subset.
    for smaller, larger in ((selective, balanced), (balanced, catch_more)):
        assert smaller[0] <= larger[0] and smaller[1] <= larger[1]
        assert smaller[0] + smaller[2] == larger[0] + larger[2] == 22


def test_uci_client_groups_replace_the_alert_line() -> None:
    page = request("GET", "/?dataset=uci").text
    start = page.index('id="uci-decision"')
    section = page[start : page.index("</section>", start)]
    assert start < page.index('id="uci-deep-dive"')
    assert "What happens when we flag more clients?" in section
    assert "<aside" not in section and "perfect setting" not in page
    assert "assets/uci/client-groups.js?v=uci-3" in page
    assert request("GET", "/assets/uci/alert-line.js").status_code == 404

    script = request("GET", "/assets/uci/client-groups.js?v=uci-3").text
    assert "/api/threshold-sweep?model=lightgbm" in script
    copy = script[script.index("const copy = {") : script.index("// ---------- Counts")]
    for text in ("Catch more", "Be selective", "Detectar más", "Ser selectivo"):
        assert text in copy
    for text in ("Missed a payment", "Paid on time", "No pagaron", "Pagaron a tiempo"):
        assert text in copy
    for text in (
        "Colored dots show who the model flags.",
        "of 100 clients flagged",
        "alerts correctly identified a missed payment.",
        "more missed payments than Balanced means",
        "additional false alarms.",
        "missed payments go undetected.",
        "de 100 clientes con alerta",
        "alertas identificaron correctamente un impago.",
        "falsas alarmas adicionales.",
        "impagos pasan desapercibidos.",
    ):
        assert text in copy
    # Technical terms stay in the deep dive.
    for term in ("threshold", "precision", "recall", "umbral"):
        assert term not in copy.lower()


def test_uci_client_groups_demonstration_is_motion_aware() -> None:
    script = request("GET", "/assets/uci/client-groups.js?v=uci-3").text
    order = '["balanced", "catch", "selective", "balanced"]'
    assert f"const DEMONSTRATION = {order};" in script
    assert "const SCENARIO_SECONDS = 4;" in script
    # The spoken total uses the final counts, not the number still animating.
    assert "${counts.identified + counts.falseAlarm} ${text.flagged}" in script
    seconds = re.search(r"const CHANGE_SECONDS = ([0-9.]+);", script)
    assert seconds and 0.6 <= float(seconds.group(1)) <= 0.9
    for feature in (
        "prefers-reduced-motion",
        "IntersectionObserver",
        "visibilitychange",
        "endDemonstration()",
    ):
        assert feature in script


def test_uci_hero_compares_random_and_model_selection() -> None:
    page = request("GET", "/?dataset=uci").text
    start = page.index('id="uci-overview"')
    hero = page[start : page.index("</section>", start)]
    assert "Who would you review first?" in hero
    assert "I built a model using six months" in hero
    for name in ("random", "model"):
        assert f'data-compare="{name}"' in hero
    policy = request("GET", "/api/policy-capacity?capacity=0.10").json()
    row = next(item for item in policy["models"] if item["model"] == "lightgbm")
    assert round(row["prevalence"] * 10) == 2
    assert round(row["precision_at_capacity"] * 10) == 7
    script = request("GET", "/assets/uci/overview.js?v=uci-2").text
    assert (
        "precision_at_capacity" in script and "¿A quién revisarías primero?" in script
    )


LESSONS = ("first", "cost", "setting", "next")


def test_uci_reflection_sits_between_the_animation_and_the_deep_dive() -> None:
    page = request("GET", "/?dataset=uci").text
    decision = page.index('id="uci-decision"')
    reflection = page.index('id="uci-reflection"')
    assert decision < reflection < page.index('id="uci-deep-dive"')
    script = request("GET", "/assets/uci/reflection.js?v=uci-2").text
    order = [page.index(f'data-lesson="{name}"') for name in LESSONS]
    assert order == sorted(order)
    for text in (
        "What I learned from building this model",
        "What I'd test next",
        "Lo que aprendí al construir este modelo",
        "Qué probaría después",
        "Figures from LightGBM validation results.",
    ):
        assert text in script

    # Findings are calculated in the page; these are the values they show.
    def right(capacity: str) -> int:
        policy = request("GET", f"/api/policy-capacity?capacity={capacity}").json()
        row = next(item for item in policy["models"] if item["model"] == "lightgbm")
        return int(round(row["precision_at_capacity"] * 100))

    assert (right("0.05"), right("0.30")) == (74, 47)
    sweep = request("GET", "/api/threshold-sweep?model=lightgbm").json()
    more = next(row for row in sweep["points"] if row["threshold"] == 0.1)
    best = sweep["best_f1"]
    found = more["true_positives"] - best["true_positives"]
    alarms = more["false_positives"] - best["false_positives"]
    assert round((found + alarms) / found) == 6
    assert not re.search(r"\b(74|47)\b", script)


def test_uci_metrics_include_test_reference_and_model_gap() -> None:
    metrics = request("GET", "/api/metrics").json()
    final_test = metrics["final_test"]
    assert final_test["test_status"] == "consumed"
    assert "opened more than once" in final_test["note"]
    page = request("GET", "/?dataset=uci").text
    assert "tests used once" not in page
    models = {"lightgbm", "logistic_regression"}
    assert {row["model"] for row in final_test["models"]} == models
    lightgbm = next(row for row in final_test["models"] if row["model"] == "lightgbm")
    assert round(lightgbm["roc_auc"], 3) == 0.787

    prevalence = metrics["no_skill"]["average_precision"]
    assert round(prevalence, 4) == 0.2211
    assert metrics["no_skill"]["brier_score"] == prevalence * (1 - prevalence)

    gap = metrics["model_gap"]
    scores = {row["model"]: row["average_precision"] for row in metrics["validation"]}
    expected = scores["lightgbm"] - scores["logistic_regression"]
    assert abs(gap["delta"] - expected) < 1e-9
    # "Only slightly ahead" needs a small lead and a range that includes zero.
    assert gap["delta_ci_95"][0] < 0 < gap["delta_ci_95"][1]


def test_uci_precision_is_undefined_without_alerts() -> None:
    for model in ("lightgbm", "logistic_regression"):
        sweep = request("GET", f"/api/threshold-sweep?model={model}").json()
        for row in sweep["points"]:
            alerts = row["true_positives"] + row["false_positives"]
            assert (row["precision"] is None) == (alerts == 0)


def test_uci_deep_dive_findings_match_the_evidence() -> None:
    lab = request("GET", "/api/model-lab").json()["models"]["lightgbm"]["selected"]
    default, chosen = lab["validation_at_0_5"], lab["validation_at_selected_threshold"]
    base = next(
        row
        for row in request("GET", "/api/metrics").json()["validation"]
        if row["model"] == "lightgbm"
    )
    # Moving the alert line gains far more F1 than tuning does.
    assert chosen["f1"] - default["f1"] > 10 * (default["f1"] - base["f1"]) > 0

    calibration = request("GET", "/api/calibration").json()["models"]
    points = next(row for row in calibration if row["model"] == "lightgbm")["points"]
    cases = sum(point["cases"] for point in points)
    gap = sum(
        point["cases"]
        * abs(point["mean_predicted_probability"] - point["observed_default_rate"])
        for point in points
    )
    assert round(gap / cases * 100, 1) == 0.9
    assert points[-1]["cases"] < 10  # "The highest band has very few clients."


def test_uci_deep_dive_copy_is_complete_in_spanish() -> None:
    page = request("GET", "/?dataset=uci").text
    copy = request("GET", "/assets/uci/deep-dive-copy.js?v=uci-1").text
    spanish = copy[copy.index("const es = {") : copy.index("const sentences")]
    keys = set(re.findall(r'data-dd(?:-label)?="(\w+)"', page))
    assert len(keys) > 40
    missing = {key for key in keys if not re.search(rf"\b{key}: ", spanish)}
    assert missing == set()
    # Results are calculated in the browser, never written in the copy.
    script = request("GET", "/assets/uci/deep-dive.js?v=uci-1").text
    for figure in ("0.784", "0.787", "69.1", "69.8", "55.0%", "0.172"):
        assert figure not in copy and figure not in script
