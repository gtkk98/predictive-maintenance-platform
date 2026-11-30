import json
from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd
import shap

FEATURE_LABELS = {
    "num__Air temperature [K]": "Air Temperature",
    "num__Process temperature [K]": "Process Temperature",
    "num__Rotational speed [rpm]": "Rotational Speed",
    "num__Torque [Nm]": "Torque",
    "num__Tool wear [min]": "Tool Wear",
    "num__temp_diff_K": "Temperature Differential (Process - Air)",
    "num__mechanical_power_W": "Mechanical Power Output",
    "num__wear_torque_product": "Cumulative Tool Wear × Torque Strain",
    "cat__Type_L": "Product Variant L",
    "cat__Type_M": "Product Variant M",
    "cat__Type_H": "Product Variant H",
}


class MaintenancePredictor:
    """Loads versioned preprocessing + model pipeline and serves explained predictions."""

    def __init__(
        self,
        artifact_path: Path = Path("models/predictive_maintenance_pipeline.joblib"),
        metadata_path: Path = Path("models/model_metadata.json"),
    ) -> None:
        if not artifact_path.exists():
            raise FileNotFoundError(f"Model artifact not found at {artifact_path}")
        if not metadata_path.exists():
            raise FileNotFoundError(f"Model metadata not found at {metadata_path}")

        self.pipeline = joblib.load(artifact_path)
        self.metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        self.feature_names: list[str] = self.metadata["transformed_features"]
        self.thresholds: dict[str, float] = self.metadata["thresholds"]

        classifier = self.pipeline.named_steps["classifier"]
        try:
            self.explainer = shap.TreeExplainer(classifier)
        except Exception:
            self.explainer = None

    def _classify_alert(self, prob: float) -> str:
        if prob >= self.thresholds["critical"]:
            return "CRITICAL"
        if prob >= self.thresholds["warning"]:
            return "WARNING"
        return "NORMAL"

    def _explain_instance(self, input_df: pd.DataFrame) -> list[dict[str, Any]]:
        if self.explainer is None:
            return []

        preprocessed = self.pipeline.named_steps["preprocessing"].transform(input_df)
        shap_vals = self.explainer.shap_values(preprocessed)
        # Handle binary classification output shapes across SHAP versions
        if isinstance(shap_vals, list):
            row_shap = np.asarray(shap_vals[1])[0]
        else:
            arr = np.asarray(shap_vals)
            row_shap = arr[0, :, 1] if arr.ndim == 3 else arr[0]

        contributions = []
        for fname, val in zip(self.feature_names, row_shap):
            contributions.append(
                {
                    "feature": FEATURE_LABELS.get(fname, fname),
                    "impact": round(float(val), 4),
                    "direction": "increases_risk" if val > 0 else "decreases_risk",
                }
            )
        contributions.sort(key=lambda x: abs(x["impact"]), reverse=True)
        return contributions[:3]

    def _build_maintenance_message(
        self, alert_level: str, prob: float, top_factors: list[dict[str, Any]]
    ) -> str:
        risk_drivers = [f["feature"] for f in top_factors if f["impact"] > 0]
        driver_text = (
            f" Primary risk contributors: {', '.join(risk_drivers)}."
            if risk_drivers
            else ""
        )

        if alert_level == "CRITICAL":
            return (
                f"CRITICAL ALERT ({prob:.1%} failure probability): Schedule immediate inspection "
                f"and verify operating load.{driver_text} (Demo threshold rule)"
            )
        if alert_level == "WARNING":
            return (
                f"WARNING ({prob:.1%} failure probability): Elevated anomaly risk detected; "
                f"monitor closely and plan preventive check.{driver_text} (Demo threshold rule)"
            )
        return (
            f"NORMAL ({prob:.1%} failure probability): Operating parameters within expected bounds. "
            f"(Demo threshold rule)"
        )

    def predict(self, reading: dict[str, Any]) -> dict[str, Any]:
        input_df = pd.DataFrame([reading])
        prob = float(self.pipeline.predict_proba(input_df)[0, 1])
        decision_threshold = float(self.thresholds["decision"])
        predicted_class = int(prob >= decision_threshold)
        alert_level = self._classify_alert(prob)
        top_factors = self._explain_instance(input_df)
        summary = self._build_maintenance_message(alert_level, prob, top_factors)

        return {
            "predicted_failure": predicted_class,
            "failure_probability": round(prob, 4),
            "decision_threshold": decision_threshold,
            "alert_level": alert_level,
            "model_version": self.metadata["model_version"],
            "model_name": self.metadata["model_name"],
            "top_contributing_factors": top_factors,
            "explanation_summary": summary,
        }