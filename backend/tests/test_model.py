from pathlib import Path
from src.predictive_maintenance.inference.predict import MaintenancePredictor


def test_predictor_loads_and_returns_valid_prediction() -> None:
    artifact = Path("models/predictive_maintenance_pipeline.joblib")
    assert artifact.exists(), "Run training before running model inference tests."

    predictor = MaintenancePredictor()

    # Normal operating sample
    normal_sample = {
        "Type": "M",
        "Air temperature [K]": 298.1,
        "Process temperature [K]": 308.6,
        "Rotational speed [rpm]": 1551,
        "Torque [Nm]": 42.8,
        "Tool wear [min]": 0,
    }
    res_normal = predictor.predict(normal_sample)
    assert 0.0 <= res_normal["failure_probability"] <= 1.0
    assert res_normal["predicted_failure"] in (0, 1)
    assert res_normal["alert_level"] in ("NORMAL", "WARNING", "CRITICAL")
    assert len(res_normal["top_contributing_factors"]) <= 3

    # High-strain sample (high torque, low speed, high wear)
    high_risk_sample = {
        "Type": "L",
        "Air temperature [K]": 303.5,
        "Process temperature [K]": 311.5,
        "Rotational speed [rpm]": 1250,
        "Torque [Nm]": 68.0,
        "Tool wear [min]": 220,
    }
    res_risk = predictor.predict(high_risk_sample)
    assert res_risk["failure_probability"] > res_normal["failure_probability"]
    assert res_risk["alert_level"] in ("WARNING", "CRITICAL")