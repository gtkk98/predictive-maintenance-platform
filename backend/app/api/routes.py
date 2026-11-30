from fastapi import APIRouter, HTTPException, Request, status
from backend.app.core.config import get_settings
from backend.app.schemas.prediction import (
    HealthResponse,
    ModelInfoResponse,
    PredictionResponse,
    SensorReadingRequest,
)
from backend.app.services.predictor import PredictorService

router = APIRouter()


def _get_service(request: Request) -> PredictorService:
    return request.app.state.predictor_service


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check(request: Request) -> HealthResponse:
    settings = get_settings()
    service = _get_service(request)
    return HealthResponse(
        status="ok" if service.is_ready else "degraded",
        model_loaded=service.is_ready,
        service_version=settings.app_version,
    )


@router.get("/model-info", response_model=ModelInfoResponse, tags=["Model"])
def model_info(request: Request) -> ModelInfoResponse:
    service = _get_service(request)
    if not service.is_ready or service.predictor is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model artifact not loaded: {service.load_error}",
        )
    meta = service.predictor.metadata
    return ModelInfoResponse(
        model_name=meta["model_name"],
        model_version=meta["model_version"],
        trained_at_utc=meta["trained_at_utc"],
        dataset_source=meta["dataset_source"],
        raw_input_features=meta["raw_input_features"],
        thresholds=meta["thresholds"],
        validation_metrics=meta["validation_metrics"],
        test_metrics=meta.get("test_metrics"),
    )


@router.post("/predict", response_model=PredictionResponse, tags=["Inference"])
def predict_failure(payload: SensorReadingRequest, request: Request) -> PredictionResponse:
    service = _get_service(request)
    if not service.is_ready or service.predictor is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model artifact not loaded: {service.load_error}",
        )
    try:
        result = service.predictor.predict(payload.to_model_row())
        return PredictionResponse(asset_id=payload.asset_id, **result)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {exc}",
        ) from exc