# Predictive Maintenance & Asset Anomaly Detection Platform

An end-to-end Enterprise Asset Management (EAM) predictive maintenance platform that estimates industrial machine failure probability from operating and sensor telemetry, explains individual predictions using local SHAP feature attributions, serves validated inference through FastAPI, enforces a deterministic ML quality gate in CI/CD, and ships as a containerized service to GitHub Container Registry (GHCR).

> **Scope & Demonstration Disclaimer:** This project uses the synthetic **AI4I 2020 Predictive Maintenance Dataset** (UCI Machine Learning Repository, ID 601, CC BY 4.0). Alert rules (`0.35` warning, `0.50` decision, `0.70` critical) and risk summaries are engineering demonstrations and **do not** represent certified real-world operational safety limits.

---

## What This Project Actually Does

In simple terms, this project is an **early-warning system for factory machines**.

Normally, factories either wait until a machine breaks down (expensive downtime) or replace parts on a fixed calendar schedule even when the machine is fine (wasted labor and parts). This platform takes sensor numbers from a milling machine—how hot it is, how fast it is spinning, how much twisting force (torque) it is under, and how worn the cutting tool is—and **predicts how likely the machine is to fail right now, and why**.

1. **Learns from past machine data (Training):** Uses 10,000 labeled readings from the AI4I 2020 dataset (`~3.4%` failure rate), computes 3 physics clues (**temperature difference**, **mechanical power**, and **wear × torque strain**), compares multiple ML models, and selects the best performer (**Random Forest**).
2. **Enforces a quality check (Safety Gate):** Evaluates the model on 2,000 unseen test records; if it misses the minimum quality bar (`F1 >= 0.78`, `PR-AUC >= 0.80`, `Recall >= 0.75`), the CI pipeline stops and refuses to publish.
3. **Serves live predictions (FastAPI Backend):** Returns a failure probability, an alert level (**NORMAL** `< 35%`, **WARNING** `35%–69%`, **CRITICAL** `>= 70%`), a plain-English recommendation, and the **top 3 sensor drivers** behind that prediction via SHAP.
4. **Provides an operator dashboard (React Frontend):** Lets users load sample profiles (*Normal*, *Warning*, *Critical*) or edit sensor values, see derived physics metrics update live, and inspect the risk gauge, SHAP drivers, and session history.
5. **Packages & ships automatically (Docker + GitHub Actions):** Runs lint/tests/model checks on every push and builds + publishes the API container image to GHCR on `main` and release tags.

---

## Problem Statement

Unplanned industrial equipment failures cause costly downtime and asset damage, while overly aggressive preventive schedules waste technician capacity. Using operating telemetry (`Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]`), the platform solves a heavily imbalanced binary classification task (`Machine failure`: **3.39%** failure rate across 10,000 records) while preventing target leakage (explicitly excluding `TWF`, `HDF`, `PWF`, `OSF`, `RNF`, `UDI`, and `Product ID` from model features).

---

## System Architecture

```mermaid
flowchart LR
    subgraph Data_ML["Offline Training & Quality Gate (Python / scikit-learn / XGBoost)"]
        UCI["UCI AI4I 2020 CSV"] --> Val["Data Validation & Leakage Check"]
        Val --> Split["Stratified 60/20/20 Split"]
        Split --> Feat["DomainFeatureEngineer\n(temp_diff_K, mechanical_power_W, wear_torque_product)"]
        Feat --> Train["Model Selection\n(Dummy, LogReg, RandomForest, XGBoost)"]
        Train --> Gate{"CI Quality Gate\nF1 >= 0.78 | PR-AUC >= 0.80 | Recall >= 0.75"}
        Gate -- Pass --> Art["models/predictive_maintenance_pipeline.joblib\nmodels/model_metadata.json"]
    end

    subgraph Serving["Containerized Inference API (FastAPI + Uvicorn + SHAP)"]
        Art --> Loader["PredictorService (lifespan)"]
        Loader --> API["GET /health | GET /model-info | POST /predict"]
        API --> SHAP["SHAP TreeExplainer\n(Top 3 Local Risk Drivers)"]
    end

    subgraph Client["Monitoring Dashboard (React + TypeScript + Vite)"]
        UI["Telemetry Form, Presets & Session History"] <--> API
    end

    subgraph Delivery["CI/CD & Registry"]
        GH["GitHub Actions (ci.yml + publish-image.yml)"] --> GHCR["ghcr.io/gtkk98/predictive-maintenance-api"]
    end
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **ML & Data** | Python 3.12, `uv`, `pandas`, `numpy`, `scikit-learn`, `xgboost`, `shap`, `joblib`, `matplotlib`, `seaborn`, `pyyaml` |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2, `pydantic-settings` |
| **Frontend UI** | React 19, TypeScript, Vite |
| **Testing & Linting** | `pytest`, `httpx`, `ruff` |
| **Packaging & CI/CD** | Docker (multi-stage `python:3.12-slim`), GitHub Actions, GitHub Container Registry (GHCR) |

---

## Repository Structure

```text
predictive-maintenance-platform/
├── .github/workflows/
│   ├── ci.yml                     # PR & main CI: ruff, train, quality gate, pytest, frontend build
│   └── publish-image.yml          # main & v*.*.* CD: verify/train -> build & push GHCR image
├── backend/
│   ├── app/
│   │   ├── api/routes.py          # /health, /model-info, /predict endpoints
│   │   ├── core/config.py         # Pydantic Settings (artifact paths, CORS)
│   │   ├── schemas/prediction.py  # Request/response validation & bounds
│   │   ├── services/predictor.py  # Model lifecycle loader
│   │   └── main.py                # FastAPI app factory & lifespan
│   └── tests/                     # API, feature engineering & predictor tests (7 tests)
├── configs/model_config.yaml      # Splits, hyperparameters, thresholds & CI quality gate
├── frontend/                      # React + TypeScript + Vite telemetry & explainability UI
├── models/                        # Versioned joblib artifact & model_metadata.json (gitignored)
├── reports/
│   ├── eda_findings.md
│   ├── model_comparison.md
│   ├── model_evaluation.md
│   └── figures/                   # EDA & held-out test diagnostic plots
├── scripts/
│   ├── download_data.py           # Deterministic download from UCI Repository
│   └── run_eda.py                 # Generates EDA statistical summary & charts
├── src/predictive_maintenance/
│   ├── data/                      # Dataset loading, stratified splits, schema/leakage checks
│   ├── features/                  # Inference-safe DomainFeatureEngineer & ColumnTransformer
│   ├── inference/                 # MaintenancePredictor + SHAP TreeExplainer wrapper
│   └── training/                  # Multi-model comparison & held-out test quality gate
├── Dockerfile
├── .dockerignore
└── pyproject.toml
```

---

## Local Setup & Reproduction

### 1. Python Environment & Dataset

```bash
# Install pinned Python dependencies
uv sync --frozen

# Download UCI AI4I 2020 dataset and run schema & leakage checks
uv run python scripts/download_data.py
uv run python -m src.predictive_maintenance.data.validate

# Generate EDA summary & charts in reports/figures/
uv run python scripts/run_eda.py
```

### 2. Reproducible Training & Evaluation

All splits (`60%` train / `20%` validation / `20%` held-out test, `random_state: 42`), hyperparameters, alert thresholds, and quality-gate criteria are configured in [configs/model_config.yaml](configs/model_config.yaml).

```bash
# Train candidate models, tune threshold on validation split, and save winning pipeline
uv run python -m src.predictive_maintenance.training.train

# Evaluate winning pipeline on held-out test split and enforce CI quality gate
uv run python -m src.predictive_maintenance.training.evaluate
```

### 3. Run the Backend & Frontend Locally

```bash
# Terminal 1: Start FastAPI inference service (http://127.0.0.1:8000)
uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Install frontend dependencies and start Vite dev server
cd frontend
npm ci
npm run dev
```

Configure `VITE_API_URL` in `frontend/.env` if your backend runs on a non-default origin (defaults to `http://localhost:8000`).

---

## EDA & Model Evaluation Results

### Exploratory Data Analysis

Out of **10,000** records, **9,661 (96.61%)** are normal operations and **339 (3.39%)** are failures. Key findings documented in [reports/eda_findings.md](reports/eda_findings.md):
- Failures cluster at high-torque / low-speed overstrain boundaries and high-speed / low-torque extremes.
- Failed assets show higher median tool wear and higher `Air temperature [K]` / `Process temperature [K]` ($r \approx 0.88$).
- Domain-engineered features (`temp_diff_K`, `mechanical_power_W`, `wear_torque_product`) are computed purely from inference-time inputs inside [build_features.py](src/predictive_maintenance/features/build_features.py).

| Class Imbalance | Feature Distributions |
| :---: | :---: |
| ![Class Distribution](reports/figures/01_class_distribution.png) | ![Feature Distributions](reports/figures/02_feature_distributions_by_target.png) |

| Correlation Matrix | Torque vs. Rotational Speed |
| :---: | :---: |
| ![Correlation Heatmap](reports/figures/03_correlation_heatmap.png) | ![Torque vs Speed](reports/figures/04_torque_vs_speed.png) |

### Validation Model Comparison (Threshold = 0.50)

From [reports/model_comparison.md](reports/model_comparison.md):

| Model | Precision | Recall | F1 | ROC-AUC | PR-AUC | TP | FP | FN |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `DummyClassifier (Most Frequent)` | 0.0000 | 0.0000 | 0.0000 | 0.5000 | 0.0340 | 0 | 0 | 68 |
| `LogisticRegression (Balanced)` | 0.1538 | 0.8235 | 0.2593 | 0.9208 | 0.4346 | 56 | 308 | 12 |
| **`RandomForest (Balanced)` (Selected)** | **0.7941** | **0.7941** | **0.7941** | **0.9783** | **0.8459** | **54** | **14** | **14** |
| `XGBoost` | 0.7571 | 0.7794 | 0.7681 | 0.9752 | 0.8427 | 53 | 17 | 15 |

### Held-Out Test Evaluation & CI Quality Gate

From [reports/model_evaluation.md](reports/model_evaluation.md) and `models/model_metadata.json` (`2,000` test records, `68` failures):

| Metric | Held-Out Test Value | CI Quality Gate Threshold | Status |
| :--- | :---: | :---: | :---: |
| **F1-Score** | `0.7972` | `>= 0.78` | Pass |
| **PR-AUC (Average Precision)** | `0.8496` | `>= 0.80` | Pass |
| **Recall** | `0.8382` | `>= 0.75` | Pass |
| **Precision** | `0.7600` | — | — |
| **ROC-AUC** | `0.9687` | — | — |
| **Confusion Matrix** | `TP=57, FP=18, TN=1914, FN=11` | — | — |

![Held-Out Test Confusion Matrix and PR Curve](reports/figures/05_test_evaluation_curves.png)

If any held-out test metric drops below `min_f1`, `min_pr_auc`, or `min_recall` in [configs/model_config.yaml](configs/model_config.yaml), `src.predictive_maintenance.training.evaluate` exits non-zero and blocks both [ci.yml](.github/workflows/ci.yml) and [publish-image.yml](.github/workflows/publish-image.yml).

---

## API Reference & Example Requests

Interactive OpenAPI docs are served at `/docs` when the backend is running.

### `GET /health`

```bash
curl http://localhost:8000/health
```

```json
{
  "status": "ok",
  "model_loaded": true,
  "service_version": "0.1.0"
}
```

### `POST /predict`

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "asset_id": "DEMO-CNC-04",
    "product_type": "L",
    "air_temperature_k": 303.2,
    "process_temperature_k": 311.5,
    "rotational_speed_rpm": 1280,
    "torque_nm": 65.0,
    "tool_wear_min": 215
  }'
```

```json
{
  "asset_id": "DEMO-CNC-04",
  "predicted_failure": 1,
  "failure_probability": 0.9992,
  "decision_threshold": 0.5,
  "alert_level": "CRITICAL",
  "model_version": "0.1.0",
  "model_name": "RandomForest (Balanced)",
  "top_contributing_factors": [
    {
      "feature": "Cumulative Tool Wear × Torque Strain",
      "impact": 0.1383,
      "direction": "increases_risk"
    },
    {
      "feature": "Torque",
      "impact": 0.0955,
      "direction": "increases_risk"
    },
    {
      "feature": "Rotational Speed",
      "impact": 0.0949,
      "direction": "increases_risk"
    }
  ],
  "explanation_summary": "CRITICAL ALERT (99.9% failure probability): Schedule immediate inspection and verify operating load. Primary risk contributors: Cumulative Tool Wear × Torque Strain, Torque, Rotational Speed. (Demo threshold rule)",
  "predicted_at_utc": "2026-11-30T08:30:02Z"
}
```

### `GET /model-info`

Returns the active model name, version, training timestamp, input features, alert thresholds (`decision`, `warning`, `critical`), and validation/test metrics.

---

## Testing & Verification

```bash
# Backend unit & API tests (7 tests covering feature engineering, predictor, /health, /model-info, /predict, 422 & 503 cases)
uv run pytest -v

# Frontend TypeScript check & production bundle
cd frontend
npm run build
```

---

## Docker & GHCR Deployment

The production [Dockerfile](Dockerfile) uses a two-stage `python:3.12-slim` build with `uv` (`--no-dev`), runs as non-root `appuser`, listens on `HOST=0.0.0.0` and configurable `PORT` (default `8000`), and exposes a built-in `/health` check.

### Model Artifact Strategy
- **Baked-in default:** Local builds copy `models/` into `/app/models/`. In CI, [publish-image.yml](.github/workflows/publish-image.yml) runs deterministic training and quality-gate evaluation before building the image.
- **Runtime override:** Mount external artifacts at `/app/models` (`-v "$(pwd)/models:/app/models:ro"`) or override `MODEL_ARTIFACT_PATH` and `MODEL_METADATA_PATH`.

### Build & Run Locally

```bash
docker build -t predictive-maintenance-api:local .
docker run --rm -p 8000:8000 -e PORT=8000 --name pm-api predictive-maintenance-api:local
```

### Pull & Run from GHCR

Pushes to `main` and version tags (`v*.*.*`) publish images automatically via [publish-image.yml](.github/workflows/publish-image.yml) using `GITHUB_TOKEN` (`packages: write`):

- `ghcr.io/gtkk98/predictive-maintenance-api:<commit-sha>`
- `ghcr.io/gtkk98/predictive-maintenance-api:v1.0.0` (on release tags)
- `ghcr.io/gtkk98/predictive-maintenance-api:latest` (on `main`)

```bash
docker pull ghcr.io/gtkk98/predictive-maintenance-api:latest
docker run --rm -p 8000:8000 ghcr.io/gtkk98/predictive-maintenance-api:latest
```

---

## Limitations & Future Work

### Known Limitations
1. **Synthetic Benchmark Dataset:** AI4I 2020 simulates milling operations; model probabilities and thresholds are not calibrated for physical factory hardware or safety-critical SLAs.
2. **Snapshot Classification (Not Time-Series RUL):** Each prediction scores an instantaneous reading rather than sequential sensor windows or Remaining Useful Life (RUL) trajectories.
3. **Synchronous Per-Request SHAP:** Computing `shap.TreeExplainer` per request works well for low-concurrency demos but adds latency under high throughput.
4. **No Persistent Telemetry Store / Auth:** The React UI maintains session history in browser state without database persistence or API authentication.

### Planned Future Work
- **Time-Series & RUL Modeling:** Extend to sequential windowing (e.g., NASA C-MAPSS / streaming sensor lags) for Remaining Useful Life estimation.
- **Probability Calibration & Drift Monitoring:** Add isotonic/Platt calibration and scheduled population-stability / feature-drift checks.
- **Batch Scoring & Async Explainability:** Support batch `/predict/batch` endpoints and optional/cached SHAP computation for high-throughput paths.
- **Persistence & Observability:** Store prediction audit logs in PostgreSQL and export Prometheus latency/alert-rate metrics.
