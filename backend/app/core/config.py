from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings

class Setting(BaseSettings):
    app_name: str = "Predictive Maintenance & Asset Anomaly API"
    app_version: str = "0.1.0"
    model_artifact_path: Path = Path("models/predictive_maintenance_pipeline.joblib")
    model_metadata_path: Path = Path("models/model_metadata.json")
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
    ]
@lru_cache
def get_settings() -> Setting:
    return Setting()