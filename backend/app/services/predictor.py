from pathlib import Path
from src.predictive_maintenance.inference.predict import MaintenancePredictor


class PredictorService:
    def __init__(self, artifact_path: Path, metadata_path: Path) -> None:
        self.artifact_path = artifact_path
        self.metadata_path = metadata_path
        self.predictor: MaintenancePredictor | None = None
        self.load_error: str | None = None

    def load(self) -> None:
        try:
            self.predictor = MaintenancePredictor(
                artifact_path=self.artifact_path,
                metadata_path=self.metadata_path,
            )
            self.load_error = None
        except Exception as exc:
            self.predictor = None
            self.load_error = str(exc)

    @property
    def is_ready(self) -> bool:
        return self.predictor is not None