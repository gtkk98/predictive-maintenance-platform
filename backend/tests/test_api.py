from pathlib import Path
from fastapi.testclient import TestClient
from backend.app.main import create_app
from backend.app.services.predictor import PredictorService


def test_health_and_model_info() -> None:
    app = create_app()
    with TestClient(app) as client:
        res_health = client.get("/health")
        assert res_health.status_code == 200
        body = res_health.json()
        assert body["status"] == "ok"
        assert body["model_loaded"] is True

        res_info = client.get("/model-info")
        assert res_info.status_code == 200
        info = res_info.json()
        assert info["model_name"] == "RandomForest (Balanced)"
        assert "decision" in info["thresholds"]


def test_predict_valid_and_invalid_payloads() -> None:
    app = create_app()
    with TestClient(app) as client:
        valid_payload = {
            "asset_id": "DEMO-CNC-04",
            "product_type": "L",
            "air_temperature_k": 303.2,
            "process_temperature_k": 311.5,
            "rotational_speed_rpm": 1280,
            "torque_nm": 65.0,
            "tool_wear_min": 215,
        }
        res = client.post("/predict", json=valid_payload)
        assert res.status_code == 200
        data = res.json()
        assert data["asset_id"] == "DEMO-CNC-04"
        assert 0.0 <= data["failure_probability"] <= 1.0
        assert data["alert_level"] in ("NORMAL", "WARNING", "CRITICAL")
        assert len(data["explanation_summary"]) > 0

        # Invalid product_type & out-of-range torque -> 422
        invalid_payload = {**valid_payload, "product_type": "X", "torque_nm": -10}
        res_bad = client.post("/predict", json=invalid_payload)
        assert res_bad.status_code == 422


def test_missing_model_returns_503() -> None:
    app = create_app()
    with TestClient(app) as client:
        app.state.predictor_service = PredictorService(
            artifact_path=Path("models/nonexistent.joblib"),
            metadata_path=Path("models/nonexistent.json"),
        )
        app.state.predictor_service.load()

        res_health = client.get("/health")
        assert res_health.json()["status"] == "degraded"

        res_pred = client.post(
            "/predict",
            json={
                "asset_id": "DEMO-01",
                "product_type": "M",
                "air_temperature_k": 300.0,
                "process_temperature_k": 310.0,
                "rotational_speed_rpm": 1500,
                "torque_nm": 40.0,
                "tool_wear_min": 100,
            },
        )
        assert res_pred.status_code == 503