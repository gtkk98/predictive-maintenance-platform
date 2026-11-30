import { useEffect, useState, type FormEvent } from "react";
import "./App.css";
import { fetchModelInfo, submitPrediction } from "./services/api";
import type {
  ModelInfoResponse,
  PredictionResponse,
  ProductType,
  SensorReadingRequest,
} from "./types/prediction";

const PRESETS: Record<string, SensorReadingRequest> = {
  normal: {
    asset_id: "DEMO-MILL-01",
    product_type: "M",
    air_temperature_k: 298.5,
    process_temperature_k: 309.0,
    rotational_speed_rpm: 1540,
    torque_nm: 41.2,
    tool_wear_min: 45,
  },
  warning: {
    asset_id: "DEMO-CNC-02",
    product_type: "L",
    air_temperature_k: 302.2,
    process_temperature_k: 310.6,
    rotational_speed_rpm: 1380,
    torque_nm: 54.0,
    tool_wear_min: 185,
  },
  critical: {
    asset_id: "DEMO-LATHE-03",
    product_type: "L",
    air_temperature_k: 303.6,
    process_temperature_k: 311.4,
    rotational_speed_rpm: 1240,
    torque_nm: 67.5,
    tool_wear_min: 225,
  },
};

export function App() {
  const [form, setForm] = useState<SensorReadingRequest>(PRESETS.normal);
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [latestResult, setLatestResult] = useState<PredictionResponse | null>(null);
  const [history, setHistory] = useState<PredictionResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModelInfo()
      .then(setModelInfo)
      .catch(() => {
        // Handled gracefully if backend is starting up
      });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.asset_id.trim()) {
      setError("Demo Asset ID is required.");
      return;
    }

    setLoading(true);
    try {
      const prediction = await submitPrediction(form);
      setLatestResult(prediction);
      setHistory((prev) => [prediction, ...prev.slice(0, 19)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach inference API.");
    } finally {
      setLoading(false);
    }
  };

  const normalCount = history.filter((h) => h.alert_level === "NORMAL").length;
  const warningCount = history.filter((h) => h.alert_level === "WARNING").length;
  const criticalCount = history.filter((h) => h.alert_level === "CRITICAL").length;

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>EAM Predictive Maintenance &amp; Asset Anomaly Monitor</h1>
          <p className="subtitle">
            Demo Equipment Telemetry &amp; Failure Probability Assessment (AI4I 2020 Benchmark)
          </p>
        </div>
        <div className="model-badge">
          {modelInfo ? (
            <>
              <strong>{modelInfo.model_name}</strong> · v{modelInfo.model_version} · Threshold:{" "}
              {modelInfo.thresholds.decision}
            </>
          ) : (
            <span>API Status: Connecting...</span>
          )}
        </div>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Demo Readings Evaluated</div>
          <div className="kpi-value">{history.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Normal Status</div>
          <div className="kpi-value" style={{ color: "#16a34a" }}>
            {normalCount}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Warning Alerts</div>
          <div className="kpi-value" style={{ color: "#d97706" }}>
            {warningCount}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Critical Alerts</div>
          <div className="kpi-value" style={{ color: "#dc2626" }}>
            {criticalCount}
          </div>
        </div>
      </section>

      <div className="main-grid">
        <section className="card">
          <h2>Submit Demo Equipment Reading</h2>
          <div className="preset-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setForm(PRESETS.normal)}
            >
              Load Normal Sample
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setForm(PRESETS.warning)}
            >
              Load Warning Sample
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setForm(PRESETS.critical)}
            >
              Load Critical Sample
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="asset_id">Demo Asset ID</label>
                <input
                  id="asset_id"
                  type="text"
                  value={form.asset_id}
                  onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="product_type">Product Quality Variant</label>
                <select
                  id="product_type"
                  value={form.product_type}
                  onChange={(e) =>
                    setForm({ ...form, product_type: e.target.value as ProductType })
                  }
                >
                  <option value="L">L (Low)</option>
                  <option value="M">M (Medium)</option>
                  <option value="H">H (High)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="air_temp">Air Temperature [K]</label>
                <input
                  id="air_temp"
                  type="number"
                  step="0.1"
                  min={250}
                  max={350}
                  value={form.air_temperature_k}
                  onChange={(e) =>
                    setForm({ ...form, air_temperature_k: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="process_temp">Process Temperature [K]</label>
                <input
                  id="process_temp"
                  type="number"
                  step="0.1"
                  min={250}
                  max={400}
                  value={form.process_temperature_k}
                  onChange={(e) =>
                    setForm({ ...form, process_temperature_k: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="rpm">Rotational Speed [rpm]</label>
                <input
                  id="rpm"
                  type="number"
                  step="1"
                  min={500}
                  max={4000}
                  value={form.rotational_speed_rpm}
                  onChange={(e) =>
                    setForm({ ...form, rotational_speed_rpm: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="torque">Torque [Nm]</label>
                <input
                  id="torque"
                  type="number"
                  step="0.1"
                  min={0}
                  max={150}
                  value={form.torque_nm}
                  onChange={(e) => setForm({ ...form, torque_nm: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="wear">Tool Wear [min]</label>
                <input
                  id="wear"
                  type="number"
                  step="1"
                  min={0}
                  max={500}
                  value={form.tool_wear_min}
                  onChange={(e) =>
                    setForm({ ...form, tool_wear_min: Number(e.target.value) })
                  }
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Evaluating Telemetry..." : "Run Failure Risk Assessment"}
            </button>

            {error && <div className="error-box">Error: {error}</div>}
          </form>
        </section>

        <section className="card">
          <h2>Assessment &amp; Explainability Output</h2>
          {!latestResult ? (
            <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
              Submit a demo equipment reading on the left to inspect failure probability, alert
              level, and top contributing sensor drivers.
            </p>
          ) : (
            <div>
              <div className={`alert-banner alert-${latestResult.alert_level}`}>
                {latestResult.asset_id} — {latestResult.alert_level} (
                {(latestResult.failure_probability * 100).toFixed(1)}% Failure Probability)
              </div>

              <p style={{ fontSize: "0.9rem", lineHeight: 1.5 }}>
                {latestResult.explanation_summary}
              </p>

              <div style={{ fontSize: "0.82rem", color: "#475569", marginBottom: "0.75rem" }}>
                <strong>Predicted Class:</strong>{" "}
                {latestResult.predicted_failure === 1 ? "Failure (1)" : "No Failure (0)"} ·{" "}
                <strong>Model:</strong> {latestResult.model_name} (v{latestResult.model_version}) ·{" "}
                <strong>Timestamp:</strong> {latestResult.predicted_at_utc}
              </div>

              {latestResult.top_contributing_factors.length > 0 && (
                <>
                  <strong style={{ fontSize: "0.85rem" }}>
                    Top Local SHAP Feature Drivers (Statistical Contribution, Not Causation):
                  </strong>
                  <ul className="factor-list">
                    {latestResult.top_contributing_factors.map((f) => (
                      <li key={f.feature}>
                        <span>{f.feature}</span>
                        <span
                          style={{
                            fontWeight: 600,
                            color: f.impact > 0 ? "#dc2626" : "#16a34a",
                          }}
                        >
                          {f.impact > 0 ? `+${f.impact.toFixed(3)}` : f.impact.toFixed(3)} (
                          {f.direction === "increases_risk" ? "↑ risk" : "↓ risk"})
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Session Prediction History (Demo Assets)</h2>
        {history.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: "0.88rem" }}>
            No assessments recorded in this session yet.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Timestamp (UTC)</th>
                  <th>Demo Asset ID</th>
                  <th>Failure Prob.</th>
                  <th>Alert Level</th>
                  <th>Model Version</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, idx) => (
                  <tr key={`${item.predicted_at_utc}-${idx}`}>
                    <td>{item.predicted_at_utc}</td>
                    <td>{item.asset_id}</td>
                    <td>{(item.failure_probability * 100).toFixed(1)}%</td>
                    <td>
                      <span className={`pill alert-${item.alert_level}`}>{item.alert_level}</span>
                    </td>
                    <td>v{item.model_version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="disclaimer">
        Demonstration Notice: All asset identifiers, telemetry values, and alert thresholds are
        synthetic benchmark demonstrations using the UCI AI4I 2020 dataset and do not represent live
        factory machinery or certified operational safety limits.
      </p>
    </div>
  );
}

export default App;