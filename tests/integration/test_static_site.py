"""Serve the built site under a GitHub Pages sub-path and request every file
the page needs (ExecPlan 0052). Uses only tracked inputs, so it also runs in
the Pages workflow."""

from __future__ import annotations

import re
import threading
import urllib.request
from collections.abc import Iterator
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from scripts.build_static_site import build_site

ROOT = Path(__file__).resolve().parents[2]
SUB_PATH = "COP-risk"


class _QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        return


@pytest.fixture()
def served_site(tmp_path: Path) -> Iterator[str]:
    plotly = tmp_path / "plotly.min.js"
    plotly.write_text("window.Plotly = {};\n", encoding="utf-8")
    build_site(
        ROOT / "app" / "web",
        ROOT / "static-evidence",
        plotly,
        tmp_path / "root" / SUB_PATH,
    )
    handler = partial(_QuietHandler, directory=str(tmp_path / "root"))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_address[1]}/{SUB_PATH}/"
    finally:
        server.shutdown()
        server.server_close()


def _get(url: str) -> tuple[int, str]:
    with urllib.request.urlopen(url, timeout=5) as response:  # noqa: S310
        return response.status, response.read().decode("utf-8")


def _status(url: str) -> int:
    """Status only: assets include binary files such as the PNG touch icon."""
    with urllib.request.urlopen(url, timeout=5) as response:  # noqa: S310
        response.read()
        return int(response.status)


def test_site_serves_every_asset_and_data_file_under_sub_path(
    served_site: str,
) -> None:
    status, index = _get(served_site)
    assert status == 200
    assert 'data-mode="static"' in index
    assert "Not approved for real credit decisions." in index

    assets = re.findall(r'(?:src|href)="(assets/[^"]+)"', index)
    assert assets
    for asset in assets:
        assert _status(served_site + asset) == 200, asset

    runtime = _get(served_site + "assets/core/runtime.js")[1]
    data_files = set(re.findall(r'"([a-z_-]+\.json)"', runtime)) | {
        "threshold-sweep-lightgbm.json",
        "threshold-sweep-logistic_regression.json",
        "manifest.json",
    }
    for name in sorted(data_files):
        assert _get(f"{served_site}data/{name}")[0] == 200, name


def test_site_has_no_absolute_paths_or_remote_scripts(served_site: str) -> None:
    index = _get(served_site)[1]

    assert '="/' not in index.replace('="//', "")
    assert not re.search(r'<script[^>]+src="https?://', index)
    assert "/api/predict" not in index
