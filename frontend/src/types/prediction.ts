export type ProductType = "L" | "M" | "H";
export type AlertLevel = "NORMAL" | "WARNING" | "CRITICAL";

export interface SensorReadingRequest {
  asset_id: string;
  product_type: ProductType;
  air_temperature_k: number;
  process_temperature_k: number;
  rotational_speed_rpm: number;
  torque_nm: number;
  tool_wear_min: number;
}

export interface ContributingFactor {
  feature: string;
  impact: number;
  direction: "increases_risk" | "decreases_risk";
}

export interface PredictionResponse {
  asset_id: string;
  predicted_failure: number;
  failure_probability: number;
  decision_threshold: number;
  alert_level: AlertLevel;
  model_version: string;
  model_name: string;
  top_contributing_factors: ContributingFactor[];
  explanation_summary: string;
  predicted_at_utc: string;
}

export interface ModelInfoResponse {
  model_name: string;
  model_version: string;
  trained_at_utc: string;
  dataset_source: string;
  raw_input_features: string[];
  thresholds: {
    decision: number;
    warning: number;
    critical: number;
  };
  validation_metrics: Record<string, number>;
  test_metrics?: Record<string, number>;
}