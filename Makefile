.PHONY: all reproduce reproduce-home-credit resampling-report materialize-home-credit-v5 materialize-home-credit-v6 breadth breadth-report static-evidence site

TRIALS ?= 50
# Match the bounded budget used by the published evidence so the one-command
# path reuses valid reports. Set THREADS=1 for an explicit lower-budget run.
THREADS ?= 2
BATCH_SIZE ?= 5
RESAMPLING_TIMEOUT ?= 1800
BREADTH_TRIALS ?= 3
BREADTH_SNAPSHOT ?= data/processed/home-credit-static-v5
BREADTH_RUN ?= runs/home-credit-static-v5
BREADTH_BASELINE_RUN ?= runs/home-credit-static-v3
BREADTH_BASELINE_MANIFEST ?= data/processed/home-credit-static-v3/manifest.json
V6_SNAPSHOT ?= data/processed/home-credit-static-v6

all: reproduce breadth-report

reproduce: reproduce-home-credit

reproduce-home-credit:
	COP_NUM_THREADS=$(THREADS) .venv/bin/python scripts/reproduce_home_credit.py --trials $(TRIALS) --threads $(THREADS) --batch-size $(BATCH_SIZE)

# Optional, deliberately separate evidence run. It resumes the published
# chain and gives only SMOTE-Tomek the longer bounded timeout.
resampling-report:
	COP_NUM_THREADS=$(THREADS) .venv/bin/python scripts/reproduce_home_credit.py --trials $(TRIALS) --threads $(THREADS) --batch-size $(BATCH_SIZE) --include-resampling --resampling-timeout $(RESAMPLING_TIMEOUT)

materialize-home-credit-v5:
	.venv/bin/python scripts/materialize_home_credit_v5.py --source data/processed/home-credit-static-v3 --raw data/raw/home-credit --output $(BREADTH_SNAPSHOT)

materialize-home-credit-v6:
	COP_NUM_THREADS=$(THREADS) .venv/bin/python scripts/materialize_home_credit_v6.py --source $(BREADTH_SNAPSHOT) --raw data/raw/home-credit --output $(V6_SNAPSHOT)

breadth: materialize-home-credit-v5
	COP_NUM_THREADS=$(THREADS) .venv/bin/python scripts/run_home_credit_breadth_benchmark.py --snapshot $(BREADTH_SNAPSHOT) --run $(BREADTH_RUN) --threads $(THREADS) --trials $(BREADTH_TRIALS)

breadth-report: breadth
	.venv/bin/python scripts/compare_home_credit_breadth.py --baseline-run $(BREADTH_BASELINE_RUN) --breadth-run $(BREADTH_RUN) --baseline-manifest $(BREADTH_BASELINE_MANIFEST) --breadth-manifest $(BREADTH_SNAPSHOT)/manifest.json --output $(BREADTH_RUN)/breadth-comparison-v3-v5.json

# Public static site (ExecPlan 0052). `static-evidence` refreshes the committed
# aggregate JSON from the pinned local runs; review the diff before committing.
# `site` checks that the committed evidence is current, runs the contract and
# sub-path smoke tests, and builds _site/ exactly as the Pages workflow does.
static-evidence:
	.venv/bin/python scripts/export_static_evidence.py

site:
	.venv/bin/python scripts/export_static_evidence.py --check
	.venv/bin/python -m pytest -q -p no:cacheprovider tests/unit/test_static_evidence.py tests/unit/test_build_static_site.py tests/integration/test_static_site.py
	.venv/bin/python scripts/build_static_site.py --out _site
