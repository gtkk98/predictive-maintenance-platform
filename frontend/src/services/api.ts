import type {
  ModelInfoResponse,
  PredictionResponse,
  SensorReadingRequest,
} from "../types/prediction";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function fetchModelInfo(): Promise<ModelInfoResponse> {
  const res = await fetch(`${API_BASE_URL}/model-info`);
  if (!res.ok) {
    throw new Error(`Failed to fetch model metadata (${res.status})`);
  }
  return res.json();
}

export async function submitPrediction(
  payload: SensorReadingRequest
): Promise<PredictionResponse> {
  const res = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    const detail =
      typeof errBody?.detail === "string"
        ? errBody.detail
        : Array.isArray(errBody?.detail)
          ? errBody.detail.map((d: { msg: string }) => d.msg).join("; ")
          : `API error (${res.status})`;
    throw new Error(detail);
  }

  return res.json();
}