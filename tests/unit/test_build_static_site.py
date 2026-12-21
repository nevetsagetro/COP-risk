from __future__ import annotations

import json
import re
from pathlib import Path

import pytest
from scripts.build_static_site import MARKER, BuildError, build_site

ROOT = Path(__file__).resolve().parents[2]


def _web(tmp_path: Path, index: str | None = None) -> Path:
    web = tmp_path / "web"
    (web / "core").mkdir(parents=True)
    (web / "index.html").write_text(
        index
        or '<!doctype html>\n<html lang="en">\n<script src="assets/core/a.js">'
        "</script>\n</html>\n",
        encoding="utf-8",
    )
    (web / "core" / "a.js").write_text("console.log(1);\n", encoding="utf-8")
    (web / "styles.css").write_text("body{}\n", encoding="utf-8")
    (web / "notes.txt").write_text("not published\n", encoding="utf-8")
    return web


def _evidence(tmp_path: Path) -> Path:
    evidence = tmp_path / "evidence"
    evidence.mkdir()
    (evidence / "overview.json").write_text('{"ok":true}\n', encoding="utf-8")
    return evidence


def _plotly(tmp_path: Path) -> Path:
    asset = tmp_path / "plotly.min.js"
    asset.write_text("/* plotly */\n", encoding="utf-8")
    return asset


def test_build_publishes_static_index_assets_and_data(tmp_path: Path) -> None:
    out = tmp_path / "site"

    published = build_site(_web(tmp_path), _evidence(tmp_path), _plotly(tmp_path), out)

    assert set(published) == {
        MARKER,
        ".nojekyll",
        "404.html",
        "index.html",
        "assets/core/a.js",
        "assets/styles.css",
        "assets/plotly.min.js",
        "data/overview.json",
    }
    assert '<html lang="en" data-mode="static">' in (out / "index.html").read_text()


def test_rebuild_replaces_only_builder_output(tmp_path: Path) -> None:
    out = tmp_path / "site"
    inputs = (_web(tmp_path), _evidence(tmp_path), _plotly(tmp_path))
    build_site(*inputs, out)
    (out / "stale.txt").write_text("old")

    build_site(*inputs, out)

    assert not (out / "stale.txt").exists()

    foreign = tmp_path / "foreign"
    foreign.mkdir()
    (foreign / "keep.txt").write_text("keep")
    with pytest.raises(BuildError, match="not created by this builder"):
        build_site(*inputs, foreign)
    assert (foreign / "keep.txt").exists()


def test_build_rejects_absolute_asset_paths(tmp_path: Path) -> None:
    web = _web(
        tmp_path,
        '<html lang="en"><script src="/assets/core/a.js"></script></html>',
    )

    with pytest.raises(BuildError, match="relative asset paths"):
        build_site(web, _evidence(tmp_path), _plotly(tmp_path), tmp_path / "site")


def test_build_rejects_run_and_data_sources(tmp_path: Path) -> None:
    with pytest.raises(BuildError, match="runs/"):
        build_site(_web(tmp_path), ROOT / "runs", _plotly(tmp_path), tmp_path / "site")


def test_repository_index_references_only_published_paths(tmp_path: Path) -> None:
    out = tmp_path / "site"
    published = set(
        build_site(
            ROOT / "app" / "web", ROOT / "static-evidence", _plotly(tmp_path), out
        )
    )
    index = (out / "index.html").read_text(encoding="utf-8")
    references = {
        reference.split("?", 1)[0]
        for reference in re.findall(r'(?:src|href)="(assets/[^"]+)"', index)
    }

    assert references
    assert references <= published
    assert all(
        json.loads((out / path).read_text(encoding="utf-8")) is not None
        for path in published
        if path.startswith("data/")
    )
