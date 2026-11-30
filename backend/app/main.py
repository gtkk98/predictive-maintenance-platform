from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.routes import router
from backend.app.core.config import get_settings
from backend.app.services.predictor import PredictorService


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    service = PredictorService(
        artifact_path=settings.model_artifact_path,
        metadata_path=settings.model_metadata_path,
    )
    service.load()
    app.state.predictor_service = service
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Enterprise Asset Management (EAM) predictive maintenance demo API. "
            "Threshold rules and predictions are demonstration outputs, not certified safety limits."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(router)
    return app


app = create_app()