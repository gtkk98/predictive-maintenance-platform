# syntax=docker/dockerfile:1

FROM python:3.12-slim AS builder

COPY --from=ghcr.io/astral-sh/uv:0.12.19 /uv /uvx /bin/

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_DEV=1

WORKDIR /app

# Install only runtime dependencies into /app/.venv using the frozen lockfile
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project


FROM python:3.12-slim AS runtime

LABEL org.opencontainers.image.title="predictive-maintenance-api" \
      org.opencontainers.image.description="FastAPI predictive maintenance & asset anomaly inference service (AI4I 2020 demo)" \
      org.opencontainers.image.source="https://github.com/gtkk98/predictive-maintenance-platform" \
      org.opencontainers.image.licenses="MIT"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    PATH="/app/.venv/bin:$PATH" \
    HOST=0.0.0.0 \
    PORT=8000

WORKDIR /app

# libgomp1 is required by XGBoost / OpenMP on slim Debian images
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system appgroup \
    && useradd --system --gid appgroup --create-home appuser

# Copy pre-built runtime virtual environment from builder
COPY --from=builder /app/.venv /app/.venv

# Copy application code, inference package, and default model artifacts
COPY --chown=appuser:appgroup src/ ./src/
COPY --chown=appuser:appgroup backend/ ./backend/
COPY --chown=appuser:appgroup models/ ./models/

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/health', timeout=3)"

CMD ["sh", "-c", "exec uvicorn backend.app.main:app --host ${HOST:-0.0.0.0} --port ${PORT:-8000}"]

