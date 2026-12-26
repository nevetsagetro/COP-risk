"""FastAPI entrypoint for the local academic analytical lab."""

from __future__ import annotations

import os
from collections.abc import Callable
from functools import lru_cache
from pathlib import Path
from typing import Any

import plotly  # type: ignore[import-untyped]
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, PlainTextResponse, Response
from pydantic import BaseModel, Field

from cop.serving.academic import AcademicService
from cop.serving.home_credit import HomeCreditService
from cop.serving.pins import EvidencePins, load_evidence_pins

PROJECT_ROOT = Path(__file__).resolve().parents[2]
WEB_DIRECTORY = PROJECT_ROOT / "app" / "web"
PLOTLY_ASSET = Path(plotly.__file__).resolve().parent / "package_data" / "plotly.min.js"


def _project_path(value: str) -> Path:
    """Resolve local configuration paths independently from the launch cwd."""
    path = Path(value)
    return path if path.is_absolute() else PROJECT_ROOT / path


CONFIG_PATH = _project_path(
    os.environ.get("COP_CONFIG_PATH", "configs/training/uci-baseline.yaml")
)
PINS_PATH = _project_path(
    os.environ.get("COP_EVIDENCE_PINS", "configs/static-site.yaml")
)


@lru_cache(maxsize=1)
def get_evidence_pins() -> EvidencePins:
    return load_evidence_pins(PINS_PATH, PROJECT_ROOT)


class PredictionRequest(BaseModel):
    features: dict[str, float] | None = Field(
        None, description="Complete vector of the 19 approved features."
    )
    case_id: str | None = Field(
        None, description="Validation case used as the base for partial changes."
    )
    overrides: dict[str, float] | None = Field(
        None, description="Only the variables the user wants to modify."
    )


@lru_cache(maxsize=1)
def get_service() -> AcademicService:
    return AcademicService(CONFIG_PATH)


@lru_cache(maxsize=1)
def get_home_credit_service() -> HomeCreditService:
    snapshot = _project_path(
        os.environ.get("COP_HOME_CREDIT_SNAPSHOT", "data/processed/home-credit-static")
    )
    pins = get_evidence_pins()
    configured_run = os.environ.get("COP_HOME_CREDIT_RUN")
    run = _project_path(configured_run) if configured_run else pins.home_credit_run.path
    comparison_snapshot = _project_path(
        os.environ.get(
            "COP_HOME_CREDIT_V2_SNAPSHOT", "data/processed/home-credit-static-v2"
        )
    )
    configured_comparison_run = os.environ.get("COP_HOME_CREDIT_V2_RUN")
    comparison_run: Path | None = (
        _project_path(configured_comparison_run)
        if configured_comparison_run
        else pins.home_credit_comparison_run.path
    )
    if comparison_run is not None and not comparison_run.exists():
        comparison_run = None
    v3_snapshot = _project_path(
        os.environ.get(
            "COP_HOME_CREDIT_V3_SNAPSHOT", "data/processed/home-credit-static-v3"
        )
    )
    configured_v3_run = os.environ.get("COP_HOME_CREDIT_V3_RUN")
    v3_run = (
        _project_path(configured_v3_run)
        if configured_v3_run
        else PROJECT_ROOT / "runs/home-credit-static-v3"
    )
    v4_snapshot = _project_path(
        os.environ.get(
            "COP_HOME_CREDIT_V4_SNAPSHOT", "data/processed/home-credit-static-v4"
        )
    )
    configured_v4_run = os.environ.get("COP_HOME_CREDIT_V4_RUN")
    v4_run = (
        _project_path(configured_v4_run)
        if configured_v4_run
        else PROJECT_ROOT / "runs/home-credit-static-v4"
    )
    v5_snapshot = _project_path(
        os.environ.get(
            "COP_HOME_CREDIT_V5_SNAPSHOT", "data/processed/home-credit-static-v5"
        )
    )
    configured_v5_run = os.environ.get("COP_HOME_CREDIT_V5_RUN")
    v5_run = (
        _project_path(configured_v5_run)
        if configured_v5_run
        else PROJECT_ROOT / "runs/home-credit-static-v5"
    )
    v6_snapshot = _project_path(
        os.environ.get(
            "COP_HOME_CREDIT_V6_SNAPSHOT", "data/processed/home-credit-static-v6"
        )
    )
    configured_v6_run = os.environ.get("COP_HOME_CREDIT_V6_RUN")
    v6_run = (
        _project_path(configured_v6_run)
        if configured_v6_run
        else PROJECT_ROOT / "runs/home-credit-static-v6"
    )
    return HomeCreditService(
        snapshot,
        run,
        comparison_snapshot_directory=(
            comparison_snapshot if comparison_run is not None else None
        ),
        comparison_run_directory=comparison_run,
        v3_snapshot_directory=v3_snapshot if v3_run.exists() else None,
        v3_run_directory=v3_run if v3_run.exists() else None,
        v4_snapshot_directory=v4_snapshot if v4_run.exists() else None,
        v4_run_directory=v4_run if v4_run.exists() else None,
        v5_snapshot_directory=v5_snapshot if v5_run.exists() else None,
        v5_run_directory=v5_run if v5_run.exists() else None,
        v6_snapshot_directory=v6_snapshot if v6_run.exists() else None,
        v6_run_directory=v6_run if v6_run.exists() else None,
    )


app = FastAPI(
    title="COP Academic Credit-Risk API",
    version="0.1.0",
    description=(
        "Local serving for the UCI academic baseline. Not approved for "
        "real credit decisions."
    ),
)


def _final_test_status(load: Callable[[], str]) -> str:
    try:
        return load()
    except (FileNotFoundError, KeyError, ValueError):
        return "unavailable"


@app.get("/health")
def health() -> dict[str, Any]:
    """Report liveness and the recorded state of each dataset's final test."""
    return {
        "status": "ok",
        "final_test": {
            "uci": _final_test_status(lambda: get_service().final_test_status()),
            "home_credit": _final_test_status(
                lambda: get_home_credit_service().final_test_status()
            ),
        },
    }


@app.get("/api/overview")
async def overview() -> dict[str, Any]:
    return get_service().overview()


@app.get("/api/metrics")
async def metrics() -> dict[str, Any]:
    return get_service().metrics()


@app.get("/api/roc")
async def roc() -> dict[str, Any]:
    return get_service().roc()


@app.get("/api/probabilities")
async def probabilities() -> dict[str, Any]:
    return get_service().probability_distribution()


@app.get("/api/calibration")
async def calibration() -> dict[str, Any]:
    try:
        return get_service().calibration()
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/examples")
async def examples() -> dict[str, Any]:
    return get_service().examples()


@app.get("/api/threshold-sweep")
async def threshold_sweep(
    model: str = Query("lightgbm", description="Academic model to explore."),
) -> dict[str, Any]:
    try:
        return get_service().threshold_sweep(model)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@app.get("/api/model-lab")
async def model_lab() -> dict[str, Any]:
    try:
        return get_service().model_lab()
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/home-credit")
async def home_credit() -> dict[str, Any]:
    try:
        return get_home_credit_service().summary()
    except (FileNotFoundError, KeyError, ValueError) as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/home-credit/academic")
async def home_credit_academic() -> dict[str, Any]:
    try:
        return get_home_credit_service().academic_evidence()
    except (FileNotFoundError, KeyError, ValueError) as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/home-credit/eda")
async def home_credit_eda() -> dict[str, Any]:
    try:
        return get_home_credit_service().eda_report()
    except (FileNotFoundError, KeyError, ValueError) as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.get("/api/policy-capacity")
async def policy_capacity(
    capacity: float = Query(
        0.10,
        ge=0.01,
        le=1.0,
        description="Fraction of validation cases available for academic review.",
    ),
) -> dict[str, Any]:
    try:
        return get_service().capacity_policy(capacity)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/api/predict")
async def predict(request: PredictionRequest) -> dict[str, Any]:
    try:
        if request.case_id is not None:
            return get_service().predict_example(
                request.case_id, request.overrides or {}
            )
        if request.features is None:
            raise ValueError("Provide either features or case_id")
        return get_service().predict(request.features)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.get("/assets/{asset_name:path}", include_in_schema=False)
async def asset(asset_name: str) -> Response:
    assets = {
        "app.js": ("application/javascript; charset=utf-8", WEB_DIRECTORY / "app.js"),
        "language.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "language.js",
        ),
        "styles.css": ("text/css; charset=utf-8", WEB_DIRECTORY / "styles.css"),
        "favicon.svg": ("image/svg+xml", WEB_DIRECTORY / "favicon.svg"),
        "apple-touch-icon.png": ("image/png", WEB_DIRECTORY / "apple-touch-icon.png"),
        "plotly.min.js": ("application/javascript; charset=utf-8", PLOTLY_ASSET),
        "core/chart-lifecycle.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "core" / "chart-lifecycle.js",
        ),
        "core/plotly-layout.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "core" / "plotly-layout.js",
        ),
        "home/chart-lifecycle.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "chart-lifecycle.js",
        ),
        "uci/chart-lifecycle.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "chart-lifecycle.js",
        ),
        "core/presentation.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "core" / "presentation.js",
        ),
        "core/runtime.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "core" / "runtime.js",
        ),
        "shared/model-lab.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "shared" / "model-lab.js",
        ),
        "uci/controller.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "controller.js",
        ),
        "uci/overview.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "overview.js",
        ),
        "uci/client-groups.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "client-groups.js",
        ),
        "uci/reflection.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "reflection.js",
        ),
        "uci/deep-dive-copy.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "deep-dive-copy.js",
        ),
        "uci/deep-dive.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "uci" / "deep-dive.js",
        ),
        "home/overview.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "overview.js",
        ),
        "home/eda.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "eda.js",
        ),
        "home/mechanics.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "mechanics.js",
        ),
        "home/academic.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "academic.js",
        ),
        "home/journey.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "journey.js",
        ),
        "home/demo.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "demo.js",
        ),
        "shared/components.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "shared" / "components.js",
        ),
        "shared/review-impact.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "shared" / "review-impact.js",
        ),
        "shared/risk-distribution.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "shared" / "risk-distribution.js",
        ),
        "shared/icons.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "shared" / "icons.js",
        ),
        "home/controller.js": (
            "application/javascript; charset=utf-8",
            WEB_DIRECTORY / "home" / "controller.js",
        ),
    }
    content_type, path = assets.get(asset_name, ("", Path("")))
    if not content_type or not path.is_file():
        raise HTTPException(status_code=404, detail="Asset not found")
    headers = {"Cache-Control": "no-cache, must-revalidate"}
    if content_type == "image/png":
        return Response(path.read_bytes(), media_type=content_type, headers=headers)
    return PlainTextResponse(
        path.read_text(encoding="utf-8"),
        media_type=content_type,
        headers=headers,
    )


@app.get("/", include_in_schema=False)
async def index(request: Request) -> HTMLResponse:
    markup = (WEB_DIRECTORY / "index.html").read_text(encoding="utf-8")
    if request.query_params.get("dataset") == "uci":
        markup = (
            markup.replace(
                'class="dataset-tab is-active" id="tab-home-button"',
                'class="dataset-tab" id="tab-home-button"',
            )
            .replace(
                'id="tab-home-button" type="button" role="tab" aria-selected="true"',
                'id="tab-home-button" type="button" role="tab" aria-selected="false"',
            )
            .replace(
                'class="dataset-tab" id="tab-uci-button"',
                'class="dataset-tab is-active" id="tab-uci-button"',
            )
            .replace(
                'id="tab-uci-button" type="button" role="tab" aria-selected="false"',
                'id="tab-uci-button" type="button" role="tab" aria-selected="true"',
            )
            .replace(
                'id="tab-home" class="dataset-tab-panel" role="tabpanel" '
                'aria-labelledby="tab-home-button">',
                'id="tab-home" class="dataset-tab-panel" role="tabpanel" '
                'aria-labelledby="tab-home-button" hidden>',
            )
            .replace(
                'id="tab-uci" class="dataset-tab-panel" role="tabpanel" '
                'aria-labelledby="tab-uci-button" hidden>',
                'id="tab-uci" class="dataset-tab-panel" role="tabpanel" '
                'aria-labelledby="tab-uci-button">',
            )
            .replace(
                'id="overview" aria-labelledby="overview-title">',
                'id="overview" aria-labelledby="overview-title" hidden>',
            )
            .replace(
                'id="uci-overview" aria-labelledby="uci-overview-title" hidden>',
                'id="uci-overview" aria-labelledby="uci-overview-title">',
            )
        )
    return HTMLResponse(markup, headers={"Cache-Control": "no-store"})
