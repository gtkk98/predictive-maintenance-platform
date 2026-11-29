# Predictive Maintenance & Asset Anomaly Detection

An end-to-end Enterprise Asset Management (EAM) predictive maintenance platform that estimates machine failure probability from industrial operating and sensor data, exposes predictions via a validated FastAPI service, and displays equipment health and alerts in a React/TypeScript dashboard.

## Scope & Dataset
- **Dataset:** AI4I 2020 Predictive Maintenance Dataset (UCI Machine Learning Repository, CC BY 4.0).
- **Task:** Supervised binary classification predicting `Machine failure` (`0` = No Failure, `1` = Failure).
- **Disclaimer:** This platform is an engineering demonstration using synthetic industrial benchmark data. Thresholds and alerts are demonstration rules, not certified operational safety limits.

## Local Setup
```bash
# Sync dependencies
uv sync

# Download and inspect dataset
uv run python scripts/download_data.py
uv run python -m src.predictive_maintenance.data.validate