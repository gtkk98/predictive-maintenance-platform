from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, Field


class SensorReadingRequest(BaseModel):
    asset_id: str = Field(
        default="DEMO-MILL-01",
        min_length=1,
        max_length=64,
        description="Demo asset identifier (synthetic/demo label only)",
    )
    product_type: Literal["L", "M", "H"] = Field(
        ...,
        description="Product quality variant: L (Low), M (Medium), H (High)",
    )
    air_temperature_k: float = Field(
        ...,
        ge=250.0,
        le=350.0,
        description="Ambient air temperature in Kelvin",
    )
    process_temperature_k: float = Field(
        ...,
        ge=250.0,
        le=400.0,
        description="Process temperature in Kelvin",
    )
    rotational_speed_rpm: int = Field(
        ...,
        ge=500,
        le=4000,
        description="Spindle rotational speed in RPM",
    )
    torque_nm: float = Field(
        ...,
        ge=0.0,
        le=150.0,
        description="Torque in Newton-meters (Nm)",
    )
    tool_wear_min: int = Field(
        ...,
        ge=0,
        le=500,
        description="Cumulative tool wear in minutes",
    )

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "asset_id": "DEMO-MILL-01",
                    "product_type": "L",
                    "air_temperature_k": 302.4,
                    "process_temperature_k": 311.2,
                    "rotational_speed_rpm": 1340,
                    "torque_nm": 61.5,
                    "tool_wear_min": 205,
                }
            ]
        }
    }

    def to_model_row(self) -> dict:
        return {
            "Type": self.product_type,
            "Air temperature [K]": self.air_temperature_k,
            "Process temperature [K]": self.process_temperature_k,
            "Rotational speed [rpm]": self.rotational_speed_rpm,
            "Torque [Nm]": self.torque_nm,
            "Tool wear [min]": self.tool_wear_min,
        }


class ContributingFactor(BaseModel):
    feature: str
    impact: float
    direction: Literal["increases_risk", "decreases_risk"]


class PredictionResponse(BaseModel):
    asset_id: str
    predicted_failure: int
    failure_probability: float
    decision_threshold: float
    alert_level: Literal["NORMAL", "WARNING", "CRITICAL"]
    model_version: str
    model_name: str
    top_contributing_factors: list[ContributingFactor]
    explanation_summary: str
    predicted_at_utc: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    )


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    model_loaded: bool
    service_version: str


class ModelInfoResponse(BaseModel):
    model_name: str
    model_version: str
    trained_at_utc: str
    dataset_source: str
    raw_input_features: list[str]
    thresholds: dict[str, float]
    validation_metrics: dict
    test_metrics: dict | None = None